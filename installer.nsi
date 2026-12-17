Unicode True
!include "MUI2.nsh"
Name "Orbit Limits"
!ifdef X86
OutFile "Orbit-Limits-Setup-x86.exe"
!define APPDIR "Desktop-x86"
!else
OutFile "Orbit-Limits-Setup.exe"
!define APPDIR "Desktop"
!endif
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Orbit Limits"
Icon "src\orbit.ico"
UninstallIcon "src\orbit.ico"
SetCompressor /SOLID lzma
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\orbit-limits.exe"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Russian"
!insertmacro MUI_LANGUAGE "English"

Section "Orbit Limits"
  SetOutPath "$INSTDIR"
  File /oname=Orbit-Saturn-120.ico "src\orbit.ico"
  File "${APPDIR}\orbit-limits.exe"
  File "${APPDIR}\WebView2Loader.dll"
  File "${APPDIR}\LICENSE.txt"
  File "${APPDIR}\NOTICE.txt"
  File "${APPDIR}\Manrope-LICENSE.txt"
  File "${APPDIR}\ICONS-LICENSE.txt"
  File "${APPDIR}\Orbit-LICENSE.txt"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
!ifndef TEST_INSTALL
  CreateShortcut "$SMPROGRAMS\Orbit Limits.lnk" "$INSTDIR\orbit-limits.exe" "" "$INSTDIR\Orbit-Saturn-120.ico" 0
  CreateShortcut "$DESKTOP\Orbit Limits.lnk" "$INSTDIR\orbit-limits.exe" "" "$INSTDIR\Orbit-Saturn-120.ico" 0
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\OrbitLimits" "DisplayName" "Orbit Limits"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\OrbitLimits" "DisplayVersion" "1.2.0"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\OrbitLimits" "DisplayIcon" "$INSTDIR\orbit-limits.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\OrbitLimits" "UninstallString" '"$INSTDIR\Uninstall.exe"'
!endif
SectionEnd

Section "Uninstall"
  ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Orbit Limits"
  StrCmp $0 '"$INSTDIR\orbit-limits.exe" --tray' 0 +2
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Orbit Limits"
  Delete "$INSTDIR\Orbit-Saturn-120.ico"
  Delete "$INSTDIR\orbit-limits.exe"
  Delete "$INSTDIR\WebView2Loader.dll"
  Delete "$INSTDIR\NOTICE.txt"
  Delete "$INSTDIR\Manrope-LICENSE.txt"
  Delete "$INSTDIR\LICENSE.txt"
  Delete "$INSTDIR\ICONS-LICENSE.txt"
  Delete "$INSTDIR\Orbit-LICENSE.txt"
  Delete "$INSTDIR\Uninstall.exe"
!ifndef TEST_INSTALL
  Delete "$DESKTOP\Orbit Limits.lnk"
  Delete "$SMPROGRAMS\Orbit Limits.lnk"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\OrbitLimits"
!endif
  RMDir "$INSTDIR"
SectionEnd
