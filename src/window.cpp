#define _WIN32_WINNT 0x0A00
#define NTDDI_VERSION 0x0A000006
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
static const wchar_t* dashboard;

static void fail() {
    MessageBoxW(window,L"Could not initialize Microsoft Edge WebView2 Runtime.",L"Orbit Limits",MB_ICONERROR);
    DestroyWindow(window);
}

static void resize() {
    RECT bounds;
    GetClientRect(window,&bounds);
    if(controller) controller->put_Bounds(bounds);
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
            if(wcsstr(url,L"https://auth.openai.com/")==url)
                ShellExecuteW(window,L"open",url,nullptr,nullptr,SW_SHOW);
            CoTaskMemFree(url);
        }
        return S_OK;
    }
} popup;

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
        view->Navigate(dashboard);
        controller->put_IsVisible(TRUE);
        return S_OK;
    }
} ready;

static struct Environment : Handler<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler> {
    HRESULT STDMETHODCALLTYPE Invoke(HRESULT result, ICoreWebView2Environment* value) override {
        if(FAILED(result)||!value||FAILED(value->CreateCoreWebView2Controller(window,&ready))) fail();
        return S_OK;
    }
} environment;

#include "tray.h"
static LRESULT CALLBACK events(HWND hwnd,UINT msg,WPARAM wp,LPARAM lp) {
    if(taskbarCreated && msg==taskbarCreated) {
        if(!installTray()) restoreOrbit();
        return 0;
    }
    switch(msg) {
        case WM_TIMER:
            if(wp==41 && view && IsWindowVisible(hwnd) && !IsIconic(hwnd)) view->PostWebMessageAsString(L"tick");
            return 0;
        case WM_CLOSE:
            if(trayMode && installTray()){ ShowWindow(hwnd,SW_HIDE); return 0; }
            break;
        case trayEvent:
            if(lp==WM_LBUTTONUP || lp==NIN_BALLOONUSERCLICK) restoreOrbit();
            if(lp==WM_RBUTTONUP) {
                POINT pt; GetCursorPos(&pt);
                auto menu=CreatePopupMenu();
                AppendMenuW(menu,MF_STRING,1,english?L"Open Orbit":L"Открыть Orbit");
                AppendMenuW(menu,MF_SEPARATOR,0,nullptr);
                AppendMenuW(menu,MF_STRING,2,english?L"Exit":L"Выйти");
                SetForegroundWindow(hwnd);
                int action=TrackPopupMenu(menu,TPM_RETURNCMD|TPM_RIGHTBUTTON,pt.x,pt.y,0,hwnd,nullptr);
                DestroyMenu(menu);
                PostMessageW(hwnd,WM_NULL,0,0);
                if(action==1) restoreOrbit();
                if(action==2) DestroyWindow(hwnd);
            }
            return 0;
        case WM_SIZE: resize(); return 0;
        case WM_GETMINMAXINFO: {
            const UINT dpi = orbitDpi(hwnd);
            auto info = reinterpret_cast<MINMAXINFO*>(lp);
            info->ptMinTrackSize = {MulDiv(420,dpi,96),MulDiv(350,dpi,96)};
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
            if(controller) controller->NotifyParentWindowPositionChanged();
            return 0;
        case WM_DESTROY: { auto icon=trayData(); Shell_NotifyIconW(NIM_DELETE,&icon); }
            if(view) view->Release();
            if(controller) { controller->Close(); controller->Release(); }
            PostQuitMessage(0);
            return 0;
    }
    return DefWindowProcW(hwnd,msg,wp,lp);
}

extern "C" void desktop(const wchar_t* url,const wchar_t* data) {
    dashboard=url;
    auto setDpi=reinterpret_cast<decltype(&SetProcessDpiAwarenessContext)>(GetProcAddress(GetModuleHandleW(L"user32.dll"),"SetProcessDpiAwarenessContext"));
    if(!setDpi || !setDpi(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2)) SetProcessDPIAware();
    CoInitializeEx(nullptr,COINIT_APARTMENTTHREADED);
    WNDCLASSW cls{};
    cls.hInstance=GetModuleHandleW(nullptr);
    cls.lpfnWndProc=events;
    cls.lpszClassName=L"OrbitLimitsDesktop";
    cls.hCursor=LoadCursorW(nullptr,MAKEINTRESOURCEW(32512));
    cls.hIcon=LoadIconW(cls.hInstance,MAKEINTRESOURCEW(1));
    cls.hbrBackground=(HBRUSH)GetStockObject(BLACK_BRUSH);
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
    window=CreateWindowW(cls.lpszClassName,L"Orbit Limits",WS_OVERLAPPEDWINDOW|WS_VISIBLE,
        area.left+(availableWidth-width)/2,area.top+(availableHeight-height)/2,width,height,nullptr,nullptr,cls.hInstance,nullptr);
    SetTimer(window,41,1000,nullptr);
    taskbarCreated=RegisterWindowMessageW(L"TaskbarCreated");
    if(installTray() && wcsstr(GetCommandLineW(),L" --tray")) ShowWindow(window,SW_HIDE);
    BOOL dark = TRUE;
    if(FAILED(DwmSetWindowAttribute(window,20,&dark,sizeof(dark)))) DwmSetWindowAttribute(window,19,&dark,sizeof(dark));
    COLORREF caption = RGB(24,24,24);
    DwmSetWindowAttribute(window,35,&caption,sizeof(caption));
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
