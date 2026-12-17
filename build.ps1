$ErrorActionPreference='Stop'
$bin=(Get-Command clang++.exe).Source | Split-Path
if (!(Test-Path -LiteralPath 'Cargo.toml')) { throw 'Run build.ps1 from the Orbit Limits project root.' }
New-Item -ItemType Directory -Force work,Desktop | Out-Null
if (!(Test-Path work/wv.zip)) {
 Invoke-WebRequest https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg -OutFile work/wv.zip
}
tar.exe -xf work/wv.zip -C work build/native/include build/native/x64 LICENSE.txt NOTICE.txt
& "$bin\clang++.exe" -c -std=c++17 -fms-extensions -fno-exceptions -fno-rtti -O2 -Iwork/build/native/include -Isrc src/window.cpp -o work/window.o
if ($LASTEXITCODE) {throw 'Window build failed'}
'1 ICON "src/orbit.ico"' | Set-Content work/icon.rc
& "$bin\windres.exe" work/icon.rc -O coff -o work/icon.o
if ($LASTEXITCODE) {throw 'Icon build failed'}
$env:RUSTFLAGS="-C linker=rust-lld -C linker-flavor=ld.lld -C link-self-contained=yes"
cargo rustc --release --locked --target x86_64-pc-windows-gnu -- -C "link-arg=$PWD\work\window.o" -C "link-arg=$PWD\work\icon.o" -C "link-arg=$PWD\work\build\native\x64\WebView2Loader.dll.lib" -l ole32 -l user32 -l gdi32 -l shell32 -l uuid -l crypt32 -C "link-arg=$bin\..\x86_64-w64-mingw32\lib\libdwmapi.a"
if ($LASTEXITCODE) {throw 'Rust build failed'}
Copy-Item work/build/native/x64/WebView2Loader.dll,work/LICENSE.txt,work/NOTICE.txt,ICONS-LICENSE.txt,Manrope-LICENSE.txt,target/x86_64-pc-windows-gnu/release/orbit-limits.exe Desktop

Copy-Item LICENSE Desktop/Orbit-LICENSE.txt
