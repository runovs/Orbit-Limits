[Русский](README.md) · **English**

# Orbit Limits

[![Windows Setup](https://img.shields.io/badge/Windows%20Setup-2463EB?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/latest/download/Orbit-Limits-Setup.exe) [![Portable ZIP](https://img.shields.io/badge/Portable%20ZIP-354155?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/latest/download/Orbit-Limits-Portable.zip)

[All releases](https://github.com/runovs/Orbit-Limits/releases) · [Source code](src) · [MIT](LICENSE)

Orbit Limits is a Windows desktop app for comparing Codex usage across accounts. Each row shows the remaining five-hour and weekly allowances, local reset times and a countdown.

![Orbit Limits showing five profiles in dark mode](docs/orbit.png)

*The screenshot uses fictional profiles, generated portraits and sample limits.*

## Compare accounts

- Sort by either period or choose both to rank accounts by the smaller of their two remaining percentages.
- Right-click a row to pin, rename or remove a profile. Removing a profile from Orbit leaves the OpenAI account intact.
- Use streamer mode to mask part of each email address. Display names remain visible.
- Choose English or Russian, switch between light and dark mode and adjust or disable the snowfall.

## Install on Windows x64

You need WebView2 Runtime and Codex CLI. If Orbit cannot find Codex, set ORBIT_CODEX_EXE to the full path of codex.exe.

Choose **Windows Setup** for shortcuts or extract the entire **Portable ZIP** into a writable folder. Keep WebView2Loader.dll beside the executable. Close Orbit before switching builds.

Connect the current Codex session or click **Add account** to sign in through OpenAI. Usage refreshes every 1–60 seconds depending on your settings. Orbit slows down requests after errors.

**Moving from preview builds 1.4.1 or 1.4.2?** Install stable 1.0.0 manually once. Keep your portable Data folder private and in place.

## Updates

Orbit checks GitHub Releases on startup and every six hours, retrying after 15 minutes on failure. It verifies an Ed25519 signature before replacing the executable. Restart Orbit to use the new version. Dependency changes may require a new installer.

Each release includes version.txt, orbit-limits.exe and orbit-limits.sig. The signed message consists of the UTF-8 string “Orbit Limits X.Y.Z”, a line feed and the executable bytes. Forks should set ORBIT_REPOSITORY at build time and replace src/release.pub with their own public key.

## Local data

Orbit listens on 127.0.0.1 port 48263 while open. Installed builds use %LOCALAPPDATA%\Orbit Limits. Portable builds use Data next to portable.ini. Never share a working Data folder.

Windows DPAPI protects the profile list, custom names and local avatars. Additional profiles require NTFS with EFS. Programs running under your Windows account can access decrypted data. The current Codex session uses Codex’s own credential storage.

## Build

Use PowerShell 7, Rust stable for x86_64-pc-windows-gnu and LLVM-MinGW with clang++, dlltool and windres on PATH. Run `./build.ps1` from the project root. It downloads the WebView2 SDK from NuGet. Run `makensis.exe installer.nsi` for the installer or add portable.ini to a clean copy of Desktop before zipping it.

## License

© 2026 [runovs](https://github.com/runovs). [MIT](LICENSE). See ICONS-LICENSE.txt and Manrope-LICENSE.txt for third-party terms. WebView2 notices ship with the binaries.
