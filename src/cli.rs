use std::ffi::{OsStr, OsString};
use std::os::windows::ffi::{OsStrExt, OsStringExt};
use std::path::PathBuf;
use std::ptr::null_mut;

#[link(name = "kernel32")]
unsafe extern "system" {
    fn GetPackagesByPackageFamily(family:*const u16,count:*mut u32,names:*mut *mut u16,
                                  length:*mut u32,buffer:*mut u16)->i32;
    fn GetPackagePathByFullName(name:*const u16,length:*mut u32,buffer:*mut u16)->i32;
}

// Resolve the current user's Store registration on each new session.
// Package upgrades change the installation directory.
pub fn store_cli() -> Option<PathBuf> {
    let family: Vec<u16> = OsStr::new("OpenAI.Codex_2p2nqsd0c76g0").encode_wide().chain([0]).collect();
    let (mut count,mut length)=(0,0);
    // Windows fills names with pointers into buffer, which stays alive through both queries.
    unsafe {
        if GetPackagesByPackageFamily(family.as_ptr(),&mut count,null_mut(),&mut length,null_mut())!=122
            || count==0 || count>128 || length>65536 { return None }
        let mut names=vec![null_mut();count as usize];
        let mut buffer=vec![0u16;length as usize];
        if GetPackagesByPackageFamily(family.as_ptr(),&mut count,names.as_mut_ptr(),&mut length,buffer.as_mut_ptr())!=0 {return None}
        for name in names.into_iter().take(count as usize) {
            let mut size=0;
            if name.is_null() || GetPackagePathByFullName(name,&mut size,null_mut())!=122 || size<2 || size>32768 {continue}
            let mut path=vec![0u16;size as usize];
            if GetPackagePathByFullName(name,&mut size,path.as_mut_ptr())!=0 {continue}
            let end=path.iter().position(|v|*v==0)?;
            let exe=PathBuf::from(OsString::from_wide(&path[..end])).join("app/resources/codex.exe");
            if exe.is_absolute() && exe.is_file(){return Some(exe)}
        }
    }
    None
}

pub fn resolve() -> Option<PathBuf> {
    if let Some(path)=std::env::var_os("ORBIT_CODEX_EXE").filter(|p|!p.is_empty()) {
        return Some(PathBuf::from(path))
    }
    if let Some(exe)=store_cli(){return Some(exe)}
    let paths=std::env::var_os("PATH")?;
    std::env::split_paths(&paths).filter(|dir|dir.is_absolute())
        .map(|dir|dir.join("codex.exe")).find(|file|file.is_file())
}

#[cfg(test)]
mod tests {
    #[test]
    #[ignore="requires Codex from Microsoft Store"]
    fn store_without_path(){
        let path=super::store_cli().expect("registered Codex CLI");
        assert_eq!(super::resolve(),Some(path.clone()));
        let result=std::process::Command::new(path).arg("--version").output().unwrap();
        assert!(result.status.success());
        assert!(String::from_utf8_lossy(&result.stdout).contains("codex-cli"));
    }
}
