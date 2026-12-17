use crate::{valid_id, Result};
use base64::{engine::general_purpose::STANDARD, Engine};
use serde_json::{json, Value};
use std::os::windows::ffi::OsStrExt;
use std::os::windows::fs::MetadataExt;
use std::path::Path;

#[repr(C)]
struct Blob {
    size: u32,
    data: *mut u8,
}

unsafe extern "C" {
    fn profile_cipher(encrypt: bool, bytes: *mut u8, size: u32, output: *mut Blob) -> bool;
}

#[link(name = "advapi32")]
unsafe extern "system" {
    fn EncryptFileW(path: *const u16) -> i32;
    fn LocalFree(pointer: *mut u8) -> *mut u8;
}

pub(crate) fn transform(encrypt: bool, mut bytes: Vec<u8>) -> Result<Vec<u8>> {
    let mut blob = Blob {size: 0, data: std::ptr::null_mut()};
    // Input stays alive through the synchronous call. Windows allocates the result.
    unsafe {
        if !profile_cipher(encrypt, bytes.as_mut_ptr(), bytes.len() as u32, &mut blob) {
            return Err("Не удалось открыть хранилище Windows. Проверь пользователя Windows.");
        }
        let output = std::slice::from_raw_parts(blob.data, blob.size as usize).to_vec();
        LocalFree(blob.data);
        Ok(output)
    }
}

fn profiles(bytes: &[u8]) -> Result<Value> {
    let invalid = "Некорректный список профилей.";
    let list: Value = serde_json::from_slice(bytes).map_err(|_| invalid)?;
    for item in list.as_array().ok_or(invalid)? {
        let id = item["id"].as_str().ok_or(invalid)?;
        if id != "current" && !valid_id(id) { return Err(invalid); }
        if item["name"].as_str().unwrap_or("").chars().count() > 100 { return Err(invalid); }
    }
    Ok(list)
}

pub fn vault(action: &str, body: Vec<u8>) -> Result<Value> {
    let invalid = "Некорректные данные хранилища.";
    match action {
        "seal" => {
            profiles(&body)?;
            let encrypted = transform(true,body.clone())?;
            if transform(false,encrypted.clone())? != body { return Err(invalid); }
            Ok(json!({"sealed": STANDARD.encode(encrypted)}))
        }
        "open" => {
            let bytes = STANDARD.decode(body).map_err(|_| invalid)?;
            Ok(json!({"profiles":profiles(&transform(false,bytes)?)?}))
        }
        _ => Err(invalid),
    }
}

pub fn protect(path: &Path) -> Result<()> {
    const ENCRYPTED: u32 = 0x4000;
    const REPARSE: u32 = 0x400;
    let error = "Не удалось включить EFS. Для дополнительных профилей нужен диск NTFS с поддержкой EFS.";
    let flags = || path.symlink_metadata().map(|m| m.file_attributes()).map_err(|_| error);
    let attrs = flags()?;
    if attrs & REPARSE != 0 { return Err(error); }
    if attrs & ENCRYPTED == 0 {
        let wide: Vec<u16> = path.as_os_str().encode_wide().chain([0]).collect();
        if unsafe { EncryptFileW(wide.as_ptr()) } == 0 || flags()? & ENCRYPTED == 0 {
            return Err(error);
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn protected_profile_round_trip() {
        let data = br#"[{"id":"current","name":"Orbit Test"}]"#.to_vec();
        let value = vault("seal",data.clone()).unwrap();
        let sealed = value["sealed"].as_str().unwrap();
        let mut bytes = STANDARD.decode(sealed).unwrap();
        assert!(!bytes.windows(10).any(|s| s == b"Orbit Test"));
        assert_eq!(vault("open",sealed.as_bytes().to_vec()).unwrap()["profiles"],profiles(&data).unwrap());
        bytes[30] ^= 1;
        assert!(vault("open",STANDARD.encode(bytes).into_bytes()).is_err());
    }
    #[test]
    #[ignore = "requires EFS on an NTFS volume"]
    fn encrypted_profile_directory() {
        let dir = std::env::temp_dir().join(format!("orbit-efs-{}",std::process::id()));
        std::fs::create_dir(&dir).unwrap();
        protect(&dir).unwrap();
        let file = dir.join("auth.json");
        let marker = br#"{"access_token":"synthetic-only-not-a-credential"}"#;
        std::fs::write(&file,marker).unwrap();
        // Windows transparently decrypts EFS for the owner.
        assert_eq!(std::fs::read(&file).unwrap(),marker);
        assert_ne!(file.metadata().unwrap().file_attributes() & 0x4000,0);
        std::fs::remove_file(file).unwrap();
        std::fs::remove_dir(dir).unwrap();
    }
}
