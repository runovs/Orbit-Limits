//! Unix desktop hosts.
use super::{Result,Value};
use std::ffi::{CStr,c_char};
#[cfg(target_os="linux")] use std::ffi::c_void;
pub use crate::portable::local_root;
pub fn current_efs(_:bool)->Result<Value>{Err("Windows only")}
pub mod vault {
    use super::*;
    pub fn protect(dir:&std::path::Path)->Result<()>{
        use std::os::unix::fs::PermissionsExt;
        if dir.is_symlink()||!dir.is_dir(){return Err("Expected private keyring profile")}
        std::fs::set_permissions(dir,std::fs::Permissions::from_mode(0o700)).map_err(|_|"Profile unavailable")
    }
    pub use crate::portable::vault;
    pub fn transform(_:bool,_:Vec<u8>)->Result<Vec<u8>>{Err("Vault unavailable")}
}
pub mod cli {
    use std::{env,path::PathBuf,os::unix::fs::PermissionsExt};
    fn executable(p:&PathBuf)->bool{
        p.is_absolute() && p.metadata().is_ok_and(|m|m.is_file()&&m.permissions().mode()&0o111!=0)
    }
    pub fn resolve()->Option<PathBuf>{
        if let Some(exe)=env::var_os("ORBIT_CODEX_EXE"){return Some(PathBuf::from(exe)).filter(executable)}
        let mut dirs:Vec<_>=env::split_paths(&env::var_os("PATH").unwrap_or_default()).collect();
        dirs.extend(["/opt/homebrew/bin","/usr/local/bin","/usr/bin","/Applications/Codex.app/Contents/Resources"].map(PathBuf::from));
        if let Some(home)=env::var_os("HOME"){dirs.push(PathBuf::from(home).join(".local/bin"))}
        dirs.into_iter().map(|p|p.join("codex")).find(executable)
    }
}
#[cfg(target_os="macos")]
pub fn show(url:&CStr){
    unsafe extern "C" {fn orbit_macos(url:*const c_char);}
    unsafe{orbit_macos(url.as_ptr())}
}
#[cfg(target_os="linux")]
pub fn show(url:&CStr){
    type Widget=*mut c_void;
    #[link(name="gtk-3")]
    unsafe extern "C" {
        fn gtk_init_check(argc:*mut i32,argv:*mut *mut *mut c_char)->i32;
        fn gtk_window_new(kind:i32)->Widget;
        fn gtk_window_set_title(win:Widget,title:*const c_char);
        fn gtk_window_set_default_size(win:Widget,width:i32,height:i32);
        fn gtk_container_add(win:Widget,child:Widget);
        fn gtk_widget_show_all(win:Widget);
        fn gtk_bin_get_child(win:Widget)->Widget;
        fn gtk_widget_get_opacity(win:Widget)->f64;
        fn gtk_status_icon_set_visible(icon:Widget,visible:i32);
        fn gtk_menu_new()->Widget;
        fn gtk_menu_item_new_with_label(label:*const c_char)->Widget;
        fn gtk_separator_menu_item_new()->Widget;
        fn gtk_menu_shell_append(menu:Widget,item:Widget);
        fn gtk_menu_popup_at_pointer(menu:Widget,event:Widget);
        fn gtk_widget_set_sensitive(w:Widget,on:i32);
        fn gtk_widget_destroy(w:Widget);
        fn gtk_window_set_titlebar(win:Widget,bar:Widget);
        fn gtk_box_new(orientation:i32,spacing:i32)->Widget;
        fn gtk_window_close(win:Widget);
        fn gtk_window_iconify(win:Widget);
        fn gtk_window_maximize(win:Widget);
        fn gtk_window_unmaximize(win:Widget);
        fn gtk_window_is_maximized(win:Widget)->i32;
        fn gtk_window_get_position(win:Widget,x:*mut i32,y:*mut i32);
        fn gtk_window_move(win:Widget,x:i32,y:i32);
        fn gtk_window_begin_move_drag(win:Widget,button:i32,x:i32,y:i32,time:u32);
        fn gtk_window_resize(w:Widget,x:i32,y:i32);
        fn gtk_window_get_size(w:Widget,x:*mut i32,y:*mut i32);
        fn gtk_window_set_keep_above(w:Widget,on:i32);
        fn gtk_widget_set_opacity(w:Widget,alpha:f64);
        fn gtk_status_icon_new_from_file(path:*const c_char)->Widget;
        fn gtk_status_icon_set_tooltip_text(icon:Widget,text:*const c_char);
        fn gtk_status_icon_is_embedded(icon:Widget)->i32;
        fn gtk_widget_hide(win:Widget);
        fn gtk_widget_get_visible(win:Widget)->i32;
        fn gtk_window_present(win:Widget);
        fn gtk_main();
        fn gtk_main_quit();
    }
    #[link(name="webkit2gtk-4.1")]
    unsafe extern "C" {
        fn webkit_web_view_evaluate_javascript(v:Widget,s:*const c_char,n:isize,world:Widget,source:Widget,cancel:Widget,cb:Widget,data:Widget);
        fn webkit_web_context_new_ephemeral()->Widget;
        fn webkit_web_view_new_with_context(ctx:Widget)->Widget;
        fn webkit_web_view_load_uri(view:Widget,uri:*const c_char);
    }
    #[link(name="gobject-2.0")]
    unsafe extern "C" {
        fn g_signal_connect_data(widget:Widget,name:*const c_char,callback:extern "C" fn(Widget,Widget),data:Widget,free:Widget,flags:i32)->usize;
        fn g_object_unref(object:Widget);
    }
    #[link(name="glib-2.0")]
    unsafe extern "C"{fn g_timeout_add(ms:u32,callback:extern "C" fn(Widget)->i32,data:Widget)->u32;}
    extern "C" fn activate(_:Widget,win:Widget){unsafe{
        if gtk_widget_get_opacity(win)==0.0{
            gtk_widget_set_opacity(win,1.0);js(gtk_bin_get_child(win),c"window.orbitNative?.('visible')");
        }
        gtk_widget_show_all(win);gtk_window_present(win)
    }}
    extern "C" fn close(win:Widget,_:Widget,icon:Widget)->i32{
        if crate::portable::orbit_hide()==1{
            unsafe{if has_tray(icon){gtk_widget_hide(win)}else{gtk_window_iconify(win)}};return 1
        }
        0
    }
    #[link(name="gdk-3")]
    unsafe extern "C"{
        fn gdk_display_get_default()->Widget;
        fn gdk_display_get_default_seat(display:Widget)->Widget;
        fn gdk_seat_get_pointer(seat:Widget)->Widget;
        fn gdk_device_get_position(device:Widget,screen:*mut Widget,x:*mut i32,y:*mut i32);
    }
    fn js(view:Widget,script:&CStr){
        if view.is_null(){return}
        let nil=std::ptr::null_mut();
        unsafe{webkit_web_view_evaluate_javascript(view,script.as_ptr(),-1,nil,nil,nil,nil,nil)}
    }
    extern "C" fn quit(_:Widget,_:Widget){unsafe{gtk_main_quit()}}
    extern "C" fn toggle(_:Widget,data:Widget){key(c"m".as_ptr(),data)}
    extern "C" fn destroy(menu:Widget,_:Widget){unsafe{gtk_widget_destroy(menu)}}
    static CONNECTED:std::sync::atomic::AtomicBool=std::sync::atomic::AtomicBool::new(false);
    extern "C" fn connected(_:Widget,active:i32,icon:Widget){
        CONNECTED.store(active!=0,std::sync::atomic::Ordering::Relaxed);
        if !icon.is_null(){unsafe{gtk_status_icon_set_visible(icon,(active==0) as i32)}}
    }
    fn has_tray(icon:Widget)->bool{
        CONNECTED.load(std::sync::atomic::Ordering::Relaxed)||(!icon.is_null()&&unsafe{gtk_status_icon_is_embedded(icon)!=0})
    }
    struct Indicator{handle:Widget,set_menu:extern "C" fn(Widget,Widget),last:String}
    fn indicator(path:*const c_char,icon:Widget)->Option<Indicator>{
        #[link(name="dl")]
        unsafe extern "C"{fn dlopen(path:*const c_char,flags:i32)->Widget;fn dlsym(handle:Widget,sym:*const c_char)->Widget;}
        unsafe{
            let lib=dlopen(c"libayatana-appindicator3.so.1".as_ptr(),1);
            if lib.is_null(){return None}
            let new=dlsym(lib,c"app_indicator_new".as_ptr());
            let set_menu=dlsym(lib,c"app_indicator_set_menu".as_ptr());
            let status=dlsym(lib,c"app_indicator_set_status".as_ptr());
            if new.is_null()||set_menu.is_null()||status.is_null(){return None}
            let start:extern "C" fn(*const c_char,*const c_char,i32)->Widget=std::mem::transmute(new);
            let handle=start(c"orbit-limits".as_ptr(),path,0);
            if handle.is_null(){return None}
            let cb=std::mem::transmute::<extern "C" fn(Widget,i32,Widget),extern "C" fn(Widget,Widget)>(connected);
            g_signal_connect_data(handle,c"connection-changed".as_ptr(),cb,icon,std::ptr::null_mut(),0);
            let enable:extern "C" fn(Widget,i32)=std::mem::transmute(status);
            enable(handle,1);
            Some(Indicator{handle,set_menu:std::mem::transmute(set_menu),last:String::new()})
        }
    }
    extern "C" fn popup(_:Widget,_:u32,_:u32,data:Widget){
        let menu=tray_menu(unsafe{&*data.cast::<Frame>()},data);
        unsafe{
            let nil=std::ptr::null_mut();
            g_signal_connect_data(menu,c"selection-done".as_ptr(),destroy,nil,nil,0);
            gtk_menu_popup_at_pointer(menu,nil);
        }
    }
    fn tray_menu(frame:&Frame,data:Widget)->Widget{
        unsafe{
            let en=crate::portable::orbit_en()!=0;
            let menu=gtk_menu_new();
            let nil=std::ptr::null_mut();
            let add=|text:&str,callback:Option<extern "C" fn(Widget,Widget)>,ptr:Widget|{
                if text.is_empty(){gtk_menu_shell_append(menu,gtk_separator_menu_item_new());return}
                let Ok(label)=std::ffi::CString::new(text) else{return};
                let item=gtk_menu_item_new_with_label(label.as_ptr());
                if let Some(cb)=callback{g_signal_connect_data(item,c"activate".as_ptr(),cb,ptr,nil,0);}
                else{gtk_widget_set_sensitive(item,0)}
                gtk_menu_shell_append(menu,item);
            };
            add(if en{"Open Orbit"}else{"Открыть Orbit"},Some(activate),frame.win);
            add(match (en,frame.small){(true,true)=>"Full window",(true,false)=>"Mini mode",(false,true)=>"Обычное окно",_=>"Мини-режим"},Some(toggle),data);
            let mut rows=[0u16;2048];
            let n=crate::monitor::orbit_tray_rows(rows.as_mut_ptr(),rows.len());
            if n>0{
                add("",None,nil);
                for line in String::from_utf16_lossy(&rows[..n as usize]).lines(){add(line,Some(activate),frame.win)}
            }
            add("",None,nil);
            add(if en{"Quit"}else{"Выйти"},Some(quit),nil);
            gtk_widget_show_all(menu);
            menu
        }
    }
    extern "C" fn key(name:*const c_char,data:Widget){
        unsafe{
            let frame=&mut *data.cast::<Frame>();
            activate(frame.icon,frame.win);
            if CStr::from_ptr(name).to_bytes().last()==Some(&b'm'){request_mini(frame)}
        }
    }
    static PORTAL:std::sync::Mutex<Option<std::process::Child>>=std::sync::Mutex::new(None);
    static SHORTCUT:std::sync::atomic::AtomicU8=std::sync::atomic::AtomicU8::new(0);
    fn portal(on:bool)->bool{
        use std::{io::{BufRead,BufReader},process::{Command,Stdio}};
        let mut slot=PORTAL.lock().unwrap();
        if let Some(mut old)=slot.take(){
            drop(old.stdin.take());
            std::thread::spawn(move||{let _=old.wait();});
        }
        SHORTCUT.store(0,std::sync::atomic::Ordering::Release);
        if !on{return true}
        let Ok(mut child)=Command::new("/usr/bin/python3").args(["-I","-c",include_str!("shortcuts.py")])
            .stdin(Stdio::piped()).stdout(Stdio::piped()).spawn() else{return false};
        let stdout=child.stdout.take().unwrap();
        let pid=child.id();
        *slot=Some(child);
        std::thread::spawn(move||{
            for line in BufReader::new(stdout).lines().map_while(|line|line.ok()){
                let guard=PORTAL.lock().unwrap();
                if guard.as_ref().map(|p|p.id())!=Some(pid){return}
                SHORTCUT.store(if line=="m"{2}else{1},std::sync::atomic::Ordering::Release);
            }
            let mut slot=PORTAL.lock().unwrap();
            if slot.as_ref().map(|p|p.id())==Some(pid){
                let _=slot.take().unwrap().wait();
                SHORTCUT.store(3,std::sync::atomic::Ordering::Release);
            }
        });
        true
    }
    fn bind(ptr:Widget,on:bool)->bool{
        if std::env::var_os("WAYLAND_DISPLAY").is_some(){return portal(on)}
        #[link(name="dl")]
        unsafe extern "C"{fn dlopen(path:*const c_char,flags:i32)->Widget;fn dlsym(handle:Widget,sym:*const c_char)->Widget;}
        unsafe{
            let lib=dlopen(c"libkeybinder-3.0.so.0".as_ptr(),1);
            if lib.is_null(){return false}
            let init=dlsym(lib,c"keybinder_init".as_ptr());
            let reg=dlsym(lib,c"keybinder_bind".as_ptr());
            let unreg=dlsym(lib,c"keybinder_unbind".as_ptr());
            if init.is_null()||reg.is_null()||unreg.is_null(){return false}
            type Handler=extern "C" fn(*const c_char,Widget);
            let reg=std::mem::transmute::<Widget,extern "C" fn(*const c_char,Handler,Widget)->i32>(reg);
            let unreg=std::mem::transmute::<Widget,extern "C" fn(*const c_char,Handler)>(unreg);
            std::mem::transmute::<Widget,extern "C" fn()>(init)();
            let a=c"<Control><Alt>o".as_ptr();let b=c"<Control><Alt>m".as_ptr();
            if !on{unreg(a,key);unreg(b,key);return true}
            if reg(a,key,ptr)==0{return false}
            if reg(b,key,ptr)==0{unreg(a,key);return false}
            true
        }
    }
    fn request_mini(frame:&mut Frame){
        if frame.view.is_null() || frame.restoring{frame.toggle=!frame.toggle}
        else{js(frame.view,c"window.orbitNative?.('mini')")}
    }
    fn attach(win:Widget,url:&CStr)->Widget{unsafe{
        let ctx=webkit_web_context_new_ephemeral();
        let view=webkit_web_view_new_with_context(ctx);
        g_object_unref(ctx);
        gtk_container_add(win,view);
        webkit_web_view_load_uri(view,url.as_ptr());
        gtk_widget_show_all(win);
        view
    }}
    struct Frame{url:std::ffi::CString,idle:Option<std::time::Instant>,restoring:bool,toggle:bool,indicator:Option<Indicator>,view:Widget,keys:bool,zoom:bool,positions:[Option<(i32,i32)>;2],win:Widget,icon:Widget,count:u32,small:bool,sizes:[(i32,i32);2]}
    // Give GTK time to finish destroying the renderer before trimming glibc arenas.
    #[cfg(target_env="gnu")]
    extern "C" fn trim_after_hide(ptr:Widget)->i32{
        unsafe extern "C"{fn malloc_trim(pad:usize)->i32;}
        unsafe{
            let frame=&*ptr.cast::<Frame>();
            if frame.view.is_null() && gtk_widget_get_visible(frame.win)==0{malloc_trim(0);}
        }
        0
    }
    extern "C" fn tick(ptr:Widget)->i32{
        let frame=unsafe{&mut *ptr.cast::<Frame>()};
        unsafe{
            let w=frame.win;
            match SHORTCUT.swap(0,std::sync::atomic::Ordering::Acquire){
                1=>activate(frame.icon,w),
                2=>{activate(frame.icon,w);request_mini(frame)},
                3=>{frame.keys=false;js(frame.view,c"window.orbitNative?.('busy')")},
                _=>{}
            }
            if gtk_widget_get_visible(w)!=0{
                frame.idle=None;
                if frame.view.is_null(){
                    frame.restoring=true;
                    frame.view=attach(w,&frame.url);
                }
            }else if !frame.view.is_null()&&!frame.small{
                let since=frame.idle.get_or_insert_with(std::time::Instant::now);
                if since.elapsed().as_secs()>=30{
                    *since=std::time::Instant::now();
                    js(frame.view,c"window.orbitNative?.('sleep')");
                }
            }
            let cmd=crate::portable::orbit_command();
            match cmd{
                8 if frame.idle.is_some() && gtk_widget_get_visible(w)==0 && !frame.small && !frame.view.is_null()=>{
                    gtk_widget_destroy(std::mem::replace(&mut frame.view,std::ptr::null_mut()));
                    #[cfg(target_env="gnu")]
                    g_timeout_add(2000,trim_after_hide,ptr);
                    frame.idle=None;
                },
                9=>{
                    frame.restoring=false;
                    if frame.zoom{js(frame.view,c"window.orbitNative?.('zoom')")}
                    if std::mem::take(&mut frame.toggle){request_mini(frame)}
                },
                1=>gtk_window_iconify(w),
                2=>if gtk_window_is_maximized(w)==0{gtk_window_maximize(w)}else{gtk_window_unmaximize(w)},
                3=>{gtk_window_close(w);return 1},
                4=>{
                    let device=gdk_seat_get_pointer(gdk_display_get_default_seat(gdk_display_get_default()));
                    if !device.is_null(){
                        let (mut x,mut y)=(0,0);
                        gdk_device_get_position(device,std::ptr::null_mut(),&mut x,&mut y);
                        gtk_window_begin_move_drag(w,1,x,y,0);
                    }
                },
                5|6 if frame.keys!=(cmd==5)=>{
                    if bind(ptr,cmd==5){frame.keys=cmd==5}else{js(frame.view,c"window.orbitNative?.('busy')")}
                },
                7=>{frame.positions[1]=None;frame.sizes[1]=(430,315);let _=std::fs::remove_file(crate::data_root().join("mini.bin"));},
                _=>{}
            }
            let zoom=gtk_window_is_maximized(w)!=0;
            if zoom!=frame.zoom{
                frame.zoom=zoom;
                js(frame.view,if zoom{c"window.orbitNative?.('zoom')"}else{c"window.orbitNative?.('normal')"});
            }
            if frame.small&&!zoom&&frame.count%10==0{
                let (mut x,mut y,mut a,mut b)=(0,0,0,0);
                gtk_window_get_position(w,&mut x,&mut y);
                gtk_window_get_size(w,&mut a,&mut b);
                if frame.sizes[1]!=(a,b)||frame.positions[1]!=Some((x,y)){
                    frame.sizes[1]=(a,b);frame.positions[1]=Some((x,y));
                    let _=crate::portable::store("mini.bin",&serde_json::json!([x,y,a,b]));
                }
            }
        }
        frame.count=(frame.count+1)%50;
        if frame.count==1{
            let mut rows=[0u16;2048];
            let n=unsafe{crate::monitor::orbit_tray_rows(rows.as_mut_ptr(),rows.len())};
            if n>=0{
                let tip=String::from_utf16_lossy(&rows[..n as usize]);
                let label=format!("{}:{}:{}",frame.small,crate::portable::orbit_en(),tip);
                if frame.indicator.as_ref().is_some_and(|i|i.last!=label){
                    let menu=tray_menu(frame,ptr);
                    if let Some(i)=frame.indicator.as_mut(){(i.set_menu)(i.handle,menu);i.last=label;}
                }
                if let Ok(t)=std::ffi::CString::new(format!("Orbit Limits\n{}",tip.trim())){
                    if !frame.icon.is_null(){unsafe{gtk_status_icon_set_tooltip_text(frame.icon,t.as_ptr())}}
                }
            }
        }
        if let Some((small,pin,alpha))=crate::portable::MINI.lock().unwrap().take(){
            unsafe{
                let f=&mut *ptr.cast::<Frame>();
                if small!=f.small{
                    if small && gtk_window_is_maximized(f.win)!=0{gtk_window_unmaximize(f.win);}
                    let old=&mut f.sizes[f.small as usize];
                    gtk_window_get_size(f.win,&mut old.0,&mut old.1);
                    let(mut a,mut b)=(0,0);gtk_window_get_position(f.win,&mut a,&mut b);
                    f.positions[f.small as usize]=Some((a,b));
                    f.small=small;
                    if let Some((a,b))=f.positions[small as usize]{gtk_window_move(f.win,a,b)}
                    let (x,y)=f.sizes[small as usize];
                    gtk_window_resize(f.win,x,y);
                }
                gtk_window_set_keep_above(f.win,(small&&pin) as i32);
                if small && alpha==0 && !has_tray(f.icon){
                    gtk_window_iconify(f.win);
                    js(f.view,c"window.orbitNative?.('visible')");
                }else{gtk_widget_set_opacity(f.win,if small{alpha as f64/100.0}else{1.0});}
            }
        }
        1
    }
    extern "C" fn closed(_:Widget,_:Widget){unsafe{gtk_main_quit()}}
    unsafe{
        let nil:Widget=std::ptr::null_mut();
        assert_ne!(gtk_init_check(nil.cast(),nil.cast()),0,"GTK display unavailable");
        let window=gtk_window_new(0);
        gtk_window_set_titlebar(window,gtk_box_new(0,0));
        gtk_window_set_title(window,c"Orbit Limits".as_ptr());
        gtk_window_set_default_size(window,1120,790);
        let view=attach(window,url);
        g_signal_connect_data(window,c"destroy".as_ptr(),closed,nil,nil,0);

        use std::os::unix::ffi::OsStrExt;
        let file=crate::data_root().join("orbit.png");
        let _=std::fs::write(&file,include_bytes!("logo.png"));
        let path=std::ffi::CString::new(file.as_os_str().as_bytes()).unwrap();
        // XEmbed has no backing widget on native Wayland.
        let icon=if std::env::var_os("WAYLAND_DISPLAY").is_some(){nil}else{
            let icon=gtk_status_icon_new_from_file(path.as_ptr());
            g_signal_connect_data(icon,c"activate".as_ptr(),activate,window,nil,0);
            icon
        };
        let cb=std::mem::transmute::<extern "C" fn(Widget,Widget,Widget)->i32,extern "C" fn(Widget,Widget)>(close);
        g_signal_connect_data(window,c"delete-event".as_ptr(),cb,icon,nil,0);
        let mut frame=Frame{url:url.to_owned(),idle:None,restoring:true,toggle:false,indicator:indicator(path.as_ptr(),icon),view,zoom:false,keys:false,positions:[None,None],win:window,icon,count:0,small:false,sizes:[(1120,790),(430,315)]};
        if let Ok(v)=crate::portable::load("mini.bin",Value::Null){
            if let Ok([x,y,w,h])=serde_json::from_value::<[i32;4]>(v){
                frame.sizes[1]=(w.clamp(350,2048),h.clamp(180,1600));
                if x>=0&&y>=0{frame.positions[1]=Some((x,y))}
            }
        }
        let menu_cb=std::mem::transmute::<extern "C" fn(Widget,u32,u32,Widget),extern "C" fn(Widget,Widget)>(popup);
        if !icon.is_null(){g_signal_connect_data(icon,c"popup-menu".as_ptr(),menu_cb,(&mut frame as *mut Frame).cast(),nil,0);}
        g_timeout_add(40,tick,(&mut frame as *mut Frame).cast());
        gtk_main();
    }
}
