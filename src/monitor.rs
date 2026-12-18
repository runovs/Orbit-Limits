use crate::{snapshot, valid_id, vault, Result};
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};
use std::sync::{LazyLock, Mutex};
use std::time::{Duration,Instant,SystemTime,UNIX_EPOCH};

unsafe extern "C" {
    fn tray_config(enabled:bool,en:bool);
    fn notify_limit(text:*const u16);
    fn startup(action:i32)->i32;
}

#[derive(Default)]
struct Monitor {
    settings:Value, history:Value, live:HashMap<String,Value>,
    active:Vec<String>, busy:HashSet<String>, due:HashMap<String,Instant>,
    failures:HashMap<String,u32>, dirty:bool, loaded:bool
}
static STATE:LazyLock<Mutex<Monitor>>=LazyLock::new(Default::default);
fn now()->u64 {SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_secs()}
#[cfg(not(test))]
fn path()->std::path::PathBuf {crate::data_root().join("usage.dpapi")}
#[cfg(test)]
fn path()->std::path::PathBuf {std::env::temp_dir().join(format!("orbit-monitor-{}.dpapi",std::process::id()))}
fn read_history()->Result<Value>{
    let file=path();
    if !file.try_exists().map_err(|_|"History unavailable")? {return Ok(json!({}))}
    let bytes=std::fs::read(file).map_err(|_|"History unavailable")?;
    let data:Value=serde_json::from_slice(&vault::transform(false,bytes)?).map_err(|_|"History unavailable")?;
    if !data.is_object(){return Err("History unavailable")}
    Ok(data)
}
fn save(m:&mut Monitor)->Result<()> {
    if !m.dirty {return Ok(())}
    let temp=path().with_extension("tmp");
    let bytes=vault::transform(true,m.history.to_string().into_bytes())?;
    std::fs::write(&temp,bytes).and_then(|_|std::fs::rename(temp,path())).map_err(|_|"History write failed")?;
    m.dirty=false;
    Ok(())
}
// Keep only hourly totals beyond the detailed graph's retention window.
fn add_hour(hours:&mut Value,a:&Value,b:&Value){
    let (Some(t),Some(u))=(a[0].as_u64(),b[0].as_u64()) else{return};
    if u<t || u-t>3600{return}
    let k=(u/3600).to_string();
    for i in 1usize..=2{
        let (Some(x),Some(y))=(a[i].as_f64(),b[i].as_f64()) else{continue};
        if y>x || (a[i+2].as_u64().is_some_and(|r|r>0&&r<=u)&&b[i+2].as_u64()>a[i+2].as_u64()){continue}
        let pair=&mut hours[&k];
        if !pair.is_array(){*pair=json!([null,null])}
        pair[i-1]=json!(pair[i-1].as_f64().unwrap_or(0.)+x-y);
    }
}
fn bootstrap_hours(profile:&mut Value){
    if !profile.is_object() || profile["hours"].is_object(){return}
    let mut hours=json!({});
    if let Some(rows)=profile["points"].as_array(){
        for pair in rows.windows(2){add_hour(&mut hours,&pair[0],&pair[1])}
    }
    profile["hours"]=hours;
}
pub fn api(action:&str,body:&[u8])->Result<Value>{
    if action=="startup"{
        let mode=match body {b"on"=>1,b"off"=>0,_=>-1};
        let result=unsafe{startup(mode)};
        return if result<0{Err("Windows startup unavailable")}else{Ok(json!({"enabled":result==1}))};
    }
    let mut m=STATE.lock().unwrap();
    match action {
        "config"=>{
            let opts:Value=serde_json::from_slice(body).map_err(|_|"Invalid preferences")?;
            let mut ids=Vec::new();
            for entry in opts["ids"].as_array().ok_or("Missing profiles")? {
                let id=entry.as_str().ok_or("Invalid ID")?;
                if id!="current" && !valid_id(id){return Err("Invalid ID")}
                if !ids.iter().any(|i|i==id){ids.push(id.to_owned())}
            }
            if !m.loaded {m.history=read_history()?;m.loaded=true}
            // Only keep histories of profiles still present in the protected list.
            if let Some(all)=m.history.as_object_mut(){
                let size=all.len();
                all.retain(|k,_|ids.contains(k));
                if size!=all.len(){m.dirty=true}
            }
            let removed:Vec<_>=m.active.iter().filter(|id|!ids.contains(id)).cloned().collect();
            for id in removed {
                m.live.remove(&id);m.due.remove(&id);m.failures.remove(&id);
                m.history.as_object_mut().unwrap().remove(&id);m.dirty=true;
                crate::forget(&id);
            }
            if m.settings["interval"]!=opts["interval"]{m.due.clear()}
            unsafe{tray_config(opts["tray"]==true,opts["en"]==true)};
            m.active=ids;m.settings=opts;
            save(&mut m)?;
            Ok(json!({}))
        },
        "states"=>Ok(json!({"states":m.live,"unsaved":m.dirty})),
        "annual"=>{
            let mut result=json!({});
            for id in m.active.clone(){
                bootstrap_hours(&mut m.history[&id]);
                result[&id]=m.history[&id]["hours"].clone();
            }
            Ok(json!({"profiles":result}))
        },
        "history"=>Ok(json!({"series":m.active.iter().map(|id|(id.clone(),m.history[id]["points"].clone())).collect::<serde_json::Map<String,Value>>()})),
        _=>Err("Unknown command")
    }
}
pub fn wake(id:&str) {
    let mut m=STATE.lock().unwrap();
    m.due.remove(id);m.live.remove(id);m.failures.remove(id);
}
pub fn cached(id:&str)->Result<Value>{
    let m=STATE.lock().unwrap();
    Ok(m.live.get(id).cloned().unwrap_or(json!({"pending":true})))
}
fn record(m:&mut Monitor,id:&str,mut data:Value,at:u64)->Value{
    let Some(email)=data["identity"]["email"].as_str().map(|v|v.trim().to_lowercase()).filter(|s|!s.is_empty()) else {
        return if data["identity"].is_object(){json!({"error":"Не удалось проверить аккаунт."})}else{data}
    };
    let other=m.active.iter().any(|k| k!=id && m.history[k]["email"]==email);
    let mismatch=m.history[id]["email"].as_str().is_some_and(|e|e!=email);
    if other || mismatch {
        let reason=if other{"Этот аккаунт уже подключён. Выбери другой аккаунт."}else{"Аккаунт изменился. Верни исходный вход или добавь новый профиль."};
        return json!({"conflict":true,"duplicate":other,"error":reason,"identity":{"email":m.history[id]["email"]}});
    }
    if m.history[id].is_null(){
        m.history[id]=json!({"email":email,"points":[]});m.dirty=true;
    }
    if data["error"].is_string(){return data}
    let opts=&m.settings;
    let threshold=opts["threshold"].as_f64().unwrap_or(20.).clamp(1.,99.);
    let en=opts["en"]==true;
    bootstrap_hours(&mut m.history[id]);
    let points=m.history[id]["points"].as_array_mut().unwrap();
    let w=&data["windows"];
    let mut sample=json!([at,w["five"]["remaining"],w["week"]["remaining"],w["five"]["reset"],w["week"]["reset"]]);
    let mut alerts=Vec::new();
    if let Some(prev)=points.last(){
        for i in 1usize..=2{
            let period=if i==1{if en{"5h"}else{"5 ч"}}else if en{"7d"}else{"7 д"};
            let (Some(a),Some(b))=(prev[i].as_f64(),sample[i].as_f64()) else {continue};
            if opts["low"]==true && a>=threshold && b<threshold {
                alerts.push(format!("{period} · {b:.0}%"));
            }
            if opts["reset"]==true && (b>a || prev[i+2].as_u64().is_some_and(|r| r<=at && sample[i+2].as_u64().is_some_and(|n|n>r))) {
                alerts.push(format!("{period} · {} {b:.0}%",if en{"reset"}else{"сброс"}));
            }
        }
        let same=(1..5).all(|i|prev[i]==sample[i]);
        if same && at.saturating_sub(prev[0].as_u64().unwrap_or(0))<1800 {sample=Value::Null}
    }
    if !alerts.is_empty(){
        let index=m.active.iter().position(|k|k==id).unwrap_or(0)+1;
        let who=opts["names"][id].as_str().filter(|n|!n.is_empty()&&!n.contains('@'))
            .map(|s|s.chars().take(40).collect::<String>()).unwrap_or_else(||format!("{} {index}",if en{"Profile"}else{"Профиль"}));
        let msg=format!("{who} — {}",alerts.join(" • "));
        let wide:Vec<_>=msg.encode_utf16().chain([0]).collect();
        unsafe{notify_limit(wide.as_ptr())}
    }
    let changed=!sample.is_null();
    if changed{
        if let Some(prev)=points.last(){
            let prev=prev.clone();
            let hours=&mut m.history[id]["hours"];
            add_hour(hours,&prev,&sample);
            if prev[0].as_u64().unwrap_or(0)/86400!=at/86400{
                hours.as_object_mut().unwrap().retain(|k,_|k.parse::<u64>().is_ok_and(|h|h>=at.saturating_sub(401*86400)/3600));
            }
        }
        let points=m.history[id]["points"].as_array_mut().unwrap();
        points.push(sample);
        points.retain(|p|at.saturating_sub(p[0].as_u64().unwrap_or(0))<=30*86400);
        if points.len()>12000 {points.drain(..points.len()-12000);}
        m.dirty=true;
    }
    let points=m.history[id]["points"].as_array().unwrap();
    for (col,key) in [(1,"five"),(2,"week")] {
        if data["windows"][key].is_object(){
            let estimate=if points.last().and_then(|p|p[0].as_u64())==Some(at) || m.live.get(id).is_none_or(|old|old["forecastBucket"].as_u64()!=Some(at/300)){
                crate::forecast::estimate(points,col,at)
            }else{m.live[id]["windows"][key]["eta"].as_u64()};
            data["windows"][key]["eta"]=json!(estimate);
        }
    }
    data["forecastBucket"]=json!(at/300);
    data["checked"]=json!(at*1000);
    data
}
pub fn run(){poll(snapshot)}
fn poll(fetch:fn(&str)->Result<Value>){
    loop {
        std::thread::sleep(Duration::from_millis(250));
        let mut m=STATE.lock().unwrap();
        for id in m.active.clone(){
            if m.busy.len()>=4 {break}
            if id=="current" && m.active.iter().any(|k|k!="current" && !m.live.contains_key(k) && !m.history[k].is_object()){continue}
            if m.busy.contains(&id)||m.due.get(&id).is_some_and(|d|*d>Instant::now()){continue}
            m.busy.insert(id.clone());
            std::thread::spawn(move||{
                let result=fetch(&id).unwrap_or_else(|e|json!({"error":e}));
                let mut m=STATE.lock().unwrap();
                m.busy.remove(&id);
                if !m.active.contains(&id){return}
                let state=record(&mut m,&id,result,now());
                if state["conflict"]==true {crate::forget(&id);}
                let mut secs=m.settings["interval"].as_u64().unwrap_or(10).clamp(1,60);
                if state["pending"]==true {secs=2}
                else if state["error"].is_string() {
                    let fail=m.failures.entry(id.clone()).or_default();
                    *fail=(*fail+1).min(5);
                    secs=secs.max((5<<*fail).min(120));
                }else{m.failures.remove(&id);}
                m.due.insert(id.clone(),Instant::now()+Duration::from_secs(secs));
                m.live.insert(id,state);
                let _=save(&mut m);
            });
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn sample(email:&str,remaining:u32)->Value{
        json!({"identity":{"email":email},"windows":{"five":{"remaining":remaining,"reset":20000}}})
    }
    #[test]
    fn background_poll_without_browser(){
        use std::sync::atomic::{AtomicU32,Ordering};
        static COUNT:AtomicU32=AtomicU32::new(0);
        fn fake(_: &str)->Result<Value>{
            Ok(sample("isolated@example.org",90-COUNT.fetch_add(1,Ordering::SeqCst)))
        }
        api("config",br#"{"ids":["current"],"interval":1}"#).unwrap();
        std::thread::spawn(||poll(fake));
        for _ in 0..50{
            std::thread::sleep(Duration::from_millis(100));
            if COUNT.load(Ordering::SeqCst)>=3{break}
        }
        let m=STATE.lock().unwrap();
        assert!(COUNT.load(Ordering::SeqCst)>=3);
        assert!(m.live["current"]["windows"]["five"]["remaining"].as_u64().unwrap()<=88);
        assert_eq!(read_history().unwrap(),m.history);
        assert!(!String::from_utf8_lossy(&std::fs::read(path()).unwrap()).contains("isolated@example.org"));
        drop(m);
        api("config",br#"{"ids":[]}"#).unwrap();
        std::fs::remove_file(path()).unwrap();
    }
    #[test]
    fn prevent_replacement_and_duplicates(){
        let mut m=Monitor{active:vec!["current".into(),"second".into()],history:json!({}),..Default::default()};
        record(&mut m,"current",sample("A@example.com",70),1);
        assert_eq!(record(&mut m,"second",sample("a@example.com",10),2)["duplicate"],true);
        assert!(m.history["second"].is_null());
        record(&mut m,"second",sample("b@example.com",20),3);
        assert_eq!(record(&mut m,"current",sample("b@example.com",55),4)["conflict"],true);
        assert_eq!(record(&mut m,"current",sample("c@example.com",55),5)["conflict"],true);
        assert_eq!(m.history["current"]["points"][0][1],70);
        assert_eq!(m.history["current"]["email"],"a@example.com");
        assert_eq!(record(&mut m,"current",sample("a@example.com",60),6)["windows"]["five"]["remaining"],60);
    }
    #[test]
    fn annual_backfill(){
        let mut p=json!({"points":[[1000,90,90,3000,90000],[2000,80,87,3000,90000],[3001,70,85,20000,90000],[8000,50,80,20000,90000]]});
        bootstrap_hours(&mut p);bootstrap_hours(&mut p);
        assert_eq!(p["hours"]["0"],json!([10.0,5.0]));
        assert!(p["hours"]["2"].is_null());
    }
    #[test]
    fn record_changes_and_heartbeat(){
        let mut m=Monitor{history:json!({}),..Default::default()};
        for (t,pct) in [(1,100),(2,100),(3,12),(1804,12),(1900,100)]{
            record(&mut m,"current",sample("test@example.com",pct),t);
        }
        assert_eq!(m.history["current"]["points"].as_array().unwrap().len(),4);
    }
}

pub fn contains_email(email:&str)->bool{
    let m=STATE.lock().unwrap();
    m.active.iter().any(|id|m.live.get(id).and_then(|v|v["identity"]["email"].as_str()).or_else(||m.history[id]["email"].as_str())
        .is_some_and(|e|e.eq_ignore_ascii_case(email)))
}

// Called by the native UI on its own timer, even when WebView is suspended.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn orbit_tray_rows(out:*mut u16, cap:usize)->i32{
    let Ok(m)=STATE.try_lock() else{return -1};
    let en=m.settings["en"]==true;
    let mut text=String::new();
    for (i,id) in m.active.iter().enumerate(){
        let state=m.live.get(id).unwrap_or(&Value::Null);
        let name=m.settings["names"][id].as_str().filter(|n|!n.is_empty())
            .or_else(||state["identity"]["name"].as_str())
            .filter(|n|!n.contains('@') && Some(*n)!=state["identity"]["email"].as_str().and_then(|s|s.split('@').next()));
        let fallback=format!("{} {}",if en{"Account"}else{"Профиль"},i+1);
        let name:String=name.unwrap_or(&fallback).chars().filter(|c|!c.is_control()).take(22).collect();
        let pct=|key:&str|{
            let w=&state["windows"][key];
            if state["error"].is_string() || w["reset"].as_u64().is_some_and(|t|t>0&&t<=now()){return "—".to_string()}
            w["remaining"].as_f64().map(|v|format!("{}%",v.floor())).unwrap_or_else(||"—".into())
        };
        text.push_str(&format!("{}   {} {}   {} {}\n",name,if en{"5h"}else{"5ч"},pct("five"),if en{"7d"}else{"7д"},pct("week")));
    }
    let mut n=0;
    for c in text.encode_utf16().take(cap.saturating_sub(1)){unsafe{out.add(n).write(c)};n+=1;}
    unsafe{out.add(n).write(0)};
    n as i32
}
