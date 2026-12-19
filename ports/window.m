#import <Cocoa/Cocoa.h>
#import <malloc/malloc.h>
#import <WebKit/WebKit.h>

#import <Carbon/Carbon.h>
extern int orbit_command(void);
static EventHotKeyRef keys[2];
static OSStatus shortcut(EventHandlerCallRef handler,EventRef event,void *context){
    EventHotKeyID key;
    if(GetEventParameter(event,kEventParamDirectObject,typeEventHotKeyID,NULL,sizeof(key),NULL,&key)!=noErr||key.signature!='Orbt')return eventNotHandledErr;
    id target=(__bridge id)context;
    [NSApp sendAction:key.id==2?@selector(toggleMini:):@selector(restore:) to:target from:nil];
    return noErr;
}
static void shortcuts(BOOL on, WKWebView *view){
    if((keys[0]!=NULL)==on)return;
    for(int i=0;i<2;++i){
        if(!on){if(keys[i])UnregisterEventHotKey(keys[i]);keys[i]=NULL;continue;}
        EventHotKeyID key={'Orbt',i+1};
        if(RegisterEventHotKey(i?kVK_ANSI_M:kVK_ANSI_O,controlKey|optionKey,key,GetApplicationEventTarget(),0,&keys[i])!=noErr){
            if(keys[0])UnregisterEventHotKey(keys[0]);
            keys[0]=NULL;keys[1]=NULL;
            [view evaluateJavaScript:@"window.orbitNative?.('busy')" completionHandler:nil];return;
        }
    }
}
extern int orbit_state(void);
extern int orbit_en(void);
extern int orbit_hide(void);
extern int orbit_tray_rows(unichar *,size_t);
@interface OrbitDelegate : NSObject <NSWindowDelegate, WKNavigationDelegate, WKUIDelegate, NSApplicationDelegate>
@property(nonatomic,assign) BOOL compact;
@property(nonatomic,strong) WKWebView *web;
@property(nonatomic,assign) BOOL restoring;
@property(nonatomic,assign) BOOL retried;
@property(nonatomic,assign) NSTimeInterval retryAt;
@property(nonatomic,assign) BOOL pendingMini;
@property(nonatomic,assign) NSTimeInterval deadline;
- (void)attach;
@property(nonatomic,strong) NSURL *start;
@property(nonatomic,strong) NSStatusItem *item;
@property(nonatomic,weak) NSWindow *window;
@end

@implementation OrbitDelegate
- (void)attach {
    if(self.web)return;
    @autoreleasepool {
        WKWebViewConfiguration *config = [WKWebViewConfiguration new];
        config.websiteDataStore = WKWebsiteDataStore.nonPersistentDataStore;
        self.restoring=YES;
        self.retried=NO;
        self.retryAt=0;
        self.web=[[WKWebView alloc] initWithFrame:self.window.contentView.bounds configuration:config];
        self.web.navigationDelegate=self;
        self.web.UIDelegate=self;
        self.window.contentView=self.web;
        [self.web loadRequest:[NSURLRequest requestWithURL:self.start]];
    }
}
- (void)unload {
    if(self.window.visible || self.compact || !self.deadline || !self.web)return;
    self.deadline=0;
    [self.window makeFirstResponder:nil];
    self.window.initialFirstResponder=nil;
    [self.web stopLoading];
    self.web.navigationDelegate=nil;
    self.web.UIDelegate=nil;
    NSView *placeholder=[[NSView alloc] initWithFrame:self.web.bounds];
    self.window.contentView=placeholder;
    [self.web removeFromSuperview];
    self.web=nil;
    // Run once, after WebKit has drained its asynchronous teardown.
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 2LL*NSEC_PER_SEC), dispatch_get_main_queue(), ^{
        if(!self.web && !self.window.visible)malloc_zone_pressure_relief(NULL,0);
    });
}
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)webView {
    if(webView!=self.web || self.retried)return;
    self.restoring=YES;
    self.retried=YES;
    [webView loadRequest:[NSURLRequest requestWithURL:self.start]];
}
- (void)webView:(WKWebView *)webView runOpenPanelWithParameters:(WKOpenPanelParameters *)parameters
 initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(NSArray<NSURL *> *))completionHandler {
    NSOpenPanel *panel=NSOpenPanel.openPanel;
    panel.canChooseDirectories=NO;
    panel.allowsMultipleSelection=NO;
    [panel beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse result){
        completionHandler(result==NSModalResponseOK ? panel.URLs : nil);
    }];
}
- (BOOL)windowShouldClose:(NSWindow *)window {
    if(!orbit_hide() || !self.item.visible)return YES;
    [window orderOut:nil];
    self.deadline=NSProcessInfo.processInfo.systemUptime+30;
    return NO;
}
- (void)toggleMini:(id)sender {
    [self restore:nil];
    if(self.restoring){self.pendingMini=!self.pendingMini;return;}
    [self.web evaluateJavaScript:@"window.orbitNative?.('mini')" completionHandler:nil];
}
- (void)trayClick:(id)sender {
    if(NSApp.currentEvent.type!=NSEventTypeRightMouseUp){[self restore:nil];return;}
    BOOL en=orbit_en();
    NSMenu *popup=[NSMenu new];
    popup.autoenablesItems=NO;
    [popup addItemWithTitle:en?@"Open Orbit":@"Открыть Orbit" action:@selector(restore:) keyEquivalent:@""].target=self;
    NSString *toggle=self.compact?(en?@"Full window":@"Обычное окно"):(en?@"Mini mode":@"Мини-режим");
    [popup addItemWithTitle:toggle action:@selector(toggleMini:) keyEquivalent:@""].target=self;
    unichar buffer[2048];
    int len=orbit_tray_rows(buffer,2048);
    if(len>0){
        [popup addItem:NSMenuItem.separatorItem];
        NSString *text=[NSString stringWithCharacters:buffer length:len];
        for(NSString *row in [text componentsSeparatedByString:@"\n"]){
            if(row.length)[popup addItemWithTitle:row action:@selector(restore:) keyEquivalent:@""].target=self;
        }
    }
    [popup addItem:NSMenuItem.separatorItem];
    [popup addItemWithTitle:en?@"Quit":@"Выйти" action:@selector(terminate:) keyEquivalent:@"q"].target=NSApp;
    [popup popUpMenuPositioningItem:nil atLocation:NSMakePoint(0,0) inView:self.item.button];
}
- (void)restore:(id)sender {
    self.deadline=0;
    BOOL reopening=!self.web;
    [self attach];
    if(reopening)self.retryAt=NSProcessInfo.processInfo.systemUptime+10;
    if(self.window.alphaValue==0){
        self.window.alphaValue=1;
        [(WKWebView*)self.window.contentView evaluateJavaScript:@"window.orbitNative?.('visible')" completionHandler:nil];
    }
    [self.window deminiaturize:nil];
    [self.window makeKeyAndOrderFront:nil];
    [NSApp activateIgnoringOtherApps:YES];
}
- (BOOL)applicationShouldHandleReopen:(NSApplication *)app hasVisibleWindows:(BOOL)visible {
    [self restore:nil];return YES;
}
- (void)windowWillClose:(NSNotification *)note { [NSApp terminate:nil]; }
- (void)webView:(WKWebView *)webView decidePolicyForNavigationAction:(WKNavigationAction *)action
 decisionHandler:(void (^)(WKNavigationActionPolicy))handler {
    NSURL *url = action.request.URL;
    BOOL local = [url.scheme isEqual:self.start.scheme] && [url.host isEqual:self.start.host]
        && [url.port isEqual:self.start.port] && [url.path isEqual:@"/"];
    handler(local ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}
@end

void orbit_macos(const char *url) {
    @autoreleasepool {
        NSApplication *app = [NSApplication sharedApplication];
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        __attribute__((objc_precise_lifetime)) OrbitDelegate *delegate = [OrbitDelegate new];
        delegate.start = [NSURL URLWithString:[NSString stringWithUTF8String:url]];
        NSRect screen = NSScreen.mainScreen.visibleFrame;
        NSRect rect = NSMakeRect(0,0,MIN(1120,screen.size.width*.95),MIN(790,screen.size.height*.9));
        NSWindowStyleMask style = NSWindowStyleMaskTitled | NSWindowStyleMaskClosable |
            NSWindowStyleMaskResizable | NSWindowStyleMaskMiniaturizable;
        __attribute__((objc_precise_lifetime)) NSWindow *win = [[NSWindow alloc]
            initWithContentRect:rect styleMask:(style|NSWindowStyleMaskFullSizeContentView) backing:NSBackingStoreBuffered defer:NO];
        win.titleVisibility=NSWindowTitleHidden;
        win.titlebarAppearsTransparent=YES;
        [win standardWindowButton:NSWindowCloseButton].hidden=YES;
        [win standardWindowButton:NSWindowMiniaturizeButton].hidden=YES;
        [win standardWindowButton:NSWindowZoomButton].hidden=YES;
        win.releasedWhenClosed = NO;
        win.title = @"Orbit Limits";
        win.delegate = delegate;
        app.delegate=delegate;
        NSMenu *bar=[NSMenu new];
        NSMenuItem *root=[NSMenuItem new];
        [bar addItem:root];
        NSMenu *menu=[NSMenu new];
        [menu addItemWithTitle:@"Quit Orbit Limits" action:@selector(terminate:) keyEquivalent:@"q"];
        root.submenu=menu;
        app.mainMenu=bar;
        delegate.window=win;
        delegate.item=[NSStatusBar.systemStatusBar statusItemWithLength:NSVariableStatusItemLength];
        delegate.item.button.image=[NSImage imageWithSystemSymbolName:@"circle.hexagongrid" accessibilityDescription:@"Orbit Limits"];
        delegate.item.button.target=delegate;
        delegate.item.button.action=@selector(trayClick:);
        [delegate.item.button sendActionOn:NSEventMaskLeftMouseUp|NSEventMaskRightMouseUp];
        [NSTimer scheduledTimerWithTimeInterval:2 repeats:YES block:^(NSTimer *timer){
            unichar buf[2048];
            int len=orbit_tray_rows(buf,2048);
            if(len>=0)delegate.item.button.toolTip=len?[NSString stringWithCharacters:buf length:len]:@"Orbit Limits";
        }];
        win.contentMinSize = NSMakeSize(420,350);
        @autoreleasepool {
        [delegate attach];
        EventTypeSpec spec={kEventClassKeyboard,kEventHotKeyPressed};
        InstallApplicationEventHandler(shortcut,1,&spec,(__bridge void*)delegate,NULL);
        [NSEvent addLocalMonitorForEventsMatchingMask:NSEventMaskLeftMouseDown handler:^NSEvent *(NSEvent *e){
            NSPoint point=e.locationInWindow;
            if(e.window==win && point.y>NSHeight(win.contentView.bounds)-30 && point.x<NSWidth(win.contentView.bounds)-138){
                if(e.clickCount==2)[win zoom:nil];else [win performWindowDragWithEvent:e];
                return nil;
            }
            return e;
        }];
        [win center];
        [win makeKeyAndOrderFront:nil];

        [app activateIgnoringOtherApps:YES];
        }
        __block BOOL small=NO;
        __block NSRect normal=win.frame, mini=NSZeroRect;
        NSString *boundsKey=@"OrbitMiniBounds";
        mini=NSRectFromString([NSUserDefaults.standardUserDefaults stringForKey:boundsKey]?:@"");
        __block BOOL zoomed=NO;
        __block int ticks=0;
        [NSTimer scheduledTimerWithTimeInterval:0.05 repeats:YES block:^(NSTimer *timer){
            @autoreleasepool {
            WKWebView *view=delegate.web;
            if(view && delegate.retryAt && delegate.restoring && !delegate.retried && win.visible && NSProcessInfo.processInfo.systemUptime>=delegate.retryAt){
                delegate.retried=YES;
                [view loadRequest:[NSURLRequest requestWithURL:delegate.start]];
            }
            if(delegate.deadline && !delegate.compact && !win.visible && NSProcessInfo.processInfo.systemUptime>=delegate.deadline){
                delegate.deadline=NSProcessInfo.processInfo.systemUptime+30;
                [view evaluateJavaScript:@"window.orbitNative?.('sleep')" completionHandler:nil];
            }
            int cmd;
            while((cmd=orbit_command())){
                switch(cmd){
                    case 8:[delegate unload];break;
                    case 9:
                        delegate.restoring=NO;delegate.retried=NO;
                        if(win.zoomed)[view evaluateJavaScript:@"window.orbitNative?.('zoom')" completionHandler:nil];
                        if(delegate.pendingMini){delegate.pendingMini=NO;[delegate toggleMini:nil];}
                        break;
                    case 1:[win miniaturize:nil];break;
                    case 2:[win zoom:nil];break;
                    case 3:[win performClose:nil];break;
                    case 5:case 6:shortcuts(cmd==5,view);break;
                    case 7:mini=NSZeroRect;[NSUserDefaults.standardUserDefaults removeObjectForKey:boundsKey];break;
                }
            }
            if(zoomed!=win.zoomed){
                zoomed=win.zoomed;
                [view evaluateJavaScript:zoomed?@"window.orbitNative?.('zoom')":@"window.orbitNative?.('normal')" completionHandler:nil];
            }
            if(small && ++ticks%10==0 && !NSEqualRects(mini,win.frame)&&!zoomed){
                mini=win.frame;
                [NSUserDefaults.standardUserDefaults setObject:NSStringFromRect(mini) forKey:boundsKey];
            }
            int state=orbit_state();
            if(state<0)return;
            if(((state&512)!=0)!=small){
                if(small){mini=win.frame;[win setFrame:normal display:YES];}
                else{
                    normal=win.frame;
                    if(NSIsEmptyRect(mini))mini=NSMakeRect(NSMinX(normal),NSMaxY(normal)-350,430,350);
                    [win setFrame:[win constrainFrameRect:mini toScreen:win.screen] display:YES];
                }
                small=!small;delegate.compact=small;
            }
            win.level=(state&256)?NSFloatingWindowLevel:NSNormalWindowLevel;
            win.alphaValue=small?(state&255)/100.0:1.0;
            }
        }];
        [app run];
    }
}
