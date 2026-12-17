#include <atomic>

static std::atomic<bool> trayMode{false},english{false};
static UINT taskbarCreated;
static const UINT trayEvent=WM_APP+30;
static NOTIFYICONDATAW trayData(){
    NOTIFYICONDATAW d{};
    d.cbSize=sizeof(d); d.hWnd=window; d.uID=1;
    return d;
}
static bool installTray(){
    auto d=trayData();
    d.uFlags=NIF_ICON|NIF_TIP|NIF_MESSAGE;
    d.hIcon=LoadIconW(GetModuleHandleW(nullptr),MAKEINTRESOURCEW(1));
    d.uCallbackMessage=trayEvent;
    lstrcpynW(d.szTip,L"Orbit Limits",128);
    return Shell_NotifyIconW(NIM_ADD,&d) || Shell_NotifyIconW(NIM_MODIFY,&d);
}
extern "C" void notify_limit(const wchar_t* text){
    auto d=trayData();
    d.uFlags=NIF_INFO;
    d.dwInfoFlags=NIIF_INFO;
    lstrcpynW(d.szInfoTitle,L"Orbit Limits",64);
    lstrcpynW(d.szInfo,text,256);
    Shell_NotifyIconW(NIM_MODIFY,&d);
}
extern "C" void tray_config(bool enabled,bool en){
    trayMode=enabled; english=en;
}
extern "C" int startup(int action){
    const wchar_t* sub=L"Software\\Microsoft\\Windows\\CurrentVersion\\Run";
    wchar_t cmd[1024]={L'"'}, old[1024]={};
    DWORD len=GetModuleFileNameW(nullptr,cmd+1,1000);
    if(!len || len>=1000) return -1;
    lstrcatW(cmd,L"\" --tray");
    HKEY key;
    auto opened=action==1?RegCreateKeyExW(HKEY_CURRENT_USER,sub,0,nullptr,0,KEY_QUERY_VALUE|KEY_SET_VALUE,nullptr,&key,nullptr)
                         :RegOpenKeyExW(HKEY_CURRENT_USER,sub,0,KEY_QUERY_VALUE|(action<0?0:KEY_SET_VALUE),&key);
    if(opened==ERROR_FILE_NOT_FOUND) return 0;
    if(opened!=ERROR_SUCCESS) return -1;
    DWORD size=sizeof(old),type=0;
    auto read=RegQueryValueExW(key,L"Orbit Limits",nullptr,&type,(BYTE*)old,&size);
    old[1023]=0;
    bool same=read==ERROR_SUCCESS && type==REG_SZ && lstrcmpiW(old,cmd)==0;
    int result=same?1:0;
    if(action==1) result=RegSetValueExW(key,L"Orbit Limits",0,REG_SZ,(BYTE*)cmd,(lstrlenW(cmd)+1)*sizeof(wchar_t))==ERROR_SUCCESS?1:-1;
    else if(action==0 && same) result=RegDeleteValueW(key,L"Orbit Limits")==ERROR_SUCCESS?0:-1;
    RegCloseKey(key);
    return result;
}
static void restoreOrbit(){
    ShowWindow(window,IsIconic(window)?SW_RESTORE:SW_SHOW);
    SetForegroundWindow(window);
}
extern "C" void restore_existing(){
    auto other=FindWindowW(L"OrbitLimitsDesktop",L"Orbit Limits");
    if(other){ShowWindowAsync(other,SW_RESTORE);SetForegroundWindow(other);}
}
