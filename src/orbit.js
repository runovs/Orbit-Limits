'use strict';

const desktopBridge=window.orbitDesktop||window.chrome?.webview;
const $ = id => document.getElementById(id);
const unix15=['Linux','macOS'].includes(document.body.dataset.platform);
const platform15=unix15?document.body.dataset.platform:'Windows';
let flushUnix;
if(unix15){
  const read=new XMLHttpRequest();
  read.open('POST','/api/vault/settings',false);
  read.setRequestHeader('X-Orbit-Token',location.hash.slice(1));
  read.send('');
  const settings=JSON.parse(read.responseText);
  if(!settings.error){
    for(const [k,v] of Object.entries(settings))if(k.startsWith('orbit.')&&typeof v==='string')localStorage.setItem(k,v);
    let queue=Promise.resolve(),timer;
    flushUnix=()=>{
      clearTimeout(timer);
      const prefs=Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('orbit.')).map(k=>[k,localStorage.getItem(k)]));
      queue=queue.catch(()=>{}).then(()=>api('vault','prefs',JSON.stringify(prefs)));
      return queue;
    };
    for(const op of ['setItem','removeItem']){
      const original=Storage.prototype[op];
      Storage.prototype[op]=function(...args){
        original.apply(this,args);
        if(this!==localStorage||!args[0].startsWith('orbit.'))return;
        clearTimeout(timer);
        timer=setTimeout(()=>flushUnix().catch(()=>{}),80);
      };
    }
  }
  $('opacity').min=0;
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(a&&a.protocol==='https:'){e.preventDefault();api('window','open',a.href)}
  });
}
const preferred = localStorage.getItem('orbit.lang');
let lang = ['ru','en'].includes(preferred) ? preferred : (navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en');
const labels = {
  "PackageKit could not install Orbit":"PackageKit could not install Orbit",
  "Год":"Year","Перезапустить":"Restart","Не удалось перезапустить Orbit.":"Could not restart Orbit.",
  "Группа и метка":"Group and label","Группа":"Group","Метка":"Label","Например, Работа":"For example, Work","Цветовая метка":"Color label",
  "Как в Windows":"Follow Windows theme","Мини-режим":"Mini mode","Обычное окно":"Full window","Поверх окон":"Always on top","Видимость окна":"Window opacity",
  "Сбросить настройки":"Reset settings","Сбросить настройки?":"Reset settings?",
  "Сбросить":"Reset","Отменить":"Cancel",
  "Orbit вернёт исходные настройки, включая язык системы и сортировку по обоим лимитам. Автозапуск отключится. Сброшенные аватарки вернутся.":"Orbit will restore defaults, including the system language and sorting by both limits. Windows startup will turn off. Reset avatars will be restored.",
  "Аккаунты, закрепления, история и шифрование сохранятся.":"Accounts, pins, history and encryption will stay intact.","Настройки сброшены":"Settings reset","Не удалось сбросить настройки":"Could not reset settings",
  "Этот компьютер":"This computer","Токены из журналов Codex на этом ПК по всем аккаунтам. Это не проценты лимита.":"Tokens from local Codex logs across accounts on this PC. These are separate from quota percentages.",
  "Вручную":"Manual","Выше":"Move up","Ниже":"Move down","Обновить сейчас":"Update now",
  "Проверять обновления Orbit":"Check for Orbit updates","Позже":"Later","Обновить":"Update",
  "Токены на ПК":"Local tokens","Лимиты профиля":"Profile limits",
  "Не найден файл запуска. Проверь ORBIT_CODEX_EXE или путь к SSH.":"Executable not found. Check ORBIT_CODEX_EXE or the SSH path.",
  "Windows запретила запуск Codex или SSH.":"Windows denied permission to start Codex or SSH.",
  "Версия Codex или SSH несовместима с этой Windows.":"This version of Codex or SSH is incompatible with Windows.",
  "Не удалось запустить Codex или SSH.":"Could not start Codex or SSH.",
  "Выбрать аватарку":"Choose avatar","Сбросить аватарку":"Reset avatar",
  "Выбери PNG, JPEG, GIF или WebP до 10 МБ.":"Choose a PNG, JPEG, GIF or WebP up to 10 MB.",
  "Не удалось открыть хранилище Windows. Проверь пользователя Windows.":"Cannot open the vault. Check the Windows account.",
  "Не удалось включить EFS. Для дополнительных профилей нужен диск NTFS с поддержкой EFS.":"Additional profiles require an NTFS drive with EFS enabled.",
  "Режим стримера":"Streamer mode","Отмена":"Cancel","Удалить":"Remove","Аккаунт OpenAI сохранится.":"Your OpenAI account will be kept.",
  "Закрепить":"Pin","Открепить":"Unpin","Переименовать":"Rename","Удалить из Orbit":"Remove from Orbit",
  "Удалить из Orbit?":"Remove from Orbit?","Нет":"No","Да":"Yes",
  "Ночной режим":"Night mode",
  "Оформление":"Appearance",
  "Обновления":"Updates",
  "Настройки": "Settings",
  "Язык": "Language",
  "Аккаунты Codex": "Codex accounts",
  "Добавить аккаунт": "Add account",
  "По остатку": "Remaining",
  "Сортировка": "Sort",
  "По меньшему из двух остатков": "By the lower remaining percentage",
  "Оба лимита": "Both limits",
  "5 часов": "5 hours",
  "7 дней": "7 days",
  "Аккаунт": "Account",
  "5 часов · сброс": "5 hours · resets",
  "7 дней · сброс": "7 days · resets",
  "Закрыть": "Close",
  "Имя профиля": "Profile name",
  "Например, Личный": "For example, Personal",
  "Вход откроется на сайте OpenAI.": "Sign in on the OpenAI website.",
  "Удалить профиль": "Remove profile",
  "Текущий профиль Codex": "Current Codex profile",
  "Добавить и войти": "Add and sign in",
  "Тема": "Theme",
  "Тёмная": "Dark",
  "Светлая": "Light",
  "Системная": "System",
  "Снег и сугробы": "Snow and snowdrifts",
  "Задай полный путь к SSH в ORBIT_SSH_EXE.":"Set ORBIT_SSH_EXE to the absolute path of the SSH client.",
  "Проверь имя хоста ORBIT_SSH_HOST.":"Check the ORBIT_SSH_HOST alias.",
  "Статистика":"Statistics","24 ч":"24h","30 дней":"30 days","Система":"System","Уведомления":"Notifications",
  "Мало лимита":"Low allowance","Порог предупреждения":"Warning threshold","Лимит восстановился":"Allowance restored",
  "Запускать с Windows":"Start with Windows","При закрытии — в трей":"Close to system tray",
  "Этот аккаунт уже подключён. Выбери другой аккаунт.":"Account already connected. Choose another account.",
  "Аккаунт изменился. Верни исходный вход или добавь новый профиль.":"Account changed. Restore the original sign-in or add a new profile.",
  "Заверши текущий вход перед добавлением аккаунта.":"Finish signing in before adding another account.",
  "График показывает остаток в процентах. Расход — сумма зафиксированных снижений в процентных пунктах. Пропущенные периоды не учитываются.":"The chart shows the percentage remaining. Usage adds up observed drops in percentage points. Missing periods are excluded.",
  "Молнии":"Lightning",
  "Скорость молний":"Lightning speed",
  "SSH: проверь подключение, ключ хоста и доступность Codex на сервере.":"SSH: check connectivity, trusted host key and remote Codex installation.",
  "Для SSH выбери текущий профиль Codex.":"For SSH, connect the current Codex profile.",
  "Скорость снега": "Snow speed",
  "Интервал обновления": "Refresh interval",
  "Автообновление Orbit": "Automatic Orbit updates",
  "Нет данных": "No data",
  "Сброс неизвестен": "Unknown reset",
  "Сброс": "Reset",
  "Аккаунт Codex": "Codex account",
  "Профиль на этом ПК": "Local profile",
  "Профиль OpenAI": "OpenAI profile",
  "Настройки профиля": "Profile settings",
  "Обновляю данные…": "Updating…",
  "Последние данные.": "Last known data.",
  "Обновлено в": "Updated at",
  "Открыть страницу входа ↗": "Open sign-in page ↗",
  "Войти": "Sign in",
  "Подключи первый аккаунт": "Connect your first account",
  "Можно использовать текущий вход в Codex или создать отдельный профиль.": "Use your current Codex session or create a separate profile.",
  "Подключить текущий Codex": "Connect current Codex",
  "Связь с Orbit прервалась. Обнови страницу.": "Orbit disconnected. Reopen the app.",
  "Готовлю ссылку для входа…": "Preparing sign-in…",
  "Открой страницу OpenAI и выбери аккаунт.": "Open OpenAI and select your account.",
  "Не удалось открыть вход OpenAI.": "Unable to open OpenAI sign-in.",
  "Время входа истекло. Открой новую ссылку.": "Sign-in timed out. Request a new link.",
  "Вход не завершён. Попробуй снова.": "Sign-in incomplete. Try again.",
  "Не удалось начать вход.": "Could not start sign-in.",
  "Сохранить": "Save",
  "Оставь поле пустым, чтобы использовать имя аккаунта.": "Leave blank to use the account name.",
  "Убрать текущий профиль с панели?": "Remove this profile from the dashboard?",
  "Удалить профиль с панели и выйти из него в Orbit?": "Remove this profile and sign out of Orbit?",
  "Не удалось удалить профиль.": "Could not remove profile.",
  "Автообновление отключено.": "Automatic updates are off.",
  "Проверяю GitHub Releases…": "Checking GitHub Releases…",
  "Проверка обновлений недоступна.": "Update check unavailable.",
  "время сброса наступило": "reset due",
  "Канал релизов ещё не подключён.": "Release channel is not connected yet.",
  "Установлена последняя версия.": "Orbit is up to date.",
  "Не удалось получить релиз с GitHub.": "Could not retrieve the GitHub release.",
  "Для чтения лимитов нужен вход в Codex через аккаунт ChatGPT.": "Sign in to Codex with ChatGPT to view limits.",
  "Codex не вернул лимиты. Проверь вход и соединение.": "No limits returned. Check your connection and account.",
  "Codex долго не отвечает.": "Codex timed out.",
  "Codex завершил соединение.": "Codex disconnected.",
  "Codex CLI не найден. Установи Codex или задай ORBIT_CODEX_EXE.": "Install Codex or set ORBIT_CODEX_EXE.",
  "Codex не смог начать вход. Возможно, вход уже открыт.": "Could not start sign-in. Another login may be in progress.",
  "Не удалось прочитать сохранённые профили.": "Could not load profiles.",
  "Не удалось сохранить профиль. Проверь доступное место в браузере.": "Could not save your profile. Check free space."
};
function t(text) {
  const key = text.trim();
  return lang === 'en' && Object.hasOwn(labels,key) ? text.replace(key,labels[key]) : text;
}
Object.assign(labels,{'Аватарка':'Avatar','Обновить':'Refresh'});
const translations = [];
const walker = document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
while (walker.nextNode()) {
  const node = walker.currentNode;
  const original = node.nodeValue;
  if (Object.hasOwn(labels, original.trim())) translations.push(() => node.nodeValue = t(original));
}
for (const el of document.querySelectorAll('[title],[aria-label],[placeholder]')) {
  for (const attr of ['title','aria-label','placeholder']) {
    const original = el.getAttribute(attr);
    if (original) translations.push(() => el.setAttribute(attr,t(original)));
  }
}
function translate() {
  document.documentElement.lang = lang;
  for(const id of ['avatarCancel','close','done','statsClose'])$(id).setAttribute('aria-label',lang==='en'?'Close':'Закрыть');
  translations.forEach(apply => apply());
  document.querySelectorAll('[data-lang]').forEach(button => {
    button.setAttribute('aria-pressed',String(button.dataset.lang === lang));
  });
}
translate();
document.querySelectorAll('[data-lang]').forEach(button => {
  button.onclick = () => {
    if (button.dataset.lang === lang) return;
    lang = button.dataset.lang;
    localStorage.setItem('orbit.lang',lang);
    translate();plusSettings();
    timestamp = dateFormat();
    applySettings();
    render();
    showUpdate();
  };
});
const token = location.hash.slice(1);
document.addEventListener('contextmenu', event => event.preventDefault());
const storageKey = 'orbit-limits.profiles.v1';
const snapshots = new Map();
const pending = new Map();
const loading = new Set();
const colors={blue:['#529afa','Синий','Blue'],mint:['#27ba97','Мятный','Mint'],gold:['#eca43a','Золотой','Gold'],coral:['#ef6469','Красный','Red'],purple:['#a284fc','Фиолетовый','Purple'],pink:['#ed77ae','Розовый','Pink']};
let groupFilter='',colorFilter='',draftColor='';
function groups(){return [...new Set(profiles.map(p=>p.group).filter(Boolean))].sort((a,b)=>a.localeCompare(b,lang))}
function syncFilters(){
  const en=lang==='en',names=groups(),used=Object.keys(colors).filter(c=>profiles.some(p=>p.color===c));
  const options=(id,rows,value)=>{
    const el=$(id),key=JSON.stringify(rows);
    if(el.dataset.key!==key){el.replaceChildren(...rows.map(([v,label])=>new Option(label,v)));el.dataset.key=key}
    el.hidden=rows.length<=2;
    el.value=!el.hidden&&rows.some(r=>r[0]===value)?value:'';
    return el.value;
  };
  groupFilter=options('groupFilter',[['',en?'All groups':'Все группы'],['-',en?'Ungrouped':'Без группы'],...names.map(n=>['g'+n,n])],groupFilter);
  colorFilter=options('colorFilter',[['',en?'All colors':'Все цвета'],['-',en?'No label':'Без метки'],...used.map(c=>[c,colors[c][en?2:1]])],colorFilter);
  $('filters').hidden=!names.length&&!used.length;
}
function clearFilters(){groupFilter=colorFilter='';render()}
$('groupFilter').onchange=e=>{groupFilter=e.target.value;render()};
$('colorFilter').onchange=e=>{colorFilter=e.target.value;render()};
function readOptions(key){
  for(const k of [key,key+'.previous']){
    try{const v=JSON.parse(localStorage.getItem(k));if(v&&typeof v==='object'&&!Array.isArray(v))return v}catch{}
  }
  return {};
}
function storeOptions(key,value){
  const previous=JSON.stringify(readOptions(key));
  const next=JSON.stringify(value);
  if(previous!==next)localStorage.setItem(key+'.previous',previous);
  localStorage.setItem(key,next);
}
let extras=readOptions('orbit.extra');
let suggestedId=null;
let sort = localStorage.getItem('orbit.order')||'both';
let currentMatched=null, matchSeq=0, dragId=null;
function setOrder(mode){sort=mode;localStorage.setItem('orbit.order',mode)}
function checkLocal(){
  const seq=++matchSeq;
  if(profiles.some(p=>p.id==='current') || !profiles.length){$('local').hidden=true;return}
  api('monitoring','current').then(r=>{
    if(seq!==matchSeq)return;
    currentMatched=!!r.matched;
    $('local').hidden=currentMatched;
  }).catch(()=>{});
}
function cardOrder(){
  const list=[...$('cards').querySelectorAll('article[data-id]')].map(e=>profiles.find(p=>p.id===e.dataset.id)).filter(Boolean);
  return list;
}
async function reposition(id,target){
  const list=cardOrder(),a=list.findIndex(p=>p.id===id),b=list.findIndex(p=>p.id===target);
  if(a<0||b<0||a===b)return;
  const [moved]=list.splice(a,1);
  list.splice(b,0,moved);
  const ids=new Set(list.map(p=>p.id));
  let i=0;
  if(await store(profiles.map(p=>ids.has(p.id)?list[i++]:p))){setOrder('manual');render()}
}

let profiles = [];

let editing = null;

let saving = false;
let ready = false;
async function seal(next) {
  if(unix15){
    const r=await api('vault','save',JSON.stringify(next));
    if(!r.saved)throw Error(r.error);return;
  }
  const result = await api('vault','seal',JSON.stringify(next));
  if (!result.sealed) throw new Error(result.error);
  localStorage.setItem(storageKey, 'dpapi:' + result.sealed);
}
async function loadProfiles() {
  $('sshOpen').disabled=$('add').disabled = true;
  try {
    if(unix15){
      const r=await api('vault','list');
      if(!Array.isArray(r.profiles))throw Error(r.error);
      profiles=r.profiles;ready=true;$('sshOpen').disabled=$('add').disabled=false;
      render();
      await api('window','command','view-ready');
      await configure();checkLocal();await refreshAll();
      if(profiles.length)await importProfileImage();return;
    }
    const stored = localStorage.getItem(storageKey);
    if (stored?.startsWith('dpapi:')) {
      const result = await api('vault','open',stored.slice(6));
      if (!Array.isArray(result.profiles)) throw new Error(result.error);
      profiles = result.profiles;
    } else if (stored) {
      const original = JSON.parse(stored);
      if (!Array.isArray(original)) throw new Error('Invalid profile list');
      await seal(original);
      profiles = original;
    }
    profiles = profiles.filter((p,i,list)=>list.findIndex(x=>x.id===p.id)===i);
    ready = true;
    $('sshOpen').disabled=$('add').disabled = false;
    render();
    await configure();checkLocal();
    await refreshAll();
    if(profiles.length)await importProfileImage();
  } catch (error) {
    $('notice').textContent = unix15&&error.message.includes('Unlock the system')&&lang==='ru'?'Разблокируй системную связку ключей и перезапусти Orbit. В Linux нужны secret-tool и Secret Service.':error.message || t('Не удалось прочитать сохранённые профили.');
  }
}
async function store(next) {
  if (!ready || saving) return false;
  saving = true;
  try {
    await seal(next);
    profiles = next;
    await configure();checkLocal();
    return true;
  } catch (error) {
    $('notice').textContent = error.message || t('Не удалось сохранить профиль. Проверь доступное место в браузере.');
    return false;
  } finally {
    saving = false;
  }
}

function node(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
}

function button(label, type, run) {
  const element = node('button', type, label);
  element.type = 'button';
  element.addEventListener('click', run);
  return element;
}

async function api(action, id, body) {
  const response = await fetch('/api/' + action + '/' + encodeURIComponent(id), {
    method: 'POST', body,
    headers: {'X-Orbit-Token': token},
    cache: 'no-store',
  });
  const data = await response.json();
  if (data.error) data.error = t(data.error);

  return data;
}

const dateFormat = () => new Intl.DateTimeFormat(lang, {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
});

let timestamp = dateFormat();
function resetLabel(reset){
  if(reset*1000<=Date.now())return lang==='en'?'Awaiting Codex':'Ждём Codex';
  return document.body.classList.contains('compact') ? '↻ '+countdown(reset) : timestamp.format(reset*1000)+' · '+countdown(reset);
}
function countdown(seconds) {
  const minutes = Math.ceil((seconds * 1000 - Date.now()) / 60000);
  if (minutes <= 0) return t('время сброса наступило');
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes % 1440 / 60);
  const rest = minutes % 60;
  if(lang === 'en') return days ? days+'d '+hours+'h' : hours ? hours+'h '+rest+'m' : rest+'m';
  return days ? days + ' д ' + hours + ' ч' : hours ? hours + ' ч ' + rest + ' мин' : rest + ' мин';
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const counterValues = new Map();
function animateNumber(el,key,to,format,duration=650) {
  const from = counterValues.get(key) ?? to;
  cancelAnimationFrame(el.frame);
  const start = performance.now();
  function draw(now) {
    if (!el.isConnected && now > start) return;
    const p = reduced.matches || from === to ? 1 : Math.min(1,Math.max(0,(now-start)/duration));
    const value = p === 1 ? to : from + (to-from)*(1-Math.pow(1-p,3));
    counterValues.set(key,value);
    el.textContent = format(value);
    if (p < 1) el.frame = requestAnimationFrame(draw);
  }
  draw(start);
}
function limit(id,label,data,weekly=false) {
  const section = node('section', 'limit');
  section.style.setProperty('--tone', weekly ? '#79c9ba' : '#dedede');
  const stale=data?.reset>0 && data.reset*1000<=Date.now();
  const percent = stale ? null : data?.remaining;
  section.classList.toggle('lowLimit',typeof percent==='number' && percent<$('threshold').valueAsNumber);
  const known = typeof percent === 'number';
  const head = node('div', 'limit-head');
  const number = node('strong','','—');
  const key = id + (weekly ? ':week' : ':five');
  const previous = counterValues.get(key) ?? percent;
  if (known) animateNumber(number,key,percent,n => (n === percent && n > 0 && n < 1 ? '<1' : n === percent ? Math.floor(n) : Math.round(n)) + '%');
  head.append(node('span', '', label),number);
  const track = node('div', 'track');
  track.setAttribute('aria-hidden', 'true');
  track.style.setProperty('--percent', (known ? percent : 0) + '%');
  const bar = node('span');
  track.append(bar);
  if (known && previous !== percent && !reduced.matches) {
    bar.animate([{width:previous+'%'},{width:percent+'%'}],{duration:650,easing:'cubic-bezier(.33,1,.68,1)'});
  }
  const foot = node('div', 'limit-foot');
  foot.append(node('span', '', known || stale ? '' : t('Нет данных')));
  const reset = data?.reset;
  if (reset && Number.isFinite(new Date(reset * 1000).getTime())) {
    const time = node('time', '', resetLabel(reset));
    time.title = stale ? (lang==='en'?'Codex has not supplied a new reset time yet':'Codex пока не сообщил новое время сброса') : t('Сброс ') + timestamp.format(reset * 1000);
    if(stale)time.dataset.expired='1';
    time.dateTime = new Date(reset * 1000).toISOString();
    time.dataset.reset = reset;
    foot.append(time);
  } else {
    foot.append(node('span', '', t('Сброс неизвестен')));
  }
  section.append(head, track, foot);
  const state=snapshots.get(id),eta=data?.eta;
  if(known&&percent>0&&reset>Date.now()/1000&&!state?.error){
    const en=lang==='en';
    const valid=navigator.onLine&&eta>Date.now()/1000;
    const label=!valid?(en?'Learning usage':'Копим данные'):eta>=reset?
      (en?'Likely lasts until reset':'Хватит до сброса'):
      (en?'Runs out ≈ ':'До нуля ≈ ')+timestamp.format(eta*1000);
    const small=valid&&eta<reset?'≈ '+countdown(eta):valid?'':(en?'Learning':'Копим данные');
    const hint=node('span','forecast',label);
    const shortHint=node('span','forecast miniForecast',small);
    if(valid&&eta<reset)shortHint.dataset.eta=eta;
    shortHint.classList.toggle('risk',valid&&eta<reset);
    hint.classList.toggle('risk',valid&&eta<reset);
    const quality=(en?['','Low','Medium','High']:['','Низкая','Средняя','Высокая'])[data.quality];
    if(valid&&quality){
      hint.append(node('span','confidence',' · '+'▮'.repeat(data.quality)));
      hint.setAttribute('aria-label',label+' · '+quality);
    }
    hint.title=(quality?(en?'Confidence: ':'Уверенность: ')+quality+' · ':'')+label+' · '+(en?'Estimate based on this profile’s recent pace and history. Long gaps and resets are excluded.':'Оценка по текущему темпу и истории профиля. Долгие перерывы и сбросы исключены.');
    const span=eta-(data?.estimateAt||state?.checked/1000);
    if(valid&&span>0)hint.title+=(en?' Estimated pace: ':' Оценка темпа: ')+(3600*percent/span).toLocaleString(en?'en':'ru',{maximumSignificantDigits:2})+(en?' pp/hour':' п.п./ч');
    hint.classList.add('fullForecast');
    section.append(hint);
    if(small){shortHint.title=hint.title;section.append(shortHint)}
    section.title=label+' · '+t('Сброс ')+timestamp.format(reset*1000);
  }
  return section;
}

function maskEmail(email) {
  const at = email.lastIndexOf('@');
  if (at < 1) return '***';
  const user = Array.from(email.slice(0,at));
  const prefix = user.length >= 5 ? 2 : user.length >= 3 ? 1 : 0;
  const suffix = user.length >= 4 ? 1 : 0;
  const hidden = Math.max(2, Math.min(6, user.length-prefix-suffix));
  return user.slice(0,prefix).join('') + '*'.repeat(hidden)
    + (suffix ? user.at(-1) : '') + email.slice(at);
}

// The CDN can replace the bytes without changing the profile URL.
const livePhotos = new Map();
function remotePhoto(profile) {
  if (profile.manualPhoto) return;
  const url = snapshots.get(profile.id)?.identity?.picture || profile.photo;
  if (typeof url === 'string' && url.startsWith('https://')) return url;
}
function reloadPhoto(profile) {
  const url = remotePhoto(profile);
  if (!url) return;
  const prev = livePhotos.get(profile.id);
  if (prev?.loading && prev.url === url && Date.now()-prev.started < 15000) return;
  const entry = {url, started:Date.now(), loading:true, src:prev?.url===url ? prev.src : url};
  livePhotos.set(profile.id,entry);
  const probe = new Image();
  probe.referrerPolicy='no-referrer';
  probe.onload=()=>{
    if(livePhotos.get(profile.id)!==entry)return;
    entry.loading=false;
    entry.src=probe.src;
    const target=entry.target;
    if(target?.isConnected && remotePhoto(profile)===url)target.replaceChildren(probe);
  };
  probe.onerror=()=>{entry.loading=false};
  probe.alt='';probe.draggable=false;
  let next;
  try { next = new URL(url) } catch { entry.loading=false;return }
  next.searchParams.set('_orbit',String(entry.started));
  entry.target=prev?.url===url ? prev.target : undefined;
  probe.src=next.href;
}
function refreshPhotos(){
  if(document.hidden)return;
  for(const id of livePhotos.keys()){
    if(!profiles.some(p=>p.id===id && remotePhoto(p)===livePhotos.get(id).url)) livePhotos.delete(id);
  }
  for(const profile of profiles) reloadPhoto(profile);
}
setInterval(refreshPhotos,15000);

function makeCard(profile, index) {
  const state = snapshots.get(profile.id);
  const email = state?.identity?.email;
  const privateMode = $('stream').checked;
  const display = profile.name || state?.identity?.name || (state?.conflict && !email ? (lang==='en'?'Check sign-in':'Проверь вход') : '');
  const name = privateMode && (!display || display.includes('@') || display === email?.split('@')[0])
    ? t('Аккаунт Codex') + ' ' + (index+1)
    : display || email?.split('@')[0] || t('Аккаунт Codex');
  const card = node('article', 'row');
  card.dataset.id=profile.id;
  card.draggable=true;
  card.ondragstart=e=>{
    if(e.target.closest('button,a')){e.preventDefault();return}
    dragId=profile.id;e.dataTransfer.setData('text/plain','Orbit');e.dataTransfer.effectAllowed='move';card.classList.add('moving');
  };
  card.ondragover=e=>{if(dragId&&dragId!==profile.id){e.preventDefault();card.classList.add('dropHere')}};
  card.ondragleave=e=>{if(!card.contains(e.relatedTarget))card.classList.remove('dropHere')};
  card.ondrop=e=>{e.preventDefault();card.classList.remove('dropHere');if(dragId)reposition(dragId,profile.id);dragId=null};
  card.ondragend=()=>{dragId=null;document.querySelectorAll('.dropHere,.moving').forEach(el=>el.classList.remove('moving','dropHere'))};

  const head = node('div', 'card-head');
  const avatar = node('div', 'avatar');
  const initials = name.trim().split(/\s+/).slice(0,2).map(word => word[0]).join('').toUpperCase();
  avatar.textContent = initials;
  const picture = profile.manualPhoto ? profile.photo : state?.identity?.picture || profile.photo;
  if (typeof picture === 'string' && (picture.startsWith('https://') || /^data:image\/(webp|png);base64,/.test(picture))) {
    const image = node('img');
    image.alt = '';image.draggable=false;
    image.referrerPolicy = 'no-referrer';
    image.onerror = () => {
      image.onerror=null;
      if(image.parentNode!==avatar)return;
      if(profile.photo && picture!==profile.photo)image.src=profile.photo;
      else avatar.textContent=initials;
    };
    let entry=livePhotos.get(profile.id);
    if(remotePhoto(profile)===picture){
      if(entry?.url!==picture){
        entry={url:picture,src:picture};
        livePhotos.set(profile.id,entry);
      }
      entry.target=avatar;
      image.src=entry.src;
    }else{
      livePhotos.delete(profile.id);
      image.src=picture;
    }
    avatar.replaceChildren(image);
  }
  const identity = node('div', 'identity');
  const ssh=profile.id.startsWith('ssh-');
  const fallback = profile.id === 'current' ? t('Профиль на этом ПК') : t('Профиль OpenAI');
  const address = email && privateMode ? maskEmail(email) : email;
  const source=ssh?(privateMode?'SSH':'SSH · '+profile.id.slice(4)):'';
  const subtitle=ssh?[source,profile.paused?(lang==='en'?'Paused':'Пауза'):address].filter(Boolean).join(' · '):address||fallback;
  identity.append(node('h3', '', name), node('p', '', subtitle));
  if(ssh){identity.lastChild.title=subtitle;card.classList.toggle('pausedSSH',!!profile.paused)}
  if(profile.group){
    const badge=node('span','groupBadge',profile.group);badge.title=profile.group;
    identity.firstChild.append(badge);
  }
  if(Object.hasOwn(colors,profile.color)){
    const c=colors[profile.color];
    avatar.style.setProperty('--label',c[0]);avatar.classList.add('tagged');avatar.title=c[lang==='en'?2:1];
  }
  if(profile.id===suggestedId){
    const why=lang==='en'?'Recommended based on both quotas and the risk of running out before reset':'Рекомендуем по обоим остаткам и риску исчерпания до сброса';
    const mark=node('span','pick15','✦');
    mark.title=why;mark.setAttribute('aria-label',why);mark.tabIndex=0;
    identity.firstChild.prepend(mark);
  }
  head.append(avatar, identity);
  const plan = state?.identity?.plan;
  if (plan) identity.firstChild.append(node('span', 'plan', plan[0].toUpperCase() + plan.slice(1)));
  {
    if (profile.pinned) {
      const pin = $('pin').querySelector('svg').cloneNode(true);
      pin.classList.add('pinned');
      identity.firstChild.prepend(pin);
    }
    const edit = button('⋯', 'icon', () => {
      const rect = edit.getBoundingClientRect();
      openActions(profile,name,rect.right-210,rect.bottom+4);
    });
    edit.setAttribute('aria-haspopup','menu');
    card.oncontextmenu = event => {
      event.preventDefault();
      openActions(profile,name,event.clientX,event.clientY);
    };
    edit.setAttribute('aria-label', t('Настройки профиля ') + name);
    card.append(edit);
  }
  card.prepend(node('span','rank',String(index+1)), head, limit(profile.id,t('5 часов'), state?.windows?.five), limit(profile.id,t('7 дней'), state?.windows?.week, true));

  const login = pending.get(profile.id);
  const offline=!navigator.onLine&&state?.windows;
  const status = login?.message || (loading.has(profile.id) ? t('Обновляю данные…') :
    offline&&!state.error ? (lang==='en'?'Offline · last reading ':'Нет сети · замер в ')+new Date(state.checked).toLocaleTimeString(lang,{hour:'2-digit',minute:'2-digit'}) :
    state?.error ? (state.windows ? t('Последние данные. ') : '') + state.error :
    state?.checked ? t('Обновлено в ') + new Date(state.checked).toLocaleTimeString('ru-RU', {hour:'2-digit',minute:'2-digit'}) : '');
  if (status && (offline || login || state?.error || !state || loading.has(profile.id))) card.append(node('p', 'card-message', status));
  if (login?.url || (!ssh && profile.id !== 'current' && state?.error && !login)) {
    const actions = node('div', 'card-actions');
    if (login?.url) {
      const link = node('a', 'button secondary', t('Открыть страницу входа ↗'));
      link.href = login.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const copy=button(lang==='en'?'Copy':'Скопировать','button secondary copyLogin',async()=>{
        if(pending.get(profile.id)?.url!==login.url)return;
        try{
          await navigator.clipboard.writeText(login.url);
          copy.textContent=lang==='en'?'Copied':'Скопировано';
          setTimeout(()=>copy.textContent=lang==='en'?'Copy':'Скопировать',1800);
        }catch{
          const field=actions.querySelector('input')||node('input','loginFallback');
          field.readOnly=true;
          field.value=login.url;
          field.setAttribute('aria-label',lang==='en'?'Sign-in link':'Ссылка для входа');
          actions.append(field);field.focus();field.select();
          copy.textContent='Ctrl + C';
        }
      });
      actions.append(copy,link);
    } else {
      actions.append(button(t('Войти'), 'button secondary', () => connect(profile.id)));
    }
    card.append(actions);
  }
  return card;
}

// Weighted harmonic mean: a depleted window always stops work.
function balance15(f,w){
  if(![f,w].every(n=>Number.isFinite(n)&&n>=0&&n<=100))return -1;
  return f&&w?3*f*w/(w+2*f):0;
}
function choose15(items,now){
  let best=null,high=0;
  for(const p of items){
    const s=snapshots.get(p.id),a=s?.windows?.five,b=s?.windows?.week;
    if(p.paused||!a||!b||s.error||s.conflict||pending.has(p.id)||!(Math.abs(now-s.checked/1000)<180))continue;
    let score=balance15(a.remaining,b.remaining);
    for(const w of [a,b]){
      if(w.reset && w.reset<=now){score=0;break}
      if(w.eta && w.eta<w.reset){
        const horizon=Math.min(3600,w.reset-now);
        score*=1-Math.min(3,w.quality||1)/4*(1-Math.min(1,Math.max(0,w.eta-now)/horizon));
      }
    }
    if(score>high){high=score;best=p.id}
  }
  return best;
}
function render() {
  syncFilters();
  const items = profiles.filter(p=>(!groupFilter||(p.group?'g'+p.group:'-')===groupFilter)&&(!colorFilter||(p.color||'-')===colorFilter));
  suggestedId=items.length>1&&navigator.onLine?choose15(items,Date.now()/1000):null;
  function score(profile) {
    const data = snapshots.get(profile.id);
    if (data?.error) return -1;
    if(sort==='eta'){
      const ws=['five','week'].map(k=>data?.windows?.[k]);
      if(ws.some(w=>w?.remaining===0))return 0;
      if(ws.some(w=>!w?.eta))return -1;
      return Math.max(0,Math.min(...ws.map(w=>w.eta<w.reset?w.eta:Infinity))-Date.now()/1000);
    }
    const value = key => {
      const w=data?.windows?.[key];
      return w?.reset>0&&w.reset*1000<=Date.now() ? -1 : w?.remaining??-1;
    };
    return sort === 'both' ? balance15(value('five'), value('week')) : value(sort);
  }
  if(sort!=='manual')items.sort((a,b) => Number(!!b.pinned)-Number(!!a.pinned) || score(b)-score(a));
  document.querySelectorAll('[data-sort]').forEach(button => {
    if(button.dataset.sort==='both')button.title=lang==='en'?'Both quotas count. Weekly quota has double weight. Pins stay first.':'Учитываются оба остатка. Вес недельного вдвое выше. Закреплённые всегда сверху.';
    button.setAttribute('aria-pressed', String(button.dataset.sort === sort));
  });
  $('local').hidden = currentMatched!==false || !items.length || profiles.some(item => item.id === 'current');
  $('count').textContent = items.filter(p=>!snapshots.get(p.id)?.conflict).length;
  document.querySelector('.row.heading').hidden = !items.length;
  const positions=new Map([...$('cards').children].map(el=>[el.dataset.id,el.offsetTop]));
  $('cards').replaceChildren(...items.map(makeCard));
  if(!reduced.matches && positions.size===items.length){
    const moves=[...$('cards').children].map(el=>[el,positions.get(el.dataset.id)-el.offsetTop]);
    for(const [el,dy] of moves)if(dy)el.animate([{transform:'translateY('+dy+'px)'},{transform:'none'}],{duration:280,easing:'ease-out'});
  }
  if(!items.length&&profiles.length){
    const empty=node('div','empty');
    empty.append(node('h3','',lang==='en'?'No matching accounts':'Нет подходящих аккаунтов'),button(lang==='en'?'Clear filters':'Сбросить фильтры','button secondary',clearFilters));
    $('cards').append(empty);
  }else if (!items.length && ready) {
    const empty = node('div', 'empty');
    const check=node('p','cli15',lang==='en'?'Checking Codex CLI…':'Проверяем Codex CLI…');
    api('health','local').then(h=>{
      check.textContent=h.remote?'Codex · SSH':h.cli?(lang==='en'?'Codex CLI is ready':'Codex CLI готов к работе'):(lang==='en'?'Install Codex CLI and restart Orbit to connect.':'Установи Codex CLI и перезапусти Orbit для подключения.');
    }).catch(()=>check.textContent=lang==='en'?'Could not check Codex CLI':'Не удалось проверить Codex CLI');
    empty.append(check);
    empty.append($('people').content.cloneNode(true), node('h3', '', t('Подключи первый аккаунт')),
      node('p', '', t('Можно использовать текущий вход в Codex или создать отдельный профиль.')),
      button(t('Подключить текущий Codex'), 'button secondary', addCurrent));
    $('cards').append(empty);
  }
}

async function refresh(id, quiet = false) {
  if (loading.has(id)) return false;
  loading.add(id);
  if (!quiet) render();
  try {
    const state = await api('read', id);
    if (state.pending || !profiles.some(item=>item.id===id)) return false;
    const saved = snapshots.get(id);
    const previous = state.identity && saved?.identity?.email === state.identity.email ? saved : {};
    snapshots.set(id, state.error ? {...previous, ...state} : {...state, checked: Date.now()});
    return Boolean(state.identity || state.conflict);
  } catch {
    snapshots.set(id, {...snapshots.get(id), error:t('Связь с Orbit прервалась. Обнови страницу.')});
    return false;
  } finally {
    loading.delete(id);
    if (!quiet) render();
  }
}

let configQueue=Promise.resolve(), reading=false, latestSeries={};
function configure(){
  if(!ready)return;
  const body=JSON.stringify({ids:profiles.map(p=>p.id),paused:profiles.filter(p=>p.paused).map(p=>p.id),names:Object.fromEntries(profiles.map(p=>[p.id,p.name||''])),interval:$('interval').valueAsNumber,
    predict:!!extras.predict,lead:extras.lead||20,threshold:$('threshold').valueAsNumber,low:$('low').checked,reset:$('resetAlerts').checked,
    en:lang==='en',tray:$('tray').checked});
  configQueue=configQueue.then(()=>api('monitor','config',body)).then(r=>{
    if(r.error)$('notice').textContent=r.error;
  }).catch(()=>{$('notice').textContent=lang==='en'?'Monitor unavailable':'Мониторинг недоступен'});
  return configQueue;
}
async function refreshAll(){
  if(reading||!ready)return;
  reading=true;
  try {
    const result=await api('monitor','states');
    if(!result.states)return;
    let changed=false;
    for(const {id,paused} of profiles){
      if(paused)continue;
      const state=result.states[id];
      if(!state||state.pending||pending.has(id)||deleting===id)continue;
      if(state.error)state.error=t(state.error);
      const old=snapshots.get(id);
      if(state.error&&!state.conflict&&old?.windows&&(!state.identity||old.identity?.email===state.identity.email)){
        state.identity??=old.identity;
      }
      if(JSON.stringify({...old,checked:0,revision:0})!==JSON.stringify({...state,checked:0,revision:0}))changed=true;
      snapshots.set(id,state);
    }
    if(!dragId){
      if(changed)checkLocal();
      const ids=new Set(Array.from($('cards').children,el=>el.dataset.id));
      const visible=profiles.filter(p=>ids.has(p.id));
      const next=visible.length>1&&navigator.onLine?choose15(visible,Date.now()/1000):null;
      if(changed||next!==suggestedId)render();
    }
    if(result.unsaved)$('notice').textContent=lang==='en'?'Could not save usage history':'Не удалось сохранить историю';
  }catch{ /* Retry on the next cache read. */ }finally{reading=false}
}
async function connect(id) {
  if (pending.has(id)) return;
  snapshots.delete(id);
  pending.set(id, {message:t('Готовлю ссылку для входа…')});
  render();
  try {
    const result = await api('login', id);
    if (!pending.has(id) || deleting === id) return;
    if (!result.url) throw new Error(result.error);
    const url = new URL(result.url);
    if (url.origin !== 'https://auth.openai.com') throw new Error(t('Не удалось открыть вход OpenAI.'));
    if(unix15)api('window','open',url.href);else window.open(url.href, '_blank', 'noopener,noreferrer');
    pending.set(id, {url: url.href, message:t('Открой страницу OpenAI и выбери аккаунт.')});
    render();
    const until = Date.now() + 295000;
    while (Date.now() < until && profiles.some(profile => profile.id === id)) {
      await new Promise(resolve => setTimeout(resolve, 500));
      if (!pending.has(id) || deleting === id) return;
      if (await refresh(id, true)) return;
      if (snapshots.get(id)?.error === t('Вход не завершён. Попробуй снова.')) return;
    }
    snapshots.set(id, {error:t('Время входа истекло. Открой новую ссылку.')});
  } catch (error) {
    snapshots.set(id, {error: error.message || t('Не удалось начать вход.')});
  } finally {
    pending.delete(id);
    render();
  }
}

let photoDraft, editGeneration=0;
$('editor').addEventListener('close',()=>{editGeneration++;photoDraft=null;$('photoDraft').removeAttribute('src')});
$('editor').addEventListener('paste',async event=>{
  const file=event.clipboardData?.files[0];
  if(!editing||!file)return;
  event.preventDefault();
  const generation=++editGeneration;
  $('save').disabled=true;
  try{
    if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)||file.size>10485760)throw Error();
    const data=await photoData(file);
    if(generation!==editGeneration)return;
    photoDraft=data;
    $('photoDraft').src=data;
    $('photoDraft').hidden=false;
    $('pasteTip').textContent=lang==='en'?'Save to apply this photo.':'Нажми «Сохранить», чтобы применить фото.';
  }catch{
    if(generation===editGeneration)$('pasteTip').textContent=t('Выбери PNG, JPEG, GIF или WebP до 10 МБ.');
  }finally{if(generation===editGeneration)$('save').disabled=false}
});
function openEditor(profile = null) {
  editGeneration++;photoDraft=null;
  $('save').disabled=false;
  $('photoDraft').hidden=true;
  $('pasteTip').hidden=!profile;
  $('pasteTip').textContent=lang==='en'?'You can also paste a copied photo here.':'Сюда также можно вставить скопированное фото.';
  editing = profile;
  $('dialog-title').textContent = profile ? t('Переименовать') : t('Добавить аккаунт');
  $('name').value = profile?.name || '';
  $('current').hidden = Boolean(profile) || profiles.some(item => item.id === 'current');
  $('save').textContent = profile ? t('Сохранить') : t('Добавить и войти');
  $('form-tip').textContent = profile ? t('Оставь поле пустым, чтобы использовать имя аккаунта.') : t('Вход откроется на сайте OpenAI.');
  $('editor').showModal();
}

async function addCurrent() {
  if (profiles.some(profile => profile.id === 'current')) return;
  const fromDialog = $('editor').open;
  const profile = {id:'current', name:fromDialog ? $('name').value.trim() : ''};
  if (!await store([...profiles, profile])) return;
  $('editor').close();
  render();
  refreshAll();
}

$('profile-form').onsubmit = async event => {
  event.preventDefault();
  const profile = {...editing,id:editing?.id || crypto.randomUUID(), name:$('name').value.trim()};
  if($('save').disabled)return;
  if(editing&&photoDraft){profile.photo=photoDraft;profile.manualPhoto=true;delete profile.previousPhoto}
  if (!await store(editing ? profiles.map(item => item.id === profile.id ? profile : item) : [...profiles, profile])) return;
  $('editor').close();
  if (!editing) {

    connect(profile.id);
  } else {
    render();
  }
};

$('sshOpen').onclick=()=>{
  const tr=tr15,rows=$('sshRows');
  $('sshClose').setAttribute('aria-label',tr('Закрыть','Close'));
  $('sshHelp').textContent=tr('Укажи имена из ~/.ssh/config. Сначала проверь вход по ключу и запусти Codex на каждом компьютере. Orbit читает лимиты текущего входа. Снятая галочка ставит опрос на паузу.','Enter aliases from ~/.ssh/config. Verify key-based access and sign in to Codex on each computer first. Orbit monitors the current remote session. Uncheck a host to pause it.');
  $('sshHosts').textContent=tr('Новые хосты · по одному в строке','New hosts · one per line');
  $('sshInput').value=$('sshError').textContent='';
  $('sshApply').textContent=t('Сохранить');
  rows.replaceChildren();
  profiles.forEach((p,i)=>{
    if(!p.id.startsWith('ssh-'))return;
    const line=node('label'),box=node('input'),s=snapshots.get(p.id);
    box.type='checkbox';box.checked=!p.paused;box.value=p.id;
    const name=$('stream').checked?tr('Хост ','Host ')+(i+1):p.id.slice(4);
    const status=p.paused?tr('Пауза','Paused'):s?.error?tr('Нет связи','Unavailable'):s?.windows?tr('Подключён','Connected'):tr('Ожидание','Waiting');
    line.append(box,node('b','',name),node('small','',status));rows.append(line);
  });
  $('sshManager').showModal();$('sshInput').focus();
};
$('sshClose').onclick=()=>$('sshManager').close();
$('sshForm').onsubmit=async e=>{
  e.preventDefault();
  const ids=$('sshInput').value.trim().toLowerCase().split(/[\s,]+/).filter(Boolean);
  const tr=tr15;
  if(ids.some(h=>!/^[a-z0-9][a-z0-9_.-]{0,99}$/.test(h))){
    $('sshError').textContent=tr('Только SSH-имена без логинов, команд, портов и паролей.','Use SSH aliases only. Omit logins, commands, ports and passwords.');return;
  }
  const enabled=new Map([...$('sshRows').querySelectorAll('input')].map(b=>[b.value,b.checked]));
  if(enabled.size+ids.length>32){$('sshError').textContent=tr('До 32 SSH-хостов.','Up to 32 SSH hosts.');return}
  if(ids.some(h=>enabled.has('ssh-'+h))||new Set(ids).size!==ids.length){
    $('sshError').textContent=tr('Этот хост уже добавлен.','Host already added.');return;
  }
  const next=profiles.map(p=>enabled.has(p.id)?{...p,paused:!enabled.get(p.id)}:p);
  for(const h of ids)next.push({id:'ssh-'+h,name:'',group:'SSH'});
  $('sshApply').disabled=true;
  try{
    if(!await store(next)){$('sshError').textContent=$('notice').textContent;return}
    for(const p of next)if(p.paused)snapshots.delete(p.id);
    $('sshManager').close();clearFilters();render();refreshAll();
  }finally{$('sshApply').disabled=false}
};
$('local').onclick = addCurrent;
$('add').onclick = async () => {
  if(pending.size){$('notice').textContent=t('Заверши текущий вход перед добавлением аккаунта.');return}
  clearFilters();
  const profile = {id:crypto.randomUUID(),name:''};
  if (await store([...profiles,profile])) connect(profile.id);
};
$('close').onclick = () => $('editor').close();
$('current').onclick = addCurrent;
const menu = $('actions');
$('reloadProfile').onclick=async()=>{
  const id=selected.id;
  menu.hidden=true;
  if(loading.has(id)||pending.has(id))return;
  loading.add(id);render();reloadPhoto(selected);
  try{
    const r=await api('monitor','refresh',id);
    if(r.error)throw Error();
    if(r.cooldown){await refreshAll();return}
    const until=Date.now()+32000;
    while(Date.now()<until&&profiles.some(p=>p.id===id)){
      await new Promise(resolve=>setTimeout(resolve,450));
      await refreshAll();
      const seq=snapshots.get(id)?.revision;
      if(seq&&seq!==r.before)return;
    }
  }catch{$('notice').textContent=tr15('Не удалось обновить профиль','Profile refresh failed')}
  finally{loading.delete(id);render()}
};
$('organize').onclick=()=>{
  menu.hidden=true;
  $('tagName').textContent=selectedName;
  $('tagError').textContent='';
  $('groupName').value=selected.group||'';
  const en=lang==='en';
  $('groupChoices').replaceChildren(...['',...groups()].map(g=>{
    const pick=button(g||(en?'Ungrouped':'Без группы'),'groupChoice',()=>{$('groupName').value=g});
    pick.type='button';return pick;
  }));
  function paint(value){
    draftColor=value;
    for(const btn of $('tagPalette').children)btn.setAttribute('aria-pressed',String(btn.dataset.color===value));
  }
  $('tagPalette').replaceChildren(...['',...Object.keys(colors)].map(c=>{
    const b=button(c?'✓':'×','swatch',()=>paint(c));
    b.type='button';b.dataset.color=c;
    b.title=c?colors[c][en?2:1]:(en?'No label':'Без метки');
    b.setAttribute('aria-label',b.title);
    if(c)b.style.setProperty('--label',colors[c][0]);
    return b;
  }));
  paint(selected.color||'');
  $('tagEditor').showModal();
};
$('tagCancel').onclick=()=>$('tagEditor').close();
$('tagForm').onsubmit=async e=>{
  e.preventDefault();
  const raw=$('groupName').value.trim().replace(/\s+/g,' ');
  const group=groups().find(n=>n.toLowerCase()===raw.toLowerCase())||raw;
  const target=selected.id;
  $('tagSave').disabled=true;
  const saved=await store(profiles.map(p=>p.id===target?{...p,group,color:draftColor}:p));
  $('tagSave').disabled=false;
  if(!saved){$('tagError').textContent=lang==='en'?'Could not save changes':'Не удалось сохранить изменения';return}
  $('tagEditor').close();clearFilters();
};
const confirmDialog = $('confirmRemove');
let selected, selectedName, countdownTimer, unlockAt, deleting;
function openActions(profile,name,x,y) {
  selected = profile;
  selectedName = name;
  const ids=cardOrder().map(p=>p.id),i=ids.indexOf(profile.id);
  for(const [key,step] of [['moveUp',-1],['moveDown',1]]){
    const target=ids[i+step];$(key).disabled=!target;
    $(key).onclick=()=>{menu.hidden=true;reposition(profile.id,target)};
  }
  $('pin').querySelector('span').textContent = t(profile.pinned ? 'Открепить' : 'Закрепить');
  $('resetPhoto').hidden = !profile.photo;
  $('remove').disabled = false;
  for(const btn of menu.querySelectorAll('button')){
    const label=btn.textContent.replace(/[↑↓]/g,'').trim();
    btn.setAttribute('aria-label',label);
    btn.onpointerenter=btn.onfocus=()=>menu.dataset.action=label;
  }
  $('reloadProfile').disabled=!!profile.paused||pending.has(profile.id)||loading.has(profile.id);
  menu.dataset.action=$('rename').getAttribute('aria-label');
  menu.hidden = false;
  menu.style.left = Math.max(8,Math.min(x,innerWidth-menu.offsetWidth-8))+'px';
  menu.style.top = Math.max(8,Math.min(y,innerHeight-menu.offsetHeight-8))+'px';
  $('rename').focus({preventScroll:true});
}
document.addEventListener('pointerdown',event => {
  if (!menu.contains(event.target)) menu.hidden = true;
});
window.addEventListener('resize',()=>menu.hidden=true);
window.addEventListener('blur',()=>menu.hidden=true);
window.addEventListener('scroll',()=>menu.hidden=true);
menu.onkeydown = event => {
  if (['Escape','Tab'].includes(event.key)) menu.hidden = true;
  if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
  event.preventDefault();
  const buttons = [...menu.querySelectorAll('button:enabled:not([hidden])')];
  const step = event.key === 'ArrowDown' ? 1 : -1;
  buttons[(buttons.indexOf(document.activeElement)+step+buttons.length)%buttons.length].focus();
};
$('pin').onclick = async () => {
  menu.hidden = true;
  const next=profiles.map(item=>item.id===selected.id?{...item,pinned:!item.pinned}:item);
  if(sort==='manual'&&!selected.pinned)next.unshift(...next.splice(next.findIndex(p=>p.id===selected.id),1));
  if(await store(next))render();
};
let photoTarget;
async function savePhoto(id,photo,manual=true) {
  const next = profiles.map(item => item.id === id ? {...item,photo,manualPhoto:photo?manual:item.manualPhoto,previousPhoto:photo?undefined:item.photo} : item);
  if (await store(next)){render();return true}return false;
}
$('photo').onclick = () => {
  menu.hidden = true;
  photoTarget = selected.id;
  if(selected.photo){$('avatarChoice').showModal();return}
  $('avatarChoose').click();
};
$('avatarCancel').onclick=()=>$('avatarChoice').close();
$('avatarChoose').onclick=()=>{
  $('avatarChoice').close();
  $('photoFile').value = '';
  $('photoFile').click();
};
$('resetPhoto').onclick = () => {
  menu.hidden = true;
  $('avatarChoice').close();savePhoto(photoTarget,undefined);
};
$('photoFile').onchange = async event => {
  const file = event.target.files[0];
  const id = photoTarget;
  if (!file) return;
  try {
    if (!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type) || file.size > 10485760) throw new Error();
    await setPhotoFile(id,file);
  } catch {
    $('notice').textContent = t('Выбери PNG, JPEG, GIF или WebP до 10 МБ.');
  }
};
async function setPhotoFile(id,file,rect,manual=true) {
    return savePhoto(id,await photoData(file,rect),manual);
}
async function photoData(file,rect){
    const image = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 144;
    const size = Math.min(image.width,image.height);
    const source = rect || [(image.width-size)/2,(image.height-size)/2,size,size];
    canvas.getContext('2d').drawImage(image,...source,0,0,144,144);
    image.close();
    return canvas.toDataURL('image/webp',0.85);
}

async function importProfileImage() {
  const request = await api('avatar','import');
  if (!request.image) return;
  for(let n=0;!request.id&&n<20&&!profiles.some(p=>p.name===request.name||snapshots.get(p.id)?.identity?.name===request.name);n++){
    await new Promise(resolve=>setTimeout(resolve,500));await refreshAll();
  }
  const matches = profiles.filter(item => request.id ? item.id===request.id : (item.name || snapshots.get(item.id)?.identity?.name) === request.name);
  if (matches.length !== 1) return;
  const bytes = Uint8Array.from(atob(request.image), c => c.charCodeAt(0));
  const rect = request.crop;
  const bounds = rect?.split(',').map(Number);
  const saved=await setPhotoFile(matches[0].id,new Blob([bytes],{type:'image/png'}),
    bounds?.length === 4 && bounds.every(Number.isFinite) ? bounds : undefined,false);
  if(saved&&request.id)await api("avatar","saved");
}

$('rename').onclick = () => {
  menu.hidden = true;
  openEditor(selected);
  $('name').select();
};
$('remove').onclick = () => {
  menu.hidden = true;
  $('confirmText').textContent = lang==='ru'
    ? 'Вы точно хотите удалить профиль «'+selectedName+'» из Orbit?'
    : 'Remove “'+selectedName+'” from Orbit?';
  $('removeError').textContent = '';
  $('approve').disabled = true;
  confirmDialog.showModal();
  unlockAt = performance.now()+3000;
  countdownTimer = setTimeout(() => { $('approve').disabled = false; },3000);
};
$('cancelRemoval').onclick = () => confirmDialog.close();
confirmDialog.oncancel = event => { if (deleting) event.preventDefault(); };
confirmDialog.onclose = () => clearTimeout(countdownTimer);
$('approve').onclick = async () => {
  const profile = selected;
  if (!confirmDialog.open || performance.now()<unlockAt || deleting) return;
  deleting = profile.id;
  $('approve').disabled = $('cancelRemoval').disabled = true;
  try {
    if (profile.id !== 'current' && !profile.id.startsWith('ssh-')) {
      const result = await api('logout', profile.id);
      if (result.error) throw new Error(result.error);
    }
    if (await store(profiles.filter(item => item.id !== profile.id))) {
      pending.delete(profile.id);
      snapshots.delete(profile.id);

      confirmDialog.close();
      render();
    }
  } catch (error) {
    $('removeError').textContent = error.message || t('Не удалось удалить профиль.');
  } finally {
    deleting = null;
    $('approve').disabled = $('cancelRemoval').disabled = false;
  }
};
document.querySelectorAll('[data-sort]').forEach(button => {
  button.onclick = () => { setOrder(button.dataset.sort); render(); };
});
const settingsKey = 'orbit.preferences.v1';
const scheme = matchMedia('(prefers-color-scheme: light)');
let timer,saveTimer,configTimer;
let compact=false;
function syncWindow(){
  const slider=$('opacity');
  const alpha=slider.value.padStart(3,'0');
  slider.style.setProperty('--level',slider.value+'%');
  slider.title=lang==='en'?'Window opacity · At 0%, click the tray icon to restore':'Видимость окна · При 0% нажми значок в трее для возврата';
  $('opacityText').textContent=$('opacity').value+'%';
  $('miniToggle').title=t(compact?'Обычное окно':'Мини-режим');
  $('miniToggle').setAttribute('aria-label',$('miniToggle').title);
  $('miniToggle').setAttribute('aria-pressed',String(compact));
  if(unix15){api('window','mini',['mini:'+Number(compact),Number($('miniPin').getAttribute('aria-pressed')==='true'),alpha].join(','));return}
  desktopBridge?.postMessage(['mini:'+Number(compact),Number($('miniPin').getAttribute('aria-pressed')==='true'),alpha,Number(!$('theme').checked)].join(','));
}
function toggleMini(){
  if(document.querySelector('dialog[open]'))return;
  compact=!compact;
  if(compact&&$('opacity').value==='0')$('opacity').value=100;
  $('miniToggle').querySelector('path').setAttribute('d',compact?'M9 4H5a1 1 0 0 0-1 1v4m11-5h4a1 1 0 0 1 1 1v4M4 15v4a1 1 0 0 0 1 1h4m6 0h4a1 1 0 0 0 1-1v-4':'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6');
  document.body.classList.toggle('compact',compact);
  $('miniTools').hidden=!compact;
  syncWindow();
  // Preserve avatars, animated counters and menu handlers when resizing.
  document.querySelectorAll('time[data-reset]').forEach(time=>{
    time.textContent=resetLabel(+time.dataset.reset);
  });
}
$('miniToggle').onclick=toggleMini;
function saveMini(){
  localStorage.setItem('orbit.mini',JSON.stringify({pin:$('miniPin').getAttribute('aria-pressed')==='true',visibility:Number($('opacity').value)||100}));
  syncWindow();
}
$('miniPin').onclick=()=>{
  $('miniPin').setAttribute('aria-pressed',String($('miniPin').getAttribute('aria-pressed')!=='true'));
  saveMini();
};
$('opacity').oninput=saveMini;
document.addEventListener('keydown',event=>{
  if(compact && event.key==='Escape' && !document.querySelector('dialog[open]') && Number($('opacity').value)<100){
    $('opacity').value=100;
    saveMini();
  }
});
function applySettings() {
  $('theme').disabled=$('followWindows').checked;
  if($('theme').disabled)$('theme').checked=!scheme.matches;
  syncWindow();
  document.body.classList.toggle('light', !$('theme').checked);
  document.body.classList.toggle('winter', $('snow').checked);
  const bolts = $('bolts').checked;
  document.body.classList.toggle('lightning', bolts);
  $('effectSpeed').textContent = t(bolts ? 'Скорость молний' : 'Скорость снега');
  const effect=$('ambient15').value;
  document.body.dataset.ambient=effect;
  $('effectSpeed').textContent=effect?(lang==='en'?'Effect speed':'Скорость эффекта'):$('effectSpeed').textContent;
  const snow = $('snow').checked || bolts || !!effect;
  $('speed').disabled = !snow;
  $('speedPanel').inert = !snow;
  $('speedPanel').classList.toggle('expanded', snow);
  for (const slider of [$('speed'), $('interval'), $('threshold')]) {
    const fraction = (slider.valueAsNumber - Number(slider.min)) / (slider.max - slider.min);
    slider.style.setProperty('--fill', fraction * 100 + '%');
  }
  animateNumber($('rate'),'speed',$('speed').valueAsNumber,n => Number(n.toFixed(2))+'×',280);
  document.body.style.setProperty('--speed', $('speed').value);
  animateNumber($('seconds'),'interval',$('interval').valueAsNumber,n => Math.round(n)+(lang==='en'?' s':' с'),320);
  $('thresholdText').textContent=$('threshold').value+'%';
  if(ready){clearTimeout(configTimer);configTimer=setTimeout(configure,130)}
  if (timer && timer.interval === $('interval').value) return;
  if (timer) clearInterval(timer.id);
  timer = {interval: $('interval').value, id: setInterval(()=>{if(!document.hidden)refreshAll()}, desktopBridge?15000:1000)};
  render();
}
const ambientSelect=node('select');ambientSelect.id='ambient15';
for(const key of ['','rain','leaves','stars'])ambientSelect.add(new Option(key,key));
const ambientLabel=node('label');ambientLabel.append(node('span'),ambientSelect);
$('speedPanel').before(ambientLabel);
const layer=node('div');layer.id='ambientLayer';layer.setAttribute('aria-hidden','true');$('storm').after(layer);
let prefs = {};
prefs=readOptions(settingsKey);
function loadPreferences(prefs){
  let miniPrefs={};
  try{miniPrefs=JSON.parse(localStorage.getItem('orbit.mini'))||{}}catch{}
  $('opacity').value=miniPrefs.visibility??(100-Number(miniPrefs.opacity??0));
  $('miniPin').setAttribute('aria-pressed',String(!!miniPrefs.pin));
  $('followWindows').checked=prefs.theme==='system';
  $('tray').checked=prefs.tray??true;
  $('low').checked=!!prefs.low;
  $('resetAlerts').checked=!!prefs.resetAlerts;
  $('threshold').value=prefs.threshold??20;
  $('stream').checked = prefs.stream ?? true;
  ambientSelect.value=prefs.ambient||'';
  $('bolts').checked = !ambientSelect.value && !!prefs.bolts;
  $('snow').checked = !ambientSelect.value && !$('bolts').checked && (prefs.snow ?? true);
  $('speed').value = prefs.speed ?? 1;
  $('interval').value = prefs.interval || 10;
  $('theme').checked = prefs.theme === 'system' ? !scheme.matches : prefs.theme !== 'light';
}
loadPreferences(prefs);
$('startup').disabled=true;
async function startup(action){
  $('startup').disabled=true;
  try{
    const r=await api('monitor','startup',action);
    if(typeof r.enabled!=='boolean')throw Error();
    $('startup').checked=r.enabled;
    $('systemError').textContent='';
  }catch{
    $('startup').checked=false;
    $('systemError').textContent=lang==='en'?'Startup unavailable':'Не удалось настроить автозапуск';
  }finally{$('startup').disabled=false}
}
startup('get');
$('startup').onchange=()=>startup($('startup').checked?'on':'off');
$('settings').oninput = event => {
  if(event.target===ambientSelect && ambientSelect.value)$('snow').checked=$('bolts').checked=false;
  if(['snow','bolts'].includes(event.target.id))ambientSelect.value='';
  if (event.target === $('bolts') && event.target.checked) $('snow').checked = false;
  if (event.target === $('snow') && event.target.checked) $('bolts').checked = false;
  if (event.target === $('stream') || event.target === $('threshold')) render();
  if (event.target === $('theme') && document.startViewTransition && !reduced.matches) {
    const rect = $('theme').getBoundingClientRect();
    const x = rect.left + rect.width/2;
    const y = rect.top + rect.height/2;
    const radius = Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
    const style = document.documentElement.style;
    style.setProperty('--origin',x+'px '+y+'px');
    style.setProperty('--radius',radius+'px');
    const transition=document.startViewTransition(applySettings);
    transition.finished.catch(()=>{});
  } else applySettings();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => storeOptions(settingsKey, {
    threshold:$('threshold').value,low:$('low').checked,resetAlerts:$('resetAlerts').checked,tray:$('tray').checked,stream:$('stream').checked,theme:$('followWindows').checked?'system':$('theme').checked ? 'dark' : 'light', ambient:ambientSelect.value, bolts:$('bolts').checked, snow:$('snow').checked, speed:$('speed').value, interval:$('interval').value
  }),100);
};
async function efsStatus(enable=false){
  if(unix15)return;
  const button=$('efsEnable'),status=$('efsStatus');
  button.hidden=true;
  const {state}=await api('efs',enable?'enable':'status').catch(()=>({}));
  const en=lang==='en';
  status.textContent=({
    encrypted:en?'Codex · Login file encrypted with EFS':'Codex · Файл входа зашифрован EFS',
    missing:en?'Codex · Local login file unavailable':'Codex · Локальный файл входа недоступен',
    plain:en?'Codex · Encrypt the current login file only. Back up your EFS key first. Check again after signing in.':'Codex · EFS только для текущего файла входа. Сначала сохрани копию ключа EFS. После нового входа проверь статус.'
  })[state]||(en?'EFS unavailable. Check NTFS and file permissions.':'EFS недоступно. Проверь NTFS и права доступа.');
  button.textContent=en?'Encrypt':'Зашифровать';
  button.hidden=state!=='plain';
}
$('efsEnable').onclick=()=>efsStatus(true);
$('preferences').onclick = () => {
  if(!$('efsStatus').textContent)efsStatus();
  $('preferences').classList.add('active');
  $('resetStatus').textContent='';
  $('settings').showModal();
  if($('efsStatus').textContent)requestAnimationFrame(()=>efsStatus());
};
function dismiss() {
  $('preferences').classList.remove('active');
  const dialog = $('settings');
  if (!dialog.open || dialog.classList.contains('leaving')) return;
  dialog.classList.add('leaving');
  const finish = () => {
    dialog.close();
    dialog.classList.remove('leaving');
  };
  Promise.allSettled(dialog.getAnimations().map(animation => animation.finished)).then(finish);
}
$('done').onclick = dismiss;
$('settings').oncancel = event => { event.preventDefault(); dismiss(); };
$('settings').onclick = event => {
  if(event.target!==$('settings'))return;
  const rect = $('settings').getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dismiss();
};

scheme.addEventListener('change',()=>{if($('followWindows').checked)applySettings()});
applySettings();
function visibility15(){
  document.body.classList.toggle('background15',document.hidden);
  if(!document.hidden){refreshAll();refreshPhotos()}
}
document.addEventListener('visibilitychange',visibility15);
if(document.hidden)document.body.classList.add('background15');
function connectivity15(){
  document.body.classList.toggle('offline15',!navigator.onLine);
  const mark=document.querySelector('.pulse15');
  if(mark)mark.title=navigator.onLine?(lang==='en'?'Background monitor':'Фоновый мониторинг'):(lang==='en'?'Offline · showing previous readings':'Нет сети · показаны прошлые замеры');
  if(ready)render();
}
window.addEventListener('offline',connectivity15);
window.addEventListener('online',()=>{
  connectivity15();
  api('monitor','wake').then(refreshAll).catch(()=>{});
});
function idleForTray(){
  return ready && !pending.size && !loading.size && !deleting && !compact && !document.querySelector('dialog[open]:not(.news)');
}
desktopBridge?.addEventListener('message',e=>{if(e.data==='sleep-check' && document.hidden && idleForTray()){
    desktopBridge.postMessage('sleep-ok');
  }
  if(e.data==='tick')refreshAll();if(e.data==='toggle-mini')toggleMini();if(e.data==='restore-opacity'){$('opacity').value=100;saveMini()}});
setInterval(() => {
  if(compact)document.querySelectorAll('[data-eta]').forEach(h=>{
    h.textContent=+h.dataset.eta>Date.now()/1000?'≈ '+countdown(+h.dataset.eta):'—';
  });
  if(document.querySelector('time[data-reset]:not([data-expired])') &&
     Array.from(document.querySelectorAll('time[data-reset]:not([data-expired])')).some(t=>+t.dataset.reset*1000<=Date.now())){
    render();refreshAll();
  }
  document.querySelectorAll('time[data-reset]').forEach(time => {
    const reset = Number(time.dataset.reset);
    time.textContent = resetLabel(reset);
  });
}, 10000);

loadProfiles();
const autoUpdate = $('updates');
autoUpdate.checked = localStorage.getItem('orbit.updates') !== 'off';
let updateState={},updateBusy=false,snooze=0;
function showUpdate(state=updateState){

  updateState=state;
  const {version,installed,installing,checking,message}=state,en=lang==='en';
  const enabled=autoUpdate.checked,waiting=!!version&&!installed&&enabled;
  const title=installed?(en?'Update installed':'Обновление установлено'):(en?'Update available':'Доступно обновление');
  const status=installed?(message?t(message):en?'Ready to restart':'Готово к перезапуску'):
    !enabled?t('Автообновление отключено.'):installing?(en?'Verifying and installing…':'Проверяю и устанавливаю…'):
    message?t(message):version?(en?'Ready to install':'Готово к установке'):checking?t('Проверяю GitHub Releases…'):t('Установлена последняя версия.');
  $('updateStatus').textContent=(version?'Orbit '+version+' · ':'')+status;
  $('updateNow').hidden=!waiting&&!installed;
  $('updateNow').textContent=t(installed?'Перезапустить':'Обновить сейчас');
  $('installUpdate').textContent=t(installed?'Перезапустить':'Обновить');
  $('installUpdate').disabled=$('updateNow').disabled=!!(installing||checking||updateBusy);
  $('toastTitle').textContent=title+' · '+(version||'');
  $('toastBody').textContent=status;
  $('installUpdate').hidden=false;
  $('later').textContent=t('Позже');
  const show=version&&(installed||waiting)&&Date.now()>=snooze;
  $('updateToast').hidden=!show;
}
async function installOrRestart(){
  if(!updateState.installed)return updateRequest('install');
  if(updateBusy)return;
  if(pending.size||saving||deleting){
    showUpdate({...updateState,message:lang==='en'?'Finish account changes first':'Сначала заверши работу с профилем'});return;
  }

  updateBusy=true;
  showUpdate({...updateState,message:lang==='en'?'Restarting…':'Перезапуск…'});
  await new Promise(resolve=>setTimeout(resolve,200));
  try{
    const r=await api('updates','restart');
    if(!r.restarting)throw Error();
  }catch{}
  setTimeout(()=>{
    updateBusy=false;
    showUpdate({...updateState,message:'Не удалось перезапустить Orbit.'});
  },4000);
}
async function updateRequest(action){
  if(location.protocol==='file:'||updateBusy)return;
  try{
    if(action==='install'){
      updateBusy=true;snooze=0;showUpdate({...updateState,installing:true});
    }
    const s=await api('updates',action);
    if(action!=='install'&&updateBusy)return;
    if(action==='install')updateBusy=false;
    showUpdate(s.error?{...updateState,installing:false,message:s.error}:s);
  }catch{updateBusy=false;showUpdate({...updateState,installing:false,message:'Проверка обновлений недоступна.'})}
}
$('later').onclick=()=>{snooze=Date.now()+(updateState.installed?86400000:600000);showUpdate()};
$('installUpdate').onclick=$('updateNow').onclick=installOrRestart;
autoUpdate.onchange=()=>{
  localStorage.setItem('orbit.updates',autoUpdate.checked?'on':'off');
  updateRequest(autoUpdate.checked?'enable':'disable');
};
updateRequest(autoUpdate.checked?'enable':'disable');
setInterval(()=>{if(autoUpdate.checked&&!document.hidden)updateRequest('status')},5000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateRequest('status')});
setInterval(checkLocal,60000);

let periodDays=7, statsMode='tokens', hours=null, scanning=false;
let recentEvents=null,asOf=0,activityMode=0;
let annual=null,yearCol=0,monthIndex=12;
function yearChart(tokens){
  const values=tokens?hours:annual?.[$('statsAccount').value];
  if(!values)return monthlyChart(tokens);
  const target=$('chart');
  target.replaceChildren();
  activityCalendar(target,values,tokens,activityMode);
}
function monthlyChart(tokens){
  const en=lang==='en',locale=en?'en-US':'ru-RU',chart=$('chart'),metrics=$('metrics');
  const now=new Date(),date=i=>new Date(now.getFullYear(),now.getMonth()+i-12,1);
  const months=Array.from({length:13},(_,i)=>date(i));
  const data=tokens?hours:annual?.[$('statsAccount').value];
  chart.replaceChildren();metrics.replaceChildren();
  if(!data){
    chart.append(node('p','hint',(!tokens&&annual)?(en?'No profile history':'Нет истории профиля'):(en?'Loading history…':'Загрузка истории…')));return;
  }
  const bins=Array(13).fill(null),partial=[null,null];
  const commonDays=Math.min(now.getDate()-1,new Date(now.getFullYear(),now.getMonth(),0).getDate());
  const cutoff=i=>new Date(months[i].getFullYear(),months[i].getMonth(),1+commonDays,
    commonDays===now.getDate()-1?now.getHours():0);
  const prevEnd=cutoff(11),currEnd=cutoff(12);
  for(const [stamp,v] of Object.entries(data)){
    const when=new Date(tokens?Date.parse(stamp+':00:00Z'):Number(stamp)*3600000);
    const value=tokens?v:v[yearCol];
    if(!Number.isFinite(value)||!Number.isFinite(+when)||when<months[0]||when>now)continue;
    const i=12+(when.getFullYear()-now.getFullYear())*12+when.getMonth()-now.getMonth();
    bins[i]=(bins[i]??0)+value;
    if(i>=11&&when<(i===11?prevEnd:currEnd))partial[i-11]=(partial[i-11]??0)+value;
  }
  const unit=tokens?(en?' tokens':' токенов'):(en?' pp':' п. п.');
  const fmt=(v,full=false)=>v==null?'—':v.toLocaleString(locale,{notation:full?'standard':'compact',maximumFractionDigits:1})+(full||!tokens?unit:'');
  const label=i=>months[i].toLocaleDateString(locale,{month:'short',year:'numeric'});
  const title=node('div','barTitle'),plot=node('div','bars annualBars'),hint=node('p','hint');
  function select(i){
    monthIndex=i;
    const [a,b]=i===12?partial:[bins[i-1],bins[i]];
    const delta=a>0&&b!=null?((b-a)/a).toLocaleString(locale,{style:'percent',maximumFractionDigits:1,signDisplay:'exceptZero'}):'—';
    metrics.replaceChildren();
    for(const [caption,value,detail] of [[label(i),fmt(b),fmt(b,true)],[label(i-1),fmt(a),fmt(a,true)],[en?'Change':'Изменение',delta,delta]]){
      const box=node('div','metric');box.title=detail;
      box.append(node('span','',caption),node('strong','',value));metrics.append(box);
    }
    title.textContent=(en?'Month total · ':'Всего за месяц · ')+label(i)+' · '+fmt(bins[i],true);
    hint.textContent=i===12?(en?'Matching periods through the last full hour':'За одинаковый период по последний полный час')+' · '+fmt(a,true)+' → '+fmt(b,true):(en?'Full calendar months':'Полные календарные месяцы');
    for(const btn of plot.children)btn.setAttribute('aria-pressed',String(+btn.dataset.month===i));
  }
  const peak=Math.max(1,...bins.slice(1));
  for(let i=1;i<=12;i++){
    const col=node('button','barColumn'),v=bins[i];
    col.type='button';col.dataset.month=i;col.title=label(i)+' · '+fmt(v,true);col.setAttribute('aria-label',col.title);
    const fill=node('span','barFill');fill.style.height=100*(v??0)/peak+'%';
    if(v==null){fill.hidden=true;col.append(node('span','noMonth','—'))}
    col.append(fill,node('small','',months[i].toLocaleDateString(locale,{month:'short'}).replace('.','')));
    col.onclick=()=>select(i);plot.append(col);
  }
  chart.append(title,plot,hint,node('p','hint',en?'Recorded usage only. A dash means no data or no comparison baseline.':'Только записанный расход. Прочерк означает, что нет данных или базы для сравнения.'));
  select(monthIndex);
}
for(const btn of document.querySelectorAll('[data-col]'))btn.onclick=()=>{yearCol=Number(btn.dataset.col);drawStats()};
function tokenChart(){
  const en=lang==='en',locale=en?'en-US':'ru-RU',short=new Intl.NumberFormat(locale,{notation:'compact',maximumFractionDigits:1});
  const chart=$('chart');chart.replaceChildren();$('metrics').replaceChildren();
  if(!hours){chart.append(node('p','hint',en?'Reading local Codex sessions…':'Читаю локальные журналы Codex…'));return}
  const bins=Array(periodDays===1?24:periodDays).fill(0);
  const end=asOf||Date.now(),hourly=periodDays===1;
  const start=new Date(end-86400000);
  if(!hourly){start.setTime(end);start.setHours(0,0,0,0);start.setDate(start.getDate()-periodDays+1)}
  const dates=bins.map((_,i)=>{const d=new Date(start);if(hourly)d.setTime(+start+i*3600000);else d.setDate(start.getDate()+i);return d});
  const entries=hourly&&recentEvents?recentEvents:Object.entries(hours).map(([stamp,n])=>[Date.parse(stamp+':00:00Z'),n]);
  for(const [ms,value] of entries){
    if(!Number.isFinite(ms)||ms<+start||ms>end)continue;
    const i=hourly?Math.min(23,Math.floor((ms-start)/3600000)):dates.findLastIndex(d=>+d<=ms);
    if(i>=0)bins[i]+=value;
  }
  const clock=d=>d.toLocaleString(locale,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  $('tokenHint').textContent=clock(start)+' – '+clock(new Date(end))+' · '+(hourly?
    (en?'Last 24 hours across all local Codex accounts.':'Последние 24 часа по всем аккаунтам Codex на этом ПК.'):
    (en?'Days run from local midnight. Today is incomplete.':'Дни считаются с полуночи по местному времени. Сегодняшний день ещё не закончился.'));
  const total=bins.reduce((a,b)=>a+b,0),peak=Math.max(...bins),active=bins.filter(Boolean).length;
  const labels=[hourly?(en?'Last 24 hours':'За последние 24 ч'):(en?'Total tokens':'Всего токенов'),periodDays===1?(en?'Peak hour':'Пик за час'):(en?'Peak calendar day':'Пик за календарный день'),periodDays===1?(en?'Active hours':'Активных часов'):(en?'Active days':'Активных дней')];
  if(!hourly&&peak)labels[1]=(en?'Peak · ':'Пик · ')+dates[bins.lastIndexOf(peak)].toLocaleDateString(locale,{day:'numeric',month:'short',year:'numeric'});
  [total,peak,active].forEach((value,i)=>{
    const box=node('div','metric');box.title=value.toLocaleString(locale);
    box.append(node('span','',labels[i]),node('strong','',total?short.format(value):'—'));$('metrics').append(box);
  });
  if(!total){chart.append(node('p','hint',en?'No local token events for this period.':'За этот период в журналах нет данных о токенах.'));return}
  const title=node('div','barTitle'), plot=node('div','bars');
  const label=i=>dates[i].toLocaleString(locale,periodDays===1?{hour:'2-digit',minute:'2-digit'}:{day:'numeric',month:'short'});
  const show=i=>title.textContent=(hourly?clock(dates[i])+' – '+labelTime(+dates[i]+3600000):label(i))+'  ·  '+bins[i].toLocaleString(locale)+(en?' tokens':' токенов');
  const labelTime=ms=>new Date(ms).toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit'});
  show(bins.lastIndexOf(peak));
  bins.forEach((v,i)=>{
    const col=node('button','barColumn');col.type='button';
    col.setAttribute('aria-label',label(i)+' '+v.toLocaleString(locale));
    const fill=node('span','barFill');fill.style.height=(100*v/peak)+'%';
    if(v===peak)fill.classList.add('peak');
    const tick=node('small','',i%Math.ceil(bins.length/(chart.clientWidth<450?4:8))===0?label(i):'');
    col.append(fill,tick);col.onpointerenter=col.onfocus=col.onclick=()=>show(i);plot.append(col);
  });
  chart.append(title,plot);
}

function drawStats(){
  const en=lang==='en', end=Date.now()/1000, start=end-periodDays*86400;
  document.querySelectorAll('[data-days]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.days===periodDays)));
  const tokens=statsMode==='tokens';
  $('tokenTab').setAttribute('aria-pressed',String(tokens));$('limitTab').setAttribute('aria-pressed',String(!tokens));
  $('statsAccount').hidden=tokens;
  $('summary15')?.remove();
  if(!tokens){
    const id=$('statsAccount').value,s=snapshots.get(id);
    const card=node('div');card.id='summary15';
    const avatar=Array.from($('cards').children).find(el=>el.dataset.id===id)?.querySelector('.avatar');
    if(avatar)card.append(avatar.cloneNode(true));
    card.append(node('strong','',$('statsAccount').selectedOptions[0]?.textContent||''),node('small','',s?.identity?.plan||''));
    for(const k of ['five','week']){
      const n=s?.error?null:s?.windows?.[k]?.remaining;
      card.append(node('span','',(k==='five'?(en?'5h':'5 ч'):(en?'7d':'7 д'))+' · '+(n==null?'—':n+'%')));
    }
    $('limitTab').parentElement.after(card);
  }
  $('deviceLabel').hidden=!tokens;
  $('stats').querySelector('.legend').hidden=tokens;
  $('limitHint').hidden=tokens;$('tokenHint').hidden=!tokens;
  const yearly=periodDays===365;
  $('yearMode').hidden=!yearly||tokens;
  for(const btn of $('yearMode').children)btn.setAttribute('aria-pressed',String(+btn.dataset.col===yearCol));
  if(yearly){
    $('stats').querySelector('.legend').hidden=true;$('limitHint').hidden=$('tokenHint').hidden=true;
    yearChart(tokens);return;
  }
  if(tokens){tokenChart();return}
  const points=(latestSeries[$('statsAccount').value]||[]).filter(p=>p[0]>=start&&p[0]<=end);
  const totals=[0,0], compared=[false,false];let resets=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    for(const n of [1,2]){
      if(!Number.isFinite(a[n])||!Number.isFinite(b[n]))continue;
      if(b[0]-a[0]>3600)continue;
      compared[n-1]=true;
      if(b[n]>a[n]||(a[n+2]>0&&a[n+2]<=b[0]&&b[n+2]>a[n+2]))resets++;
      else totals[n-1]+=a[n]-b[n];
    }
  }
  $('metrics').replaceChildren();
  [en?'5h window used':'Расход · 5 часов',en?'Weekly usage':'Расход · 7 дней',en?'Resets':'Сбросы'].forEach((label,i)=>{
    const box=node('div','metric');
    const seen=i===2?compared.some(Boolean):compared[i];
    box.append(node('span','',label),node('strong','',!seen?'—':i===2?String(resets):Math.round(totals[i])+(en?' pp':' п.п.')));
    $('metrics').append(box);
  });
  const chart=$('chart');chart.replaceChildren();
  if(!points.length){chart.append(node('p','hint',en?'History starts after your first successful check.':'История появится после первой успешной проверки.'));return}
  if(!compared.some(Boolean)){
    const last=points.at(-1);
    const pct=v=>Number.isFinite(v)?v+'%':'—';
    chart.append(node('p','hint',en?
      `Remaining · 5h ${pct(last[1])} · 7d ${pct(last[2])}. Usage needs a second reading. Saved on change or every 30 minutes.`:
      `Остаток · 5 ч ${pct(last[1])} · 7 дн. ${pct(last[2])}. Ждём второй замер для расчёта расхода. Запись при изменении или каждые 30 минут.`));
  }
  const canvas=document.createElement('canvas');
  chart.append(canvas);
  const w=chart.clientWidth,h=210,r=Math.min(devicePixelRatio,2);
  canvas.width=w*r;canvas.height=h*r;
  const ctx=canvas.getContext('2d');ctx.scale(r,r);
  ctx.font='11px Manrope,Segoe UI';ctx.fillStyle=getComputedStyle(document.body).getPropertyValue('--muted');
  // Keep the totals for the selected period, fit the axis to short histories.
  const first=points[0][0],last=points.at(-1)[0];
  const zoom=last>first && last-first<(end-start)*0.55;
  const pad=Math.max(60,(last-first)*0.04);
  const left=zoom?Math.max(start,first-pad):start,right=zoom?Math.min(end,last+pad):end;
  if(zoom)chart.prepend(node('p','hint',tr15('Показаны замеры за ','Showing readings from ')+timestamp.format(first*1000)+' – '+timestamp.format(last*1000)));
  const x=v=>39+(v-left)/(right-left)*(w-50), y=v=>9+(100-v)*1.69;
  for(const n of [0,25,50,75,100]){
    ctx.fillText(n+'%',0,y(n)+4);ctx.strokeStyle='#8883';ctx.beginPath();ctx.moveTo(39,y(n));ctx.lineTo(w-10,y(n));ctx.stroke();
  }
  const tip=node('div','tip15');tip.hidden=true;chart.append(tip);
  canvas.onpointermove=e=>{
    const point=points.reduce((best,p)=>Math.abs(x(p[0])-e.offsetX)<Math.abs(x(best[0])-e.offsetX)?p:best);
    tip.textContent=timestamp.format(point[0]*1000)+' · '+[1,2].map(n=>Number.isFinite(point[n])?point[n]+'%':'—').join(' / ');
    tip.hidden=false;
    tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,e.offsetX+12))+'px';
  };
  canvas.onpointerleave=()=>tip.hidden=true;
  const count=w<420?2:4;
  for(let i=0;i<=count;i++){
    const v=left+(right-left)*i/count;
    ctx.textAlign=i===0?'left':i===count?'right':'center';
    ctx.fillText(new Date(v*1000).toLocaleString(en?'en-GB':'ru-RU',right-left<=86400?{hour:'2-digit',minute:'2-digit',second:right-left<300?'2-digit':undefined}:{day:'numeric',month:'short',...(right-left<345600?{hour:'2-digit'}:{})}),x(v),203);
  }
  for(const n of [1,2]){
    ctx.strokeStyle=ctx.fillStyle=n===1?'#519df9':'#21b59d';ctx.lineWidth=2;
    let prev=null;
    for(const p of points){
      if(!Number.isFinite(p[n])){prev=null;continue}
      const px=x(p[0]),py=y(p[n]);
      if(prev&&p[0]-prev[0]<=3600){
        ctx.beginPath();ctx.moveTo(x(prev[0]),y(prev[n]));ctx.lineTo(px,y(prev[n]));ctx.lineTo(px,py);ctx.stroke();
      }
      ctx.beginPath();ctx.arc(px,py,points.length<60?3:1.2,0,Math.PI*2);ctx.fill();
      prev=p;
    }
  }
}
async function loadStats(){
  if(statsMode==='tokens'){
    if(scanning)return;
    scanning=true;
    try{const r=await api('usage','local');
      if(periodDays===365&&asOf&&asOf===r.asOf&&hours)return;
      hours=r.hours||{};recentEvents=r.recent??null;asOf=r.asOf||Date.now()}
    catch{$('tokenHint').textContent=lang==='en'?'Could not refresh session logs':'Не удалось обновить журналы';return}
    finally{scanning=false}
    if($('stats').open)drawStats();return;
  }
  if(periodDays===365){
    const r=await api('monitor','annual');
    annual=r.profiles||{};
    if($('stats').open)drawStats();return;
  }
  const r=await api('monitor','history');
  latestSeries=r.series||{};
  if($('stats').open)drawStats();
}
$('statsOpen').onclick=()=>{
  const select=$('statsAccount'),last=select.value;
  select.replaceChildren();
  profiles.forEach((p,i)=>{
    const identity=snapshots.get(p.id)?.identity;
    const label=p.name||identity?.name||identity?.email;
    select.add(new Option(!label||($('stream').checked&&(label.includes('@')||label===identity?.email?.split('@')[0]))?t('Аккаунт Codex')+' '+(i+1):label,p.id));
  });
  if(profiles.some(p=>p.id===last))select.value=last;
  $('stats').showModal();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if($('stats').open){drawStats();loadStats()}}));
};
$('statsClose').onclick=()=>$('stats').close();
$('statsAccount').onchange=drawStats;
document.querySelectorAll('[data-days]').forEach(b=>b.onclick=()=>{periodDays=+b.dataset.days;monthIndex=12;drawStats();loadStats()});
window.addEventListener('resize',()=>{if($('stats').open)drawStats()});
setInterval(()=>{
  if(!$('stats').open)return;
  if(periodDays===365&&$('chart').querySelector(':focus-visible,:hover'))return;
  loadStats()
},10000);

$('tokenTab').onclick=()=>{statsMode='tokens';drawStats();loadStats()};
$('limitTab').onclick=()=>{statsMode='limits';drawStats();loadStats()};

requestAnimationFrame(()=>requestAnimationFrame(()=>{
  desktopBridge?.postMessage('orbit-painted');
  (window.requestIdleCallback||window.setTimeout)(()=>{
    const panel=$('settings');
    if(!panel.open){
      for(const dialog of [panel,$('stats')]){
        if(dialog.open)continue;
        dialog.classList.add('prepared');
        void dialog.offsetHeight;
      }
      document.fonts?.load('700 22px Manrope');
      efsStatus();
    }
  },{timeout:800});
}));

$('resetPrefs').onclick=()=>$('resetConfirm').showModal();
$('resetCancel').onclick=()=>$('resetConfirm').close();
$('resetApply').onclick=async()=>{
  const dialog=$('resetConfirm'), status=$('resetStatus');
  $('resetApply').disabled=true;
  $('resetCancel').disabled=true;
  dialog.oncancel=e=>e.preventDefault();
  try{
    if(profiles.some(p=>!p.photo&&p.previousPhoto)){
      const restored=profiles.map(p=>!p.photo&&p.previousPhoto?{...p,photo:p.previousPhoto,previousPhoto:undefined}:p);
      if(!await store(restored))throw new Error('Avatar restore failed');
    }
    clearTimeout(saveTimer);
    clearTimeout(configTimer);
    for(const key of [settingsKey,settingsKey+'.previous','orbit.extra','orbit.extra.previous','orbit.mini','orbit.lang','orbit.order','orbit.updates'])localStorage.removeItem(key);
    send15("clear-mini-bounds");
    extras={};applyExtras();plusSettings();
    prefs={};
    loadPreferences(prefs);
    sort='both';groupFilter=colorFilter='';
    lang=navigator.language.toLowerCase().startsWith('ru')?'ru':'en';
    translate();
    timestamp=dateFormat();
    autoUpdate.checked=true;
    snooze=0;
    applySettings();
    render();
    showUpdate();
    updateRequest('enable');
    efsStatus();
    await startup('off');
    status.textContent=$('systemError').textContent||t('Настройки сброшены');
  }catch{
    status.textContent=t('Не удалось сбросить настройки');
  }finally{
    dialog.oncancel=null;
    dialog.close();
    $('resetApply').disabled=false;
    $('resetCancel').disabled=false;
    status.scrollIntoView({block:'nearest'});
  }
};

// Orbit 1.5
const tr15=(ru,en)=>lang==='en'?en:ru;
const palette15=['#559ff6','#a38bfc','#31b79e','#f39a56','#e6749a'];
const send15=msg=>unix15?(msg.startsWith('chrome:')?null:api('window','command',msg)):desktopBridge?.postMessage(msg);
function applyExtras(){
  send15('chrome:'+Number(!unix15));
  $('frame15').hidden=!unix15&&!desktopBridge;
  storeOptions('orbit.extra',extras);
  document.body.style.setProperty('--brand',palette15[extras.color]||palette15[0]);
  for(const key of ['noAvatar','noTime','noEta','noBars'])document.body.classList.toggle(key,!!extras[key]);
  send15('keys:'+Number(!!extras.keys));
}
desktopBridge?.addEventListener('message',e=>{
  if(e.data==='keys-busy'){
    extras.keys=false;applyExtras();plusSettings();
    $('keyError').textContent=tr15('Сочетание занято','Shortcut in use');
  }
});
function hints15(){
  const settings=$('settingsScroll'),bubble=node('div','helpBubble15');
  bubble.hidden=true;bubble.id='hintBubble15';bubble.setAttribute('role','tooltip');settings.append(bubble);
  settings.onscroll=()=>{
    if(!settings.querySelector('.helpDot15:hover,.helpDot15:focus-visible'))bubble.hidden=true;
  };
  const help=[
    ['[data-extra=predict]','Orbit предупредит, если пятичасовой или недельный лимит может закончиться до сброса в пределах выбранного времени. Нужна средняя или высокая уверенность прогноза.','Warn when a 5-hour or weekly allowance may run out before reset within the selected time. Requires medium or high confidence.'],
    ['#threshold','При меньшем остатке шкала станет красной. Включи «Мало лимита», чтобы получать уведомление при пересечении порога.','The bar turns red below this value. Enable low quota alerts to be notified when it crosses the threshold.'],
    ['#resetAlerts','Сообщить, когда Orbit заметит восстановление пятичасового или недельного лимита.','Notify when Orbit detects that a five-hour or weekly quota has recovered.'],
    ['#stream','Заменяет часть адреса почты звёздочками. Имя и аватарка остаются видимыми.','Masks part of each email address. Names and avatars remain visible.'],
    ['#interval','Как часто Orbit запрашивает лимиты у Codex. При ошибках пауза увеличивается.','How often Orbit checks Codex quotas. Delays increase after errors.'],
    ['[data-extra=keys]','Сочетания работают, даже если Orbit находится в трее.','These shortcuts work even while Orbit is in the tray.']
  ];
  for(const [selector,ru,en] of help){
    const row=settings.querySelector(selector)?.closest('label');
    if(!row)continue;
    const b=button('?','helpDot15',e=>{e.preventDefault();e.stopPropagation();show()});
    b.setAttribute('aria-label',tr15('Подробнее','Learn more'));b.setAttribute('aria-describedby',bubble.id);
    function show(){
      const r=b.getBoundingClientRect(),box=settings.getBoundingClientRect();
      bubble.textContent=tr15(ru,en);bubble.hidden=false;
      bubble.style.left=Math.max(9,Math.min(settings.clientWidth-bubble.offsetWidth-9,r.left-box.left-35))+'px';
      const y=r.top-box.top;
      bubble.style.top=settings.scrollTop+(y>bubble.offsetHeight+12?y-bubble.offsetHeight-7:y+r.height+7)+'px';
    }
    b.onmouseenter=b.onfocus=show;
    b.onmouseleave=b.onblur=()=>bubble.hidden=true;
    b.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();bubble.hidden=true}};
    row.querySelector('output,input').before(b);
  }
}
function captionNames15(){
  const frame=$('frame15');if(!frame)return;
  const zoom=frame.classList.contains('zoomed');
  const names={min:tr15('Свернуть','Minimize'),zoom:zoom?tr15('Восстановить','Restore'):tr15('Развернуть','Maximize'),close:tr15('Закрыть','Close')};
  for(const b of frame.querySelectorAll('button')){b.title=names[b.dataset.command];b.setAttribute('aria-label',b.title)}
}
function plusSettings(){
  captionNames15();
  const tr=tr15,root=$('plusPrefs');
  if(unix15){
    $('efsBox').hidden=true;
    $('startup').closest('label').childNodes.forEach(n=>{if(n.nodeType===3&&n.textContent.trim())n.textContent=tr('Запускать при входе','Start at login')});

    $('followWindows').closest('label').childNodes.forEach(n=>{if(n.nodeType===3&&n.textContent.trim())n.textContent=tr('Как в системе','System theme')});

  }
  $('etaSort').textContent=tr('По прогнозу','Forecast');
  $('etaSort').title=tr('Сначала те, кому хватит до сброса. Без прогноза — в конце.','Lasts through reset first. Unknown forecasts last.');
  $('compare15').textContent=tr('Расход по аккаунтам','Usage by account');
  root.replaceChildren();
  function group(title){
    const box=node('section','group');
    root.append(node('h3','',title),box);return box;
  }
  const main=group(tr('Персонализация','Personalization'));
  const line=node('div','palette15',tr('Акцент','Accent'));
  main.append(line);
  palette15.forEach((c,i)=>{
    const b=button('','swatch15',()=>{extras.color=i;applyExtras();plusSettings()});
    b.style.background=c;b.title=tr(['Синий','Сиреневый','Мята','Персик','Роза'][i],['Blue','Lilac','Mint','Peach','Rose'][i]);
    b.setAttribute('aria-pressed',String((extras.color||0)===i));line.append(b);
  });
  function toggle(box,key,text){

    const lab=node('label','',text),input=node('input');input.type='checkbox';input.checked=!!extras[key];
    input.oninput=e=>{e.stopPropagation();extras[key]=input.checked;applyExtras();configure()};
    lab.append(input);lab.dataset.extra=key;
    if(key==='predict')$('threshold').closest('label').before(lab);else box.append(lab);
    return lab;
  }
  document.querySelectorAll('[data-extra=predict],.helpDot15,.helpBubble15').forEach(el=>el.remove());
  const warning=toggle(main,'predict',tr('Лимит скоро закончится','Quota running out'));
  $('ahead15')?.remove();
  const ahead=node('label','',tr('Предупредить за','Warn me ahead by')),lead=node('select');
  ahead.id='ahead15';ahead.hidden=!extras.predict;
  for(const n of [5,10,15,20,30,45,60])lead.add(new Option(n+tr(' мин',' min'),String(n)));
  lead.value=String(extras.lead||20);
  lead.oninput=e=>{e.stopPropagation();extras.lead=Number(lead.value);applyExtras();configure()};
  warning.querySelector('input').onchange=()=>ahead.hidden=!extras.predict;
  ahead.append(lead);warning.after(ahead);
  toggle(main,'keys',tr('Глобальные горячие клавиши','Global shortcuts'));
  const keys=node('p','help15',tr('Ctrl + Alt + O  ·  Открыть     /     Ctrl + Alt + M  ·  Мини-режим','Ctrl + Alt + O  ·  Open     /     Ctrl + Alt + M  ·  Mini mode'));
  keys.id='keyError';main.append(keys);
  const mini=group(tr('Мини-режим','Mini mode'));
  for(const [k,r,e] of [['noAvatar','Скрыть аватарки','Hide avatars'],['noTime','Скрыть время сброса','Hide reset times'],['noEta','Скрыть прогнозы','Hide forecasts'],['noBars','Скрыть шкалы','Hide bars']])toggle(mini,k,tr(r,e));
  {
    const system=$('tray').closest('section');
    system.querySelectorAll('[data-extra=keys],#keyError').forEach(el=>el.remove());
    system.append(...main.querySelectorAll('[data-extra=keys]'),keys);
  }
  hints15();
  const tools=group(tr('Обслуживание','Tools'));
  for(const [id,title] of [['health',tr('Диагностика','Diagnostics')],['backup',tr('Резервная копия','Backup')],['news',tr('Что нового','What’s new')]]){

    const b=button(title,'tool15',()=>panel15(id,title));b.id=id+'15';b.append(node('span','','›'));tools.append(b);
  }
  settingsNav15();
}
function settingsNav15(){
  const root=$('settingsScroll'),tr=tr15;
  ambientLabel.firstChild.textContent=tr('Другие эффекты','More effects');
  [...ambientSelect.options].forEach((opt,i)=>opt.textContent=(lang==='en'?['Off','Rain','Leaves','Stars']:['Выкл.','Дождь','Листья','Звёзды'])[i]);
  const look=$('theme').closest('section'),alerts=$('low').closest('section'),system=$('tray').closest('section'),updates=$('updates').closest('section');
  let general=$('general15');
  if(!general){
    general=node('section','group');general.id='general15';
    look.previousElementSibling.before(general);
    general.append(look.querySelector('.language'),$('stream').closest('label'));
  }
  const [palette,mini,tools]=$('plusPrefs').querySelectorAll('section');
  const pages=[[general,updates],[look,palette,mini],[alerts],[system],[tools]];
  const labels=lang==='en'?['General','Appearance','Alerts','System','About']:['Основные','Вид','Уведомления','Система','Об Orbit'];
  $('nav15')?.remove();
  const nav=node('div');nav.id='nav15';root.querySelector('.dialog-head').after(nav);
  function open(index){
    root.dataset.page=index;
    pages.forEach((blocks,i)=>{
      nav.children[i].setAttribute('aria-pressed',String(i===index));
      for(const block of blocks){
        block.classList.toggle('away15',i!==index);
        const title=block.previousElementSibling;
        if(title?.tagName==='H3')title.classList.toggle('away15',i!==index);
      }
    });
    $('plusPrefs').classList.toggle('away15',index!==1&&index!==4);
    root.scrollTop=0;
  }
  labels.forEach((label,i)=>nav.append(button(label,'navChoice',()=>open(i))));
  open(Number(root.dataset.page||0));
}
function panel15(id,title){
  const dialog=$('plus'),head=node('div','dialog-head'),body=node('div','content15');
  const dismiss=button('','icon',()=>dialog.close());dismiss.setAttribute('aria-label',tr15('Закрыть','Close'));
  head.append(node('h2','',title),dismiss);
  dialog.className=id;dialog.replaceChildren(head,body);dialog.showModal();
  const fail=()=>body.replaceChildren(node('p','',tr15('Не удалось получить данные','Data unavailable')));
  if(id==='news'){
    dialog.append(button(tr15('Понятно','Got it'),'newsDone',()=>dialog.close()));
    const ver=$('repoLink').textContent.match(/\d+\.\d+\.\d+[\w.-]*/)?.[0]||'1.5.0';
    body.append(node('b','badge15','Orbit Limits '+ver+' · '+platform15));
    const groups=[
      ['Аналитика','Analytics',[
        ['Календарь за год с разбивкой по дням, неделям и месяцам, нарастающий итог и точный период за последние 24 часа.','Annual calendar with daily, weekly, monthly and cumulative views and an exact rolling 24-hour window.'],
        ['Сравнение расхода за 15 минут, час и сутки. Общий запас по тарифам для обоих лимитов.','Compare 15-minute, hourly and daily usage. See remaining quota equivalents by plan and window.'],
        ['Наведи курсор на график лимитов, чтобы увидеть время замера и оба остатка.','Hover over the quota graph for the exact time and both readings.']]],
      ['Прогноз','Forecast',[
        ['Знак ✦ отмечает рекомендуемый аккаунт. В режиме «Оба лимита» у недельного остатка двойной вес.','✦ marks the suggested account. Both quotas gives weekly remaining quota double weight.'],
        ['Сортировка по прогнозу и индикатор уверенности от одной до трёх полосок.','Sort by forecast. One to three bars indicate confidence.'],
        ...([[ 'В уведомлениях можно выбрать время предупреждения до исчерпания лимита.','Choose how early to warn about projected quota exhaustion.']])]],
      ['Оформление','Appearance',[
        ['Настройки разделены на вкладки. Добавлены дождь, листья и звёзды.','Settings now have tabs. New effects include rain, leaves and stars.'],
        ['Пять акцентных цветов и плавное перемещение строк при изменении порядка.','Five accent colors and animated row reordering.'],
        ...([
          ['В мини-окне можно скрыть аватарки, шкалы, время сброса и прогнозы.','Choose whether avatars, bars, reset times and forecasts appear in mini mode.'],
          ['Своя панель окна и горячие клавиши. Ctrl + Alt + O открывает Orbit, Ctrl + Alt + M переключает мини-режим.','Integrated Orbit title bar. Ctrl + Alt + O opens Orbit and Ctrl + Alt + M toggles mini mode.']])]],
      ['Настройки и данные','Settings and data',[
        ['Диагностика подключения, подсказки у настроек и полная история изменений этой версии.','Connection diagnostics, settings tips and full release notes for this version.'],
        ...(unix15?[[ 'Резервные копии защищены паролем. Перед установкой Orbit проверяет подпись обновления.','Password-protected backups. Orbit verifies update signatures before installation.'],[ 'Несколько профилей, история на диске, уведомления, мини-режим, трей, автозапуск и SSH.','Multiple profiles, persistent history, notifications, mini mode, tray, start at login and SSH.']]:[
          ['Зашифрованная копия настроек, групп, меток и статистики без данных входа. История открывается отдельно.','Encrypted backup of preferences, groups, labels and statistics without credentials. Archived history opens separately.'],
          ['Исправлена проверка обновлений, которая пропускала два номера версий.','Fixed the update check skipping two version numbers.']])]]
    ];
    groups[2][2].push(['Multi-SSH позволяет следить за несколькими компьютерами одновременно. Добавь имена хостов из конфигурации SSH и при необходимости приостанови отдельные подключения.','Monitor multiple computers at once with Multi-SSH. Add hosts from your SSH configuration and pause individual connections as needed.']);
    groups[2][2].push(['Меню профиля начинается с переименования и группы. «Обновить» запрашивает лимиты одного аккаунта. Кнопки окна теперь меняют тему вместе с приложением.','Rename and group actions come first. Refresh checks just one account. Window controls follow the theme animation.']);
    for(const [ru,en,items] of groups){
      const section=node('section'),list=node('ul');
      section.append(node('h3','',tr15(ru,en)),list);
      for(const pair of items)list.append(node('li','',tr15(...pair)));
      body.append(section);
    }
  }else if(id==='health')health15(body).catch(fail);
  else if(id==='backup')backup15(body);
  else compare15(body).catch(fail);
}
function row15(box,label,value){
  const row=node('div','line15');row.append(node('span','',label),node('b','',value));box.append(row);return row;
}
async function health15(box){
  const [host,m,efs]=await Promise.all([api('health','local'),api('monitor','states'),unix15?{}:api('efs','status')]);
  const tr=tr15,ok=tr('В порядке','OK'),check=tr('Проверь','Check');
  row15(box,'Codex CLI',host.remote?'SSH':host.cli?ok:check);
  const online=profiles.filter(p=>m.states?.[p.id]?.windows&&!m.states[p.id].error).length;
  row15(box,tr('Лимиты получены','Quota available'),online+' / '+profiles.length);
  if(unix15){
    const vaultState=await api('vault','list');
    row15(box,tr('Профили Orbit','Orbit profiles'),!Array.isArray(vaultState.profiles)?check:vaultState.stored?'XChaCha20-Poly1305':'—');
  }else row15(box,tr('Профили Orbit','Orbit profiles'),!ready?check:!profiles.length?'—':localStorage.getItem(storageKey)?.startsWith('dpapi:')?'DPAPI':check);
  row15(box,tr('Сохранение статистики','History storage'),m.unsaved?tr('Ожидание записи','Pending'):m.states?ok:check);
  if(!unix15)row15(box,'Codex · EFS',efs.state==='encrypted'?ok:efs.state==='plain'?tr('Не включено','Off'):'—');
  row15(box,tr('Обновления','Updates'),$('updateStatus').textContent||'—');
  box.append(node('p','help15',tr('По последней проверке. Токены входа здесь не отображаются.','Latest check. No sign-in tokens shown.')),button(tr('Проверить снова','Check again'),'button',async()=>{await refreshAll();box.replaceChildren();await health15(box)}));
}
function observed15(points,col,start,end){
  let sum=0,seen=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],span=b[0]-a[0];
    if(span<=0||span>3600||b[0]<=start||a[0]>=end||!Number.isFinite(a[col])||!Number.isFinite(b[col])||a[col]<b[col]||a[col+2]>0&&a[col+2]<=b[0])continue;
    const duration=Math.min(b[0],end)-Math.max(a[0],start);
    sum+=(a[col]-b[col])*duration/span;seen+=duration;
  }
  return seen?{sum,seen}:null;
}
const fmt15=n=>n.toLocaleString(lang,{maximumFractionDigits:2});
async function compare15(box){
  const tr=tr15;
  const active=profiles.filter(p=>{
    const state=snapshots.get(p.id);
    return !state?.conflict && state?.identity?.email && state.windows;
  });
  if(active.length<2){
    box.append(node('h3','',tr('Для сравнения нужны два аккаунта','Two accounts required')),
      node('p','help15',profiles.some(p=>snapshots.get(p.id)?.conflict)
        ?tr('У одного из профилей изменился вход. Верни исходный аккаунт Codex или подключи другой профиль.','A profile changed sign-in. Restore the original Codex account or connect a different profile.')
        :tr('Подключи два аккаунта и дождись загрузки лимитов. Расход одного аккаунта смотри во вкладке «Лимиты профиля».','Connect two accounts and wait for quota readings. For one account, open Profile limits.')));
    return;
  }
  const history=(await api('monitor','history')).series;
  box.append(node('p','help15',tr('Сколько лимита потратил каждый аккаунт за выбранное время. Снижение с 80% до 65% — это расход 15 п.п.','Quota used by each account over the selected period. A drop from 80% to 65% is 15 percentage points.')));
  const tabs=node('div','usageTabs'),list=node('div'),choices=[900,3600,86400];
  box.append(tabs,list);
  const names=[tr('15 мин','15 min'),tr('Час','Hour'),tr('Сутки','Day')];
  function draw(span){
    list.replaceChildren();const end=Date.now()/1000,totals=new Map();
    Array.from(tabs.children).forEach((el,i)=>el.setAttribute('aria-pressed',String(span===choices[i])));
    const heading=node('div','compareRow15 help15');heading.append(...[tr('Аккаунт','Account'),tr('5 часов','5 hours'),tr('7 дней','7 days')].map(t=>node('span','',t)));list.append(heading);
    active.forEach(p=>{
      const i=profiles.indexOf(p);
      const state=snapshots.get(p.id),plan=state?.identity?.plan?.toLowerCase();
      const raw=p.name||state?.identity?.name;
      const name=raw&&!raw.includes('@')&&(!$('stream').checked||raw!==state?.identity?.email?.split('@')[0])?raw:tr('Профиль ','Profile ')+(i+1);
      const row=node('div','compareRow15');row.append(node('b','',name));
      const points=[...(history?.[p.id]||[])];
      const last=points.at(-1),at=state?.checked/1000;
      if(last&&at>last[0]&&at-last[0]<=1800&&state.windows&&!state.error){
        points.push([at,state.windows.five?.remaining,state.windows.week?.remaining,state.windows.five?.reset,state.windows.week?.reset]);
      }
      for(const [index,k] of ['five','week'].entries()){
        const w=state?.windows?.[k],v=observed15(points,index+1,end-span,end);
        const cell=node('div','bar15',v?fmt15(v.sum)+tr(' п.п.',' pp'):tr('Нет замеров','No readings'));
        cell.style.setProperty('--rate',Math.min(100,v?.sum||0)+'%');
        cell.title=v?tr('Охват замеров ','Coverage ')+Math.round(v.seen/span*100)+'%':'';
        if(Number.isFinite(w?.remaining)&&w.reset>end&&!state.error)
          cell.append(node('small','',tr('Осталось ','Remaining ')+fmt15(w.remaining)+'%'));
        row.append(cell);
        if(plan&&!state?.error&&!state?.conflict&&Number.isFinite(w?.remaining)&&w.reset>end){
          if(!totals.has(plan))totals.set(plan,[null,null]);
          const counts=totals.get(plan);counts[index]=(counts[index]||0)+w.remaining/100;
        }
      }
      list.append(row);
    });
    list.append(node('p','help15',tr('Пропуски и сбросы не учитываются. Для расчёта нужны хотя бы два замера за период.','Gaps and resets are excluded. Usage requires at least two readings.')));
    if(!totals.size)return;
    list.append(node('h3','',tr('Общий остаток по тарифам','Remaining quota by plan')));
    list.append(node('p','help15',tr('Например, 60% и 70% на двух аккаунтах Plus дают 1,3 полного лимита Plus.','For example, 60% and 70% across two Plus accounts add up to 1.3 full Plus quotas.')));
    for(const [plan,values] of totals){
      const row=node('div','compareRow15');row.append(node('b','',plan),...values.map(n=>node('strong','',n===null?'—':fmt15(n)+'×')));list.append(row);
    }
  }
  choices.forEach((v,i)=>tabs.append(button(names[i],'',()=>draw(v))));draw(3600);
}
function activityCalendar(box,source,tokens,mode){
  const en=lang==='en',locale=en?'en-US':'ru-RU',unit=tokens?tr15(' токенов',' tokens'):tr15(' п. п.',' pp');
  const top=node('div','activityHead'),tabs=node('div','activityTabs');
  top.append(node('strong','',tokens?tr15('Активность токенов','Token activity'):tr15('Расход лимита','Quota usage')),tabs);
  const names=en?['Daily','Weekly','Cumulative','Monthly']:['По дням','По неделям','Нарастающим итогом','По месяцам'];
  names.forEach((text,i)=>{
    const b=button(text,'',()=>{activityMode=i;activityCalendar(box,source,tokens,i)});
    b.setAttribute('aria-pressed',String(i===mode));tabs.append(b);
  });
  if(mode===3){monthlyChart(tokens);box.prepend(top);return}
  const now=new Date(),date=new Date(now.getFullYear(),now.getMonth(),now.getDate()-364,12);
  const lead=(date.getDay()+6)%7,cols=Math.ceil((lead+365)/7);
  const map=new Map();
  for(const [key,v] of Object.entries(source)){
    const d=new Date(tokens?Date.parse(key+':00:00Z'):Number(key)*3600000);
    const n=tokens?v:v[yearCol];
    if(d>now||!Number.isFinite(n))continue;
    const k=d.toDateString();map.set(k,(map.get(k)||0)+n);
  }
  const days=[],weeks=[];
  let sum=0,active=0,peak=0;
  for(let i=0;i<365;i++,date.setDate(date.getDate()+1)){
    const n=map.get(date.toDateString()),w=Math.floor((i+lead)/7);
    if(n>0){sum+=n;active++;peak=Math.max(peak,n)}
    days.push({date:new Date(date),w,n,sum});
    if(n!=null)weeks[w]=(weeks[w]||0)+n;
  }
  const fmt=n=>n==null?tr15('Нет данных','No data'):n.toLocaleString(locale,{maximumFractionDigits:2})+unit;
  {
    const metrics=$('metrics');metrics.replaceChildren();
    for(const [caption,n] of [[tr15('За 365 дней','Last 365 days'),sum],[peak?tr15('Пик · ','Peak · ')+days.findLast(d=>d.n===peak).date.toLocaleDateString(locale,{day:'numeric',month:'short',year:'numeric'}):tr15('Пик за день','Peak day'),peak],[tr15('Активных дней','Active days'),active]]){
      const metric=node('div','metric');
      metric.append(node('span','',caption),node('strong','',map.size?n.toLocaleString(locale,{notation:"compact",maximumFractionDigits:1})+(tokens||caption.includes(tr15('Активных','Active'))?'':unit):'—'));
      metric.title=n.toLocaleString(locale);metrics.append(metric);
    }
  }
  const wrap=node('div','activityWrap'),grid=node('div','heatGrid15'),months=node('div','heatMonths15'),detail=node('div','activityDetail');
  wrap.style.setProperty('--cols',cols);
  const max=mode===1?Math.max(1,...weeks.filter(Number.isFinite)):Math.max(1,mode===2?sum:peak);
  const stamp=d=>d.toLocaleDateString(locale,{day:'numeric',month:'short',year:'numeric'});
  for(let i=0;i<lead;i++)grid.append(node('span'));
  days.forEach(({date,w,n,sum},i)=>{
    if(date.getDate()===1&&w<cols-1){
      const tag=node('span','',date.toLocaleDateString(locale,{month:'short'}));
      tag.style.gridColumn=String(w+1);months.append(tag);
    }
    const value=mode===1?weeks[w]:mode===2?(sum||n===0?sum:null):n;
    const when=mode===1?stamp(days[Math.max(0,w*7-lead)].date)+' – '+stamp(days[Math.min(364,w*7-lead+6)].date):stamp(date);
    const label=when+' · '+fmt(value);
    function show(){
      detail.textContent=label;
      grid.querySelectorAll('.lit').forEach(el=>el.classList.remove('lit'));
      if(mode===1)grid.querySelectorAll('[data-week="'+w+'"]').forEach(el=>el.classList.add('lit'));
      else cell.classList.add('lit');
    }
    const cell=button('','',show);
    cell.dataset.week=w;cell.setAttribute('aria-label',label);
    cell.onfocus=cell.onpointerenter=show;
    cell.tabIndex=i===364?0:-1;
    cell.onkeydown=e=>{
      const delta={ArrowDown:1,ArrowUp:-1,ArrowLeft:-7,ArrowRight:7}[e.key];
      if(!delta)return;
      e.preventDefault();const next=grid.children[lead+i+delta];
      if(next?.tagName==='BUTTON'){cell.tabIndex=-1;next.tabIndex=0;next.focus()}
    };
    if(value>0)cell.style.background='color-mix(in srgb,var(--brand) '+Math.round(22+78*Math.sqrt(value/max))+'%,var(--canvas))';
    grid.append(cell);if(i===364)show();
  });
  wrap.append(grid,months);box.replaceChildren(top,wrap,detail);
  if(!tokens)box.append(node('div','help15',tr15('Сумма наблюдаемых снижений лимита в процентных пунктах.','Observed quota drops in percentage points.')));
}

// The archive deliberately excludes credential files, login links and raw snapshots.
async function archive15(pass,bytes,open=false){
  const utf=new TextEncoder(),mark=utf.encode('ORBIT15');
  if(open&&!mark.every((b,i)=>bytes[i]===b))throw Error();
  const salt=open?bytes.slice(7,23):crypto.getRandomValues(new Uint8Array(16));
  const iv=open?bytes.slice(23,35):crypto.getRandomValues(new Uint8Array(12));
  const material=await crypto.subtle.importKey('raw',utf.encode(pass),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const args={name:'AES-GCM',iv,additionalData:mark};
  if(open)return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(args,key,bytes.slice(35))));
  return new Blob([mark,salt,iv,await crypto.subtle.encrypt(args,key,utf.encode(JSON.stringify(bytes)))],{type:'application/octet-stream'});
}
function backup15(box){
  const tr=tr15,pw=node('input'),file=node('input'),msg=node('p','help15');
  pw.type='password';pw.autocomplete='new-password';pw.placeholder=tr('Пароль · минимум 12 символов','Password · 12 characters minimum');
  file.type='file';file.accept='.orbit';file.hidden=true;
  const save=button(tr('Экспорт','Export'),'button primary',()=>run(false));
  const restore=button(tr('Открыть копию','Open backup'),'button',()=>file.click());
  const actions=node('div','actions15');actions.append(save,restore);
  box.append(node('p','help15',tr('Настройки, метки, группы и статистика без данных входа. Метки и группы восстанавливаются для совпадающих профилей. История доступна для просмотра отдельно. Сохрани пароль.','Preferences, labels, groups and statistics without credentials. Groups and labels apply to matching profiles. History opens separately for review. Keep your password safe.')),pw,file,actions,msg);
  file.onchange=()=>run(true);
  async function run(open){
    if(pw.value.length<12){pw.focus();msg.textContent=pw.placeholder;return}
    restore.disabled=save.disabled=true;
    msg.textContent='…';
    try{
      if(!open){
        const [year,local]=await Promise.all([api('monitor','annual'),api('usage','local')]);
        if(!year.profiles||!local.hours||!ready)throw Error();
        const blob=await archive15(pw.value,{format:1,created:Date.now(),options:JSON.parse(localStorage.getItem(settingsKey)||'{}'),extras,order:sort,lang,mini:JSON.parse(localStorage.getItem('orbit.mini')||'{}'),updates:autoUpdate.checked,items:profiles.map(({id,color,group})=>({id,color,group})),annual:year.profiles,hours:local.hours});
        if(unix15){
          const out=await api('vault','export',blob);
          if(!out.name)throw Error();
          msg.textContent='~/Downloads/'+out.name;
          pw.value='';return;
        }
        const a=node('a');a.href=URL.createObjectURL(blob);a.download='Orbit-'+new Date().toISOString().slice(0,10)+'.orbit';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
        msg.textContent=tr('Файл подготовлен. Проверь загрузки.','File prepared. Check Downloads.');
      }else{
        const f=file.files[0];if(!f||f.size>32000000)throw Error();
        const data=await archive15(pw.value,new Uint8Array(await f.arrayBuffer()),true);
        if(data.format!==1||!Array.isArray(data.items)||!data.options||!data.extras)throw Error();
        const map=new Map(data.items.map(p=>[p.id,p]));
        msg.textContent=new Date(data.created).toLocaleString(lang)+' · '+profiles.filter(p=>map.has(p.id)).length+tr(' совпадений',' matches');
        row15(box,tr('Токены в копии','Archived tokens'),fmt15(Object.values(data.hours).reduce((a,b)=>a+b,0)));
        data.items.forEach(({id},i)=>{
          const rows=Object.values(data.annual[id]||{});
          row15(box,tr('Профиль ','Profile ')+(i+1)+' · 5h / 7d', [0,1].map(k=>fmt15(rows.reduce((a,b)=>a+(b[k]||0),0))).join(' / ')+tr(' п.п.',' pp'));
        });
        const apply=button(tr('Применить настройки и метки','Apply preferences and labels'),'button primary',async()=>{
          apply.disabled=true;
          if(!await store(profiles.map(p=>{
            const item=map.get(p.id);
            return item?{...p,group:String(item.group||'').slice(0,48),color:String(item.color||'').slice(0,20)}:p;
          }))){apply.disabled=false;msg.textContent=tr('Ошибка записи','Save failed');return}
          localStorage.setItem(settingsKey,JSON.stringify(data.options));
          localStorage.setItem('orbit.mini',JSON.stringify(data.mini||{}));
          localStorage.setItem('orbit.extra',JSON.stringify(data.extras));
          localStorage.setItem('orbit.lang',data.lang==='en'?'en':'ru');
          localStorage.setItem('orbit.updates',data.updates?'on':'off');
          setOrder(data.order||'both');if(flushUnix)await flushUnix();location.reload();
        });
        actions.replaceChildren(apply);
      }
      pw.value='';
    }catch{msg.textContent=tr('Проверь пароль, файл и доступность истории.','Check password, archive and history access.')}
    finally{file.value='';restore.disabled=save.disabled=false}
  }
}
function init15(){
  for(const id of ['compare']){
    const b=button('','',()=>panel15(id,b.textContent));b.id=id+'15';$('tokenTab').parentNode.append(b);
  }
  const header=document.querySelector('header');
  const frame=node('div','frame15');frame.id='frame15';frame.hidden=true;
  const drag=node('span','','Orbit Limits'),logo=node('img');
  logo.src='/logo.png';logo.alt='';logo.draggable=false;drag.prepend(logo);
  let down;
  drag.onpointerdown=e=>{
    if(e.button!==0)return;
    down=[e.clientX,e.clientY];
    drag.setPointerCapture(e.pointerId);
  };
  drag.onpointermove=e=>{
    if(!down||!(e.buttons&1)||Math.hypot(e.clientX-down[0],e.clientY-down[1])<3)return;
    down=null;
    drag.releasePointerCapture(e.pointerId);
    send15('header-drag');
  };
  drag.onpointerup=drag.onpointercancel=()=>down=null;
  drag.ondblclick=()=>send15('header-zoom');
  frame.append(drag);
  for(const [text,cmd] of [['−','min'],['□','zoom'],['×','close']]){
    const b=button(text,'',()=>send15('header-'+cmd));
    b.setAttribute('aria-label',({min:tr15('Свернуть','Minimize'),zoom:tr15('Развернуть','Maximize'),close:tr15('Закрыть','Close')})[cmd]);
    b.dataset.command=cmd;b.title=b.getAttribute('aria-label');b.textContent='';frame.append(b);
  }
  if(unix15)window.orbitNative=cmd=>{
    if(cmd==='sleep'){
      if(idleForTray() && flushUnix)flushUnix().then(r=>{
        if(!r?.error && idleForTray())return send15('sleep-ok');
      }).catch(()=>{});
      return;
    }
    if(cmd==='visible'&&$('opacity').value==='0'){$('opacity').value=100;saveMini();return}
    if(cmd==='mini')toggleMini();
    if(cmd==='zoom'||cmd==='normal'){frame.classList.toggle('zoomed',cmd==='zoom');captionNames15()}
    if(cmd==='busy'){
      extras.keys=false;applyExtras();plusSettings();
      $('keyError').textContent=tr15('Сочетание занято или недоступно в этой среде','Shortcut unavailable or in use');
    }
  };
  desktopBridge?.addEventListener('message',e=>{
    if(e.data==='maximized'||e.data==='normal'){
      frame.classList.toggle('zoomed',e.data==='maximized');
      captionNames15();
    }
  });
  document.body.prepend(frame);

  const mark=node('i','pulse15');header.querySelector('strong').append(mark);
  connectivity15();
  plusSettings();applyExtras();
  $('repoLink').textContent=$('repoLink').textContent.replace(' ↗',' · '+platform15+' ↗');
  const version=$('repoLink').textContent.match(/\d+\.\d+\.\d+/)?.[0];
  if(version==='1.5.0'&&localStorage.getItem('orbit.seen')!==$('repoLink').textContent){
    const show=()=>{
      if(compact||document.querySelector('dialog[open]')||document.hidden)return;
      clearInterval(timer);$('news15').click();localStorage.setItem('orbit.seen',$('repoLink').textContent);
    };
    const timer=setInterval(show,1200);
  }
}
init15();


