[Русский](README.md) · **English**

<p align="center">
  <img src="src/logo.png" width="166" alt="Orbit Limits" />
</p>
<h1 align="center">Orbit Limits</h1>
<p align="center"><strong>Track Codex limits across accounts in one window</strong></p>
<p align="center">
  <a href="https://github.com/runovs/Orbit-Limits/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/runovs/Orbit-Limits?color=1677df" /></a>
  <a href="src"><img alt="Rust" src="https://img.shields.io/badge/code-Rust-b95730?logo=rust" /></a>
  <a href="https://github.com/runovs/Orbit-Limits/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/runovs/Orbit-Limits/total?color=09846e" /></a>
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/license-MIT-7057ca" /></a>
  <a href="CHANGELOG-1.5.0.md#changes-since-141"><img alt="Changelog" src="https://img.shields.io/badge/notes-1.5.0-246782" /></a>
</p>

**Orbit Limits** is a desktop app for Windows, macOS and Linux that compares Codex usage across accounts. Each row shows the remaining five-hour and weekly allowances, local reset times and a countdown.

## Download Orbit Limits

| Platform | Architecture | Download |
| --- | --- | --- |
| **Windows** | x64 · Intel / AMD | [![Windows x64 Setup](docs/buttons/setup.svg)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.0/Orbit-Limits-1.5.0-Windows-x64-Setup.exe) [![Windows x64 Portable](docs/buttons/portable.svg)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.0/Orbit-Limits-1.5.0-Windows-x64-Portable.zip) |
| **Windows** | x86 · 32-bit | [![Windows x86 Setup](docs/buttons/setup.svg)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.0/Orbit-Limits-1.5.0-Windows-x86-Setup.exe) [![Windows x86 Portable](docs/buttons/portable.svg)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.0/Orbit-Limits-1.5.0-Windows-x86-Portable.zip) |
| **macOS** | Apple Silicon | [![macOS arm64 DMG](docs/buttons/dmg.svg)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.0/Orbit-Limits-1.5.0-macOS-arm64.dmg) |
| **macOS** | Intel | [![macOS x64 DMG](docs/buttons/dmg.svg)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.0/Orbit-Limits-1.5.0-macOS-x64.dmg) |
| **Linux** | x64 · Intel / AMD | [![Linux x64 DEB](docs/buttons/deb.svg)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.0/Orbit-Limits-1.5.0-Linux-x64.deb) [![Linux x64 RPM](docs/buttons/rpm.svg)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.0/Orbit-Limits-1.5.0-Linux-x64.rpm) [![Linux x64 TAR.GZ](docs/buttons/tar.gz.svg)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.0/Orbit-Limits-1.5.0-Linux-x64.tar.gz) |
| **Linux** | ARM64 | [![Linux arm64 DEB](docs/buttons/deb.svg)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.0/Orbit-Limits-1.5.0-Linux-arm64.deb) [![Linux arm64 RPM](docs/buttons/rpm.svg)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.0/Orbit-Limits-1.5.0-Linux-arm64.rpm) [![Linux arm64 TAR.GZ](docs/buttons/tar.gz.svg)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.0/Orbit-Limits-1.5.0-Linux-arm64.tar.gz) |

[All releases](https://github.com/runovs/Orbit-Limits/releases) · [Source code](src) · [Full changelog since 1.4.1](CHANGELOG-1.5.0.md#changes-since-141)

> [!NOTE]
> Install [Codex CLI](https://developers.openai.com/codex/cli/) for local profiles. On 32-bit Windows, connect to a remote Codex instance over SSH.

**Linux** · DEB for Debian and Ubuntu, RPM for Fedora. TAR.GZ requires GTK 3 and WebKitGTK 4.1. Wayland shortcuts and window placement depend on your desktop environment.

![Orbit Limits showing five profiles in dark mode](docs/orbit-1.5.0-en.png)

*Screenshots show Orbit Limits 1.5.0 with fictional accounts, generated portraits and sample usage data.*

## Mini mode

Use the corner icon or the tray menu to switch views. Pin the window above other apps and adjust opacity. At 0%, click the tray icon to restore visibility or press Esc while Orbit has focus.

<img src="docs/mini-1.5.0-en.png" width="436" alt="Pinned mini window with reset countdowns and quota estimates">

The mini window remembers its size and position, adapting to display scaling and the available work area. Resetting settings clears the saved placement. Right-click for two compact rows of icons with hints and a distinct reset avatar icon. [Mini window menu](docs/context-1.5.0-en.png)

If the browser fails to open, choose **Copy** beside the sign-in button. If clipboard access fails, press Ctrl+C to copy the selected link.

## Groups and forecasts

Right-click an account and choose **Group and label** to create a group or pick one of six colors. Combine both filters without stopping background checks. [See the group editor](docs/groups-1.5.0-en.png).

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

## Activity over 365 days

Switch between daily, weekly, cumulative and monthly usage. Local counts cover all Codex accounts on this device. Compare two connected profiles over 15 minutes, an hour or a day to see how much of each quota they used.

![Annual token activity](docs/calendar-1.5.0-en.png)

### Monthly usage

Select **Year → Monthly** to see the last 12 calendar months. Token totals come from local Codex logs. Five-hour and weekly usage comes from individual profile readings in percentage points. Select a bar to compare it with the previous month. The current month uses matching periods through the last full hour. Completed months use full totals. A dash means insufficient data or a zero baseline.

![Monthly usage](docs/year-1.5.0-en.png)

### Local tokens · 30 days

![Daily Codex token totals across accounts on this computer](docs/tokens-1.5.0-en.png)

### Profile limits · 24 hours

![Five-hour and weekly quota remaining for one profile, with usage and reset counts](docs/statistics-1.5.0-en.png)

**pp** means percentage points. A drop from 80% to 60% uses 20 pp. Orbit adds up drops across reset periods, so daily usage can exceed 100 pp.

### Usage by account over the last hour

![Usage by account over the last hour](docs/comparison-1.5.0-en.png)

✦ marks the suggested account. Sorting by both quotas gives the weekly balance double weight. Orbit never switches accounts automatically.

[View the dashboard with lightning enabled](docs/lightning-1.5.0-en.png)

![Appearance settings](docs/appearance-1.5.0-en.png)

## Desktop settings

Open Settings to choose an accent, hide mini-window details, enable forecast alerts or run diagnostics. Encrypted export is available under Maintenance. Keep the password separately. Profile checks run every 15 seconds. A photo set manually takes priority. Codex may omit the ChatGPT profile photo or return an old name.

On macOS and Linux, additional Codex sessions use the system credential store. Orbit stores its encryption key in macOS Keychain or Linux Secret Service. Linux requires `secret-tool` (`libsecret-tools` on Debian and Ubuntu) and an unlocked provider such as GNOME Keyring. On first use, Orbit migrates an existing `orbit.key` and removes the file after verification. Keep `vault.id`. Copying the data directory alone will not transfer access to another computer. A process running as the same user may read the data.

## Installation and first launch

Install [Codex CLI](https://developers.openai.com/codex/cli/) for local sign-in. Check `codex --version` in a terminal. Connect your current Codex session in Orbit or choose **Add account** and finish signing in through your browser.

**macOS.** Choose the arm64 DMG for Apple Silicon or x64 for Intel. Open the DMG, drag Orbit Limits into Applications, eject the disk image and launch Orbit Limits from Applications.

The app is **ad hoc signed** without Developer ID or Apple notarization. If macOS cannot verify the developer, check the file source and checksum. If you trust the build, after attempting to open it, go to **System Settings → Privacy & Security → Open Anyway** if available. Stop if macOS reports malware or a damaged file. [Apple's instructions](https://support.apple.com/en-us/102445).

**Linux.** Open a terminal in the download directory and choose one option below. Use x64 if `uname -m` returns `x86_64`. For `aarch64`, replace `x64` with `arm64`.

Debian, Ubuntu and compatible systems

```bash
sudo apt install ./Orbit-Limits-1.5.0-Linux-x64.deb
orbit-limits
```

Fedora

```bash
sudo dnf install ./Orbit-Limits-1.5.0-Linux-x64.rpm
orbit-limits
```

Other distributions with glibc, GTK 3 and WebKitGTK 4.1

```bash
mkdir -p "$HOME/.local/opt/orbit-limits"
tar -xzf Orbit-Limits-1.5.0-Linux-x64.tar.gz -C "$HOME/.local/opt/orbit-limits"
"$HOME/.local/opt/orbit-limits/usr/bin/orbit-limits"
```

Unlock the system keychain for additional profiles. Linux uses `notify-send` for notifications and `xdg-open` for links. If Orbit cannot find Codex CLI, set `ORBIT_CODEX_EXE` to its absolute path.

**Testing status.** macOS and Linux builds, startup and test profile restoration passed automated checks. Live ChatGPT sign-in, startup after OS login and window behavior on physical devices still need confirmation.

## Multi-SSH

In **SSH**, add up to 32 lowercase aliases from `~/.ssh/config`, separated by commas or newlines. Verify each host key, configure non-interactive key authentication, sign in to Codex on each remote machine and ensure `codex` is on the remote SSH path. Each connection runs independently and can be paused. Existing single-host setups can still use `ORBIT_SSH_HOST` for the current profile.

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

**Moving from early preview builds released before 1.0.0?** Install stable 1.5.0 manually once. Keep your portable Data folder private and in place.

## Security

Orbit verifies the Ed25519 signature of each in-app update before replacing the executable. The signature covers the version and the executable. If verification fails, Orbit stops the update.

The Windows installers and Portable executables for 1.5.0 have no Authenticode signature. Windows may show an unknown publisher warning. Download builds from [GitHub Releases](https://github.com/runovs/Orbit-Limits/releases).

## Updates

Orbit checks GitHub Releases on startup and every 10 minutes when enabled. After confirmation it verifies an Ed25519 signature before replacing the executable. After installing an update, choose **Restart** in Settings or on the update banner. Dependency changes may require a new installer.

Each release includes version.txt, orbit-limits.exe and orbit-limits.sig. The signed message consists of the UTF-8 string “Orbit Limits X.Y.Z”, a line feed and the executable bytes. Forks should set ORBIT_REPOSITORY at build time and replace src/release.pub with their own public key.

## Local data

Orbit listens on 127.0.0.1 port 48263 while open. Installed builds use %LOCALAPPDATA%\Orbit Limits. Portable builds use Data next to portable.ini. Never share a working Data folder.

Windows DPAPI protects the profile list, custom names and local avatars. Additional profiles require NTFS with EFS. Programs running under your Windows account can access decrypted data. The current Codex session uses Codex’s own credential storage.

## Build

For Linux and macOS, run `sh ports/package.sh` on the target OS. Packages appear in `dist/`. See [build requirements](PORTING.md).

For x86, add the i686-pc-windows-gnullvm Rust target, run `./build.ps1 x86` and `makensis.exe /DX86 installer.nsi`. Output goes to Desktop-x86.

Use PowerShell 7, Rust stable for x86_64-pc-windows-gnu and LLVM-MinGW with clang++, dlltool and windres on PATH. Run `./build.ps1` from the project root. It downloads the WebView2 SDK from NuGet. Run `makensis.exe installer.nsi` for the installer or add portable.ini to a clean copy of Desktop before zipping it.

## Windows code signing

After building, use `./sign.ps1 -Arch x64 -Thumbprint <certificate>` or select x86. Requires a trusted code signing certificate in CurrentUser/My, SignTool and NSIS. Generate Ed25519 update signatures only after Authenticode signing. When building signed packages, include the signed executable in the ZIP. Signing alone cannot guarantee SmartScreen reputation.

## License

© 2026 [runovs](https://github.com/runovs). [MIT](LICENSE). See ICONS-LICENSE.txt and Manrope-LICENSE.txt for third-party terms. WebView2 notices ship with the binaries.
