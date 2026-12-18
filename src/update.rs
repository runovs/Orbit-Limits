use ed25519_compact::{PublicKey, Signature};
use semver::Version;
use std::os::windows::process::CommandExt;
use std::process::Command;
use std::sync::Mutex;
use std::time::{Duration, Instant};

use serde_json::{json,Value};
use std::sync::LazyLock;
const REPO:&str=match option_env!("ORBIT_REPOSITORY"){Some(v)=>v,None=>"runovs/Orbit-Limits"};
#[derive(Default)]
struct State{
    restart_path:Option<std::path::PathBuf>, restarting:bool,
    enabled:bool, checking:bool, installing:bool, installed:bool, next:Option<Instant>,
    available:Option<Version>, error:Option<&'static str>
}
static STATE:LazyLock<Mutex<State>>=LazyLock::new(Default::default);
fn state()->Value{
    let s=STATE.lock().unwrap();
    json!({"checking":s.checking,"installing":s.installing,"installed":s.installed,
           "version":s.available.as_ref().map(ToString::to_string),"message":s.error})
}
pub fn handle(action:&str)->crate::Result<Value>{
    static START:std::sync::Once=std::sync::Once::new();
    if action=="status"{return Ok(state())}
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
    let output = Command::new(r"C:\Windows\System32\curl.exe")
        .creation_flags(0x08000000)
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
    if matches!(version.to_string().as_str(), "1.4.1" | "1.4.2") || version <= Version::parse(env!("CARGO_PKG_VERSION")).unwrap() {
        return Ok(None);
    }
    Ok(Some(version))
}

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
    let path = std::env::current_exe().map_err(|_| "Нет пути приложения.")?
        .with_extension("download");
    std::fs::write(&path,exe).map_err(|_| "Нет доступа к папке приложения.")?;
    let result = self_replace::self_replace(&path);
    let _ = std::fs::remove_file(path);
    result.map_err(|_| "Не удалось установить обновление.")?;
    Ok(())
}
