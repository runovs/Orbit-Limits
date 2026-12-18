use serde_json::Value;

// Integrate over observed time, not sample counts (samples are change-driven).
pub fn estimate(rows:&[Value], col:usize, now:u64)->Option<u64>{
    let last=rows.last()?;
    let left=last[col].as_f64()?;
    let reset=last[col+2].as_u64()?;
    if left<=0. || reset<=now || last[0].as_u64()?+1800<now{return None}
    let half=if col==1{1800.0}else{21600.0};
    let mut slow=0.;
    let mut fast=0.;
    let mut weight=0.;
    let mut exposure=0.;
    let mut drops=0;
    let mut newest=None;
    let mut end=now;
    let mut prev=left;
    for row in rows.iter().rev(){
        let (Some(t),Some(p))=(row[0].as_u64(),row[col].as_f64()) else{break};
        if t>end || now-t>30*86400 {break}
        let gap=end-t;
        // Don't distribute missing usage over offline time or across resets.
        if gap>0 && gap<=3600 && p>=prev && !row[col+2].as_u64().is_some_and(|r|r>0&&r<=end) {
            let age=(now-end) as f64+gap as f64/2.;
            let w=(-age/half).exp2();
            let prior=(-age/(if col==1{86400.}else{604800.})).exp2();
            let used=p-prev;
            fast+=w*used;weight+=w*gap as f64;
            slow+=prior*used;exposure+=prior*gap as f64;
            if used>0. {
                newest.get_or_insert(end);
                drops+=1;
            }
        }
        end=t;prev=p;
    }
    if drops<2 || weight<300. || now-newest?>if col==1{3600}else{86400}{return None}
    let rate=0.8*fast/weight+0.2*slow/exposure;
    if rate<=0. || !rate.is_finite(){return None}
    Some(now.saturating_add((left/rate).ceil() as u64))
}
#[cfg(test)]
mod tests{
    use super::*;
    use serde_json::json;
    #[test]fn steady(){
        let a=[json!([1000,90,90,9000,90000]),json!([1600,80,89,9000,90000]),json!([2200,70,88,9000,90000])];
        assert!(estimate(&a,1,2200).unwrap().abs_diff(6400)<=1);
        assert!(estimate(&a,2,2200).unwrap().abs_diff(55000)<=1);
        assert!(estimate(&a,1,6000).is_none());
        assert!(estimate(&a[..2],1,1600).is_none());
    }
    #[test]fn discontinuities(){
        let a=[json!([1000,80,90,1200,90000]),json!([1600,70,89,9000,90000]),json!([2200,60,88,9000,90000])];
        assert!(estimate(&a,1,2200).is_none());
        let b=[json!([1000,90]),json!([6000,80]),json!([6600,70,88,9000,90000])];
        assert!(estimate(&b,1,6600).is_none());
    }
}
