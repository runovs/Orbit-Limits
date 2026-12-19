use ed25519_compact::{PublicKey, Signature};
use semver::Version;
#[cfg(windows)] use std::os::windows::process::CommandExt;
use std::process::Command;
use std::sync::Mutex;
use std::time::{Duration, Instant};

use serde_json::{json,Value};
use std::sync::LazyLock;
const REPO:&str=match option_env!("ORBIT_REPOSITORY"){Some(v)=>v,None=>"runovs/Orbit-Limits"};
#[derive(Default)]
struct State{
    restart_path:Option<std::path::PathBuf>, #[cfg(windows)] restarting:bool,
    enabled:bool, checking:bool, installing:bool, installed:bool, next:Option<Instant>,
    available:Option<Version>, error:Option<&'static str>
}
static STATE:LazyLock<Mutex<State>>=LazyLock::new(Default::default);
// Run only signed update payloads. Do not initialize the account vault in probe mode.
pub fn startup_check(){
    if std::env::args_os().nth(1).as_deref()!=Some(std::ffi::OsStr::new("--orbit-startup-check")){return}
    let ok=include_str!("index.html").contains("orbit.js")
        && include_str!("orbit.js").contains("function render()")
        && !include_bytes!("orbit.css").is_empty()
        && std::net::TcpListener::bind(("127.0.0.1",0)).is_ok();
    std::process::exit(if ok{0}else{1})
}
fn starts(path:&std::path::Path)->bool{
    let mut cmd=Command::new(path);
    #[cfg(windows)] cmd.creation_flags(0x08000000);
    let Ok(mut child)=cmd.arg("--orbit-startup-check").spawn() else{return false};
    let begin=Instant::now();
    loop{
        match child.try_wait(){
            Ok(Some(s))=>return s.success(),
            Ok(None) if begin.elapsed()<Duration::from_secs(15)=>std::thread::sleep(Duration::from_millis(100)),
            _=>{let _=child.kill();let _=child.wait();return false}
        }
    }
}
fn state()->Value{
    let s=STATE.lock().unwrap();
    json!({"checking":s.checking,"installing":s.installing,"installed":s.installed,
           "version":s.available.as_ref().map(ToString::to_string),"message":s.error})
}
pub fn handle(action:&str)->crate::Result<Value>{
    static START:std::sync::Once=std::sync::Once::new();
    #[cfg(unix)]
    if action=="restart"{
        use std::os::unix::process::CommandExt;
        let s=STATE.lock().unwrap();
        if !s.installed{return Err("Update not ready")}
        let path=s.restart_path.as_ref().ok_or("Missing restart path")?;
        let _=Command::new(path).exec();
        return Err("Не удалось перезапустить Orbit.")
    }
    if action=="status"{return Ok(state())}
    #[cfg(windows)]
    if action=="restart"{
        let mut s=STATE.lock().unwrap();
        if !s.installed || s.restarting{return Err("Перезапуск недоступен.")}
        let path=s.restart_path.as_ref().ok_or("Нет пути приложения.")?;
        Command::new(path).arg(format!("--restart-after={}",std::process::id())).spawn()
            .map_err(|_|"Не удалось перезапустить Orbit.")?;
        unsafe extern "C"{fn restart_close()->bool;}
        if !unsafe{restart_close()}{return Err("Не удалось перезапустить Orbit.")}
        s.restarting=true;
        return Ok(json!({"restarting":true}))
    }
    if action=="install"{
        let version={
            let mut s=STATE.lock().unwrap();
            if s.installing || s.installed || s.checking{return Err("Обновление уже выполняется.")}
            let v=s.available.clone().ok_or("Обновлений нет.")?;
            s.restart_path=Some(std::env::current_exe().map_err(|_|"Нет пути приложения.")?);
            s.installing=true;s.error=None;v
        };
        let result=install(version);
        let mut s=STATE.lock().unwrap();
        s.installing=false;s.installed=result.is_ok();s.error=result.err();

    }else if matches!(action,"enable"|"disable"){
        let mut s=STATE.lock().unwrap();
        s.enabled=action=="enable";
        if s.enabled{s.next=None}else if !s.installing && !s.installed{s.available=None;s.error=None}
        drop(s);
        START.call_once(||{std::thread::spawn(||loop{
            let check={
                let mut s=STATE.lock().unwrap();
                let due=s.enabled && !s.installing && !s.installed && s.next.is_none_or(|t|t<=Instant::now());
                if due{s.checking=true;s.next=Some(Instant::now()+Duration::from_secs(600))}
                due
            };
            if check{
                let result=latest();
                let mut s=STATE.lock().unwrap();
                s.checking=false;
                if s.enabled{match result{
                    Ok(v)=>{s.available=v;s.error=None},
                    Err(e)=>s.error=Some(e)
                }}
            }
            std::thread::sleep(Duration::from_secs(1));
        });});
    }else{return Err("Unknown update action")}
    Ok(state())
}

fn download(url: &str, max_bytes: u64) -> Result<Vec<u8>, &'static str> {
    use crate::platform::{Platform,Desktop};
    let mut cmd=Desktop::curl();
    let output=cmd
        .args(["-q", "--proto", "=https", "--proto-redir", "=https", "-fsSL",
            "--retry", "2", "--retry-max-time", "65", "--connect-timeout", "20", "--max-time", "50", "--max-filesize"])
        .arg(max_bytes.to_string()).arg(url).output()
        .map_err(|_| "Не удалось запустить системный curl.")?;
    if !output.status.success() || output.stdout.len() as u64 > max_bytes {
        return Err("Не удалось получить релиз с GitHub.");
    }
    Ok(output.stdout)
}

fn latest()->crate::Result<Option<Version>>{
    let repo=REPO;
    let latest = format!("https://github.com/{repo}/releases/latest/download/version.txt");
    let bytes = download(&latest, 128)?;
    let version = std::str::from_utf8(&bytes).ok().and_then(|v| Version::parse(v.trim()).ok())
        .ok_or("Некорректная версия релиза.")?;
    if version <= Version::parse(env!("CARGO_PKG_VERSION")).unwrap() {
        return Ok(None);
    }
    Ok(Some(version))
}

#[cfg(windows)]
fn install(version:Version)->crate::Result<()>{
    let repo=REPO;
    let base = format!("https://github.com/{repo}/releases/download/v{version}");
    let asset = if cfg!(target_arch="x86") { "orbit-limits-x86" } else { "orbit-limits" };
    let signature = Signature::from_slice(&download(&format!("{base}/{asset}.sig"),64)?)
        .map_err(|_| "Некорректная подпись.")?;
    let exe = download(&format!("{base}/{asset}.exe"), 64*1024*1024)?;
    let mut signed = format!("Orbit Limits {version}\n").into_bytes();
    signed.extend_from_slice(&exe);
    let public = PublicKey::from_slice(include_bytes!("release.pub")).unwrap();
    public.verify(&signed,&signature).map_err(|_| "Подпись релиза не прошла проверку.")?;
    // Check the signed PE machine before replacing the running program.
    let pe = exe.get(60..64).and_then(|b| b.try_into().ok()).map(u32::from_le_bytes)
        .ok_or("Недопустимый формат обновления.")? as usize;
    let machine = if cfg!(target_arch="x86") { 0x014cu16 } else { 0x8664u16 };
    if !exe.starts_with(b"MZ") || !exe.get(pe..).is_some_and(|b| b.starts_with(b"PE\0\0") && b.get(4..6)==Some(machine.to_le_bytes().as_slice())) {
        return Err("Обновление для другой архитектуры.");
    }
    use std::io::Write;
    let mut random=[0u8;16];
    getrandom::getrandom(&mut random).map_err(|_|"Random unavailable")?;
    let path = std::env::current_exe().map_err(|_| "Нет пути приложения.")?
        .with_extension(format!("{:x}.exe",u128::from_le_bytes(random)));
    let mut file=std::fs::OpenOptions::new().create_new(true).write(true).open(&path)
        .map_err(|_|"Нет доступа к папке приложения.")?;
    let written=file.write_all(&exe).and_then(|_|file.sync_all()).is_ok();
    drop(file);
    if !written || !starts(&path){
        let _=std::fs::remove_file(path);
        return Err("Обновление не запустилось. Сохранена текущая версия.")
    }
    let result = self_replace::self_replace(&path);
    let _ = std::fs::remove_file(path);
    result.map_err(|_| "Не удалось установить обновление.")?;
    Ok(())
}

#[cfg(unix)]
fn install(version:Version)->crate::Result<()>{
    let arch=match std::env::consts::ARCH{"aarch64"=>"arm64","x86_64"=>"x64",_=>return Err("Unsupported architecture")};
    let exe=std::env::current_exe().map_err(|_|"Missing executable")?;
    let system=exe==std::path::Path::new("/usr/bin/orbit-limits");
    let (platform,ext)=if cfg!(target_os="macos"){("macOS","dmg")}
        else if system && std::path::Path::new("/usr/bin/dpkg").exists(){("Linux","deb")}
        else if system && std::path::Path::new("/usr/bin/rpm").exists(){("Linux","rpm")}
        else{("Linux","tar.gz")};
    let name=format!("Orbit-Limits-{version}-{platform}-{arch}.{ext}");
    let base=format!("https://github.com/{REPO}/releases/download/v{version}/{name}");
    let err="Подпись релиза не прошла проверку.";
    let sig=Signature::from_slice(&download(&format!("{base}.sig"),64)?).map_err(|_|err)?;
    let bytes=download(&base,128*1024*1024)?;
    let mut signed=format!("Orbit Limits {version}\n{name}\n").into_bytes();
    signed.extend_from_slice(&bytes);
    PublicKey::from_slice(include_bytes!("release.pub")).map_err(|_|err)?.verify(&signed,&sig).map_err(|_|err)?;
    install_verified(&exe,&name,ext,&bytes)
}

#[cfg(unix)]
fn install_verified(exe:&std::path::Path,name:&str,ext:&str,bytes:&[u8])->crate::Result<()>{
    use std::os::unix::fs::{DirBuilderExt,OpenOptionsExt};
    use std::io::Write;
    let system=exe==std::path::Path::new("/usr/bin/orbit-limits");
    let err="Не удалось установить обновление.";
    let mut random=[0u8;12];
    getrandom::getrandom(&mut random).map_err(|_|err)?;
    let tag=format!(".orbit-update-{:x}",u128::from_le_bytes({
        let mut b=[0;16];b[..12].copy_from_slice(&random);b
    }));
    let app=exe.ancestors().nth(3).unwrap_or(exe);
    let parent=if ext=="dmg"{
        if app.file_name()!=Some(std::ffi::OsStr::new("Orbit Limits.app")){return Err("Move Orbit Limits.app to Applications first")}
        app.parent().ok_or(err)?
    }else if system{std::path::Path::new("/var/tmp")}else{exe.parent().ok_or(err)?};
    let dir=parent.join(tag);
    std::fs::DirBuilder::new().mode(0o700).create(&dir).map_err(|_|err)?;
    let path=dir.join(name);
    let status=|cmd:&mut Command|cmd.status().is_ok_and(|s|s.success());
    let result=(||{
        let mut file=std::fs::OpenOptions::new().create_new(true).write(true).mode(0o600).open(&path).map_err(|_|err)?;
        file.write_all(bytes).and_then(|_|file.sync_all()).map_err(|_|err)?;
        drop(file);
        match ext{
            "rpm"|"deb"=>{
                if !status(Command::new("/usr/bin/pkcon").args(["-y","install-local"]).arg(&path)){
                    return Err("PackageKit could not install Orbit")
                }
            }
            "tar.gz"=>{
                if system{return Err("Unsupported system package")}
                if !status(Command::new("/usr/bin/tar").arg("-xzf").arg(&path).arg("-C").arg(&dir).arg("usr/bin/orbit-limits")){return Err(err)}
                let next=dir.join("usr/bin/orbit-limits");
                if !next.symlink_metadata().is_ok_and(|m|m.is_file()){return Err(err)}
                let old=dir.join("previous");
                std::fs::hard_link(exe,&old).map_err(|_|err)?;
                std::fs::rename(next,exe).map_err(|_|err)?;
                if !starts(exe){
                    std::fs::rename(old,exe).map_err(|_|"Restore previous from the update directory")?;
                    return Err(err)
                }
                std::fs::remove_file(old).map_err(|_|err)?;
            }
            "dmg"=>{
                let mount=dir.join("volume");
                let staged=dir.join("Orbit Limits.app");
                let old=dir.join("previous.app");
                if !status(Command::new("/usr/bin/hdiutil").args(["attach","-readonly","-nobrowse","-mountpoint"]).arg(&mount).arg(&path)){return Err(err)}
                let copied=status(Command::new("/usr/bin/ditto").arg(mount.join("Orbit Limits.app")).arg(&staged));
                if !status(Command::new("/usr/bin/hdiutil").arg("detach").arg(&mount)){return Err(err)}
                if !copied||!staged.join("Contents/MacOS/orbit-limits").is_file()||
                    !status(Command::new("/usr/bin/codesign").args(["--verify","--deep","--strict"]).arg(&staged)){return Err(err)}
                std::fs::rename(app,&old).map_err(|_|err)?;
                let moved=std::fs::rename(&staged,app).is_ok();
                if !moved || !starts(exe){
                    if moved{std::fs::rename(app,&staged).map_err(|_|"Restore previous.app from the update directory")?;}
                    std::fs::rename(old,app).map_err(|_|"Restore previous.app from the update directory")?;
                    return Err(err)
                }
            }
            _=>return Err(err)
        }
        Ok(())
    })();
    if !dir.join("volume").exists() && (result.is_ok()||(!dir.join("previous.app").exists()&&!dir.join("previous").exists())){
        let _=std::fs::remove_dir_all(dir);
    }
    result
}
