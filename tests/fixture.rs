use std::io::{self,BufRead};
fn main(){
    let args:Vec<_>=std::env::args().collect();
    let remote=std::env::var("ORBIT_FIXTURE_ALIAS").ok();
    if remote.is_some(){
        assert_eq!(std::env::var("SSH_ORIGINAL_COMMAND").unwrap(),"codex app-server --listen stdio://");
    }
    let host=remote.as_deref().or_else(||args.iter().position(|v|v=="codex").map(|i|args[i-1].as_str()));
    if let Some(h)=host{
        if remote.is_none(){assert!(args.iter().any(|a|a=="-oStrictHostKeyChecking=yes"));
        assert!(args.iter().any(|a|a=="-oForwardAgent=no"));}
        if h=="offline"{return}
        if h=="slow"{std::thread::sleep(std::time::Duration::from_secs(3))}
    }
    let secondary=std::env::var("CODEX_HOME").unwrap_or_default().ends_with("000000000001");
    let email=if secondary{"second@example.org"}else{"fixture@example.org"};
    let start=std::time::Instant::now();
    let mut reads=0;
    let mut renewed=false;
    for line in io::stdin().lock().lines().map_while(Result::ok){
        let s=line.replace(' ',"");
        if s.contains("\"method\":\"initialize\""){
            println!(r#"{{"id":1,"result":{{}}}}"#);
        }else if s.contains("\"method\":\"account/read\""){
            renewed |= s.contains(r#""refreshToken":true"#);
            let changed=renewed&&secondary&&start.elapsed().as_secs()>=11;
            let email=if changed{"changed@example.org"}else{email};
            let key=host.unwrap_or(if secondary{"second"}else{"primary"});
            let address=format!("{key}@example.org");
            let email=if host.is_some(){address.as_str()}else{email};
            let name=if changed{"New"}else{"Old"};
            println!(r#"{{"id":2,"result":{{"userId":"{key}","account":{{"type":"chatgpt","email":"{email}","planType":"plus","name":"{name}","picture":"https://example.invalid/{name}"}}}}}}"#);
        }else if s.contains("\"method\":\"account/rateLimits/read\""){
            reads+=1;
            let used=if secondary{if reads==1{60}else{65}}else{27};
            println!(r#"{{"id":3,"result":{{"rateLimits":{{"primary":{{"windowDurationMins":300,"usedPercent":{used},"resetsAt":2099999999}},"secondary":{{"windowDurationMins":10080,"usedPercent":48,"resetsAt":2099999999}}}}}}}}"#);
        }
    }
}
