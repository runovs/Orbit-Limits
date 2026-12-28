#define _WIN32_WINNT 0x0A00
#define NTDDI_VERSION 0x0A000006
#ifdef _MSC_VER
#define NOMINMAX
#define __CRT_UUID_DECL(...)
#endif
#include <atomic>
#include <algorithm>
#include <windows.h>
#include <shellapi.h>
#include <dwmapi.h>
#include "WebView2.h"

__CRT_UUID_DECL(ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler,0x4e8a3389,0xc9d8,0x4bd2,0xb6,0xb5,0x12,0x4f,0xee,0x6c,0xc1,0x4d)
__CRT_UUID_DECL(ICoreWebView2CreateCoreWebView2ControllerCompletedHandler,0x6c4819f3,0xc9b7,0x4260,0x81,0x27,0xc9,0xf5,0xbd,0xe7,0xf6,0x8c)
__CRT_UUID_DECL(ICoreWebView2NewWindowRequestedEventHandler,0xd4c185fe,0xc81c,0x4989,0x97,0xaf,0x2d,0x3f,0xa7,0xab,0x56,0x51)
static UINT orbitDpi(HWND hwnd=nullptr) {
    auto u=GetModuleHandleW(L"user32.dll");
    auto perWindow=reinterpret_cast<decltype(&GetDpiForWindow)>(GetProcAddress(u,"GetDpiForWindow"));
    auto systemDpi=reinterpret_cast<decltype(&GetDpiForSystem)>(GetProcAddress(u,"GetDpiForSystem"));
    if(hwnd && perWindow) return perWindow(hwnd);
    if(systemDpi) return systemDpi();
    auto dc=GetDC(nullptr);
    int dpi=dc?GetDeviceCaps(dc,LOGPIXELSX):96;
    if(dc) ReleaseDC(nullptr,dc);
    return dpi;
}
static HWND window;
static ICoreWebView2Controller* controller;
static ICoreWebView2* view;
static void setViewVisible(bool show){
    if(!controller || !view)return;
    if(!show)controller->put_IsVisible(FALSE);
    ICoreWebView2_19* memory=nullptr;
    if(SUCCEEDED(view->QueryInterface(IID_ICoreWebView2_19,reinterpret_cast<void**>(&memory)))){
        memory->put_MemoryUsageTargetLevel(show?COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL:COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW);
        memory->Release();
    }
    if(show)controller->put_IsVisible(TRUE);
}
static const wchar_t* dashboard;
static const wchar_t* webData;
static bool sleeping=false, toggleAfterWake=false;
static void releaseView(){
    auto old=controller;controller=nullptr;
    auto page=view;view=nullptr;
    if(old)old->Close();
    if(page)page->Release();
    if(old)old->Release();
}

static void fail() {
    MessageBoxW(window,L"Could not initialize Microsoft Edge WebView2 Runtime.",L"Orbit Limits",MB_ICONERROR);
    DestroyWindow(window);
}

static HWND cover=nullptr;
static void resize() {
    RECT bounds;
    GetClientRect(window,&bounds);
    if(controller) controller->put_Bounds(bounds);
    if(cover) SetWindowPos(cover,HWND_TOP,0,0,bounds.right,bounds.bottom,SWP_NOACTIVATE);
}

// Callback instances have static storage for the lifetime of the app.
template<class Interface> struct Handler : Interface {
    HRESULT STDMETHODCALLTYPE QueryInterface(REFIID id, void** out) override {
        *out = nullptr;
        if(!IsEqualIID(id,__uuidof(IUnknown)) && !IsEqualIID(id,__uuidof(Interface))) return E_NOINTERFACE;
        *out = static_cast<Interface*>(this);
        return S_OK;
    }
    ULONG STDMETHODCALLTYPE AddRef() override { return 2; }
    ULONG STDMETHODCALLTYPE Release() override { return 1; }
};

static struct Popup : Handler<ICoreWebView2NewWindowRequestedEventHandler> {
    HRESULT STDMETHODCALLTYPE Invoke(ICoreWebView2*,ICoreWebView2NewWindowRequestedEventArgs* args) override {
        args->put_Handled(TRUE);
        LPWSTR url=nullptr;
        if(SUCCEEDED(args->get_Uri(&url)) && url) {
            if(wcsstr(url,L"https://auth.openai.com/")==url || lstrcmpW(url,L"https://github.com/runovs/Orbit-Limits")==0)
                ShellExecuteW(window,L"open",url,nullptr,nullptr,SW_SHOW);
            CoTaskMemFree(url);
        }
        return S_OK;
    }
} popup;

__CRT_UUID_DECL(ICoreWebView2NavigationCompletedEventHandler,0xd33a35bf,0x1c49,0x4f98,0x93,0xab,0x00,0x6e,0x05,0x33,0xfe,0x1c)
static bool loading=true,mini=false,wasMax=false;
static bool customChrome=true;
static RECT normalRect{};
static bool darkMenu=true;
static int visibility=100;
static void recoverVisibility(){
    if(!mini||visibility>10)return;
    visibility=100;
    SetLayeredWindowAttributes(window,0,255,LWA_ALPHA);
    if(view)view->PostWebMessageAsString(L"restore-opacity");
}
extern "C" bool mini_bounds(int mode,int* values);
static bool positioning=false;
static void rememberMini(){
    KillTimer(window,44);
    if(!mini||positioning||IsZoomed(window)||IsIconic(window))return;
    RECT rect{};
    if(!GetWindowRect(window,&rect))return;
    int data[5]={(int)rect.left,(int)rect.top,(int)(rect.right-rect.left),(int)(rect.bottom-rect.top),(int)orbitDpi(window)};
    mini_bounds(1,data);
}
static RECT fitWorkArea(RECT r){
    MONITORINFO m{sizeof(m)};
    if(!GetMonitorInfoW(MonitorFromRect(&r,MONITOR_DEFAULTTONEAREST),&m))return r;
    auto a=m.rcWork;
    LONG w=std::min(r.right-r.left,a.right-a.left),h=std::min(r.bottom-r.top,a.bottom-a.top);
    r.left=std::clamp(r.left,a.left,a.right-w);
    r.top=std::clamp(r.top,a.top,a.bottom-h);
    r.right=r.left+w;r.bottom=r.top+h;
    return r;
}
static void compactWindow(const wchar_t* msg){
    // Fixed protocol: mini:mode,pin,opacity,light.
    if(lstrlenW(msg)!=14 || msg[6]!=L',' || msg[8]!=L',' || msg[12]!=L',')return;
    bool want=msg[5]==L'1',pin=msg[7]==L'1';
    int percent=0;
    for(int i=9;i<=11;i++){
        if(msg[i]<L'0'||msg[i]>L'9')return;
        percent=percent*10+msg[i]-L'0';
    }
    if(percent>100)return;
    visibility=want?percent:100;
    darkMenu=msg[13]!=L'1';
    BOOL dark=darkMenu;
    DwmSetWindowAttribute(window,20,&dark,sizeof(dark));
    COLORREF caption=dark?RGB(24,24,24):RGB(248,248,248);
    DwmSetWindowAttribute(window,35,&caption,sizeof(caption));
    if(!mini&&!want)return;
    bool change=mini!=want;
    if(change&&want){
        wasMax=IsZoomed(window);
        if(wasMax)ShowWindow(window,SW_RESTORE);
        GetWindowRect(window,&normalRect);
    }
    if(change&&!want){rememberMini();if(IsZoomed(window))ShowWindow(window,SW_RESTORE);}
    positioning=true;
    mini=want;
    RECT rect=normalRect;
    if(change&&want){
        MONITORINFO m{sizeof(m)};GetMonitorInfoW(MonitorFromWindow(window,MONITOR_DEFAULTTONEAREST),&m);
        int dpi=orbitDpi(window);
        int width=std::min<int>(MulDiv(444,dpi,96),m.rcWork.right-m.rcWork.left);
        int height=std::min<int>(MulDiv(348,dpi,96),m.rcWork.bottom-m.rcWork.top);
        rect.left=std::clamp<LONG>(rect.right-width,m.rcWork.left,m.rcWork.right-width);
        rect.top=std::clamp<LONG>(rect.top,m.rcWork.top,m.rcWork.bottom-height);
        rect.right=rect.left+width;rect.bottom=rect.top+height;
    }
    int saved[5]={};
    bool restoring=change&&want&&mini_bounds(0,saved);
    if(restoring)rect={saved[0],saved[1],saved[0]+saved[2],saved[1]+saved[3]};
    if(change)rect=fitWorkArea(rect);
    auto ex=GetWindowLongPtrW(window,GWL_EXSTYLE);
    if(want&&percent<100){
        if(!(ex&WS_EX_LAYERED))SetWindowLongPtrW(window,GWL_EXSTYLE,ex|WS_EX_LAYERED);
        SetLayeredWindowAttributes(window,0,(BYTE)(255*percent/100),LWA_ALPHA);
    }else if(ex&WS_EX_LAYERED){
        SetLayeredWindowAttributes(window,0,255,LWA_ALPHA);
        SetWindowLongPtrW(window,GWL_EXSTYLE,ex&~WS_EX_LAYERED);
    }
    SetWindowPos(window,want&&pin?HWND_TOPMOST:HWND_NOTOPMOST,rect.left,rect.top,
        rect.right-rect.left,rect.bottom-rect.top,SWP_NOACTIVATE|(change?0:SWP_NOMOVE|SWP_NOSIZE));
    if(restoring){
        int dpi=orbitDpi(window);
        rect.right=rect.left+MulDiv(saved[2],dpi,saved[4]);
        rect.bottom=rect.top+MulDiv(saved[3],dpi,saved[4]);
        rect=fitWorkArea(rect);
        SetWindowPos(window,nullptr,rect.left,rect.top,rect.right-rect.left,rect.bottom-rect.top,SWP_NOZORDER|SWP_NOACTIVATE);
    }
    if(change&&!want&&wasMax)ShowWindow(window,SW_MAXIMIZE);
    positioning=false;
}
static void reveal(){
    if(!loading)return;
    loading=false;
    if(toggleAfterWake && view){toggleAfterWake=false;view->PostWebMessageAsString(L"toggle-mini");}
    setViewVisible(IsWindowVisible(window)&&!IsIconic(window));
    KillTimer(window,42);KillTimer(window,43);
    if(cover){DestroyWindow(cover);cover=nullptr;}
    // Initialize keyboard focus before the first interaction, never on a background launch.
    if(controller && GetForegroundWindow()==window && !IsIconic(window) && IsWindowVisible(window))
        controller->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
}
__CRT_UUID_DECL(ICoreWebView2WebMessageReceivedEventHandler,0x57213f19,0x00e6,0x49fa,0x8e,0x07,0x89,0x8e,0xa0,0x1e,0xcb,0xd2)
static struct Painted : Handler<ICoreWebView2WebMessageReceivedEventHandler>{
    HRESULT STDMETHODCALLTYPE Invoke(ICoreWebView2*,ICoreWebView2WebMessageReceivedEventArgs* args) override {
        LPWSTR msg=nullptr;
        if(SUCCEEDED(args->TryGetWebMessageAsString(&msg)) && msg){
            if(!lstrcmpW(msg,L"sleep-ok") && !IsWindowVisible(window))
                PostMessageW(window,WM_APP+86,0,0);
            if(loading && !lstrcmpW(msg,L"orbit-painted"))SetTimer(window,43,32,nullptr);
            if(!lstrcmpW(msg,L"header-min"))ShowWindow(window,SW_MINIMIZE);
            if(!lstrcmpW(msg,L"header-close"))PostMessageW(window,WM_CLOSE,0,0);
            if(!wcsncmp(msg,L"chrome:",7) && (msg[7]=='1')!=customChrome){
                customChrome=msg[7]=='1';
                SetWindowPos(window,nullptr,0,0,0,0,SWP_NOZORDER|SWP_NOMOVE|SWP_NOSIZE|SWP_NOACTIVATE|SWP_FRAMECHANGED);
            }
            if(!lstrcmpW(msg,L"header-drag")){
                POINT cursor;GetCursorPos(&cursor);
                ReleaseCapture();PostMessageW(window,WM_NCLBUTTONDOWN,HTCAPTION,MAKELPARAM(cursor.x,cursor.y));
            }
            if(!lstrcmpW(msg,L"header-zoom"))ShowWindow(window,IsZoomed(window)?SW_RESTORE:SW_MAXIMIZE);
            if(!wcsncmp(msg,L"keys:",5)){
                UnregisterHotKey(window,150);UnregisterHotKey(window,151);
                if(msg[5]=='1'){
                    if(!RegisterHotKey(window,150,MOD_CONTROL|MOD_ALT|MOD_NOREPEAT,'O')||
                       !RegisterHotKey(window,151,MOD_CONTROL|MOD_ALT|MOD_NOREPEAT,'M')){
                        UnregisterHotKey(window,150);UnregisterHotKey(window,151);
                        view->PostWebMessageAsString(L"keys-busy");
                    }
                }
            }
            if(!lstrcmpW(msg,L"clear-mini-bounds"))mini_bounds(2,nullptr);
            if(!wcsncmp(msg,L"mini:",5))compactWindow(msg);
            CoTaskMemFree(msg);
        }
        return S_OK;
    }
} painted;
static struct Loaded : Handler<ICoreWebView2NavigationCompletedEventHandler> {
    HRESULT STDMETHODCALLTYPE Invoke(ICoreWebView2*,ICoreWebView2NavigationCompletedEventArgs* args) override {
        if(!loading)return S_OK;

        BOOL ok=FALSE;
        args->get_IsSuccess(&ok);
        if(ok) SetTimer(window,43,1500,nullptr); else fail();
        return S_OK;
    }
} loaded;
static struct Ready : Handler<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler> {
    HRESULT STDMETHODCALLTYPE Invoke(HRESULT result, ICoreWebView2Controller* value) override {
        if(FAILED(result)||!value) { fail(); return S_OK; }
        controller=value;
        controller->AddRef();
        if(FAILED(controller->get_CoreWebView2(&view))) { fail(); return S_OK; }
        ICoreWebView2Settings* settings = nullptr;
        if(SUCCEEDED(view->get_Settings(&settings))) {
            settings->put_AreDefaultContextMenusEnabled(FALSE);
            settings->Release();
        }
        EventRegistrationToken token{};
        view->add_NewWindowRequested(&popup,&token);
        resize();
        view->add_WebMessageReceived(&painted,&token);
        controller->put_IsVisible(TRUE);
        resize();
        if(FAILED(view->add_NavigationCompleted(&loaded,&token)) || FAILED(view->Navigate(dashboard))) fail();
        return S_OK;
    }
} ready;

static struct Environment : Handler<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler> {
    HRESULT STDMETHODCALLTYPE Invoke(HRESULT result, ICoreWebView2Environment* value) override {
        if(FAILED(result)||!value||FAILED(value->CreateCoreWebView2Controller(window,&ready))) fail();
        return S_OK;
    }
} environment;

static void wakeView(){
    if(!sleeping)return;
    sleeping=false;loading=true;
    RECT rect{};GetClientRect(window,&rect);
    cover=CreateWindowW(L"OrbitSplash",L"",WS_CHILD|WS_VISIBLE|WS_CLIPSIBLINGS,0,0,rect.right,rect.bottom,window,nullptr,GetModuleHandleW(nullptr),nullptr);
    SetTimer(window,42,240,nullptr);
    if(FAILED(CreateCoreWebView2EnvironmentWithOptions(nullptr,webData,nullptr,&environment)))fail();
}
static void toggleMiniView(){
    if(loading||!view)toggleAfterWake=!toggleAfterWake;
    else view->PostWebMessageAsString(L"toggle-mini");
}
#include "tray.h"
static LRESULT CALLBACK events(HWND hwnd,UINT msg,WPARAM wp,LPARAM lp) {
    if(taskbarCreated && msg==taskbarCreated) {
        if(!installTray()) restoreOrbit();
        return 0;
    }
    switch(msg) {
        case WM_NCCALCSIZE:
            if(customChrome){
                // Both forms start with a RECT, including the initial WM_NCCALCSIZE.
                auto rc=reinterpret_cast<RECT*>(lp);
                LONG top=rc->top,originalLeft=rc->left;
                DefWindowProcW(hwnd,msg,wp,lp);
                // Keep the system resize margin at the same DPI on all four sides.
                const auto leftInset=rc->left-originalLeft;
                rc->top=top+(IsZoomed(hwnd)?leftInset:1);
                return 0;
            }
            break;
        case WM_NCHITTEST:
            if(customChrome&&!IsZoomed(hwnd)){
                RECT r;GetWindowRect(hwnd,&r);
                if((short)HIWORD(lp)<=r.top+1)return HTTOP;
            }
            break;
        case WM_MEASUREITEM:
            if(measureTray((MEASUREITEMSTRUCT*)lp))return TRUE;
            break;
        case WM_DRAWITEM:
            if(drawTray((DRAWITEMSTRUCT*)lp))return TRUE;
            break;
        case WM_ACTIVATE:
            if(LOWORD(wp)!=WA_INACTIVE)recoverVisibility();
            break;
        case WM_ERASEBKGND:
            if(loading)return 1;
            break;
        case WM_PAINT:
            if(loading){
                PAINTSTRUCT ps{};
                auto dc=BeginPaint(hwnd,&ps);
                RECT r;GetClientRect(hwnd,&r);
                int x=r.right/2,y=r.bottom/2;
                auto scale=[&](int n){return MulDiv(n,orbitDpi(hwnd),96);};
                SetDCBrushColor(dc,RGB(24,24,24));
                FillRect(dc,&ps.rcPaint,(HBRUSH)GetStockObject(DC_BRUSH));
                DrawIconEx(dc,x-scale(36),y-scale(66),(HICON)GetClassLongPtrW(hwnd,GCLP_HICON),scale(72),scale(72),0,nullptr,DI_NORMAL);
                auto font=CreateFontW(-scale(21),0,0,0,600,0,0,0,DEFAULT_CHARSET,0,0,CLEARTYPE_QUALITY,0,L"Segoe UI");
                auto prev=SelectObject(dc,font);
                SetTextAlign(dc,TA_CENTER);SetBkMode(dc,TRANSPARENT);SetTextColor(dc,RGB(244,244,244));
                TextOutW(dc,x,y+scale(10),L"Orbit Limits",12);
                SelectObject(dc,prev);DeleteObject(font);
                for(int i=0;i<3;i++){
                    int cx=x+scale((i-1)*13),cy=y+scale(56);
                    SetDCBrushColor(dc,(GetTickCount64()/240)%3==i?RGB(116,204,255):RGB(68,79,90));
                    SelectObject(dc,GetStockObject(NULL_PEN));SelectObject(dc,GetStockObject(DC_BRUSH));
                    Ellipse(dc,cx-scale(3),cy-scale(3),cx+scale(3),cy+scale(3));
                }
                EndPaint(hwnd,&ps);return 0;
            }
            break;
        case WM_EXITSIZEMOVE:rememberMini();break;
        case WM_DISPLAYCHANGE:
            if(mini&&!IsZoomed(hwnd)&&!IsIconic(hwnd)){
                RECT r{};GetWindowRect(hwnd,&r);r=fitWorkArea(r);
                SetWindowPos(hwnd,nullptr,r.left,r.top,r.right-r.left,r.bottom-r.top,SWP_NOACTIVATE|SWP_NOZORDER);
            }
            break;
        case WM_APP+86:
            if(!IsWindowVisible(hwnd)&&!loading&&!mini&&view){
                KillTimer(hwnd,45);
                sleeping=true;
                releaseView();
            }
            return 0;
        case WM_TIMER:
            if(wp==45){
                if(IsWindowVisible(hwnd)||sleeping)KillTimer(hwnd,45);
                else if(view&&!loading&&!mini)view->PostWebMessageAsString(L"sleep-check");
                return 0;
            }
            if(wp==44){rememberMini();return 0;}
            if(wp==43){reveal();return 0;}
            if(wp==42 && loading)InvalidateRect(cover?cover:hwnd,nullptr,FALSE);
            if(wp==41)refreshTray();
            if(wp==41 && view && IsWindowVisible(hwnd) && !IsIconic(hwnd)) view->PostWebMessageAsString(L"tick");
            return 0;
        case WM_HOTKEY:
            restoreOrbit();
            if(wp==151)toggleMiniView();
            return 0;
        case WM_APP+85: DestroyWindow(hwnd);return 0;
        case WM_CLOSE:
            if(trayMode && installTray()){ ShowWindow(hwnd,SW_HIDE); return 0; }
            break;
        case trayEvent:
            if(lp==WM_LBUTTONUP || lp==NIN_BALLOONUSERCLICK) restoreOrbit();
            if(lp==WM_RBUTTONUP) {
                POINT pt; GetCursorPos(&pt);
                auto menu=CreatePopupMenu();
                if(!menu)return 0;
                initTrayStyle(menu);
                trayItem(menu,1,english?L"Open Orbit":L"Открыть Orbit");
                trayItem(menu,3,mini?(english?L"Full window":L"Обычное окно"):(english?L"Mini mode":L"Мини-режим"));
                appendRows(menu);
                trayItem(menu,0,nullptr);
                trayItem(menu,2,english?L"Exit":L"Выйти");
                SetForegroundWindow(hwnd);
                int action=TrackPopupMenu(menu,TPM_RETURNCMD|TPM_RIGHTBUTTON,pt.x,pt.y,0,hwnd,nullptr);
                DestroyMenu(menu);
                freeTrayStyle();
                PostMessageW(hwnd,WM_NULL,0,0);
                if(action==1) restoreOrbit();
                if(action==3){restoreOrbit();toggleMiniView();}
                if(action==2) DestroyWindow(hwnd);
            }
            return 0;
        case WM_SHOWWINDOW:
            if(wp){KillTimer(hwnd,45);wakeView();}
            else SetTimer(hwnd,45,30000,nullptr);
            if(!loading)setViewVisible(wp&&!IsIconic(hwnd));
            break;
        case WM_SIZE:
            if(sleeping && IsWindowVisible(hwnd))wakeView();
            if(!loading)setViewVisible(wp!=SIZE_MINIMIZED&&IsWindowVisible(hwnd));
            if(view && wp!=SIZE_MINIMIZED)view->PostWebMessageAsString(wp==SIZE_MAXIMIZED?L"maximized":L"normal");
            if(mini&&!positioning&&wp==SIZE_RESTORED)SetTimer(hwnd,44,400,nullptr);
            resize();return 0;
        case WM_GETMINMAXINFO: {
            const UINT dpi = orbitDpi(hwnd);
            auto info = reinterpret_cast<MINMAXINFO*>(lp);
            info->ptMinTrackSize = {MulDiv(mini?354:420,dpi,96),MulDiv(mini?180:350,dpi,96)};
            return 0;
        }
        case WM_DPICHANGED: {
            auto rect = reinterpret_cast<RECT*>(lp);
            SetWindowPos(hwnd,nullptr,rect->left,rect->top,rect->right-rect->left,
                rect->bottom-rect->top,SWP_NOZORDER|SWP_NOACTIVATE);
            resize();
            return 0;
        }
        case WM_MOVE:
            if(mini&&!positioning)SetTimer(hwnd,44,400,nullptr);
            if(controller) controller->NotifyParentWindowPositionChanged();
            return 0;
        case WM_DESTROY: { rememberMini();auto icon=trayData(); Shell_NotifyIconW(NIM_DELETE,&icon); }
            releaseView();
            PostQuitMessage(0);
            return 0;
    }
    return DefWindowProcW(hwnd,msg,wp,lp);
}

static LRESULT CALLBACK splashEvents(HWND h,UINT m,WPARAM w,LPARAM l){
    if(m==WM_PAINT||m==WM_ERASEBKGND)return events(h,m,w,l);
    return DefWindowProcW(h,m,w,l);
}
extern "C" bool restart_close(){
    return PostMessageW(window,WM_APP+85,0,0)!=0;
}
extern "C" void wait_previous(DWORD pid){
    HANDLE p=OpenProcess(SYNCHRONIZE,FALSE,pid);
    if(p){WaitForSingleObject(p,15000);CloseHandle(p);}
}
extern "C" void desktop(const wchar_t* url,const wchar_t* data) {
    dashboard=url;webData=data;
    // Avoid first-interaction GPU stalls in the embedded Windows view.
    // Respect explicit WebView2 configuration, including diagnostic flags.
    constexpr auto argsKey = L"WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS";
    wchar_t flags[4096]{};
    DWORD copied = GetEnvironmentVariableW(argsKey, flags, ARRAYSIZE(flags));
    if (copied + 32 < ARRAYSIZE(flags) && !wcsstr(flags,L"--enable-gpu") && !wcsstr(flags,L"--disable-gpu")) {
        lstrcatW(flags, copied ? L" --disable-gpu-rasterization" : L"--disable-gpu-rasterization");
        SetEnvironmentVariableW(argsKey, flags);
    }
    SetEnvironmentVariableW(L"WEBVIEW2_DEFAULT_BACKGROUND_COLOR",L"FF181818");
    auto setDpi=reinterpret_cast<decltype(&SetProcessDpiAwarenessContext)>(GetProcAddress(GetModuleHandleW(L"user32.dll"),"SetProcessDpiAwarenessContext"));
    if(!setDpi || !setDpi(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2)) SetProcessDPIAware();
    CoInitializeEx(nullptr,COINIT_APARTMENTTHREADED);
    WNDCLASSW cls{};
    cls.hInstance=GetModuleHandleW(nullptr);
    cls.lpfnWndProc=events;
    cls.lpszClassName=L"OrbitLimitsDesktop";
    cls.hCursor=LoadCursorW(nullptr,MAKEINTRESOURCEW(32512));
    cls.hIcon=LoadIconW(cls.hInstance,MAKEINTRESOURCEW(1));
    cls.hbrBackground=CreateSolidBrush(RGB(24,24,24));
    RegisterClassW(&cls);
    POINT cursor{};
    GetCursorPos(&cursor);
    MONITORINFO monitor{sizeof(MONITORINFO)};
    GetMonitorInfoW(MonitorFromPoint(cursor,MONITOR_DEFAULTTOPRIMARY),&monitor);
    const RECT area = monitor.rcWork;
    const int availableWidth = area.right-area.left;
    const int availableHeight = area.bottom-area.top;
    const int dpi = orbitDpi();
    const int width = std::min<int>(MulDiv(1120,dpi,96),availableWidth*95/100);
    const int height = std::min<int>(MulDiv(790,dpi,96),availableHeight*94/100);
    window=CreateWindowW(cls.lpszClassName,L"Orbit Limits",WS_POPUP|WS_THICKFRAME|WS_SYSMENU|WS_MINIMIZEBOX|WS_MAXIMIZEBOX|WS_CLIPCHILDREN,
        area.left+(availableWidth-width)/2,area.top+(availableHeight-height)/2,width,height,nullptr,nullptr,cls.hInstance,nullptr);
    cls.lpszClassName=L"OrbitSplash";
    cls.lpfnWndProc=splashEvents;
    RegisterClassW(&cls);
    cover=CreateWindowW(cls.lpszClassName,L"",WS_CHILD|WS_VISIBLE|WS_CLIPSIBLINGS,0,0,width,height,window,nullptr,cls.hInstance,nullptr);
    SetTimer(window,42,240,nullptr);
    SetTimer(window,41,1000,nullptr);
    taskbarCreated=RegisterWindowMessageW(L"TaskbarCreated");
    bool startHidden=installTray() && wcsstr(GetCommandLineW(),L" --tray");
    BOOL dark = TRUE;
    if(FAILED(DwmSetWindowAttribute(window,20,&dark,sizeof(dark)))) DwmSetWindowAttribute(window,19,&dark,sizeof(dark));
    COLORREF caption = RGB(24,24,24);
    DwmSetWindowAttribute(window,35,&caption,sizeof(caption));
    if(startHidden)SetTimer(window,45,30000,nullptr);
    if(!startHidden){ShowWindow(window,SW_SHOW);UpdateWindow(window);if(cover)UpdateWindow(cover);}
    if(FAILED(CreateCoreWebView2EnvironmentWithOptions(nullptr,data,nullptr,&environment))) fail();
    MSG msg{};
    while(GetMessageW(&msg,nullptr,0,0)>0) { TranslateMessage(&msg); DispatchMessageW(&msg); }
    CoUninitialize();
}


#include <wincrypt.h>

// Current-user DPAPI. The caller releases output using LocalFree.
extern "C" bool profile_cipher(bool encrypt, BYTE* bytes, DWORD size, DATA_BLOB* output) {
    DATA_BLOB input{size,bytes};
    BYTE context[] = "Orbit Limits profile list v1";
    DATA_BLOB entropy{sizeof(context),context};
    if(encrypt) {
        return CryptProtectData(&input,L"Orbit Limits",&entropy,nullptr,nullptr,
                                CRYPTPROTECT_UI_FORBIDDEN,output) != FALSE;
    }
    return CryptUnprotectData(&input,nullptr,&entropy,nullptr,nullptr,
                              CRYPTPROTECT_UI_FORBIDDEN,output) != FALSE;
}
