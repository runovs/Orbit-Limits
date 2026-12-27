use serde_json::{json,Value};
use std::collections::{BTreeMap,HashMap};
use std::io::{BufRead,BufReader,Seek,SeekFrom};
use std::path::{Path,PathBuf};
use std::sync::{LazyLock,Mutex};
use std::time::{Duration,Instant,SystemTime};

#[derive(Default)]
struct Log {
    offset:u64,
    total:u64,
    recent:Vec<(i64,u64)>,
    hourly:BTreeMap<String,u64>,
}
impl Log {
    fn event(&mut self, line:&[u8]){
        let Ok(v)=serde_json::from_slice::<Value>(line) else{return};
        if v["type"]!="event_msg" || v["payload"]["type"]!="token_count"{return}
        let Some(time)=v["timestamp"].as_str().and_then(|s|s.parse::<jiff::Timestamp>().ok()) else{return};
        let stamp=time.as_millisecond();
        let hour=time.to_string()[..13].to_owned();
        let info=&v["payload"]["info"];
        let Some(total)=info["total_token_usage"]["total_tokens"].as_u64() else{return};
        if total==self.total{return}
        let delta=if self.total==0 || total<self.total{
            info["last_token_usage"]["total_tokens"].as_u64().unwrap_or(total)
        }else{total-self.total};
        self.total=total;
        if delta>0{
            *self.hourly.entry(hour).or_default()+=delta;
            if stamp>=now_ms()-90_000_000{self.recent.push((stamp,delta))}
        }
    }
    fn scan(&mut self,path:&Path){
        let Ok(file)=std::fs::File::open(path) else{return};
        let Ok(meta)=file.metadata() else{return};
        if meta.len()<self.offset{*self=Log::default()}
        if meta.len()==self.offset{return}
        let mut reader=BufReader::with_capacity(128*1024,file);
        if reader.seek(SeekFrom::Start(self.offset)).is_err(){return}
        let mut buf=Vec::new();
        loop{
            buf.clear();
            let Ok(n)=reader.read_until(b'\n',&mut buf) else{break};
            if n==0 || buf.last()!=Some(&b'\n'){break}
            self.offset+=n as u64;
            if buf.len()<65536 && buf[..buf.len().min(250)].windows(13).any(|s|s==b"\"token_count\""){
                self.event(&buf);
            }
        }
    }
}
fn discover(dir:&Path,depth:u8,files:&mut Vec<PathBuf>){
    let Ok(entries)=std::fs::read_dir(dir) else{return};
    for entry in entries.flatten(){
        let Ok(ty)=entry.file_type() else{continue};
        let p=entry.path();
        if ty.is_dir() && depth<4 {discover(&p,depth+1,files)}
        else if ty.is_file() && p.extension().is_some_and(|x|x=="jsonl") && entry.metadata().ok().and_then(|m|m.modified().ok())
            .is_some_and(|t|SystemTime::now().duration_since(t).unwrap_or_default()<Duration::from_secs(401*86400)){files.push(p)}
    }
}
fn now_ms()->i64{SystemTime::now().duration_since(SystemTime::UNIX_EPOCH).unwrap_or_default().as_millis() as i64}
#[derive(Default)]
struct Index{logs:HashMap<PathBuf,Log>,at:Option<Instant>,summary:Value}
static INDEX:LazyLock<Mutex<Index>>=LazyLock::new(Default::default);
pub fn usage()->Value{
    let mut index=INDEX.lock().unwrap();
    if index.at.is_some_and(|t|t.elapsed()<Duration::from_secs(45)){return index.summary.clone()}
    let Some(home)=crate::codex_home() else{return json!({"hours":[]})};
    let mut files=Vec::new();
    for dir in ["sessions","archived_sessions"]{discover(&home.join(dir),0,&mut files)}
    files.sort();
    // Prefer the most complete copy during a move between sessions and archives.
    files.sort_by_cached_key(|p|std::cmp::Reverse(p.metadata().map(|m|m.len()).unwrap_or(0)));
    let mut known=std::collections::HashSet::new();
    let mut hours=BTreeMap::new();
    let mut recent=Vec::new();
    let cutoff=now_ms()-90_000_000;
    for path in files{
        if !known.insert(path.file_name().unwrap().to_owned()){continue}
        let key=home.join(path.file_name().unwrap());
        let log=index.logs.entry(key).or_default();
        log.scan(&path);
    }
    // A transient read_dir failure must not erase already observed usage.
    let first_hour=jiff::Timestamp::from_millisecond(now_ms()-401*86400000).unwrap().to_string()[..13].to_owned();
    index.logs.retain(|p,l|p.parent()==Some(home.as_path()) && (known.contains(p.file_name().unwrap()) || l.hourly.keys().next_back().is_some_and(|h|h>=&first_hour)));
    for log in index.logs.values_mut(){
        log.recent.retain(|(ms,_)|*ms>=cutoff);
        recent.extend_from_slice(&log.recent);
        for (k,v) in &log.hourly{*hours.entry(k.clone()).or_insert(0u64)+=v}
    }
    index.at=Some(Instant::now());
    index.summary=json!({"hours":hours,"recent":recent,"asOf":now_ms()});
    index.summary.clone()
}
#[cfg(test)]
mod tests{
    #[test]
    fn recent_deltas_and_utc_hour(){
        let mut log=super::Log::default();
        for n in [10,10,16]{
            let v=serde_json::json!({"timestamp":jiff::Timestamp::from_millisecond(super::now_ms()).unwrap().to_string(),"type":"event_msg","payload":{"type":"token_count","info":{"total_token_usage":{"total_tokens":n}}}});
            log.event(v.to_string().as_bytes());
        }
        assert_eq!(log.recent.iter().map(|(_,n)|n).sum::<u64>(),16);
        let sample=serde_json::json!({"timestamp":"2020-02-01T01:03:00+03:00","type":"event_msg","payload":{"type":"token_count","info":{"total_token_usage":{"total_tokens":17}}}});
        log.event(sample.to_string().as_bytes());
        assert_eq!(log.hourly["2020-01-31T22"],1);
    }
    #[test]
    fn ledger(){
        let mut log=super::Log::default();
        for n in [10,10,16,16,3]{
            let v=serde_json::json!({"timestamp":"2026-12-17T10:01:00Z","type":"event_msg","payload":{"type":"token_count","info":{"total_token_usage":{"total_tokens":n}}}});
            log.event(v.to_string().as_bytes());
        }
        assert_eq!(log.hourly.values().sum::<u64>(),19);
    }
    #[test]
    #[ignore="requires local Codex sessions"]
    fn local_totals(){
        let v=super::usage();
        assert!(!v["hours"].as_object().unwrap().is_empty());
        assert_eq!(v,super::usage());
    }
}

