# Orbit Limits 1.5.0 desktop ports

In **SSH**, add up to 32 lowercase aliases from `~/.ssh/config`, separated by commas or newlines. Verify each host key, configure non-interactive key authentication, sign in to Codex on each remote machine and ensure `codex` is on the remote SSH path. Each connection runs independently and can be paused. Existing single-host setups can still use `ORBIT_SSH_HOST` for the current profile.

The macOS and Linux builds use the shared Rust monitor and frontend. They support local profiles, history, forecasts, groups, labels, sorting, avatar files, settings, encrypted backups and a compact window. The first launch lists the current Codex profile. Set ORBIT_SSH_HOST to an SSH config alias for remote monitoring of that profile only. The token chart always reads local logs.

## Data and desktop integration

- Additional profiles use separate CODEX_HOME directories. Orbit requests the Codex keyring credential store. A functioning login keychain or desktop secret service is required. Test sign-in, independent sessions, duplicate detection and logout with disposable accounts before distribution. The existing Codex login remains under Codex control.
- Data lives in ~/Library/Application Support/Orbit Limits or $XDG_DATA_HOME/orbit-limits (default ~/.local/share/orbit-limits). The history, preferences and profile list use XChaCha20-Poly1305. Orbit stores its encryption key in macOS Keychain or Linux Secret Service. Linux requires `secret-tool` (`libsecret-tools` on Debian and Ubuntu) and an unlocked provider such as GNOME Keyring. On first use, Orbit migrates an existing `orbit.key` and removes the file after verification. Keep `vault.id`. Copying the data directory alone will not transfer access to another computer. This cannot protect against malware running as the same user.
- Export writes a password-encrypted .orbit file in ~/Downloads. It excludes login credentials. Restoring settings applies labels to matching IDs only. Historical usage in the archive is for review.
- Use the status icon to reopen Orbit. Linux supports Ayatana AppIndicator and XEmbed. Without an embedded icon, closing to tray or setting visibility to zero minimizes to the taskbar. Visibility spans 0–100%. Pinning and opacity depend on compositor support.
- Startup uses a per-user LaunchAgent on macOS and an XDG autostart entry on Linux. Disable startup before moving the executable. Install xdg-open and notify-send on Linux. Confirm actual notifications and startup at login on a desktop.
- Integrated title bar on GTK and Cocoa. Ctrl+Alt+O opens Orbit, Ctrl+Alt+M toggles the mini window on X11 with libkeybinder-3.0 and macOS with Control+Option. Wayland requests GlobalShortcuts using /usr/bin/python3 with PyGObject and a compatible desktop portal. The desktop can reject or reassign shortcuts. GNOME sessions without the portal use temporary custom media-key settings and gapplication actions. The helper removes its unchanged entries on normal shutdown. The XEmbed fallback is restricted to X11.
- Update checks use curl and the release version feed every ten minutes when enabled. Unix packages require a detached 64-byte Ed25519 signature named after the complete package filename plus .sig. Sign the UTF-8 bytes of 'Orbit Limits ' followed by the version, LF, package filename, LF, then the original package bytes. For a writable macOS app bundle, Orbit stages the DMG contents and verifies the app signature before replacement. Linux system packages use PackageKit (pkcon install-local) with system authorization. Portable tar archives update the executable in place. Restart reloads the updated executable. Windows retains its existing signed binary replacement protocol.

## Build on the target OS

Install Rust with edition 2024 support, Git, and Codex CLI. If Codex isn't on the desktop session PATH, set ORBIT_CODEX_EXE to its absolute path. Run sh ports/package.sh from the project root. Packages go to dist. Build separately on x64 and arm64.

- macOS with Xcode command line tools. The script links Cocoa and WKWebView and builds an ad-hoc signed DMG for local testing. Distribution requires Developer ID signing and notarization.
- Debian or Ubuntu with build-essential, pkg-config, libgtk-3-dev, libwebkit2gtk-4.1-dev, dpkg-dev. Build the DEB on the oldest supported distribution and test dependencies on newer distributions.
- Fedora with gcc, pkgconf-pkg-config, gtk3-devel, webkit2gtk4.1-devel and rpm-build. Build RPM on Fedora.
- Other glibc Linux desktops with GTK 3 and WebKitGTK 4.1 development libraries. The tar.gz contains a dynamically linked binary and desktop entry. Verify shared libraries on each target before shipping.

## Test matrix

Run cargo test --locked --lib on each host. Run python tests/ui.py with Python Playwright and Chromium installed. Fixtures intercept requests on a synthetic loopback origin. They cover languages, menu order, profile refresh, header sizing, theme, help, heatmap, comparisons, encrypted export, tampering and Unix layout. cargo check is not a native link or launch test.

Manually verify current session checks, missing CLI, closing the app, inactivity, reset boundaries, desktop scaling, Linux X11 and Wayland and macOS Intel and Apple Silicon. Use only a separate test account. Verify the keyring with more than one profile and test package upgrades separately. Never publish unverified packages.

## Distribution signing

For a private local macOS build leave ORBIT_DEVELOPER_ID unset. To sign the app and DMG on a Mac, set ORBIT_DEVELOPER_ID to the installed Developer ID Application identity and run sh ports/package.sh. The script does not submit files to Apple. Before distribution, notarize and staple the final DMG, validate it on a clean Mac and only then generate the separate Orbit update signature.
