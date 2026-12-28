use crate::{snapshot, monitor_id, Result};
use crate::platform::{Platform,Desktop};
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};
use std::sync::{LazyLock, Mutex};
use std::time::{Duration,Instant,SystemTime,UNIX_EPOCH};

#[derive(Default)]
struct Monitor {
    settings:Value, history:Value, live:HashMap<String,Value>,
    cursor:usize, paused:HashSet<String>, active:Vec<String>, busy:HashSet<String>, due:HashMap<String,Instant>,
    profile_due:HashMap<String,Instant>, renew:HashSet<String>, manual:HashMap<String,Instant>, revision:u64,
    wake:Option<Instant>, failures:HashMap<String,u32>, dirty:bool, loaded:bool
}
static STATE:LazyLock<Mutex<Monitor>>=LazyLock::new(Default::default);
fn now()->u64 {SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_secs()}
#[cfg(all(windows,test))] use crate::platform::path;
fn read_history()->Result<Value>{Desktop::history()}
fn save(m:&mut Monitor)->Result<()>{
    if m.dirty {Desktop::save_history(&m.history)?;m.dirty=false;}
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
    if action=="startup"{return Desktop::startup(body)}
    let mut m=STATE.lock().unwrap();
    match action {
        "config"=>{
            let opts:Value=serde_json::from_slice(body).map_err(|_|"Invalid preferences")?;
            let mut ids=Vec::new();
            for entry in opts["ids"].as_array().ok_or("Missing profiles")? {
                let id=entry.as_str().ok_or("Invalid ID")?;
                if !monitor_id(id){return Err("Invalid ID")}
                if !ids.iter().any(|i|i==id){ids.push(id.to_owned())}
            }
            let paused:HashSet<_>=opts["paused"].as_array().into_iter().flatten().filter_map(Value::as_str)
                .filter(|id|crate::ssh_alias(id).is_some()&&ids.iter().any(|p|p==id)).map(str::to_owned).collect();
            for id in paused.symmetric_difference(&m.paused).cloned().collect::<Vec<_>>(){
                crate::forget(&id);
                m.live.remove(&id);m.due.remove(&id);m.profile_due.remove(&id);m.failures.remove(&id);m.renew.remove(&id);
            }
            m.paused=paused;
            if !m.loaded {m.history=read_history()?;m.loaded=true}
            // Only keep histories of profiles still present in the protected list.
            if let Some(all)=m.history.as_object_mut(){
                let size=all.len();
                all.retain(|k,_|ids.contains(k));
                if size!=all.len(){m.dirty=true}
            }
            let removed:Vec<_>=m.active.iter().filter(|id|!ids.contains(id)).cloned().collect();
            for id in removed {
                m.profile_due.remove(&id);m.manual.remove(&id);m.renew.remove(&id);m.live.remove(&id);m.due.remove(&id);m.failures.remove(&id);
                m.history.as_object_mut().unwrap().remove(&id);m.dirty=true;
                crate::forget(&id);
            }
            if m.settings["interval"]!=opts["interval"]{m.due.clear()}

            Desktop::tray(opts["tray"]==true,opts["en"]==true);
            m.active=ids;m.settings=opts;
            save(&mut m)?;
            Ok(json!({}))
        },
        "refresh"=>{
            let id=std::str::from_utf8(body).map_err(|_|"Invalid ID")?;
            if m.paused.contains(id)||!m.active.iter().any(|k|k==id){return Err("Unknown profile")}
            if !m.busy.contains(id) && m.manual.get(id).is_none_or(|t|t.elapsed()>=Duration::from_secs(3)){
                m.manual.insert(id.into(),Instant::now());
                m.renew.insert(id.into());
                m.due.remove(id);
            }else if !m.busy.contains(id) && m.due.contains_key(id){
                return Ok(json!({"cooldown":true}))
            }
            Ok(json!({"before":m.live.get(id).map(|v|&v["revision"])}))
        },
        "wake"=>{
            if m.wake.is_none_or(|t|t.elapsed()>=Duration::from_secs(10)){
                m.wake=Some(Instant::now());m.due.clear();m.failures.clear();
            }
            Ok(json!({}))
        }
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
    let subject=data["identity"].as_object_mut().and_then(|o|o.remove("subject"))
        .filter(|s|s.as_str().is_some_and(|v|!v.trim().is_empty()));
    let api_user=data["identity"].as_object_mut().and_then(|o|o.remove("apiUser"))
        .filter(|s|s.as_str().is_some_and(|v|!v.trim().is_empty()));
    let other=m.active.iter().any(|k| k!=id && (m.history[k]["email"]==email ||
        api_user.as_ref().is_some_and(|s|&m.history[k]["apiUser"]==s) ||
        subject.as_ref().is_some_and(|s|&m.history[k]["subject"]==s)));
    let api_match=m.history[id].get("apiUser").zip(api_user.as_ref()).map(|(a,b)|a==b);
    let subject_match=m.history[id].get("subject").zip(subject.as_ref()).map(|(a,b)|a==b);
    let mismatch=api_match==Some(false)||subject_match==Some(false)||
        (api_match.is_none()&&subject_match.is_none()&&m.history[id]["email"].as_str().is_some_and(|e|e!=email));
    if other || mismatch {
        let reason=if other{"Этот аккаунт уже подключён. Выбери другой аккаунт."}else{"Аккаунт изменился. Верни исходный вход или добавь новый профиль."};
        return json!({"conflict":true,"duplicate":other,"error":reason,"identity":{"email":m.history[id]["email"]}});
    }
    if m.history[id].is_null(){
        m.history[id]=json!({"email":email,"points":[]});m.dirty=true;
    }
    if m.history[id]["email"]!=email{m.history[id]["email"]=json!(email);m.dirty=true}
    if let Some(key)=api_user{
        if m.history[id]["apiUser"]!=key{m.history[id]["apiUser"]=key;m.dirty=true}
    }
    if let Some(key)=subject{
        if m.history[id]["subject"]!=key{m.history[id]["subject"]=key;m.dirty=true}
    }
    if data.get("windows").is_none(){return data}
    if data["error"].is_string(){return data}
    for key in ["five","week"] {
        let w=&mut data["windows"][key];
        if expired(w,at){
            // A full balance is authoritative even when no new window has begun.
            if w["remaining"].as_f64()==Some(100.){w["reset"]=Value::Null;}
            else{w["remaining"]=Value::Null;}
        }
    }
    let opts=&m.settings;
    let threshold=opts["threshold"].as_f64().unwrap_or(20.).clamp(1.,99.);
    let en=opts["en"]==true;
    bootstrap_hours(&mut m.history[id]);
    let points=m.history[id]["points"].as_array_mut().unwrap();
    // Idle Codex sessions may return now + window on every poll.
    // Reuse the first observed recovery, including old sliding history.
    for (col,key,span) in [(1,"five",18000u64),(2,"week",604800u64)] {
        let w=&mut data["windows"][key];
        if w["remaining"].as_f64()!=Some(100.) ||
            !w["reset"].as_u64().is_some_and(|r|r.abs_diff(at+span)<=5){continue}
        let mut start=at;
        let mut anchor=None;
        for row in points.iter().rev(){
            let Some(t)=row[0].as_u64() else{break};
            if row[col].as_f64()!=Some(100.){
                if row[col].as_f64().is_some_and(|v|v<100.) && start.saturating_sub(t)<=300{
                    anchor=Some(start+span);
                }
                break
            }
            let Some(r)=row[col+2].as_u64() else{break};
            if r.abs_diff(t+span)>5 {anchor=Some(r);break}
            start=t;
            if at.saturating_sub(start)>=span{break}
        }
        w["reset"]=json!(anchor.filter(|&r|r>at));
        w["estimated"]=json!(true);
    }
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
        Desktop::notify(msg);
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
        // The common case is a recent first entry. Avoid sweeping a whole month on every drop.
        if points.first().is_some_and(|p|at.saturating_sub(p[0].as_u64().unwrap_or(0))>30*86400){
            points.retain(|p|at.saturating_sub(p[0].as_u64().unwrap_or(0))<=30*86400);
        }
        if points.len()>12000 {points.drain(..points.len()-12000);}
        m.dirty=true;
    }
    let points=m.history[id]["points"].as_array().unwrap();
    for (col,key) in [(1,"five"),(2,"week")] {
        if data["windows"][key].is_object(){
            let recalculate=points.last().and_then(|p|p[0].as_u64())==Some(at) || m.live.get(id).is_none_or(|old|old["forecastBucket"].as_u64()!=Some(at/300));
            let origin=if recalculate{at}else{m.live[id]["windows"][key]["estimateAt"].as_u64().unwrap_or(at)};
            data["windows"][key]["estimateAt"]=json!(origin);
            let prediction=if recalculate{
                crate::forecast::assess(points,col,at)
            }else{let old=&m.live[id]["windows"][key];old["eta"].as_u64().map(|t|(t,old["quality"].as_u64().unwrap_or(1) as u8))};
            data["windows"][key]["eta"]=json!(prediction.map(|x|x.0));
            data["windows"][key]["quality"]=json!(prediction.map(|x|x.1));
            {
            let reset=data["windows"][key]["reset"].as_u64().unwrap_or(0);
            let warned=m.live.get(id).and_then(|v|v["windows"][key]["warned"].as_u64());
            let mut sent=warned==Some(reset);
            if opts["predict"]==true && !sent && prediction.is_some_and(|(t,q)|q>=2 && t>at && t<reset && t-at<=opts["lead"].as_u64().unwrap_or(20).clamp(5,60)*60){
                let mins=(prediction.unwrap().0-at).div_ceil(60);
                let period=if col==1{if en{"5h"}else{"5 ч"}}else if en{"7d"}else{"7 д"};
                let index=m.active.iter().position(|k|k==id).unwrap_or(0)+1;
                let msg=if en{format!("Profile {index} · {period} may run out in {mins} min")}else{format!("Профиль {index} · {period} может закончиться через {mins} мин")};
                Desktop::notify(msg);
                sent=true;
            }
            if sent{data["windows"][key]["warned"]=json!(reset)}
            }

        }
    }
    data["forecastBucket"]=json!(at/300);
    data["checked"]=json!(at*1000);
    data
}
pub fn run(){poll(snapshot)}
// A passed timestamp is not evidence that the server restored a quota.
fn expired(w:&Value,at:u64)->bool{
    w["reset"].as_u64().is_some_and(|r|r>0 && r<=at)
}
fn next_delay(w:&Value,at:u64,normal:u64)->u64{
    ["five","week"].iter().filter_map(|&k|w[k]["reset"].as_u64())
        .filter(|&r|r>at).map(|r|r-at+1).fold(normal,u64::min)
}
#[cfg(test)]
#[test]
fn reset_boundary(){
    let w=json!({"five":{"reset":101},"week":{"reset":150}});
    assert_eq!(next_delay(&w,100,60),2);
    assert!(expired(&w["five"],101));
    assert!(!expired(&w["week"],101));
    assert_eq!(next_delay(&w,101,60),50);
}
fn poll(fetch:fn(&str)->Result<Value>){
    let mut previous=SystemTime::now();
    let mut restarted=HashMap::<String,Instant>::new();
    loop {
        std::thread::sleep(Duration::from_millis(250));
        let mut m=STATE.lock().unwrap();
        let wall=SystemTime::now();
        if wall.duration_since(previous).map_or(true,|d|d>Duration::from_secs(5)){
            m.due.clear();m.profile_due.clear();m.failures.clear();
        }
        previous=wall;
        // Round-robin, with one slot reserved for local work when SSH is slow.
        let count=m.active.len();
        let start=m.cursor;
        for offset in 0..count{
            if m.busy.len()>=4 {break}
            let i=(start+offset)%count;
            let id=&m.active[i];
            if m.paused.contains(id)||m.busy.contains(id){continue}
            let tick=Instant::now();
            let profile_only=m.due.get(id).is_some_and(|d|*d>tick);
            if profile_only && (m.failures.contains_key(id)||m.profile_due.get(id).is_some_and(|d|*d>tick)){continue}
            let id=id.clone();
            if crate::ssh_alias(&id).is_some() && m.busy.iter().filter(|k|crate::ssh_alias(k).is_some()).count()>=3 && m.active.iter().any(|k|crate::ssh_alias(k).is_none()){continue}
            if id=="current" && m.active.iter().any(|k|k!="current" && !m.paused.contains(k) && crate::ssh_alias(k).is_none() && !m.live.contains_key(k) && !m.history[k].is_object()){continue}
            let deadline=m.profile_due.entry(id.clone()).or_insert(tick);
            if *deadline<=tick{
                while *deadline<=tick{*deadline+=Duration::from_secs(15)}
            }else if profile_only{continue}
            let renew=m.renew.remove(&id);
            // Give an idle app-server a fresh connection after a missed reset.
            // Limit restarts even if the provider keeps returning an old timestamp.
            let restart=!profile_only && restarted.get(&id).is_none_or(|t|t.elapsed().as_secs()>=900)
                && m.live.get(&id).is_some_and(|state|["five","week"].iter().any(|&k|expired(&state["windows"][k],now())));
            if restart{restarted.insert(id.clone(),tick);}
            m.cursor=(i+1)%count;
            m.busy.insert(id.clone());
            std::thread::spawn(move||{
                if restart{crate::forget(&id);}
                let result=(if profile_only||renew{crate::query(&id,profile_only,renew)}else{fetch(&id)}).unwrap_or_else(|e|json!({"error":e}));
                let mut m=STATE.lock().unwrap();
                m.busy.remove(&id);
                if m.paused.contains(&id)||!m.active.contains(&id){crate::forget(&id);return}
                let mut state=record(&mut m,&id,result,now());
                if profile_only && state["conflict"]!=true{
                    if state["identity"].is_object(){
                        if let Some(cached)=m.live.get_mut(&id){
                            cached["identity"]=state["identity"].take();
                        }
                        let _=save(&mut m);
                    }
                    return
                }
                m.revision+=1;
                state["revision"]=json!(m.revision);
                if state["conflict"]==true {crate::forget(&id);}
                let mut secs=m.settings["interval"].as_u64().unwrap_or(10).clamp(1,60);
                if state["pending"]==true {secs=2}
                else if state["error"].is_string() {
                    let fail=m.failures.entry(id.clone()).or_default();
                    *fail=(*fail+1).min(5);
                    secs=secs.max((5<<*fail).min(120));
                }else{
                    m.failures.remove(&id);
                    secs=next_delay(&state["windows"],now(),secs);
                }
                m.due.insert(id.clone(),Instant::now()+Duration::from_secs(secs));
                m.live.insert(id,state);
                let _=save(&mut m);
            });
        }
    }
}

#[cfg(all(windows,test))]
mod tests {
    use super::*;
    fn sample(email:&str,remaining:u32)->Value{
        json!({"identity":{"email":email},"windows":{"five":{"remaining":remaining,"reset":20000}}})
    }
    #[test]
    fn idle_week_does_not_slide(){
        let mut m=Monitor{history:json!({}),..Default::default()};
        let mut read=|t,n,r|{
            let mut d=sample("idle@example.org",100);
            d["windows"]["week"]=json!({"remaining":n,"reset":r});
            record(&mut m,"current",d,t)["windows"]["week"].clone()
        };
        read(100,53,500000);
        read(110,100,604910);
        let idle=read(110+43200,100,604910+43200);
        assert_eq!(idle["reset"],604910);
        assert_eq!(idle["estimated"],true);
        assert!(idle["eta"].is_null());
        assert_eq!(read(43320,98,648110)["reset"],648110);
    }
    #[test]
    fn expired_then_early_reset(){
        let mut m=Monitor{history:json!({}),..Default::default()};
        let email="idle@example.org";
        let stale=record(&mut m,"current",sample(email,5),20001);
        assert!(stale["windows"]["five"]["remaining"].is_null());
        let fresh=record(&mut m,"current",sample(email,100),20002);
        assert_eq!(fresh["windows"]["five"]["remaining"],100);
        assert!(fresh["windows"]["five"]["reset"].is_null());
        let mut next=sample(email,98);
        next["windows"]["five"]["reset"]=json!(38004);
        let resumed=record(&mut m,"current",next,20004);
        assert_eq!(resumed["windows"]["five"]["remaining"],98);
    }
    #[test]
    fn background_poll_without_browser(){
        use std::sync::atomic::{AtomicU32,Ordering};
        static COUNT:AtomicU32=AtomicU32::new(0);
        fn fake(_: &str)->Result<Value>{
            let mut live=sample("isolated@example.org",90-COUNT.fetch_add(1,Ordering::SeqCst));
            live["windows"]["five"]["reset"]=json!(now()+3600);
            Ok(live)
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
    fn refresh_unknown_rejected(){
        assert!(api("refresh",b"not-registered").is_err());
    }
    #[test]
    fn annual_backfill(){
        let mut p=json!({"points":[[1000,90,90,3000,90000],[2000,80,87,3000,90000],[3001,70,85,20000,90000],[8000,50,80,20000,90000]]});
        bootstrap_hours(&mut p);bootstrap_hours(&mut p);
        assert_eq!(p["hours"]["0"],json!([10.0,5.0]));
        assert!(p["hours"]["2"].is_null());
    }
    #[test]
    fn profile_change_requires_same_subject(){
        let mut m=Monitor::default();
        m.history=json!({});
        let item=|email:&str,key:&str|json!({"identity":{"email":email,"subject":key}});
        record(&mut m,"current",item("one@example.org","a"),1);
        assert!(record(&mut m,"current",item("two@example.org","a"),2)["conflict"].is_null());
        assert_eq!(m.history["current"]["email"],"two@example.org");
        assert_eq!(record(&mut m,"current",item("two@example.org","b"),3)["conflict"],true);
        assert_eq!(record(&mut m,"current",sample("three@example.org",5),4)["conflict"],true);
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
        #[cfg(windows)]
        text.push_str(&format!("{}\t{}\t{}\n",name,pct("five"),pct("week")));
        #[cfg(unix)]
        {
            let threshold=m.settings["threshold"].as_i64().unwrap_or(20).clamp(1,99);
            let gauge=|key:&str|{
                let raw=pct(key);
                let Some(v)=raw.trim_end_matches('%').parse::<i64>().ok() else{return raw};
                let bar=["▁","▂","▃","▄","▅","▆","▇","█"][(v.clamp(0,100)*7/100) as usize];
                let icon=if v<threshold{"⚠"}else{bar};
                format!("{icon} {raw}")
            };
            text.push_str(&format!("{}   {} {}   {} {}\n",name,if en{"5h"}else{"5 ч"},gauge("five"),if en{"7d"}else{"7 д"},gauge("week")));
        }
    }
    let mut n=0;
    for c in text.encode_utf16().take(cap.saturating_sub(1)){unsafe{out.add(n).write(c)};n+=1;}
    unsafe{out.add(n).write(0)};
    n as i32
}

#[cfg(windows)]
#[unsafe(no_mangle)]
pub extern "C" fn orbit_tray_threshold()->i32{
    STATE.try_lock().ok().and_then(|m|m.settings["threshold"].as_i64()).unwrap_or(20).clamp(1,99) as i32
}
