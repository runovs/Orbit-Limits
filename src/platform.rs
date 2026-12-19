//! OS-specific effects live here; the scheduler only handles quota data.
use crate::{Result,Value,cli,vault};
#[cfg(windows)] use serde_json::json;
#[cfg(unix)] use crate::portable;
use std::{path::PathBuf,process::Command};
pub struct Desktop;
pub trait Platform {
    fn ssh()->PathBuf;
    fn curl()->Command;
    fn show(url:&str);
    const CREDENTIAL_POLICY:&'static str;
    fn cli()->Option<std::path::PathBuf>{cli::resolve()}
    fn protect(path:&std::path::Path)->Result<()>{vault::protect(path)}
    fn vault(action:&str,body:Vec<u8>)->Result<Value>{vault::vault(action,body)}
    fn startup(body:&[u8])->Result<Value>;
    fn tray(enabled:bool,en:bool);
    fn notify(msg:String);
    fn history()->Result<Value>;
    fn save_history(history:&Value)->Result<()>;
}
#[cfg(unix)]
impl Platform for Desktop{
    fn show(url:&str){crate::unix::show(&std::ffi::CString::new(url).expect("local URL"))}
    fn ssh()->PathBuf{"/usr/bin/ssh".into()}
    fn curl()->Command{Command::new("/usr/bin/curl")}
    const CREDENTIAL_POLICY:&'static str="cli_auth_credentials_store=keyring";
    fn startup(body:&[u8])->Result<Value>{portable::startup(body)}
    fn tray(enabled:bool,en:bool){
        use std::sync::atomic::Ordering::Relaxed;
        portable::EN.store(en,Relaxed);portable::TRAY.store(enabled,Relaxed);
    }
    fn notify(msg:String){portable::notify(msg)}
    fn history()->Result<Value>{portable::load("history.bin",serde_json::json!({}))}
    fn save_history(history:&Value)->Result<()>{portable::store("history.bin",history)}
}
#[cfg(windows)]
impl Platform for Desktop{
    fn show(url:&str){
        unsafe extern "C"{fn desktop(url:*const u16,data:*const u16);}
        let path = crate::data_root().join("WebView");
        std::fs::create_dir_all(&path).expect("WebView profile directory");
        use std::os::windows::ffi::OsStrExt;
        let data: Vec<u16> = path.as_os_str().encode_wide().chain([0]).collect();
        let url:Vec<u16>=url.encode_utf16().chain([0]).collect();
        unsafe{desktop(url.as_ptr(),data.as_ptr())}
    }
    fn ssh()->PathBuf{
        let win=PathBuf::from(std::env::var_os("SystemRoot").unwrap_or_else(||r"C:\Windows".into()));
        let native=win.join("Sysnative/OpenSSH/ssh.exe");
        if native.is_file(){native}else{win.join("System32/OpenSSH/ssh.exe")}
    }
    fn curl()->Command{
        use std::os::windows::process::CommandExt;
        let mut cmd=Command::new(r"C:\Windows\System32\curl.exe");
        cmd.creation_flags(0x08000000);
        cmd
    }
    const CREDENTIAL_POLICY:&'static str="cli_auth_credentials_store=file";
    fn startup(body:&[u8])->Result<Value>{
        let result=unsafe{startup(match body {b"on"=>1,b"off"=>0,_=>-1})};
        if result<0{Err("Windows startup unavailable")}else{Ok(json!({"enabled":result==1}))}
    }
    fn tray(enabled:bool,en:bool){unsafe{tray_config(enabled,en)}}
    fn notify(msg:String){
        let wide:Vec<_>=msg.encode_utf16().chain([0]).collect();
        unsafe{notify_limit(wide.as_ptr())}
    }
    fn history()->Result<Value>{read_history()}
    fn save_history(history:&Value)->Result<()>{save(history)}
}
#[cfg(windows)]
unsafe extern "C" {
    fn tray_config(enabled:bool,en:bool);
    fn notify_limit(text:*const u16);
    fn startup(action:i32)->i32;
}

#[cfg(all(windows,not(test)))]
pub(crate) fn path()->std::path::PathBuf {crate::data_root().join("usage.dpapi")}
#[cfg(all(windows,test))]
pub(crate) fn path()->std::path::PathBuf {std::env::temp_dir().join(format!("orbit-monitor-{}.dpapi",std::process::id()))}
#[cfg(windows)]
fn read_history()->Result<Value>{
    let file=path();
    if !file.try_exists().map_err(|_|"History unavailable")? {return Ok(json!({}))}
    let bytes=std::fs::read(file).map_err(|_|"History unavailable")?;
    let data:Value=serde_json::from_slice(&vault::transform(false,bytes)?).map_err(|_|"History unavailable")?;
    if !data.is_object(){return Err("History unavailable")}
    Ok(data)
}
#[cfg(windows)]
fn save(history:&Value)->Result<()> {

    let temp=path().with_extension("tmp");
    let bytes=vault::transform(true,history.to_string().into_bytes())?;
    std::fs::write(&temp,bytes).and_then(|_|std::fs::rename(temp,path())).map_err(|_|"History write failed")?;

    Ok(())
}
