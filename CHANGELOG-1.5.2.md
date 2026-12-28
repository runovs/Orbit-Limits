## Что изменилось с 1.5.1

- **Время сброса.** Если при 100% Codex каждый раз возвращает полный период от текущего момента, Orbit показывает примерный отсчёт от замеченного восстановления лимита. Знак ≈ означает оценку. Если время восстановления неизвестно, появится «Лимит полный». Фиксированная дата Codex имеет приоритет.
- **Прогноз.** При 100% прогноз скрыт. После восстановления лимита расход из предыдущего периода больше не вызывает оранжевое предупреждение.
- **Мини-режим.** Шкалы обоих лимитов выровнены по верхнему краю даже при отсутствии прогноза.
- **Первое открытие меню.** Убран принудительный расчёт размеров скрытых окон. В Windows проверка EFS отложена до отображения настроек, WebView2 получает фокус при открытии активного окна. Изменена отрисовка для сокращения задержек. На некоторых ПК возможен рост нагрузки на процессор.
- **Сборка Windows.** Cargo теперь отслеживает изменения кода окна и трея при повторной сборке.

## Скачать · Download

**Windows**

[![Windows x64 · Setup](https://img.shields.io/badge/x64%20%C2%B7%20Setup-2266D9?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.2/Orbit-Limits-1.5.2-Windows-x64-Setup.exe) [![Windows x64 · Portable](https://img.shields.io/badge/x64%20%C2%B7%20Portable-2266D9?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.2/Orbit-Limits-1.5.2-Windows-x64-Portable.zip)

[![Windows x86 · Setup](https://img.shields.io/badge/x86%20%C2%B7%20Setup-2266D9?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.2/Orbit-Limits-1.5.2-Windows-x86-Setup.exe) [![Windows x86 · Portable](https://img.shields.io/badge/x86%20%C2%B7%20Portable-2266D9?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.2/Orbit-Limits-1.5.2-Windows-x86-Portable.zip)

**macOS**

[![macOS arm64 · DMG](https://img.shields.io/badge/arm64%20%C2%B7%20DMG-424858?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.2/Orbit-Limits-1.5.2-macOS-arm64.dmg)

[![macOS x64 · DMG](https://img.shields.io/badge/x64%20%C2%B7%20DMG-424858?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.2/Orbit-Limits-1.5.2-macOS-x64.dmg)

**Linux**

[![Linux x64 · DEB](https://img.shields.io/badge/x64%20%C2%B7%20DEB-117971?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.2/Orbit-Limits-1.5.2-Linux-x64.deb) [![Linux x64 · RPM](https://img.shields.io/badge/x64%20%C2%B7%20RPM-117971?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.2/Orbit-Limits-1.5.2-Linux-x64.rpm) [![Linux x64 · TAR.GZ](https://img.shields.io/badge/x64%20%C2%B7%20TAR.GZ-117971?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.2/Orbit-Limits-1.5.2-Linux-x64.tar.gz)

[![Linux arm64 · DEB](https://img.shields.io/badge/arm64%20%C2%B7%20DEB-117971?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.2/Orbit-Limits-1.5.2-Linux-arm64.deb) [![Linux arm64 · RPM](https://img.shields.io/badge/arm64%20%C2%B7%20RPM-117971?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.2/Orbit-Limits-1.5.2-Linux-arm64.rpm) [![Linux arm64 · TAR.GZ](https://img.shields.io/badge/arm64%20%C2%B7%20TAR.GZ-117971?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.2/Orbit-Limits-1.5.2-Linux-arm64.tar.gz)

### Установка и первый запуск

Для локального входа установи [Codex CLI](https://developers.openai.com/codex/cli/). Проверь `codex --version` в терминале. В Orbit выбери «Подключить текущий Codex» или «Добавить аккаунт» и заверши вход в браузере.

**Windows 10 и 11.** Выбери Setup или распакуй Portable целиком. При ручном обновлении выйди из Orbit через трей и сохрани папку `Data` у Portable. Для 32-битной Windows нужен удалённый Codex по SSH. У Windows-сборок нет подписи Authenticode.

**macOS.** Для Apple Silicon выбери DMG arm64, для Intel — x64. Открой DMG, перетащи Orbit Limits в «Программы», извлеки образ и запусти приложение из «Программ».

У приложения локальная подпись **ad hoc**, без Developer ID и нотариализации Apple. Если macOS не может подтвердить разработчика, проверь источник и контрольную сумму файла. Если доверяешь сборке, после первой попытки запуска открой «Системные настройки → Конфиденциальность и безопасность» и выбери «Всё равно открыть», если кнопка доступна. При предупреждении о вредоносном ПО или повреждении файла остановись. [Инструкция Apple](https://support.apple.com/en-us/102445).

**Linux.** В терминале из папки со скачанным файлом выполни один из вариантов ниже. Для `uname -m` со значением `x86_64` подходит x64, для `aarch64` замени `x64` на `arm64`.

Debian, Ubuntu и совместимые системы

```bash
sudo apt install ./Orbit-Limits-1.5.2-Linux-x64.deb
orbit-limits
```

Fedora

```bash
sudo dnf install ./Orbit-Limits-1.5.2-Linux-x64.rpm
orbit-limits
```

Другие дистрибутивы с glibc, GTK 3 и WebKitGTK 4.1

```bash
mkdir -p "$HOME/.local/opt/orbit-limits"
tar -xzf Orbit-Limits-1.5.2-Linux-x64.tar.gz -C "$HOME/.local/opt/orbit-limits"
"$HOME/.local/opt/orbit-limits/usr/bin/orbit-limits"
```

Для дополнительных профилей разблокируй системное хранилище ключей. Для уведомлений Linux нужен `notify-send`, для открытия ссылок — `xdg-open`. Если Orbit не находит CLI, укажи абсолютный путь через `ORBIT_CODEX_EXE`.


---

## Changes since 1.5.1

- **Reset time.** When Codex keeps returning a full rolling window at 100%, Orbit estimates the countdown from the observed recovery. An estimate is marked ≈. Without a starting point, Orbit shows “Full quota”. A fixed Codex reset date takes precedence.
- **Forecasts.** Forecasts stay hidden at 100%. Usage before a reset no longer triggers an orange warning in the new window.
- **Mini mode.** Both bars stay aligned when a forecast is missing.
- **First interaction.** Removed forced layout of hidden dialogs. On Windows, EFS checks wait until settings appear, and the foreground window focuses WebView2 on startup. Rendering changes reduce first-open stalls but may increase CPU usage on some PCs.
- **Windows builds.** Cargo now tracks native window and tray source changes on rebuilds.

### Installation and first launch

Install [Codex CLI](https://developers.openai.com/codex/cli/) for local sign-in. Check `codex --version` in a terminal. Connect your current Codex session in Orbit or choose **Add account** and finish signing in through your browser.

**Windows 10 and 11.** Choose Setup or extract the entire Portable archive. Before a manual upgrade, quit Orbit from the tray and keep your Portable `Data` folder. On 32-bit Windows, use remote Codex over SSH. Windows builds do not have an Authenticode signature.

**macOS.** Choose the arm64 DMG for Apple Silicon or x64 for Intel. Open the DMG, drag Orbit Limits into Applications, eject the disk image and launch Orbit Limits from Applications.

The app is **ad hoc signed** without Developer ID or Apple notarization. If macOS cannot verify the developer, check the file source and checksum. If you trust the build, after attempting to open it, go to **System Settings → Privacy & Security → Open Anyway** if available. Stop if macOS reports malware or a damaged file. [Apple's instructions](https://support.apple.com/en-us/102445).

**Linux.** Open a terminal in the download directory and choose one option below. Use x64 if `uname -m` returns `x86_64`. For `aarch64`, replace `x64` with `arm64`.

Debian, Ubuntu and compatible systems

```bash
sudo apt install ./Orbit-Limits-1.5.2-Linux-x64.deb
orbit-limits
```

Fedora

```bash
sudo dnf install ./Orbit-Limits-1.5.2-Linux-x64.rpm
orbit-limits
```

Other distributions with glibc, GTK 3 and WebKitGTK 4.1

```bash
mkdir -p "$HOME/.local/opt/orbit-limits"
tar -xzf Orbit-Limits-1.5.2-Linux-x64.tar.gz -C "$HOME/.local/opt/orbit-limits"
"$HOME/.local/opt/orbit-limits/usr/bin/orbit-limits"
```

Unlock the system keychain for additional profiles. Linux uses `notify-send` for notifications and `xdg-open` for links. If Orbit cannot find Codex CLI, set `ORBIT_CODEX_EXE` to its absolute path.



[Все изменения в коде · Full diff](https://github.com/runovs/Orbit-Limits/compare/v1.5.0...v1.5.2)
