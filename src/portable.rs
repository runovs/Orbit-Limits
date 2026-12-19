use crate::{Result,Value,data_root};
use serde_json::json;
use std::{fs,path::PathBuf,os::unix::fs::{OpenOptionsExt,PermissionsExt},io::Write};
use chacha20poly1305::{XChaCha20Poly1305,KeyInit,aead::{Aead,Payload}};

pub fn local_root()->PathBuf{
    let home=PathBuf::from(std::env::var_os("HOME").expect("Missing home"));
    assert!(home.is_absolute());
    if cfg!(target_os="macos"){home.join("Library/Application Support/Orbit Limits")}
    else{std::env::var_os("XDG_DATA_HOME").map(PathBuf::from).filter(|p|p.is_absolute()).unwrap_or(home.join(".local/share")).join("orbit-limits")}
}
pub fn init(){
    let root=data_root();
    fs::create_dir_all(&root).expect("Cannot create Orbit directory");
    assert!(!root.is_symlink());
    fs::set_permissions(root,fs::Permissions::from_mode(0o700)).expect("Private directory required");
}
use crate::keys::key;
pub fn load(name:&str,default:Value)->Result<Value>{
    let file=data_root().join(name);
    if !file.try_exists().map_err(|_|"Storage unavailable")?{return Ok(default)}
    let bytes=fs::read(file).map_err(|_|"Read failed")?;
    decrypt(&key()?,name,&bytes)
}
pub fn decrypt(k:&[u8;32],name:&str,bytes:&[u8])->Result<Value>{
    if bytes.len()<40{return Err("Damaged storage")}
    let (nonce,data)=bytes.split_at(24);
    let plain=XChaCha20Poly1305::new(k.into()).decrypt(nonce.into(),Payload{msg:data,aad:name.as_bytes()}).map_err(|_|"Authentication failed")?;
    serde_json::from_slice(&plain).map_err(|_|"Invalid storage")
}
pub fn store(name:&str,value:&Value)->Result<()>{
    let mut nonce=[0u8;24];
    getrandom::getrandom(&mut nonce).map_err(|_|"Random unavailable")?;
    let data=XChaCha20Poly1305::new(&key()?.into()).encrypt((&nonce).into(),Payload{msg:value.to_string().as_bytes(),aad:name.as_bytes()}).map_err(|_|"Encryption failed")?;
    let dest=data_root().join(name);
    let tmp=dest.with_extension(format!("{}.tmp",std::process::id()));
    let mut f=fs::OpenOptions::new().create_new(true).write(true).mode(0o600).open(&tmp).map_err(|_|"Storage unavailable")?;
    f.write_all(&nonce).and_then(|_|f.write_all(&data)).and_then(|_|f.sync_all()).and_then(|_|fs::rename(&tmp,dest)).map_err(|_|{let _=fs::remove_file(tmp);"Write failed"})
}
pub fn vault(action:&str,body:Vec<u8>)->Result<Value>{
    if matches!(action,"list"|"settings"){key()?;}
    match action{
        "settings"=>load("prefs.bin",json!({})).or_else(|error|{
            if data_root().join("prefs.previous").is_file(){load("prefs.previous",json!({}))}else{Err(error)}
        }),
        "list"=>Ok(json!({"stored":data_root().join("profiles.bin").is_file(),"profiles":load("profiles.bin",json!([{"id":"current","name":""}]))?})),
        "save"=>{let v:Value=serde_json::from_slice(&body).map_err(|_|"Invalid list")?;
            if !v.as_array().is_some_and(|rows|rows.iter().all(|p|p["id"].as_str().is_some_and(crate::monitor_id))){return Err("Invalid list")}
            store("profiles.bin",&v)?;Ok(json!({"saved":true}))},
        "prefs"=>{let v:Value=serde_json::from_slice(&body).map_err(|_|"Invalid settings")?;
            if !v.is_object(){return Err("Invalid settings")}
            if let Ok(old)=load("prefs.bin",Value::Null){
                if old.is_object() && old!=v{store("prefs.previous",&old)?}
            }
            store("prefs.bin",&v)?;Ok(json!({}))},
        _=>Err("Unknown operation")
    }
}
pub fn notify(msg:String){
    std::thread::spawn(move||{
        #[cfg(target_os="linux")]
        let _=std::process::Command::new("/usr/bin/notify-send").args(["--","Orbit Limits",&msg]).status();
        #[cfg(target_os="macos")]
        let _=std::process::Command::new("/usr/bin/osascript").args(["-e","on run argv","-e","display notification (item 1 of argv) with title \"Orbit Limits\"","-e","end run","--",&msg]).status();
    });
}
pub fn open(url:&str){
    if url.starts_with("https://auth.openai.com/")||url=="https://github.com/runovs/Orbit-Limits"{
        let mut cmd=std::process::Command::new(if cfg!(target_os="macos"){"/usr/bin/open"}else{"/usr/bin/xdg-open"});
        cmd.arg(url);
        std::thread::spawn(move||{let _=cmd.status();});
    }
}
pub static MINI:std::sync::Mutex<Option<(bool,bool,u8)>>=std::sync::Mutex::new(None);
pub fn mini(body:&[u8])->Result<Value>{
    let mut fields=std::str::from_utf8(body).map_err(|_|"Invalid state")?.split(',');
    let state=fields.next()==Some("mini:1");
    let pin=fields.next()==Some("1");
    let alpha=fields.next().and_then(|v|v.parse::<u8>().ok()).unwrap_or(100).min(100);
    *MINI.lock().unwrap()=Some((state,pin,alpha));Ok(json!({}))
}
#[cfg(target_os="macos")]
#[unsafe(no_mangle)]
pub extern "C" fn orbit_state()->i32{
    MINI.lock().unwrap().take().map(|(mini,pin,alpha)|if mini{512 | (256*pin as i32) | alpha as i32}else{0}).unwrap_or(-1)
}
pub static TRAY:std::sync::atomic::AtomicBool=std::sync::atomic::AtomicBool::new(false);
#[unsafe(no_mangle)]
pub extern "C" fn orbit_hide()->i32{TRAY.load(std::sync::atomic::Ordering::Relaxed) as i32}

pub fn startup(action:&[u8])->Result<Value>{
    let mac=cfg!(target_os="macos");
    let home=PathBuf::from(std::env::var_os("HOME").ok_or("Missing home")?);
    let path=if mac{home.join("Library/LaunchAgents/com.runovs.orbitlimits.plist")}else{
        std::env::var_os("XDG_CONFIG_HOME").map(PathBuf::from).filter(|p|p.is_absolute())
        .unwrap_or(home.join(".config")).join("autostart/orbit-limits.desktop")
    };
    let err="Autostart unavailable";
    if action==b"on"{
        let exe=std::env::current_exe().map_err(|_|err)?;
        let p=exe.to_str().filter(|s|!s.chars().any(char::is_control)).ok_or(err)?;
        let text=if mac{
            let p=p.replace('&',"&amp;").replace('<',"&lt;").replace('>',"&gt;");
            format!(r#"<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict><key>Label</key><string>com.runovs.orbitlimits</string><key>ProgramArguments</key><array><string>{p}</string></array><key>RunAtLoad</key><true/></dict></plist>"#)
        }else{
            if p.contains(['"','\\','$',char::from(96)]){return Err(err)}
            format!("[Desktop Entry]\nType=Application\nName=Orbit Limits\nExec=\"{}\"\nTerminal=false\n",p.replace('%',"%%"))
        };
        fs::create_dir_all(path.parent().unwrap()).map_err(|_|err)?;
        let tmp=path.with_extension(format!("{}.tmp",std::process::id()));
        let mut f=fs::OpenOptions::new().create_new(true).write(true).mode(0o600).open(&tmp).map_err(|_|err)?;
        f.write_all(text.as_bytes()).and_then(|_|fs::rename(tmp,&path)).map_err(|_|err)?;
    }else if action==b"off"&&path.is_file(){fs::remove_file(&path).map_err(|_|err)?}
    Ok(json!({"enabled":path.is_file()}))
}

pub fn export(data:&[u8])->Result<Value>{
    let err="Downloads unavailable";
    let dir=PathBuf::from(std::env::var_os("HOME").ok_or(err)?).join("Downloads");
    fs::create_dir_all(&dir).map_err(|_|err)?;
    let mut tag=[0u8;8];
    getrandom::getrandom(&mut tag).map_err(|_|err)?;
    let name=format!("Orbit-{:016x}.orbit",u64::from_be_bytes(tag));
    let path=dir.join(&name);
    let mut f=fs::OpenOptions::new().create_new(true).write(true).mode(0o600).open(&path).map_err(|_|err)?;
    f.write_all(data).and_then(|_|f.sync_all()).map_err(|_|{let _=fs::remove_file(path);err})?;
    Ok(json!({"name":name}))
}

static COMMANDS:std::sync::Mutex<std::collections::VecDeque<i32>>=std::sync::Mutex::new(std::collections::VecDeque::new());
pub fn command(body:&[u8])->Result<Value>{
    let value=match body{
        b"header-min"=>1,b"header-zoom"=>2,b"header-close"=>3,b"header-drag"=>4,
        b"keys:1"=>5,b"keys:0"=>6,b"clear-mini-bounds"=>7,b"sleep-ok"=>8,b"view-ready"=>9,_=>return Err("Invalid command")
    };
    let mut q=COMMANDS.lock().unwrap();
    if q.len()>=32{return Err("Queue full")}
    q.push_back(value);Ok(json!({}))
}
#[unsafe(no_mangle)]
pub extern "C" fn orbit_command()->i32{COMMANDS.lock().unwrap().pop_front().unwrap_or(0)}

pub static EN:std::sync::atomic::AtomicBool=std::sync::atomic::AtomicBool::new(false);
#[unsafe(no_mangle)]
pub extern "C" fn orbit_en()->i32{EN.load(std::sync::atomic::Ordering::Relaxed) as i32}
