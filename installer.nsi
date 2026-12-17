Unicode True
!include "MUI2.nsh"
Name "Orbit Limits"
OutFile "Orbit-Limits-Setup.exe"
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
  File "Desktop\orbit-limits.exe"
  File "Desktop\WebView2Loader.dll"
  File "Desktop\LICENSE.txt"
  File "Desktop\NOTICE.txt"
  File "Desktop\Manrope-LICENSE.txt"
  File "Desktop\ICONS-LICENSE.txt"
  File "Desktop\Orbit-LICENSE.txt"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
!ifndef TEST_INSTALL
  CreateShortcut "$SMPROGRAMS\Orbit Limits.lnk" "$INSTDIR\orbit-limits.exe"
  CreateShortcut "$DESKTOP\Orbit Limits.lnk" "$INSTDIR\orbit-limits.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\OrbitLimits" "DisplayName" "Orbit Limits"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\OrbitLimits" "DisplayVersion" "1.4.2"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\OrbitLimits" "DisplayIcon" "$INSTDIR\orbit-limits.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\OrbitLimits" "UninstallString" '"$INSTDIR\Uninstall.exe"'
!endif
SectionEnd

Section "Uninstall"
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
