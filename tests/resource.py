from pathlib import Path
import os,sys,subprocess as sp,time,tempfile,json
mac=sys.platform=='darwin'
def patch(name,a,b):
 p=Path(name)
 s=p.read_text()
 assert a in s
 p.write_text(s.replace(a,b,1))
if len(sys.argv)==1:
 patch('src/portable.rs','    *MINI.lock()', '    if state{eprintln!("MINI ACTIVE");} *MINI.lock()')
 patch('src/orbit.js','profiles=r.profiles;ready=true;',"""profiles=['current','ssh-alpha','ssh-beta','ssh-more','ssh-spare'].map(id=>({id,name:''})); ready=true;""")
 patch('src/portable.rs','    let value=match body{','    if body==b"view-ready"{eprintln!("VIEW READY");}\n    let value=match body{')
 if mac:
  patch('src/portable.rs','var_os("HOME")','var_os("ORBIT_FIXTURE_HOME")')
  events=[(15,'[win orderOut:nil];delegate.deadline=NSProcessInfo.processInfo.systemUptime+30;'),(58,'[delegate restore:nil];'),(73,'[win orderOut:nil];delegate.deadline=NSProcessInfo.processInfo.systemUptime+30;'),(116,'[delegate toggleMini:nil];')]
  patch('ports/window.m','[app run];',''.join('dispatch_after(dispatch_time(DISPATCH_TIME_NOW, %dLL*NSEC_PER_SEC), dispatch_get_main_queue(), ^{%s});\n'%(t,code) for t,code in events)+'[app run];')
  patch('ports/window.m','self.web=nil;', '__weak WKWebView *old=self.web; self.web=nil;dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 3LL*NSEC_PER_SEC), dispatch_get_main_queue(), ^{fprintf(stderr,old?"RETAINED\\n":"RELEASED\\n");});fprintf(stderr,"SLEEP\\n");')
 else:
  patch('src/unix.rs','        gtk_main();',"""        extern "C" fn hide_test(w:Widget)->i32{unsafe{gtk_widget_hide(w)}0}
        extern "C" fn wake_test(w:Widget)->i32{activate(std::ptr::null_mut(),w);0}
        extern "C" fn mini_test(ptr:Widget)->i32{toggle(std::ptr::null_mut(),ptr);0}
        g_timeout_add(15000,hide_test,window);
        g_timeout_add(58000,wake_test,window);
        g_timeout_add(73000,hide_test,window);
        g_timeout_add(116000,mini_test,(&mut frame as *mut Frame).cast());
        gtk_main();""")
  patch('src/unix.rs','gtk_widget_destroy(std::mem::replace','eprintln!("SLEEP");gtk_widget_destroy(std::mem::replace')
 sys.exit()
def snap():
 result={}
 for line in sp.check_output(['ps','-axo','pid=,ppid=,rss=,time=,comm='],text=True).splitlines():
  parts=line.split(None,4)
  if len(parts)!=5:continue
  pid,parent,rss,t,cmd=parts
  cpu=0
  for x in t.replace('-',':').split(':'):cpu=cpu*60+float(x)
  if not mac:
   try:
    fields=Path('/proc/'+pid+'/stat').read_text().rsplit(')',1)[1].split()
    cpu=(int(fields[11])+int(fields[12]))/os.sysconf('SC_CLK_TCK')
   except FileNotFoundError:continue
  result[int(pid)]=(int(parent),int(rss)/1024,cpu,Path(cmd).name)
 return result
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
 exe=Path(tmp)/'codex'
 sp.run(['rustc','tests/fixture.rs','-o',exe],check=True)
 env=dict(os.environ,CODEX_HOME=tmp,ORBIT_SSH_EXE=str(exe),ORBIT_CODEX_EXE=str(exe),ORBIT_FIXTURE_HOME=tmp,XDG_DATA_HOME=tmp,XDG_CONFIG_HOME=tmp)
 if not mac:env['HOME']=tmp
 base=snap()
 log=Path(tmp)/'events.log'
 p=sp.Popen([sys.argv[1]],env=env,stderr=log.open('w'))
 start=time.monotonic()
 webkit=None
 try:
  for mode,at in [('visible',8),('hidden',51),('restored',66),('hidden2',109),('mini',134)]:
   samples=[];pss=[]
   for n in range(5):
    time.sleep(max(0,start+at+n-time.monotonic()))
    assert p.poll() is None
    s=snap()
    ids={p.pid}
    for _ in range(6):ids.update(i for i,v in s.items() if v[0] in ids)
    if mac:
     if n==0 and not mode.startswith('hidden'):webkit={i for i,v in s.items() if i not in base and 'webkit' in v[3].lower()}
     ids.update(webkit & s.keys())
    assert sum(s[i][3]=='codex' for i in ids)==5,[s[i][3] for i in ids]
    procs={i:s[i] for i in ids if s[i][3]!='codex'}
    if mac:
     # Private memory of the main process. Do not mix it with aggregate RSS.
     from ctypes import CDLL, create_string_buffer, c_uint64
     info=create_string_buffer(1024)
     if CDLL(None).proc_pid_rusage(p.pid,2,info)==0:
      footprint=c_uint64.from_buffer(info,72).value/1048576
      print('MAIN_FOOTPRINT',mode,round(footprint,1),flush=True)
    if not mac:
     pss.append(sum(int(l.split()[1]) for pid in procs for l in Path(f'/proc/{pid}/smaps_rollup').read_text().splitlines() if l.startswith('Pss:'))/1024)
    samples.append((time.monotonic(),procs))
   ts,a=samples[0];te,b=samples[-1]
   print('MEASURE',mode,'PSS',round(sum(pss)/5,1) if pss else 'n/a','meanRSS',round(sum(sum(v[1] for v in group.values()) for _,group in samples)/5,1),'CPU',round(100*sum(v[2]-a[i][2] for i,v in b.items() if i in a)/(te-ts),2),'details',[(v[3],round(v[1],1)) for v in b.values()],flush=True)
  events=log.read_text()
  if mac:assert events.count('RELEASED')==2,events[-1000:]
  assert 'MINI ACTIVE' in events and events.count('VIEW READY')==3 and events.count('SLEEP')==2,events[-1000:]
 finally:
  print(log.read_text()[-1200:])
  p.terminate();p.wait(timeout=10)
