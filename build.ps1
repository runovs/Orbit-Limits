param([ValidateSet("x64","x86")] [string]$Arch="x64")
$ErrorActionPreference='Stop'
$cpu=if($Arch -eq 'x86'){'i686'}else{'x86_64'}
$out=if($Arch -eq 'x86'){'Desktop-x86'}else{'Desktop'}
$target=if($Arch -eq "x86"){"i686-pc-windows-gnullvm"}else{"x86_64-pc-windows-gnu"}
$prefix="$cpu-w64-mingw32"
if (!(Test-Path Cargo.toml)) {throw 'Run from the Orbit project root'}
New-Item -ItemType Directory -Force work,$out | Out-Null
if (!(Test-Path work/wv.zip)) {
 Invoke-WebRequest https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg -OutFile work/wv.zip
}
tar.exe -xf work/wv.zip -C work build/native/include "build/native/$Arch" LICENSE.txt NOTICE.txt
if ($LASTEXITCODE) {throw 'SDK extraction failed'}
& "$prefix-clang++.exe" -c -std=c++17 -fms-extensions -fno-exceptions -fno-rtti -O2 -Iwork/build/native/include -Isrc src/window.cpp -o "work/window-$Arch.o"
if ($LASTEXITCODE) {throw 'Window build failed'}
'1 ICON "src/orbit.ico"' | Set-Content work/icon.rc
& "$prefix-windres.exe" work/icon.rc -O coff -o "work/icon-$Arch.o"
if ($LASTEXITCODE) {throw 'Icon build failed'}
$llvm=Split-Path (Split-Path (Get-Command "$prefix-clang.exe").Source)
& {
 $c=$rt="x86_64"
 $dir="$PWD/work/$c"
 New-Item -ItemType Directory -Force $dir | Out-Null
 Copy-Item "$llvm/lib/clang/*/lib/windows/libclang_rt.builtins-$rt.a" "$dir/libgcc.a"
 Copy-Item "$llvm/$c-w64-mingw32/lib/libunwind.a" "$dir/libgcc_eh.a"
}
$env:LIBRARY_PATH="$PWD/work/x86_64"
$env:RUSTFLAGS="-C linker=$prefix-clang.exe -C linker-flavor=gcc -C link-self-contained=no "
if($Arch -eq "x64"){$env:RUSTFLAGS+="-Lnative=work/x86_64"}
cargo rustc --bin orbit-limits --release --locked --target $target -- -C "link-arg=$PWD/work/window-$Arch.o" -C "link-arg=$PWD/work/icon-$Arch.o" -C "link-arg=$PWD/work/build/native/$Arch/WebView2Loader.dll.lib" -l ole32 -l user32 -l gdi32 -l shell32 -l uuid -l crypt32 -l dwmapi
if ($LASTEXITCODE) {throw 'Rust build failed'}
$targetDir=if($env:CARGO_TARGET_DIR){$env:CARGO_TARGET_DIR}else{'target'}
Copy-Item "work/build/native/$Arch/WebView2Loader.dll",work/LICENSE.txt,work/NOTICE.txt,ICONS-LICENSE.txt,Manrope-LICENSE.txt,"$targetDir/$target/release/orbit-limits.exe" $out
Copy-Item LICENSE "$out/Orbit-LICENSE.txt"
