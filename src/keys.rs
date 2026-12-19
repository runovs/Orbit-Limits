//! The locator is public. The secret never goes into argv, logs or preferences.
use crate::{Result,data_root};
use std::{fs,io::Write,os::unix::fs::{OpenOptionsExt,PermissionsExt,MetadataExt},path::Path,sync::Mutex};
const LOCKED:&str="Unlock the system keychain (Linux: install secret-tool and start Secret Service), then restart Orbit.";
const INVALID:&str="Orbit storage key unavailable. Restore the original key before continuing.";
type Key=[u8;32];
trait KeyStore {
    fn put(id:&str,key:&Key)->Result<()>;
    fn get(id:&str)->Result<Key>;
}
struct System;
#[cfg(target_os="linux")]
impl KeyStore for System {
    fn put(id:&str,key:&Key)->Result<()> {
        use std::process::{Command,Stdio};
        use base64::Engine;
        let mut child=Command::new("/usr/bin/timeout").args(["-k","2","20","/usr/bin/secret-tool","store","--label=Orbit Limits","application","com.runovs.orbitlimits","vault",id])
            .stdin(Stdio::piped()).stderr(Stdio::null()).stdout(Stdio::null()).spawn().map_err(|_|LOCKED)?;
        let ok=child.stdin.take().unwrap().write_all(base64::engine::general_purpose::STANDARD.encode(key).as_bytes()).is_ok();
        if child.wait().is_ok_and(|s|s.success())&&ok{Ok(())}else{Err(LOCKED)}
    }
    fn get(id:&str)->Result<Key>{
        use base64::Engine;
        let out=std::process::Command::new("/usr/bin/timeout").args(["-k","2","20","/usr/bin/secret-tool","lookup","application","com.runovs.orbitlimits","vault",id]).output().map_err(|_|LOCKED)?;
        if !out.status.success(){return Err(LOCKED)}
        base64::engine::general_purpose::STANDARD.decode(out.stdout.trim_ascii()).map_err(|_|INVALID)?.try_into().map_err(|_|INVALID)
    }
}
#[cfg(target_os="macos")]
mod apple{
    use super::*;
    use std::{ffi::c_void,ptr::null_mut};
    const SERVICE:&[u8]=b"com.runovs.orbitlimits";
    type Ptr=*mut c_void;
    #[link(name="Security",kind="framework")]
    unsafe extern "C"{
        fn SecKeychainAddGenericPassword(chain:Ptr,n:u32,s:*const u8,m:u32,a:*const u8,len:u32,p:*const u8,item:*mut Ptr)->i32;
        fn SecKeychainFindGenericPassword(chain:Ptr,n:u32,s:*const u8,m:u32,a:*const u8,len:*mut u32,p:*mut Ptr,item:*mut Ptr)->i32;
        fn SecKeychainItemFreeContent(attr:Ptr,data:Ptr)->i32;
    }
    impl KeyStore for System{
        fn put(id:&str,key:&Key)->Result<()>{
            let rc=unsafe{SecKeychainAddGenericPassword(null_mut(),SERVICE.len() as _,SERVICE.as_ptr(),id.len() as _,id.as_ptr(),32,key.as_ptr(),null_mut())};
            if rc==0{Ok(())}else{Err(LOCKED)}
        }
        fn get(id:&str)->Result<Key>{
            let mut size=0;
            let mut ptr=null_mut();
            unsafe{
                if SecKeychainFindGenericPassword(null_mut(),SERVICE.len() as _,SERVICE.as_ptr(),id.len() as _,id.as_ptr(),&mut size,&mut ptr,null_mut())!=0||ptr.is_null(){return Err(LOCKED)}
                let result=if size==32{Ok(ptr.cast::<Key>().read())}else{Err(INVALID)};
                SecKeychainItemFreeContent(null_mut(),ptr);
                result
            }
        }
    }
}
fn private(path:&Path)->Result<bool>{
    match path.symlink_metadata(){
        Ok(m) if m.is_file()&&m.permissions().mode()&0o077==0&&m.nlink()==1=>Ok(true),
        Err(e) if e.kind()==std::io::ErrorKind::NotFound=>Ok(false),
        _=>Err(INVALID)
    }
}
fn unlock<S:KeyStore>(root:&Path)->Result<Key>{
    let old=root.join("orbit.key");
    let locator=root.join("vault.id");
    let legacy=private(&old)?;
    let key=if private(&locator)?{
        let id=fs::read_to_string(&locator).map_err(|_|INVALID)?;
        if id.len()!=32||!id.bytes().all(|b|b.is_ascii_hexdigit()){return Err(INVALID)}
        S::get(&id)?
    }else{
        let mut key=[0;32];
        if legacy{
            key=fs::read(&old).map_err(|_|INVALID)?.try_into().map_err(|_|INVALID)?;
            for name in ["history.bin","profiles.bin","prefs.bin","prefs.previous"]{
                let path=root.join(name);
                if private(&path)?{crate::portable::decrypt(&key,name,&fs::read(path).map_err(|_|INVALID)?)?;}
            }
        }else{
            for name in ["history.bin","profiles.bin","prefs.bin","prefs.previous"]{
                if private(&root.join(name))?{return Err(INVALID)}
            }
            getrandom::getrandom(&mut key).map_err(|_|INVALID)?;
        }
        let mut token=[0;16];
        getrandom::getrandom(&mut token).map_err(|_|INVALID)?;
        let id=format!("{:032x}",u128::from_be_bytes(token));
        S::put(&id,&key)?;
        if S::get(&id)?!=key{return Err(INVALID)}
        let tmp=root.join(format!(".{id}.new"));
        let mut f=fs::OpenOptions::new().create_new(true).write(true).mode(0o600).open(&tmp).map_err(|_|INVALID)?;
        let result=f.write_all(id.as_bytes()).and_then(|_|f.sync_all()).and_then(|_|fs::hard_link(&tmp,&locator));
        let _=fs::remove_file(tmp);
        result.map_err(|_|INVALID)?;
        fs::File::open(root).and_then(|f|f.sync_all()).map_err(|_|INVALID)?;
        key
    };
    if legacy{
        if fs::read(&old).map_err(|_|INVALID)?!=key{return Err(INVALID)}
        fs::remove_file(old).map_err(|_|INVALID)?;
    }
    Ok(key)
}
pub fn key()->Result<Key>{
    static CACHE:Mutex<Option<Key>>=Mutex::new(None);
    let mut guard=CACHE.lock().map_err(|_|LOCKED)?;
    if let Some(k)=*guard{return Ok(k)}
    let k=unlock::<System>(&data_root())?;
    *guard=Some(k);
    Ok(k)
}
