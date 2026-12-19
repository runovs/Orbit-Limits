"""Instrument a disposable checkout, never a distribution build."""
from pathlib import Path
p=Path('src/main.rs')
s=p.read_text('utf8')
mark='            #[cfg(unix)]\n            if !matches!(path.as_str()'
assert s.count(mark)==1
p.write_text(s.replace(mark, """            if let Some(step)=path.strip_prefix("/api/probe/"){
                eprintln!("Probe: {step}");
            }
            if path=="/api/probe/rendered" {
                let proof=std::env::var_os("ORBIT_CI_PROOF").unwrap();
                std::fs::write(proof,b"rendered").unwrap();
                return respond(req,200,"application/json","{}".to_owned())
            }
"""+mark),'utf8')
import sys
if sys.platform=="darwin":
    # Keep macOS securityd on its real home while sandboxing Orbit data.
    f=Path("src/portable.rs")
    f.write_text(f.read_text().replace('var_os("HOME")','var_os("ORBIT_FIXTURE_HOME")'))
    f=Path("src/keys.rs")
    f.write_text(f.read_text().replace("fn SecKeychainAddGenericPassword(", "fn SecKeychainSetUserInteractionAllowed(allow:u8)->i32; fn SecKeychainAddGenericPassword(")
        .replace("let rc=unsafe{SecKeychainAdd", 'eprintln!("Probe: keychain-write"); let rc=unsafe{SecKeychainSetUserInteractionAllowed(0);SecKeychainAdd')
        .replace("if rc==0", 'eprintln!("Probe: keychain-write-status {rc}");if rc==0')
        .replace("if SecKeychainFindGenericPassword(", 'SecKeychainSetUserInteractionAllowed(0); eprintln!("Probe: keychain-read"); if SecKeychainFindGenericPassword('))
if sys.platform != "win32" and Path("dist").is_dir():
    ext="dmg" if sys.platform=="darwin" else "tar.gz"
    pkg=next(Path("dist").glob("Orbit-Limits-*."+ext)).resolve()
    check="""
    {
        let root=std::env::temp_dir().join(format!("test-upgrade-{}",std::process::id()));
        let target=root.join(if cfg!(target_os="macos"){"Orbit Limits.app/Contents/MacOS/orbit-limits"}else{"bin/orbit-limits"});
        std::fs::create_dir(&root).unwrap();
        std::fs::create_dir_all(target.parent().unwrap()).unwrap();
        std::fs::write(&target,b"previous").unwrap();
        let package=std::fs::read(r#"PKGPATH"#).unwrap();
        update::install_verified(&target,"fixture.PKGEXT","PKGEXT",&package).unwrap();
        assert_eq!(std::fs::read(&target).unwrap(),std::fs::read(r#"EXPECTED"#).unwrap());
        std::fs::remove_dir_all(root).unwrap();
        eprintln!("Probe: upgrade-copy");
    }
    """.replace("PKGPATH",str(pkg)).replace("PKGEXT",ext).replace("EXPECTED",str(Path("target/release/orbit-limits").resolve()))
    if ext=="dmg":
        check=check+"""
        portable::mini(b"mini:1,0,000").unwrap();
        assert_eq!(portable::orbit_state(),512);
        portable::mini(b"mini:1,1,100").unwrap();
        assert_eq!(portable::orbit_state(),512+256+100);
        portable::mini(b"mini:0,1,000").unwrap();
        assert_eq!(portable::orbit_state(),0);
        """
        check=check.replace('assert_eq!(std::fs::read(&target).unwrap(),std::fs::read(r#"'+str(Path("target/release/orbit-limits").resolve())+'"#).unwrap());','assert!(target.metadata().unwrap().len()>100000);')
    p.write_text(p.read_text("utf8").replace("    portable::init();",check+"    portable::init();\n    keys::key().expect(\"unlock isolated test store\");\n    eprintln!(\"Probe: keychain-open\");"),"utf8")
    up=Path("src/update.rs")
    up.write_text(up.read_text("utf8").replace("fn install_verified(","pub(crate) fn install_verified("),"utf8")
p=Path('src/orbit.js')
p.write_text("localStorage.setItem('orbit.updates','off');\\n".replace('\\n','\n')+p.read_text('utf8')+"""
;(async()=>{
  for(let n=0;n<200&&!ready;n++)await new Promise(r=>setTimeout(r,100));
  await api('probe','ready');
  if(unix15 && profiles.some(p=>p.name==='Test Second')){
    if(profiles.length!==2 || profiles[0].name!=='Test')throw Error('Restored names');
    for(let i=0;i<80;i++){
      await refreshAll();
      if(profiles.every((p,j)=>snapshots.get(p.id)?.identity?.email===(j?'second@example.org':'fixture@example.org'))&&document.querySelectorAll('#cards article').length===2){
        await api('probe','rendered');return;
      }
      await new Promise(r=>setTimeout(r,200));
    }
    throw Error('Restored identities');
  }
  if(!unix15)await addCurrent();
  for(let n=0;n<200;n++){
    await refreshAll();
    const card=document.querySelector('#cards article');
    if(card?.textContent.includes('73%')&&card.textContent.includes('52%')&&card.offsetWidth>50){
      if(!unix15){
        const zoom=document.querySelector('#frame15 [data-command=zoom]');
        const size=()=>Array.from(document.querySelectorAll('#frame15 button')).every(b=>b.offsetWidth===46&&b.offsetHeight===30);
        if(!zoom||!size())throw Error('Missing window controls');
        for(const target of [true,false]){
          zoom.click();
          for(let i=0;i<80&&$('frame15').classList.contains('zoomed')!==target;i++)await new Promise(r=>setTimeout(r,100));
          if(!size()||$('frame15').classList.contains('zoomed')!==target)throw Error('Window control failed');
        }
      }
      if(unix15){
        if($('frame15').hidden||$('frame15').querySelectorAll('button').length!==3)throw Error('Missing header');
        await api('probe','quotas');
        const restartCheck=await api('updates','restart');
        if(restartCheck.error!=='Update not ready')throw Error('Restart route');
        if((await api('avatar','import')).error)throw Error('Avatar route');
        await api('probe','unix-routes');
        for(const [cmd,want] of [['on',true],['get',true],['off',false]]){
          if((await api('monitor','startup',cmd)).enabled!==want)throw Error('Startup');
        }
        await api('probe','startup');
        const pass='fixture-password';
        const blob=await archive15(pass,{format:1});
        const out=await api('vault','export',blob);
        if(!out.name||(await archive15(pass,new Uint8Array(await blob.arrayBuffer()),true)).format!==1)throw Error('Export');
        await api('probe','export');
        const copy=profiles.map(p=>({...p,name:'Test'}));
        await seal(copy);
        if(!(await api('vault','list')).stored||(await api('vault','list')).profiles[0].name!=='Test')throw Error('Storage');
        await api('probe','storage');
        const canvas=document.createElement('canvas');
        const blobImage=await new Promise(r=>canvas.toBlob(r));
        const photo=await photoData(blobImage);
        if(!/^data:image\/(png|webp);base64,/.test(photo))throw Error('Unsupported picture format');
        const pic=new Image();pic.src=photo;await pic.decode();
        if(pic.naturalWidth!==144)throw Error('Avatar scale');
        await api('probe','avatar-decoded');
        if($('plus').open)$('plus').close();
        const width=innerWidth;toggleMini();
        for(let i=0;i<60&&innerWidth===width;i++)await new Promise(r=>setTimeout(r,100));
        if(innerWidth>=width)throw Error('Mini '+width+' to '+innerWidth+' / '+screen.width);
        await api('probe','mini');
        toggleMini();
      }
      if($('plus').open)$('plus').close();
      const layoutIssues=await ("""+Path("tests/layout.js").read_text()+""")();
      if(layoutIssues.length)throw Error('Settings '+layoutIssues.join(','));
      await api('probe','settings-layout');
      const hosts=['ssh-slow','ssh-alpha','ssh-beta','ssh-offline','ssh-delta'];
      const configSSH=async paused=>api('monitor','config',JSON.stringify({ids:['current',...hosts],paused,interval:1,tray:false}));
      if((await configSSH([])).error)throw Error('SSH configure');
      let multi;
      for(let j=0;j<90;j++){
        await new Promise(r=>setTimeout(r,150));
        multi=(await api('monitor','states')).states;
        if(hosts.every(h=>multi[h]))break;
      }
      if(!multi['ssh-offline']?.error||multi.current?.windows?.five.remaining!==73)throw Error('SSH isolation');
      for(const h of hosts.filter(h=>h!=='ssh-offline')){
        if(multi[h]?.identity?.email!==h.slice(4)+'@example.org')throw Error('SSH route '+h);
      }
      await configSSH(['ssh-slow']);
      if((await api('monitor','states')).states['ssh-slow'])throw Error('Pause');
      if(!(await api('login','ssh-alpha')).error||!(await api('logout','ssh-beta')).error)throw Error('Remote login allowed');
      await api('probe','multi-ssh-ok');
      const id='00000000-0000-4000-8000-000000000001',dup='00000000-0000-4000-8000-000000000002';
      const opts={ids:['current',id,dup],names:{},interval:2,en:true,tray:false};
      const configured=await api('monitor','config',JSON.stringify(opts));
      if(configured.error)throw Error('Configure');
      const read=async()=> (await api('monitor','states')).states;
      let first;
      for(let i=0;i<80;i++){
        first=await read();
        if(first[id]&&first[dup]&&!first[id].pending)break;
        await new Promise(r=>setTimeout(r,200));
      }
      if(first[id]?.error)throw Error('Second '+first[id].error);
      if(!first[dup]?.duplicate||first.current?.conflict||first.current?.identity?.email!=='fixture@example.org')throw Error('Duplicate not isolated');
      if(first[id]?.identity?.email!=='second@example.org')throw Error('Identity');
      await api('probe','two-identities-duplicate-rejected');
      await new Promise(r=>setTimeout(r,4800));
      const after=await read();
      if(after[id].revision<=first[id].revision||after[id].windows.five.remaining!==35||after.current.windows.five.remaining!==73)throw Error('Background refresh');
      const rows=(await api('monitor','history')).series;
      if(rows[id]?.length<2||rows[id]?.[0]?.[1]!==40||rows[id]?.at(-1)?.[1]!==35||rows.current?.at(-1)?.[1]!==73)throw Error('History');
      await api('probe','independent-history-background-ok');
      const old=after[id].revision;
      await api('monitor','refresh',id);
      await new Promise(r=>setTimeout(r,1100));
      if((await read())[id].revision<=old)throw Error('Manual refresh');
      await api('monitor','config',JSON.stringify({...opts,interval:60}));
      await new Promise(r=>setTimeout(r,1500));
      const prev=(await read())[id];
      for(let i=0;i<42;i++){
        const next=(await read())[id];
        if(next.identity?.email==='changed@example.org'){
          if(next.identity.name!=='New'||!next.identity.picture.endsWith('/New')||next.conflict||next.revision!==prev.revision||next.windows.five.remaining!==35)throw Error('Profile refresh mixed quotas');
          await api('probe','profile-only-refresh');
          break;
        }
        if(i===41)throw Error('Profile refresh overdue');
        await new Promise(r=>setTimeout(r,500));
      }
      await api('monitor','config',JSON.stringify({...opts,ids:['current']}));
      const remaining=await read();
      if(remaining[id]||remaining[dup]||remaining.current?.identity?.email!=='fixture@example.org')throw Error('Removal');
      if(unix15)await seal([{id:'current',name:'Test'},{id,name:'Test Second'}]);
      await api('probe','rendered');return;
    }
    await new Promise(r=>setTimeout(r,200));
  }
})().catch(err=>api('probe','failed-'+err.name+'-'+String(err.message).slice(0,40)));
""",'utf8')
