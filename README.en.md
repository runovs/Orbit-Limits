[Русский](README.md) · **English**

# Orbit Limits

[![Windows Setup](https://img.shields.io/badge/Windows%20Setup-2463EB?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/latest/download/Orbit-Limits-Setup.exe) [![Portable ZIP](https://img.shields.io/badge/Portable%20ZIP-354155?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/latest/download/Orbit-Limits-Portable.zip)

32-bit Windows · remote Codex via SSH · [Setup x86](https://github.com/runovs/Orbit-Limits/releases/latest/download/Orbit-Limits-Setup-x86.exe) · [Portable x86](https://github.com/runovs/Orbit-Limits/releases/latest/download/Orbit-Limits-Portable-x86.zip)

[All releases](https://github.com/runovs/Orbit-Limits/releases) · [Source code](src) · [MIT](LICENSE)

Orbit Limits is a Windows desktop app for comparing Codex usage across accounts. Each row shows the remaining five-hour and weekly allowances, local reset times and a countdown.

![Orbit Limits showing five profiles in dark mode](docs/orbit-1.4.0-en.png)

*Screenshots show Orbit Limits 1.4.0 with fictional accounts, generated portraits and sample usage data.*

## Mini mode

Use the corner icon or the tray menu to switch views. Pin the window above other apps and adjust opacity. At 0%, click the tray icon to restore visibility or press Esc while Orbit has focus.

<img src="docs/mini-1.4.0-en.png" width="436" alt="Pinned mini window with reset countdowns and quota estimates">

The mini window remembers its size and position, adapting to display scaling and the available work area. Resetting settings clears the saved placement. Right-click for two compact rows of icons with hints and a distinct reset avatar icon. [Mini window menu](docs/context-1.4.0-en.png)

If the browser fails to open, choose **Copy** beside the sign-in button. If clipboard access fails, press Ctrl+C to copy the selected link.

## Groups and forecasts

Right-click an account and choose **Group and label** to create a group or pick one of six colors. Combine both filters without stopping background checks. [See the group editor](docs/groups-1.4.0-en.png).

Orbit estimates when each allowance may run out using up to 30 days of profile history. Recent readings carry more weight. Long gaps and reset intervals are excluded. Estimates change with usage and appear only when enough data is available.

In Settings, follow the Windows theme or reset preferences. Resetting turns off startup and preserves accounts, labels, pins, history and encryption.

## Compare accounts

- Sort by either period or choose both to rank accounts by the smaller of their two remaining percentages.
- Right-click a row to pin, rename or remove a profile. Removing a profile from Orbit leaves the OpenAI account intact.
- Use streamer mode to mask part of each email address. Display names remain visible.
- Choose English or Russian, switch between light and dark mode and adjust or disable the snowfall.

## Background monitoring

The Rust worker checks profiles independently of window focus. Closing the window keeps Orbit in the tray by default. Click the tray icon to reopen, or right-click and choose Exit. Starting with Windows is optional and applies to this executable path only.

Choose separate Windows alerts for low and restored allowances. Bars turn red below your threshold even when notifications are off. Windows notification settings can suppress banners.

The chart button opens the last 24 hours, 7 days or 30 days of observations. Percentages show the remaining allowance. Usage sums observed drops in percentage points within each period. The history starts on the first successful check and is encrypted using Windows DPAPI. Readings are saved on changes and every 30 minutes, up to 12,000 samples per profile. No data is reconstructed while Orbit is closed.

Orbit binds each profile to its first observed email. Switching the external Codex account or connecting an already tracked email will flag a conflict. Restore the original sign-in or add a separate profile. Different workspaces with the same email are treated as duplicates.

### Monthly usage

Select **Year** to see the last 12 calendar months. Token totals come from local Codex logs. Five-hour and weekly usage comes from individual profile readings in percentage points. Select a bar to compare it with the previous month. The current month uses matching periods through the last full hour. Completed months use full totals. A dash means insufficient data or a zero baseline.

![Monthly usage](docs/year-1.4.0-en.png)

### Local tokens · 30 days

![Daily Codex token totals across accounts on this computer](docs/tokens-1.4.0-en.png)

### Profile limits · 24 hours

![Five-hour and weekly quota remaining for one profile, with usage and reset counts](docs/statistics-1.4.0-en.png)

**pp** means percentage points. A drop from 80% to 60% uses 20 pp. Orbit adds up drops across reset periods, so daily usage can exceed 100 pp.

[View the dashboard with lightning enabled](docs/lightning-1.4.0-en.png)

## Windows 10 and Windows 11

Use x64 on Intel/AMD 64-bit PCs. The x86 build includes the 32-bit WebView2 loader. Install WebView2 Runtime if missing. The official Codex CLI for Windows ships for x64 and ARM64. On a 32-bit OS, use a second computer with Codex over SSH. Local sign-in requires a compatible CLI. Windows Home may lack EFS for additional profiles. Automatic updates require system curl.

To monitor one remote account, set up a trusted SSH alias with a verified host key and key authentication. The remote shell must find a signed-in Codex CLI. Run the following in PowerShell from the Orbit directory, replacing the example alias. Select the current profile in Orbit. Set ORBIT_SSH_EXE to an absolute path for non-system OpenSSH.

```powershell
$env:ORBIT_SSH_HOST = "my-codex-pc"
.\orbit-limits.exe
```

In Settings, choose Lightning or Snow and adjust the speed.



You need WebView2 Runtime and Codex CLI. If Orbit cannot find Codex, set ORBIT_CODEX_EXE to the full path of codex.exe.

Choose **Windows Setup** for shortcuts or extract the entire **Portable ZIP** into a writable folder. Keep WebView2Loader.dll beside the executable. Close Orbit before switching builds.

Connect the current Codex session or click **Add account** to sign in through OpenAI. Usage refreshes every 1–60 seconds depending on your settings. Orbit slows down requests after errors.

**Moving from early preview builds released before 1.0.0?** Install stable 1.4.1 manually once. Keep your portable Data folder private and in place.

## Security

Orbit verifies the Ed25519 signature of each in-app update before replacing the executable. The signature covers the version and the executable. If verification fails, Orbit stops the update.

The Windows installers and Portable executables for 1.4.1 have no Authenticode signature. Windows may show an unknown publisher warning. Download builds from [GitHub Releases](https://github.com/runovs/Orbit-Limits/releases).

## Updates

Orbit checks GitHub Releases on startup and every 10 minutes when enabled. After confirmation it verifies an Ed25519 signature before replacing the executable. After installing an update, choose **Restart** in Settings or on the update banner. Dependency changes may require a new installer.

Each release includes version.txt, orbit-limits.exe and orbit-limits.sig. The signed message consists of the UTF-8 string “Orbit Limits X.Y.Z”, a line feed and the executable bytes. Forks should set ORBIT_REPOSITORY at build time and replace src/release.pub with their own public key.

## Local data

Orbit listens on 127.0.0.1 port 48263 while open. Installed builds use %LOCALAPPDATA%\Orbit Limits. Portable builds use Data next to portable.ini. Never share a working Data folder.

Windows DPAPI protects the profile list, custom names and local avatars. Additional profiles require NTFS with EFS. Programs running under your Windows account can access decrypted data. The current Codex session uses Codex’s own credential storage.

## Build

For x86, add the i686-pc-windows-gnullvm Rust target, run `./build.ps1 x86` and `makensis.exe /DX86 installer.nsi`. Output goes to Desktop-x86.

Use PowerShell 7, Rust stable for x86_64-pc-windows-gnu and LLVM-MinGW with clang++, dlltool and windres on PATH. Run `./build.ps1` from the project root. It downloads the WebView2 SDK from NuGet. Run `makensis.exe installer.nsi` for the installer or add portable.ini to a clean copy of Desktop before zipping it.

## Windows code signing

After building, use `./sign.ps1 -Arch x64 -Thumbprint <certificate>` or select x86. Requires a trusted code signing certificate in CurrentUser/My, SignTool and NSIS. Generate Ed25519 update signatures only after Authenticode signing. When building signed packages, include the signed executable in the ZIP. Signing alone cannot guarantee SmartScreen reputation.

## License

© 2026 [runovs](https://github.com/runovs). [MIT](LICENSE). See ICONS-LICENSE.txt and Manrope-LICENSE.txt for third-party terms. WebView2 notices ship with the binaries.
