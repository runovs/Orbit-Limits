## Что изменилось с 1.5.0

- **Лимиты.** Orbit планирует дополнительный запрос сразу после времени сброса. Если Codex по-прежнему возвращает прошедшую дату, Orbit перезапускает подключение к этому профилю не чаще раза в 15 минут. Вместо просроченного остатка появится «Ждём Codex». Если Codex подтвердил 100%, Orbit покажет полный лимит без старой даты. При ошибке запроса старые проценты больше не выдаются за свежие.
- **Снег в мини-режиме.** Снежинки видны поверх строк аккаунтов. Убран отступ пустого сообщения, в низком окне уменьшены отступы строк. Полоса прокрутки стала тоньше. Цифры, шкалы и кнопки остаются читаемыми и доступными для нажатия.
- **Статистика.** Дневной пик теперь подписан датой. При переносе журнала в архив Orbit учитывает одну копию и выбирает наиболее полную. Если журнал временно недоступен, приложение сохраняет уже прочитанные значения в памяти до выхода. Пик может уменьшиться, когда день с рекордом выходит из выбранного периода.
- **Первое открытие меню.** Orbit заранее готовит настройки, статистику и шрифт. Сначала появляется окно статистики, затем строятся графики. Диалоги затемняют фон без размытия. При переключении мини-режима приложение повторно использует карточки аккаунтов.

## Скачать · Download

**Windows**

[![Windows x64 · Setup](https://img.shields.io/badge/x64%20%C2%B7%20Setup-2266D9?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.1/Orbit-Limits-1.5.1-Windows-x64-Setup.exe) [![Windows x64 · Portable](https://img.shields.io/badge/x64%20%C2%B7%20Portable-2266D9?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.1/Orbit-Limits-1.5.1-Windows-x64-Portable.zip)

[![Windows x86 · Setup](https://img.shields.io/badge/x86%20%C2%B7%20Setup-2266D9?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.1/Orbit-Limits-1.5.1-Windows-x86-Setup.exe) [![Windows x86 · Portable](https://img.shields.io/badge/x86%20%C2%B7%20Portable-2266D9?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.1/Orbit-Limits-1.5.1-Windows-x86-Portable.zip)

**macOS**

[![macOS arm64 · DMG](https://img.shields.io/badge/arm64%20%C2%B7%20DMG-424858?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.1/Orbit-Limits-1.5.1-macOS-arm64.dmg)

[![macOS x64 · DMG](https://img.shields.io/badge/x64%20%C2%B7%20DMG-424858?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.1/Orbit-Limits-1.5.1-macOS-x64.dmg)

**Linux**

[![Linux x64 · DEB](https://img.shields.io/badge/x64%20%C2%B7%20DEB-117971?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.1/Orbit-Limits-1.5.1-Linux-x64.deb) [![Linux x64 · RPM](https://img.shields.io/badge/x64%20%C2%B7%20RPM-117971?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.1/Orbit-Limits-1.5.1-Linux-x64.rpm) [![Linux x64 · TAR.GZ](https://img.shields.io/badge/x64%20%C2%B7%20TAR.GZ-117971?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.1/Orbit-Limits-1.5.1-Linux-x64.tar.gz)

[![Linux arm64 · DEB](https://img.shields.io/badge/arm64%20%C2%B7%20DEB-117971?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.1/Orbit-Limits-1.5.1-Linux-arm64.deb) [![Linux arm64 · RPM](https://img.shields.io/badge/arm64%20%C2%B7%20RPM-117971?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.1/Orbit-Limits-1.5.1-Linux-arm64.rpm) [![Linux arm64 · TAR.GZ](https://img.shields.io/badge/arm64%20%C2%B7%20TAR.GZ-117971?style=for-the-badge)](https://github.com/runovs/Orbit-Limits/releases/download/v1.5.1/Orbit-Limits-1.5.1-Linux-arm64.tar.gz)

### Установка и первый запуск

Для локального входа установи [Codex CLI](https://developers.openai.com/codex/cli/). Проверь `codex --version` в терминале. В Orbit выбери «Подключить текущий Codex» или «Добавить аккаунт» и заверши вход в браузере.

**Windows 10 и 11.** Выбери Setup или распакуй Portable целиком. При ручном обновлении выйди из Orbit через трей и сохрани папку `Data` у Portable. Для 32-битной Windows нужен удалённый Codex по SSH. У Windows-сборок нет подписи Authenticode.

**macOS.** Для Apple Silicon выбери DMG arm64, для Intel — x64. Открой DMG, перетащи Orbit Limits в «Программы», извлеки образ и запусти приложение из «Программ».

У приложения локальная подпись **ad hoc**, без Developer ID и нотариализации Apple. Если macOS не может подтвердить разработчика, проверь источник и контрольную сумму файла. Если доверяешь сборке, после первой попытки запуска открой «Системные настройки → Конфиденциальность и безопасность» и выбери «Всё равно открыть», если кнопка доступна. При предупреждении о вредоносном ПО или повреждении файла остановись. [Инструкция Apple](https://support.apple.com/en-us/102445).

**Linux.** В терминале из папки со скачанным файлом выполни один из вариантов ниже. Для `uname -m` со значением `x86_64` подходит x64, для `aarch64` замени `x64` на `arm64`.

Debian, Ubuntu и совместимые системы

```bash
sudo apt install ./Orbit-Limits-1.5.1-Linux-x64.deb
orbit-limits
```

Fedora

```bash
sudo dnf install ./Orbit-Limits-1.5.1-Linux-x64.rpm
orbit-limits
```

Другие дистрибутивы с glibc, GTK 3 и WebKitGTK 4.1

```bash
mkdir -p "$HOME/.local/opt/orbit-limits"
tar -xzf Orbit-Limits-1.5.1-Linux-x64.tar.gz -C "$HOME/.local/opt/orbit-limits"
"$HOME/.local/opt/orbit-limits/usr/bin/orbit-limits"
```

Для дополнительных профилей разблокируй системное хранилище ключей. Для уведомлений Linux нужен `notify-send`, для открытия ссылок — `xdg-open`. Если Orbit не находит CLI, укажи абсолютный путь через `ORBIT_CODEX_EXE`.

**Проверки.** На macOS (Intel и Apple Silicon) и Ubuntu (x64 и ARM64) проверены сборка, запуск и два цикла выгрузки и восстановления окна с тестовыми профилями. На Fedora проверены сборка RPM и его содержимое. Реальный вход в ChatGPT, автозапуск после входа в ОС и поведение окон на физических Mac и Linux до конца не проверены.

---

## Changes since 1.5.0

- **Quotas.** Orbit schedules an extra check just after a reset. If Codex still reports an expired window, Orbit restarts that profile’s connection at most once every 15 minutes. Expired readings show “Awaiting Codex”. A confirmed 100% balance is shown without the old date. Failed requests no longer present cached percentages as current.
- **Mini mode snow.** The empty status message no longer takes up space. Short windows use tighter rows and a slimmer scrollbar. Snow is visible across account rows while labels, bars and controls remain readable and interactive.
- **Statistics.** Daily peaks include the date. When a session moves to the archive, Orbit counts the most complete copy once. Previously read totals stay in memory if a log temporarily disappears, until the app exits. The peak can still decrease when the record day leaves the selected period.
- **First opening.** Orbit prepares settings, statistics and the font in advance. The statistics dialog opens before charts render. Dialogs dim the background without blur. Switching mini mode reuses existing account cards.

### Installation and first launch

Install [Codex CLI](https://developers.openai.com/codex/cli/) for local sign-in. Check `codex --version` in a terminal. Connect your current Codex session in Orbit or choose **Add account** and finish signing in through your browser.

**Windows 10 and 11.** Choose Setup or extract the entire Portable archive. Before a manual upgrade, quit Orbit from the tray and keep your Portable `Data` folder. On 32-bit Windows, use remote Codex over SSH. Windows builds do not have an Authenticode signature.

**macOS.** Choose the arm64 DMG for Apple Silicon or x64 for Intel. Open the DMG, drag Orbit Limits into Applications, eject the disk image and launch Orbit Limits from Applications.

The app is **ad hoc signed** without Developer ID or Apple notarization. If macOS cannot verify the developer, check the file source and checksum. If you trust the build, after attempting to open it, go to **System Settings → Privacy & Security → Open Anyway** if available. Stop if macOS reports malware or a damaged file. [Apple's instructions](https://support.apple.com/en-us/102445).

**Linux.** Open a terminal in the download directory and choose one option below. Use x64 if `uname -m` returns `x86_64`. For `aarch64`, replace `x64` with `arm64`.

Debian, Ubuntu and compatible systems

```bash
sudo apt install ./Orbit-Limits-1.5.1-Linux-x64.deb
orbit-limits
```

Fedora

```bash
sudo dnf install ./Orbit-Limits-1.5.1-Linux-x64.rpm
orbit-limits
```

Other distributions with glibc, GTK 3 and WebKitGTK 4.1

```bash
mkdir -p "$HOME/.local/opt/orbit-limits"
tar -xzf Orbit-Limits-1.5.1-Linux-x64.tar.gz -C "$HOME/.local/opt/orbit-limits"
"$HOME/.local/opt/orbit-limits/usr/bin/orbit-limits"
```

Unlock the system keychain for additional profiles. Linux uses `notify-send` for notifications and `xdg-open` for links. If Orbit cannot find Codex CLI, set `ORBIT_CODEX_EXE` to its absolute path.

**Testing.** Builds, startup and two UI unload and restore cycles passed with test profiles on macOS (Intel and Apple Silicon) and Ubuntu (x64 and ARM64). Fedora checks covered RPM packaging and contents. Live ChatGPT sign-in, login startup and window behavior still need verification on physical Mac and Linux systems.


[Все изменения в коде · Full diff](https://github.com/runovs/Orbit-Limits/compare/v1.5.0...v1.5.1)
