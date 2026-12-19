#include <atomic>
#include <string>
extern "C" int orbit_tray_threshold();
static int trayThreshold=20;

static std::atomic<bool> trayMode{false},english{false};
static UINT taskbarCreated;
static const UINT trayEvent=WM_APP+30;
static NOTIFYICONDATAW trayData(){
    NOTIFYICONDATAW d{};
    d.cbSize=sizeof(d); d.hWnd=window; d.uID=1;
    return d;
}
extern "C" int orbit_tray_rows(wchar_t*,size_t);
static wchar_t trayRows[8192],tip[128]=L"Orbit Limits";
static void refreshTray(){
    if(orbit_tray_rows(trayRows,8192)<0)return;
    wchar_t next[128]=L"Orbit Limits";
    int n=12;
    const wchar_t* p=trayRows;
    while(*p){
        auto end=wcschr(p,L'\n');
        if(!end)break;
        if(n+(end-p)>122){lstrcatW(next,L"\n…");break;}
        next[n++]=L'\n';
        int col=0;
        while(p<end && n<122){
            if(*p==L'\t'){
                if(n>117)break;
                auto label=col++?(english?L"  7d ":L"  7д "):(english?L"  5h ":L"  5ч ");
                for(int j=0;j<5;j++)next[n++]=label[j];
                ++p;
            }else next[n++]=*p++;
        }
        if(p<end){next[n]=0;lstrcatW(next,L"…");break;}
        next[n]=0;p++;
    }
    if(lstrcmpW(next,tip)==0)return;
    auto d=trayData();d.uFlags=NIF_TIP;
    lstrcpynW(d.szTip,next,128);
    if(Shell_NotifyIconW(NIM_MODIFY,&d))lstrcpynW(tip,next,128);
}
static HFONT menuFont;
static HBRUSH menuBrush;
static bool menuDark;
static UINT menuDpi;
static int menuPx(int v){return MulDiv(v,menuDpi,96);}
static void initTrayStyle(HMENU menu){
    menuDark=darkMenu;
    menuDpi=orbitDpi(window);
    menuFont=CreateFontW(-menuPx(14),0,0,0,FW_NORMAL,0,0,0,DEFAULT_CHARSET,0,0,CLEARTYPE_QUALITY,0,L"Segoe UI");
    menuBrush=CreateSolidBrush(menuDark?RGB(31,31,33):RGB(250,250,251));
    MENUINFO info{};info.cbSize=sizeof(info);info.fMask=MIM_BACKGROUND|MIM_STYLE;
    info.dwStyle=MNS_NOCHECK;info.hbrBack=menuBrush;SetMenuInfo(menu,&info);
}
static void freeTrayStyle(){DeleteObject(menuBrush);DeleteObject(menuFont);}
static void trayItem(HMENU menu,UINT id,const wchar_t* label){
    AppendMenuW(menu,MF_OWNERDRAW|(label?MF_STRING:MF_DISABLED|MF_SEPARATOR),id,label);
}
static bool measureTray(MEASUREITEMSTRUCT* m){
    if(!m||m->CtlType!=ODT_MENU)return false;
    auto text=(const wchar_t*)m->itemData;
    if(text&&wcschr(text,L'\t')){
        m->itemHeight=menuPx(m->itemID==4?28:40);
        m->itemWidth=menuPx(292);return true;
    }
    m->itemHeight=menuPx(text?34:9);
    m->itemWidth=menuPx(166);
    if(text){
        HDC dc=GetDC(window);auto old=SelectObject(dc,menuFont);
        SIZE size{};GetTextExtentPoint32W(dc,text,lstrlenW(text),&size);
        m->itemWidth=std::max<UINT>(m->itemWidth,size.cx+menuPx(38));
        SelectObject(dc,old);ReleaseDC(window,dc);
    }
    return true;
}
static bool drawTray(DRAWITEMSTRUCT* d){
    if(!d||d->CtlType!=ODT_MENU)return false;
    auto text=(const wchar_t*)d->itemData;
    HDC dc=d->hDC;RECT r=d->rcItem;
    int saved=SaveDC(dc);
    FillRect(dc,&r,menuBrush);
    SelectObject(dc,GetStockObject(NULL_PEN));SelectObject(dc,GetStockObject(DC_BRUSH));
    if(!text){
        SetDCBrushColor(dc,menuDark?RGB(65,65,68):RGB(220,221,224));
        int y=(r.top+r.bottom)/2;
        Rectangle(dc,r.left+menuPx(11),y,r.right-menuPx(11),y+1);
    }else{
        if(d->itemState&ODS_SELECTED){
            SetDCBrushColor(dc,menuDark?RGB(54,56,60):RGB(229,236,247));
            RoundRect(dc,r.left+menuPx(4),r.top+1,r.right-menuPx(4),r.bottom-1,menuPx(12),menuPx(12));
        }
        SetBkMode(dc,TRANSPARENT);SelectObject(dc,menuFont);
        SetTextColor(dc,menuDark?RGB(241,241,243):RGB(31,33,36));
        r.left+=menuPx(15);
        auto first=wcschr(text,L'\t');
        auto last=first?wcschr(first+1,L'\t'):nullptr;
        UINT flags=DT_SINGLELINE|DT_VCENTER|DT_NOPREFIX;
        if(!last)DrawTextW(dc,text,-1,&r,flags);
        else{
            bool header=d->itemID==4;
            COLORREF muted=menuDark?RGB(169,175,185):RGB(89,96,108);
            if(header)SetTextColor(dc,muted);
            RECT title=r; title.right-=menuPx(148);
            DrawTextW(dc,text,int(first-text),&title,flags|DT_END_ELLIPSIS);
            for(int i=0;i<2;++i){
                auto val=i?last+1:first+1;
                RECT cell=r;cell.right-=menuPx(16+(1-i)*68);cell.left=cell.right-menuPx(56);
                if(!header){
                    bool known=*val>=L'0'&&*val<=L'9';
                    int pct=known?_wtoi(val):0;
                    COLORREF color=!known?muted:pct<trayThreshold?
                        (menuDark?RGB(255,111,118):RGB(192,38,53)):
                        (menuDark?RGB(115,188,255):RGB(22,99,182));
                    SetTextColor(dc,color);
                    cell.bottom-=menuPx(8);
                    int y=cell.bottom;
                    SetDCBrushColor(dc,menuDark?RGB(71,73,78):RGB(215,218,224));
                    Rectangle(dc,cell.left,y,cell.right,y+menuPx(3));
                    SetDCBrushColor(dc,color);
                    if(pct>0)Rectangle(dc,cell.left,y,cell.left+MulDiv(menuPx(56),pct,100),y+menuPx(3));
                }
                DrawTextW(dc,val,i?-1:int(last-val),&cell,flags|DT_CENTER);
            }
        }
    }
    RestoreDC(dc,saved);return true;
}
static void appendRows(HMENU menu){
    refreshTray();
    if(!*trayRows)return;
    trayItem(menu,0,nullptr);
    trayThreshold=orbit_tray_threshold();
    AppendMenuW(menu,MF_OWNERDRAW|MF_DISABLED,4,english?L"Account\t5 h\t7 d":L"Аккаунт\t5 ч\t7 д");
    static wchar_t snapshot[8192];
    lstrcpynW(snapshot,trayRows,8192);
    auto p=snapshot;
    while(auto end=wcschr(p,L'\n')){
        *end=0;
        trayItem(menu,1,p);
        p=end+1;
    }
}
static bool installTray(){
    auto d=trayData();
    d.uFlags=NIF_ICON|NIF_TIP|NIF_MESSAGE;
    d.hIcon=LoadIconW(GetModuleHandleW(nullptr),MAKEINTRESOURCEW(1));
    d.uCallbackMessage=trayEvent;
    lstrcpynW(d.szTip,tip,128);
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
    recoverVisibility();
    ShowWindow(window,IsIconic(window)?SW_RESTORE:SW_SHOW);
    SetForegroundWindow(window);
}
extern "C" void restore_existing(){
    auto other=FindWindowW(L"OrbitLimitsDesktop",L"Orbit Limits");
    if(other){ShowWindowAsync(other,SW_RESTORE);SetForegroundWindow(other);}
}
