use ed25519_compact::{PublicKey, Signature};
use semver::Version;
use std::os::windows::process::CommandExt;
use std::process::Command;
use std::sync::Mutex;
use std::time::{Duration, Instant};

static AVAILABLE: Mutex<Option<String>> = Mutex::new(None);
static LAST_CHECK: Mutex<Option<(Instant, String)>> = Mutex::new(None);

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

fn update() -> Result<String, &'static str> {
    let repo = option_env!("ORBIT_REPOSITORY").unwrap_or("runovs/Orbit-Limits");
    let latest = format!("https://github.com/{repo}/releases/latest/download/version.txt");
    let bytes = download(&latest, 128)?;
    let version = std::str::from_utf8(&bytes).ok().and_then(|v| Version::parse(v.trim()).ok())
        .ok_or("Некорректная версия релиза.")?;
    if matches!(version.to_string().as_str(), "1.4.1" | "1.4.2") || version <= Version::parse(env!("CARGO_PKG_VERSION")).unwrap() {
        return Ok("Установлена последняя версия.".into());
    }
    *AVAILABLE.lock().unwrap() = Some(format!("Доступна версия {version}"));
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
    Ok(format!("Версия {version} установлена. Перезапусти Orbit."))
}

pub fn progress() -> Option<String> {
    AVAILABLE.lock().unwrap().clone()
}

pub fn check() -> String {
    let Ok(mut last) = LAST_CHECK.try_lock() else {
        return AVAILABLE.lock().unwrap().clone().unwrap_or_else(|| "Проверяю GitHub Releases…".into());
    };
    if let Some((at,status)) = &*last {
        if status.starts_with("Версия ") || at.elapsed() < Duration::from_secs(300) { return status.clone(); }
    }
    let result = update();
    let success = result.is_ok();
    let status = result.unwrap_or_else(|error| {
        if let Some(version) = AVAILABLE.lock().unwrap().as_ref() {
            return format!("{version} · {error}");
        }
        error.to_owned()
    });
    *AVAILABLE.lock().unwrap() = None;
    *last = success.then(|| (Instant::now(),status.clone()));
    status
}

