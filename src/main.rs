#![cfg_attr(windows,windows_subsystem = "windows")]
// build.ps1 links these sources as a separate object. Keep Cargo's
// dependency tracking aware of changes even when the object path is stable.
#[cfg(windows)]
const _: &[u8] = include_bytes!("window.cpp");
#[cfg(windows)]
const _: &[u8] = include_bytes!("tray.h");
#[cfg(unix)] mod portable;
#[cfg(unix)] mod unix;
#[cfg(unix)] use unix::{cli,vault,current_efs,local_root};
#[cfg(windows)]
mod cli;
mod update;
mod platform;
use platform::{Desktop,Platform};
#[cfg(unix)] mod keys;
use orbit_limits::{usage,forecast,codex_home};
mod monitor;

#[cfg(windows)]
mod vault;
use std::io::Read;
use serde_json::{Value, json};
use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::mpsc::{self, Receiver};
use std::time::{Duration, Instant};
use tiny_http::{Header, Request, Response, Server};


static HOST: LazyLock<String> = LazyLock::new(|| {
    let port=std::env::var("ORBIT_PORT").ok().and_then(|v| v.parse::<u16>().ok())
        .filter(|&p| p>=1024).unwrap_or(48263);
    format!("127.0.0.1:{port}")
});
static URL: LazyLock<String> = LazyLock::new(|| format!("http://{}", HOST.as_str()));
type Result<T> = std::result::Result<T, &'static str>;

struct Codex {
    child: Child,
    input: Option<ChildStdin>,
    output: Receiver<Value>,
    auth_stamp: Option<std::time::SystemTime>,
}

impl Drop for Codex {
    fn drop(&mut self) {
        drop(self.input.take());
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

fn valid_host(host:&str)->bool{
    !host.is_empty() && host.len()<=100 && host.as_bytes()[0].is_ascii_alphanumeric()
        && host.bytes().all(|c|c.is_ascii_alphanumeric() || b"._-".contains(&c))
}
fn ssh_alias(id:&str)->Option<&str>{
    id.strip_prefix("ssh-").filter(|h|valid_host(h)&&!h.bytes().any(|b|b.is_ascii_uppercase()))
}
fn monitor_id(id:&str)->bool{id=="current"||valid_id(id)||ssh_alias(id).is_some()}
fn remote_host() -> Result<Option<String>> {
    let Some(value) = std::env::var_os("ORBIT_SSH_HOST") else { return Ok(None) };
    let host = value.to_str().ok_or("Проверь имя хоста ORBIT_SSH_HOST.")?;
    if !valid_host(host) {
        return Err("Проверь имя хоста ORBIT_SSH_HOST.");
    }
    Ok(Some(host.to_owned()))
}

fn data_root() -> PathBuf {
    let base = local_root();
    match remote_host() {
        Ok(None) => base,
        Ok(Some(host)) => base.join(format!("ssh-{host}")),
        Err(_) => base.join("invalid-ssh"),
    }
}

#[cfg(windows)]
fn local_root() -> PathBuf {
    let exe = std::env::current_exe().expect("application path");
    let folder = exe.parent().unwrap();
    if folder.join("portable.ini").is_file() {
        return folder.join("Data");
    }
    PathBuf::from(std::env::var_os("LOCALAPPDATA").unwrap()).join("Orbit Limits")
}

impl Codex {
    fn start(profile: &str) -> Result<Self> {

        let target=match ssh_alias(profile){
            Some(alias)=>Some(alias.to_owned()),
            None if profile=="current"=>remote_host()?,
            None if valid_id(profile)=>None,
            _=>return Err("Invalid profile")
        };
        let mut command = if let Some(host) = target {
            let ssh_path=std::env::var_os("ORBIT_SSH_EXE").map(PathBuf::from).unwrap_or_else(Desktop::ssh);
            if !ssh_path.is_absolute() || !ssh_path.is_file() { return Err("Задай полный путь к SSH в ORBIT_SSH_EXE."); }
            let mut ssh = Command::new(ssh_path);
            ssh.args(["-T", "-oBatchMode=yes", "-oStrictHostKeyChecking=yes", "-oForwardAgent=no", "-oClearAllForwardings=yes", "-oConnectTimeout=8","-oServerAliveInterval=15","-oServerAliveCountMax=2","-oRequestTTY=no", &host, "codex"]);
            ssh
        } else { Command::new(Desktop::cli().ok_or("Codex CLI не найден. Установи Codex или задай ORBIT_CODEX_EXE.")?) };
        command.args(["app-server", "--listen", "stdio://"])
            .stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null());
        if profile != "current" && ssh_alias(profile).is_none() {
            let dir = data_root().join("profiles").join(profile);
            std::fs::create_dir_all(&dir).map_err(|_| "Не удалось создать папку профиля.")?;
            Desktop::protect(&dir)?;
            let auth = dir.join("auth.json");
            if auth.try_exists().map_err(|_| "Ошибка доступа к профилю.")? {
                Desktop::protect(&auth)?;
            }
            command.env("CODEX_HOME", dir);
            command.args(["-c", Desktop::CREDENTIAL_POLICY]);
        }
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            command.creation_flags(0x08000000);
        }
        let mut child = command.spawn().map_err(|e| match e.raw_os_error() {
            Some(2 | 3) => "Не найден файл запуска. Проверь ORBIT_CODEX_EXE или путь к SSH.",
            Some(5 | 740) => "Windows запретила запуск Codex или SSH.",
            Some(193 | 216) => "Версия Codex или SSH несовместима с этой Windows.",
            _ => "Не удалось запустить Codex или SSH.",
        })?;
        let input = child.stdin.take().expect("piped stdin");
        let stdout = child.stdout.take().expect("piped stdout");
        let (send, output) = mpsc::sync_channel(32);
        std::thread::spawn(move || {
            for line in BufReader::new(stdout).lines().map_while(std::result::Result::ok) {
                if let Ok(value) = serde_json::from_str(&line) {
                    if send.send(value).is_err() {
                        break;
                    }
                }
            }
        });
        let mut client = Self { child, input: Some(input), output, auth_stamp:auth_stamp(profile) };
        client.call(1, "initialize", json!({
            "clientInfo": {"name": "orbit_limits", "title": "Orbit Limits", "version": env!("CARGO_PKG_VERSION")}
        }))?;
        client.write(json!({"method": "initialized"}))?;
        Ok(client)
    }

    fn write(&mut self, value: Value) -> Result<()> {
        writeln!(self.input.as_mut().expect("open stdin"), "{value}").map_err(|_| "Codex завершил соединение.")
    }

    fn receive(&self, deadline: Instant) -> Result<Value> {
        self.output.recv_timeout(deadline.saturating_duration_since(Instant::now()))
            .map_err(|err| match err {
                mpsc::RecvTimeoutError::Timeout => "Codex долго не отвечает.",
                mpsc::RecvTimeoutError::Disconnected => "Codex завершил соединение.",
            })
    }

    fn call(&mut self, id: u64, method: &str, params: Value) -> Result<Value> {
        self.write(json!({"id": id, "method": method, "params": params}))?;
        let deadline = Instant::now() + Duration::from_secs(30);
        loop {
            let message = self.receive(deadline)?;
            if message["id"].as_u64() == Some(id) {
                return message.get("result").cloned().ok_or(match method {
                    "account/rateLimits/read" => "Codex не вернул лимиты. Проверь вход и соединение.",
                    "account/login/start" => "Codex не смог начать вход. Возможно, вход уже открыт.",
                    _ => "Codex отклонил запрос.",
                });
            }
        }
    }
}

#[cfg(windows)]
fn current_efs(enable:bool)->Result<Value>{
    use std::os::windows::fs::MetadataExt;
    let unavailable=||Ok(json!({"state":"missing"}));
    let Some(home)=codex_home() else{return unavailable()};
    if !home.is_absolute() || !matches!(remote_host(),Ok(None)) ||
       home.symlink_metadata().map_or(true,|m|m.file_attributes()&0x400!=0){return unavailable()}
    let file=home.join("auth.json");
    let Ok(meta)=file.symlink_metadata() else{return unavailable()};
    if !meta.is_file() || meta.file_attributes()&0x400!=0{return unavailable()}
    if meta.file_attributes()&0x4000!=0{return Ok(json!({"state":"encrypted"}))}
    if !enable{return Ok(json!({"state":"plain"}))}
    Desktop::protect(&file)?;
    current_efs(false)
}



fn auth_stamp(profile:&str)->Option<std::time::SystemTime>{
    if ssh_alias(profile).is_some() || (profile=="current"&&std::env::var_os("ORBIT_SSH_HOST").is_some()){return None}
    let home=if profile=="current"{codex_home()?}else{data_root().join("profiles").join(profile)};
    std::fs::metadata(home.join("auth.json")).ok()?.modified().ok()
}

fn profile_claims(profile:&str)->Option<Value>{
    use base64::Engine;
    let home=if profile=="current"{codex_home()?}else{data_root().join("profiles").join(profile)};
    let auth: Value = serde_json::from_slice(&std::fs::read(home.join("auth.json")).ok()?).ok()?;
    let payload = auth["tokens"]["id_token"].as_str()?.split('.').nth(1)?;
    let bytes = base64::engine::general_purpose::URL_SAFE_NO_PAD.decode(payload).ok()?;
    let claims: Value = serde_json::from_slice(&bytes).ok()?;
    Some(claims)
}

fn profile_details(profile:&str,email:&Value)->Option<Value>{
    let claims=profile_claims(profile)?;
    if !claims["email"].as_str()?.eq_ignore_ascii_case(email.as_str()?){return None}
    Some(json!({"name":claims["name"],"picture":claims["picture"],"subject":claims["sub"]}))
}

use std::sync::{Arc, LazyLock, Mutex};
type Session = Arc<Mutex<Option<Codex>>>;
static SESSIONS: LazyLock<Mutex<std::collections::HashMap<String,Session>>> =
    LazyLock::new(Default::default);

fn forget(profile: &str) {
    SESSIONS.lock().unwrap().remove(profile);
}

fn snapshot(profile: &str) -> Result<Value> { query(profile,false,false) }
fn query(profile:&str,profile_only:bool, renew:bool)->Result<Value>{

    match LOGINS.lock().unwrap().get(profile).copied() {
        Some(false) => return Ok(json!({"pending":true})),
        Some(true) => return Err("Вход не завершён. Попробуй снова."),
        None => {}
    }
    let session = SESSIONS.lock().unwrap().entry(profile.to_owned()).or_default().clone();
    let mut guard = session.lock().unwrap();
    if guard.as_ref().is_some_and(|c|c.auth_stamp!=auth_stamp(profile)){*guard=None}
    if guard.is_none() {
        *guard=Some(Codex::start(profile).map_err(|e|if ssh_alias(profile).is_some(){
            "SSH: проверь подключение, ключ хоста и доступность Codex на сервере."
        }else{e})?);
    }
    let result = read_limits(profile, guard.as_mut().unwrap(),profile_only,renew);
    if result.as_ref().map_or(true, |v| v.get("error").is_some()) {
        *guard = None;
    }
    result
}

fn read_limits(profile: &str, codex: &mut Codex, profile_only:bool, renew:bool) -> Result<Value> {
    let account = codex.call(2, "account/read", json!({"refreshToken": renew}))?;
    let response_user=account["userId"].as_str();
    let account = &account["account"];
    if account["type"] != "chatgpt" && account["email"].as_str().is_none() {
        return Err("Для чтения лимитов нужен вход в Codex через аккаунт ChatGPT.");
    }
    let details = if ssh_alias(profile).is_some() || (profile=="current"&&std::env::var_os("ORBIT_SSH_HOST").is_some()) { Value::Null } else { profile_details(profile, &account["email"]).unwrap_or(Value::Null) };
    let identity = json!({"email": account["email"], "plan": account["planType"],
        "name":account["name"].as_str().or(details["name"].as_str()),
        "picture":account["picture"].as_str().or(details["picture"].as_str()),
        "subject":details["subject"].as_str(),"apiUser":response_user});
    if profile_only{return Ok(json!({"identity":identity}))}
    match codex.call(3, "account/rateLimits/read", json!({})) {
        Ok(result) => {
            let categorized = &result["rateLimitsByLimitId"]["codex"];
            let limits = if categorized.is_object() { categorized } else { &result["rateLimits"] };
            let mut windows = serde_json::Map::new();
            for key in ["primary", "secondary"] {
                let window = &limits[key];
                let label = match window["windowDurationMins"].as_i64() {
                    Some(300) => "five",
                    Some(10080) => "week",
                    _ => continue,
                };
                if let Some(used) = window["usedPercent"].as_f64() {
                    windows.insert(label.into(), json!({
                        "remaining": 100.0 - used.clamp(0.0, 100.0),
                        "reset": window["resetsAt"].as_i64()
                    }));
                }
            }
            Ok(json!({"identity": identity, "windows": windows}))
        }
        Err(error) => Ok(json!({"identity": identity, "error": error})),
    }
}

static LOGINS: LazyLock<Mutex<std::collections::HashMap<String, bool>>> =
    LazyLock::new(Default::default);

static LOGIN_WORKERS: LazyLock<Mutex<std::collections::HashMap<String, std::thread::JoinHandle<()>>>> =
    LazyLock::new(Default::default);

fn stop_login(profile: &str) {
    LOGINS.lock().unwrap().remove(profile);
    let worker = LOGIN_WORKERS.lock().unwrap().remove(profile);
    if let Some(worker) = worker { let _ = worker.join(); }
}

fn begin_login(profile: &str) -> Result<Value> {
    let mut workers = LOGIN_WORKERS.lock().unwrap();
    if workers.values().any(|w| !w.is_finished()) {return Err("Заверши текущий вход перед добавлением аккаунта.");}
    monitor::wake(profile);
    forget(profile);
    let mut codex = Codex::start(profile)?;
    let start = codex.call(2, "account/login/start", json!({"type": "chatgpt"}))?;
    let url = start["authUrl"].as_str().filter(|url| url.starts_with("https://auth.openai.com/"))
        .ok_or("Codex не вернул ссылку входа OpenAI.")?.to_owned();
    let login_id = start["loginId"].clone();
    let profile = profile.to_owned();
    LOGINS.lock().unwrap().insert(profile.clone(), false);
    let key = profile.clone();
    let worker = std::thread::spawn(move || {
        let deadline = Instant::now() + Duration::from_secs(300);
        let mut success = false;
        while Instant::now() < deadline {
            if !LOGINS.lock().unwrap().contains_key(&profile) {
                let _ = codex.write(json!({"id":3,"method":"account/login/cancel","params":{"loginId":login_id}}));
                return;
            }
            let message = match codex.output.recv_timeout(Duration::from_millis(250)) {
                Ok(value) => value,
                Err(mpsc::RecvTimeoutError::Timeout) => continue,
                Err(_) => break,
            };
            if message["method"] == "account/login/completed" && message["params"]["loginId"] == login_id {
                success = message["params"]["success"] == true;
                break;
            }
        }
        let mut logins = LOGINS.lock().unwrap();
        if !logins.contains_key(&profile) { return; }
        if success {
            logins.remove(&profile);
            drop(logins);
            forget(&profile);
            monitor::wake(&profile);
        } else {
            logins.insert(profile, true);
        }
    });
    workers.retain(|_, handle| !handle.is_finished());
    workers.insert(key,worker);
    Ok(json!({"url": url}))
}

fn respond(req: Request, status: u16, kind: &str, body: String) {
    let mut response = Response::from_string(body).with_status_code(status);
    for (name, value) in [
        ("Content-Type", kind),
        ("Cache-Control", "no-store"),
        ("X-Content-Type-Options", "nosniff"),
        ("Referrer-Policy", "no-referrer"),
        ("Content-Security-Policy", "default-src 'none'; script-src 'self'; font-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://*.googleusercontent.com https://*.openai.com https://*.oaistatic.com https://*.oaiusercontent.com https://*.gravatar.com https://*.githubusercontent.com; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"),
    ] {
        response.add_header(Header::from_bytes(name, value).expect("static header"));
    }
    let _ = req.respond(response);
}

fn handle(mut req: Request, token: &str) {
    let header = |name: &'static str| req.headers().iter()
        .find(|header| header.field.equiv(name))
        .map(|header| header.value.as_str());
    if header("Host") != Some(HOST.as_str()) {
        respond(req, 403, "text/plain", String::new());
        return;
    }
    let path = req.url().split('?').next().unwrap_or("").to_owned();
    match (req.method().as_str(), path.as_str()) {
        ("GET", "/Manrope.ttf") => {
            let mut response = Response::from_data(include_bytes!("Manrope.ttf").as_slice());
            response.add_header(Header::from_bytes("Content-Type","font/ttf").unwrap());
            let _ = req.respond(response);
        }
        ("GET", "/logo.png") => {
            let mut response = Response::from_data(include_bytes!("logo.png").as_slice());
            response.add_header(Header::from_bytes("Content-Type","image/png").unwrap());
            let _ = req.respond(response);
        }
        ("GET", "/") => respond(req, 200, "text/html; charset=utf-8", include_str!("index.html").replace("ORBIT_VERSION",env!("CARGO_PKG_VERSION"))
            .replace("ORBIT_PLATFORM",if cfg!(target_os="macos"){"macOS"}else if cfg!(target_os="linux"){"Linux"}else{"Windows"})
            .replace("ORBIT_MODE",if std::env::var_os("ORBIT_SSH_HOST").is_some() {"ssh"} else {"local"})),
        ("GET", "/orbit.css") => respond(req, 200, "text/css; charset=utf-8", include_str!("orbit.css").into()),
        ("GET", "/orbit.js") => respond(req, 200, "text/javascript; charset=utf-8", include_str!("orbit.js").into()),
        ("POST", _) if header("Origin") == Some(URL.as_str()) && header("X-Orbit-Token") == Some(token) => {
            #[cfg(unix)]
            if !matches!(path.as_str(),"/api/health/local"|"/api/usage/local"|"/api/monitor/config"|"/api/monitor/wake"|"/api/monitor/states"|"/api/monitor/history"|"/api/monitor/annual"|"/api/read/current"|"/api/monitor/refresh"|"/api/vault/list"|"/api/vault/save"|"/api/vault/export"|"/api/vault/prefs"|"/api/vault/settings"|"/api/monitoring/current"|"/api/window/command"|"/api/updates/status"|"/api/updates/enable"|"/api/updates/disable"|"/api/updates/install"|"/api/updates/restart"|"/api/avatar/import"|"/api/window/mini"|"/api/window/open"|"/api/monitor/startup") && !matches!(path.split('/').collect::<Vec<_>>().as_slice(),["","api","login"|"logout"|"read",id] if valid_id(id) || ssh_alias(id).is_some()) {
                return respond(req,403,"application/json",json!({"error":"Unavailable on this platform"}).to_string())
            }
            let result = match path.split('/').collect::<Vec<_>>().as_slice() {
                #[cfg(unix)]
                ["","api","window",action]=>{
                    let mut b=Vec::new();
                    match req.as_reader().take(8193).read_to_end(&mut b){
                        Ok(n) if n<=64 && *action=="command"=>portable::command(&b),
                        Ok(n) if n<=8192 && *action=="mini"=>portable::mini(&b),
                        Ok(n) if n<=8192=>{portable::open(std::str::from_utf8(&b).unwrap_or(""));Ok(json!({}))},
                        _=>Err("Invalid action")
                    }
                }
                ["", "api", "health", "local"] => Ok(json!({"cli":Desktop::cli().is_some(),"remote":remote_host().ok().flatten().is_some()})),
                ["", "api", "efs", "status"] => current_efs(false),
                ["", "api", "efs", "enable"] => current_efs(true),
                ["", "api", "monitor", action] => {
                    let mut body=Vec::new();
                    match req.as_reader().take(65537).read_to_end(&mut body) {
                        Ok(n) if n<=65536 => monitor::api(action,&body),
                        _=>Err("Invalid monitor configuration")
                    }
                }
                ["", "api", "avatar", "import"] => Ok(PHOTO_IMPORT.lock().unwrap().take().or_else(pending_avatar).unwrap_or(json!({}))),
                ["", "api", "avatar", "saved"] => {
                    let _=std::fs::remove_file(data_root().join("avatar-pending.dpapi"));
                    Ok(json!({}))
                }
                #[cfg(unix)]
                ["","api","vault","export"]=>{
                    let mut b=Vec::new();
                    match req.as_reader().take(32000001).read_to_end(&mut b){
                        Ok(51..=32000000) if b.starts_with(b"ORBIT15")=>portable::export(&b),
                        _=>Err("Invalid archive")
                    }
                }
                ["", "api", "vault", action] => {
                    let mut body = Vec::new();
                    match req.as_reader().take(524289).read_to_end(&mut body) {
                        Ok(n) if n <= 524288 => Desktop::vault(action,body),
                        _ => Err("Ошибка записи профилей."),
                    }
                }
                ["", "api", "usage", "local"] => Ok(usage::usage()),
                ["", "api", "monitoring", "current"] => {
                    let matched=if remote_host().ok().flatten().is_some(){false}else{
                        profile_claims("current").and_then(|v|v["email"].as_str().map(monitor::contains_email)).unwrap_or(false)
                    };
                    Ok(json!({"matched":matched}))
                }
                ["", "api", "updates", action] => update::handle(action),
                ["", "api", "read", "current"] => monitor::cached("current"),
                ["", "api", "read", profile] if monitor_id(profile) => monitor::cached(profile),
                ["", "api", "login", profile] if valid_id(profile) => begin_login(profile),
                ["", "api", "logout", profile] if valid_id(profile) => {
                    stop_login(profile);
                    forget(profile);
                    if cfg!(windows) && !data_root().join("profiles").join(profile).join("auth.json").exists() {
                        Ok(json!({}))
                    } else { Codex::start(profile).and_then(|mut codex| codex.call(2, "account/logout", json!({}))) }
                }
                _ => Err("Неизвестный запрос."),
            };
            let body = result.map(|value| {
                if value.is_null() { json!({}) } else { value }
            }).unwrap_or_else(|error| json!({"error": error}));
            respond(req, 200, "application/json; charset=utf-8", body.to_string());
        }
        _ => respond(req, 404, "text/plain", String::new()),
    }
}

fn valid_id(id: &str) -> bool {
    id.len() == 36 && id.bytes().enumerate().all(|(index, byte)| {
        match index {
            8 | 13 | 18 | 23 => byte == b'-',
            _ => byte.is_ascii_digit() || (b'a'..=b'f').contains(&byte),
        }
    })
}

#[cfg(windows)]
unsafe extern "C" {
    fn restore_existing();
}

// An optional local avatar import is consumed once by the authenticated window.
static PHOTO_IMPORT: Mutex<Option<Value>> = Mutex::new(None);

fn pending_avatar()->Option<Value>{
    let file=data_root().join("avatar-pending.dpapi");
    if std::fs::metadata(&file).ok()?.len()>15_000_000{return None}
    let bytes=vault::transform(false,std::fs::read(file).ok()?).ok()?;
    let request:Value=serde_json::from_slice(&bytes).ok()?;
    let id=request["id"].as_str()?;
    if !valid_id(id) || profile_claims(id)?["name"]!=request["name"]{return None}
    Some(request)
}

fn import_photo() {
    let args: Vec<_> = std::env::args_os().collect();
    if !(4..=5).contains(&args.len()) || args[1] != "--profile-image" { return; }
    let Ok(bytes) = std::fs::read(&args[3]) else { return };
    if bytes.len() > 10_485_760 || !bytes.starts_with(b"\x89PNG\r\n\x1a\n") { return; }
    use base64::Engine;
    let image = base64::engine::general_purpose::STANDARD.encode(bytes);
    *PHOTO_IMPORT.lock().unwrap() = Some(json!({"name":args[2].to_string_lossy(),"image":image,"crop":args.get(4).map(|arg| arg.to_string_lossy())}));
}

#[cfg(windows)]
fn main() {
    update::startup_check();
    if let Some(pid)=std::env::args_os().nth(1).and_then(|a|a.to_str()?.strip_prefix("--restart-after=")?.parse::<u32>().ok()){
        unsafe extern "C"{fn wait_previous(pid:u32);}
        unsafe{wait_previous(pid)}
    }
    import_photo();
    std::thread::spawn(monitor::run);
    let mut random = [0; 32];
    getrandom::getrandom(&mut random).expect("secure random bytes");
    let token: String = random.iter().map(|byte| format!("{byte:02x}")).collect();
    let url=format!("{}/#{token}",URL.as_str());
    let Ok(server) = Server::http(HOST.as_str()) else {
        unsafe { restore_existing(); }
        return;
    };
    std::thread::spawn(move || serve(server,token));
    Desktop::show(&url);
}

fn serve(server: Server, token: String) {
    let (queue, tasks) = mpsc::sync_channel(16);
    let tasks = std::sync::Arc::new(std::sync::Mutex::new(tasks));
    for _ in 0..8 {
        let tasks = tasks.clone();
        let token = token.clone();
        std::thread::spawn(move || loop {
            let request = tasks.lock().expect("request queue").recv();
            let Ok(request) = request else { break };
            handle(request, &token);
        });
    }
    for request in server.incoming_requests() {
        if let Err(mpsc::TrySendError::Full(request)) = queue.try_send(request) {
            respond(request, 503, "application/json; charset=utf-8", json!({"error": "Orbit занят. Попробуй чуть позже."}).to_string());
        }
    }
}




#[cfg(windows)]
#[unsafe(no_mangle)]
pub unsafe extern "C" fn mini_bounds(mode:i32,values:*mut i32)->bool{
    let path=data_root().join("mini-bounds.json");
    if mode==2{return std::fs::remove_file(path).is_ok()}
    if values.is_null(){return false}
    let data=unsafe{std::slice::from_raw_parts_mut(values,5)};
    if mode==1{
        return std::fs::write(path,json!(data).to_string()).is_ok()
    }
    let Ok(bytes)=std::fs::read(path) else{return false};
    let Ok(saved)=serde_json::from_slice::<[i32;5]>(&bytes) else{return false};
    if !saved[0..2].iter().all(|v|(-500000..500000).contains(v))
       || !saved[2..4].iter().all(|v|(80..65536).contains(v)) || !(48..=960).contains(&saved[4]){return false}
    data.copy_from_slice(&saved);true
}

#[cfg(unix)]
fn main(){
    // Before spawning threads. On software-rendered desktops avoid extra WebKit layers.
    #[cfg(target_os="linux")]
    if std::env::var("LIBGL_ALWAYS_SOFTWARE").is_ok_and(|v|v=="1"||v.eq_ignore_ascii_case("true")) && std::env::var_os("WEBKIT_DISABLE_COMPOSITING_MODE").is_none(){
        unsafe{std::env::set_var("WEBKIT_DISABLE_COMPOSITING_MODE","1")};
    }
    update::startup_check();
    import_photo();
    portable::init();
    std::env::set_current_dir("/").expect("working directory");
    let server=Server::http(HOST.as_str()).expect("Orbit port unavailable");
    let mut random=[0u8;32];
    getrandom::getrandom(&mut random).expect("system random");
    let token:String=random.iter().map(|b|format!("{b:02x}")).collect();
    let url=format!("{}/#{token}",URL.as_str());
    std::thread::spawn(monitor::run);
    std::thread::spawn(move||serve(server,token));
    Desktop::show(&url);
}
