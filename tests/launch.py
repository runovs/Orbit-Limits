from pathlib import Path
import tempfile,subprocess,time,os,sys
suffix='.exe' if os.name=='nt' else ''
with tempfile.TemporaryDirectory(dir=Path.home() if os.getenv("ORBIT_TEST_SSH")=="1" else None,ignore_cleanup_errors=True) as tmp:
    root=Path(tmp)
    fixture=root/('codex'+suffix)
    subprocess.run(['rustc','tests/fixture.rs','-o',str(fixture)],check=True)
    env=dict(os.environ,CODEX_HOME=str(root),ORBIT_CI_PROOF=str(root/'proof'),ORBIT_SSH_EXE=str(fixture),ORBIT_CODEX_EXE=str(fixture),ORBIT_PORT='49361')
    if not suffix: env.update(HOME=tmp,XDG_DATA_HOME=tmp,XDG_CONFIG_HOME=tmp)
    if sys.platform=='darwin':
        env.update(HOME=os.environ['HOME'],ORBIT_FIXTURE_HOME=tmp)
    if suffix: env['LOCALAPPDATA']=tmp
    else:
        vault=root/('Library/Application Support/Orbit Limits' if sys.platform=='darwin' else 'orbit-limits')
        vault.mkdir(parents=True,exist_ok=True)
        old=vault/'orbit.key'
        old.write_bytes(os.urandom(32))
        old.chmod(0o600)
    daemon=None
    if sys.platform=='linux' and os.getenv('ORBIT_TEST_SSH')=='1':
        from ssh_loopback import start
        daemon=start(root,fixture,env)
    proc=subprocess.Popen([sys.argv[1]],env=env)
    try:
        for i in range(90):
            if proc.poll() is not None: raise RuntimeError(f'Native app exited {proc.returncode}')
            if (root/'proof').exists():
                if not suffix:
                    profile=next(root.rglob('profiles.bin'))
                    assert not profile.with_name('orbit.key').exists()
                    for name in ['profiles.bin','history.bin','vault.id']:
                        file=profile.with_name(name)
                        assert file.stat().st_mode & 0o077==0,name
                        assert b'fixture@example.org' not in file.read_bytes()
                    assert b'Test' not in profile.read_bytes()
                    assert b'Test Second' not in profile.read_bytes()
                    proc.terminate()
                    proc.wait(timeout=10)
                    (root/'proof').unlink()
                    time.sleep(2)
                    proc=subprocess.Popen([sys.argv[1]],env=env)
                    for n in range(45):
                        if (root/'proof').exists():break
                        if proc.poll() is not None:raise RuntimeError('Second launch failed')
                        time.sleep(1)
                    else:raise TimeoutError('No confirmation after restart')
                    print('Two separate fixture profiles restored after process restart')
                    assert next((root/'Downloads').glob('*.orbit')).read_bytes().startswith(b'ORBIT15')
                print('Native window verified: JS received 73% / 52% from synthetic CLI and rendered account row')
                break
            time.sleep(1)
        else: raise TimeoutError('The desktop view did not confirm both quota values')
    finally:
        if daemon:
            daemon.terminate();daemon.wait(timeout=10)
        if proc.poll() is None: proc.terminate()
        proc.wait(timeout=10)
        if suffix: time.sleep(2)  # let WebView2 release its cache
