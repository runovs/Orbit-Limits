'use strict';

const $ = id => document.getElementById(id);
const preferred = localStorage.getItem('orbit.lang');
let lang = ['ru','en'].includes(preferred) ? preferred : (navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en');
const labels = {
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
  "Запускать с Windows":"Start with Windows","При закрытии сворачивать в трей":"Close to system tray",
  "Этот аккаунт уже подключён. Выбери другой аккаунт.":"Account already connected. Choose another account.",
  "Аккаунт изменился. Верни исходный вход или добавь новый профиль.":"Account changed. Restore the original sign-in or add a new profile.",
  "Заверши текущий вход перед добавлением аккаунта.":"Finish signing in before adding another account.",
  "График показывает остаток в процентах. Расход — сумма зафиксированных снижений в процентных пунктах. Пропущенные периоды не учитываются.":"The chart shows the percentage remaining. Usage adds up observed drops in percentage points. Missing periods are excluded.",
  "Молнии":"Lightning",
  "Скорость молний":"Lightning speed",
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
    translate();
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
  const result = await api('vault','seal',JSON.stringify(next));
  if (!result.sealed) throw new Error(result.error);
  localStorage.setItem(storageKey, 'dpapi:' + result.sealed);
}
async function loadProfiles() {
  $('add').disabled = true;
  try {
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
    $('add').disabled = false;
    render();
    await configure();checkLocal();
    await refreshAll();
    if(profiles.length)await importProfileImage();
  } catch (error) {
    $('notice').textContent = error.message || t('Не удалось прочитать сохранённые профили.');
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
  const percent = data?.remaining;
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
  foot.append(node('span', '', known ? '' : t('Нет данных')));
  const reset = data?.reset;
  if (reset && Number.isFinite(new Date(reset * 1000).getTime())) {
    const time = node('time', '', resetLabel(reset));
    time.title = t('Сброс ') + timestamp.format(reset * 1000);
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
    const valid=eta>Date.now()/1000;
    const label=!valid?(en?'Learning usage':'Копим данные'):eta>=reset?
      (en?'Likely lasts until reset':'Хватит до сброса'):
      (en?'Runs out ≈ ':'До нуля ≈ ')+timestamp.format(eta*1000);
    const small=valid&&eta<reset?'≈ '+countdown(eta):valid?'':(en?'Learning':'Копим данные');
    const hint=node('span','forecast',compact?small:label);
    if(valid&&eta<reset)hint.dataset.eta=eta;
    hint.classList.toggle('risk',valid&&eta<reset);
    hint.title=label+' · '+(en?'Estimate based on this profile’s recent pace and history. Long gaps and resets are excluded.':'Оценка по текущему темпу и истории профиля. Долгие перерывы и сбросы исключены.');
    if(!compact||small)section.append(hint);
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
  const picture = profile.photo || state?.identity?.picture;
  if (typeof picture === 'string' && (picture.startsWith('https://') || picture.startsWith('data:image/webp;base64,'))) {
    const image = node('img');
    image.alt = '';image.draggable=false;
    image.referrerPolicy = 'no-referrer';
    image.onerror = () => { avatar.textContent = initials; };
    image.src = picture;
    avatar.replaceChildren(image);
  }
  const identity = node('div', 'identity');
  const fallback = profile.id === 'current' ? t('Профиль на этом ПК') : t('Профиль OpenAI');
  const address = email && privateMode ? maskEmail(email) : email;
  identity.append(node('h3', '', name), node('p', '', address || fallback));
  if(profile.group){
    const badge=node('span','groupBadge',profile.group);badge.title=profile.group;
    identity.firstChild.append(badge);
  }
  if(Object.hasOwn(colors,profile.color)){
    const c=colors[profile.color];
    avatar.style.setProperty('--label',c[0]);avatar.classList.add('tagged');avatar.title=c[lang==='en'?2:1];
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
  const status = login?.message || (loading.has(profile.id) ? t('Обновляю данные…') :
    state?.error ? (state.windows ? t('Последние данные. ') : '') + state.error :
    state?.checked ? t('Обновлено в ') + new Date(state.checked).toLocaleTimeString('ru-RU', {hour:'2-digit',minute:'2-digit'}) : '');
  if (status && (login || state?.error || !state)) card.append(node('p', 'card-message', status));
  if (login?.url || (profile.id !== 'current' && state?.error && !login)) {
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

function render() {
  syncFilters();
  const items = profiles.filter(p=>(!groupFilter||(p.group?'g'+p.group:'-')===groupFilter)&&(!colorFilter||(p.color||'-')===colorFilter));
  function score(profile) {
    const data = snapshots.get(profile.id);
    if (data?.error) return -1;
    const value = key => data?.windows?.[key]?.remaining ?? -1;
    return sort === 'both' ? Math.min(value('five'), value('week')) : value(sort);
  }
  if(sort!=='manual')items.sort((a,b) => Number(!!b.pinned)-Number(!!a.pinned) || score(b)-score(a));
  document.querySelectorAll('[data-sort]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.sort === sort));
  });
  $('local').hidden = currentMatched!==false || !items.length || profiles.some(item => item.id === 'current');
  $('count').textContent = items.filter(p=>!snapshots.get(p.id)?.conflict).length;
  document.querySelector('.row.heading').hidden = !items.length;
  $('cards').replaceChildren(...items.map(makeCard));
  if(!items.length&&profiles.length){
    const empty=node('div','empty');
    empty.append(node('h3','',lang==='en'?'No matching accounts':'Нет подходящих аккаунтов'),button(lang==='en'?'Clear filters':'Сбросить фильтры','button secondary',clearFilters));
    $('cards').append(empty);
  }else if (!items.length && ready) {
    const empty = node('div', 'empty');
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
  const body=JSON.stringify({ids:profiles.map(p=>p.id),names:Object.fromEntries(profiles.map(p=>[p.id,p.name||''])),interval:$('interval').valueAsNumber,
    threshold:$('threshold').valueAsNumber,low:$('low').checked,reset:$('resetAlerts').checked,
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
    for(const {id} of profiles){
      const state=result.states[id];
      if(!state||state.pending||pending.has(id)||deleting===id)continue;
      if(state.error)state.error=t(state.error);
      const old=snapshots.get(id);
      if(state.error&&!state.conflict&&old?.windows&&(!state.identity||old.identity?.email===state.identity.email)){
        state.windows=old.windows;state.identity=old.identity;
      }
      if(JSON.stringify({...old,checked:0})!==JSON.stringify({...state,checked:0}))changed=true;
      snapshots.set(id,state);
    }
    if(changed&&!dragId){checkLocal();render()}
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
    window.open(url.href, '_blank', 'noopener,noreferrer');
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

function openEditor(profile = null) {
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
  if (!await store(editing ? profiles.map(item => item.id === profile.id ? profile : item) : [...profiles, profile])) return;
  $('editor').close();
  if (!editing) {

    connect(profile.id);
  } else {
    render();
  }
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
  menu.dataset.action=$('pin').getAttribute('aria-label');
  menu.hidden = false;
  menu.style.left = Math.max(8,Math.min(x,innerWidth-menu.offsetWidth-8))+'px';
  menu.style.top = Math.max(8,Math.min(y,innerHeight-menu.offsetHeight-8))+'px';
  $('pin').focus({preventScroll:true});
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
async function savePhoto(id,photo) {
  const next = profiles.map(item => item.id === id ? {...item,photo,previousPhoto:photo?undefined:item.photo} : item);
  if (await store(next)){render();return true}return false;
}
$('photo').onclick = () => {
  menu.hidden = true;
  photoTarget = selected.id;
  $('photoFile').value = '';
  $('photoFile').click();
};
$('resetPhoto').onclick = () => {
  menu.hidden = true;
  savePhoto(selected.id,undefined);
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
async function setPhotoFile(id,file,rect) {
    const image = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 144;
    const size = Math.min(image.width,image.height);
    const source = rect || [(image.width-size)/2,(image.height-size)/2,size,size];
    canvas.getContext('2d').drawImage(image,...source,0,0,144,144);
    image.close();
    return savePhoto(id,canvas.toDataURL('image/webp',0.85));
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
    bounds?.length === 4 && bounds.every(Number.isFinite) ? bounds : undefined);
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
    if (profile.id !== 'current') {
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
  window.chrome?.webview?.postMessage(['mini:'+Number(compact),Number($('miniPin').getAttribute('aria-pressed')==='true'),alpha,Number(!$('theme').checked)].join(','));
}
function toggleMini(){
  if(document.querySelector('dialog[open]'))return;
  compact=!compact;
  if(compact&&$('opacity').value==='0')$('opacity').value=100;
  $('miniToggle').querySelector('path').setAttribute('d',compact?'M9 4H5a1 1 0 0 0-1 1v4m11-5h4a1 1 0 0 1 1 1v4M4 15v4a1 1 0 0 0 1 1h4m6 0h4a1 1 0 0 0 1-1v-4':'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6');
  document.body.classList.toggle('compact',compact);
  $('miniTools').hidden=!compact;
  render();
  syncWindow();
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
  const snow = $('snow').checked || bolts;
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
  timer = {interval: $('interval').value, id: setInterval(refreshAll, window.chrome?.webview?15000:1000)};
  render();
}
let prefs = {};
try { prefs = JSON.parse(localStorage.getItem(settingsKey)) || {}; } catch {}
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
  $('bolts').checked = !!prefs.bolts;
  $('snow').checked = !$('bolts').checked && (prefs.snow ?? true);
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
    $('systemError').textContent=lang==='en'?'Windows startup unavailable':'Не удалось настроить автозапуск Windows';
  }finally{$('startup').disabled=false}
}
startup('get');
$('startup').onchange=()=>startup($('startup').checked?'on':'off');
$('settings').oninput = event => {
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
    document.startViewTransition(applySettings);
  } else applySettings();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => localStorage.setItem(settingsKey, JSON.stringify({
    threshold:$('threshold').value,low:$('low').checked,resetAlerts:$('resetAlerts').checked,tray:$('tray').checked,stream:$('stream').checked,theme:$('followWindows').checked?'system':$('theme').checked ? 'dark' : 'light', bolts:$('bolts').checked, snow:$('snow').checked, speed:$('speed').value, interval:$('interval').value
  })),100);
};
async function efsStatus(enable=false){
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
  const rect = $('settings').getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dismiss();
};

scheme.addEventListener('change',()=>{if($('followWindows').checked)applySettings()});
applySettings();
document.addEventListener('visibilitychange', refreshAll);
window.chrome?.webview?.addEventListener('message',e=>{if(e.data==='tick')refreshAll();if(e.data==='toggle-mini')toggleMini();if(e.data==='restore-opacity'){$('opacity').value=100;saveMini()}});
setInterval(() => {
  if(compact)document.querySelectorAll('[data-eta]').forEach(h=>{
    h.textContent=+h.dataset.eta>Date.now()/1000?'≈ '+countdown(+h.dataset.eta):'—';
  });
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
let annual=null,yearCol=0,monthIndex=12;
function yearChart(tokens){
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
  const start=new Date();start.setMinutes(0,0,0);
  if(periodDays===1)start.setHours(start.getHours()-23);
  else{start.setHours(0);start.setDate(start.getDate()-periodDays+1)}
  const dates=bins.map((_,i)=>{const d=new Date(start);if(periodDays===1)d.setHours(d.getHours()+i);else d.setDate(d.getDate()+i);return d});
  for(const [stamp,value] of Object.entries(hours)){
    const ms=Date.parse(stamp+':00:00Z');
    if(!Number.isFinite(ms)||ms<+start||ms>Date.now())continue;
    const i=dates.findLastIndex(d=>+d<=ms);
    if(i>=0)bins[i]+=value;
  }
  const total=bins.reduce((a,b)=>a+b,0),peak=Math.max(...bins),active=bins.filter(Boolean).length;
  const labels=[en?'Total tokens':'Всего токенов',periodDays===1?(en?'Peak hour':'Пик за час'):(en?'Peak day':'Пик за день'),periodDays===1?(en?'Active hours':'Активных часов'):(en?'Active days':'Активных дней')];
  [total,peak,active].forEach((value,i)=>{
    const box=node('div','metric');box.title=value.toLocaleString(locale);
    box.append(node('span','',labels[i]),node('strong','',total?short.format(value):'—'));$('metrics').append(box);
  });
  if(!total){chart.append(node('p','hint',en?'No local token events for this period.':'За этот период в журналах нет данных о токенах.'));return}
  const title=node('div','barTitle'), plot=node('div','bars');
  const label=i=>dates[i].toLocaleString(locale,periodDays===1?{hour:'2-digit',minute:'2-digit'}:{day:'numeric',month:'short'});
  const show=i=>title.textContent=label(i)+'  ·  '+bins[i].toLocaleString(locale)+(en?' tokens':' токенов');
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
  const x=v=>39+(v-start)/(end-start)*(w-50), y=v=>9+(100-v)*1.69;
  for(const n of [0,25,50,75,100]){
    ctx.fillText(n+'%',0,y(n)+4);ctx.strokeStyle='#8883';ctx.beginPath();ctx.moveTo(39,y(n));ctx.lineTo(w-10,y(n));ctx.stroke();
  }
  const count=w<420?2:4;
  for(let i=0;i<=count;i++){
    const v=start+(end-start)*i/count;
    ctx.textAlign=i===0?'left':i===count?'right':'center';
    ctx.fillText(new Date(v*1000).toLocaleString(en?'en-GB':'ru-RU',periodDays===1?{hour:'2-digit',minute:'2-digit'}:{day:'numeric',month:'short'}),x(v),203);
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
    try{const r=await api('usage','local');hours=r.hours||{}}
    catch{hours={}}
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
  $('stats').showModal();drawStats();loadStats();
};
$('statsClose').onclick=()=>$('stats').close();
$('statsAccount').onchange=drawStats;
document.querySelectorAll('[data-days]').forEach(b=>b.onclick=()=>{periodDays=+b.dataset.days;monthIndex=12;drawStats();loadStats()});
window.addEventListener('resize',()=>{if($('stats').open)drawStats()});
setInterval(()=>{if($('stats').open)loadStats()},10000);

$('tokenTab').onclick=()=>{statsMode='tokens';drawStats();loadStats()};
$('limitTab').onclick=()=>{statsMode='limits';drawStats();loadStats()};

requestAnimationFrame(()=>requestAnimationFrame(()=>{
  window.chrome?.webview?.postMessage('orbit-painted');
  requestIdleCallback(()=>{
    const panel=$('settings');
    if(!panel.open){
      panel.classList.add('prepared');
      void panel.offsetHeight;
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
    for(const key of [settingsKey,'orbit.mini','orbit.lang','orbit.order','orbit.updates'])localStorage.removeItem(key);
    window.chrome?.webview?.postMessage("clear-mini-bounds");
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
