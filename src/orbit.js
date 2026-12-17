'use strict';

const $ = id => document.getElementById(id);
const preferred = localStorage.getItem('orbit.lang');
let lang = ['ru','en'].includes(preferred) ? preferred : (navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en');
const labels = {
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
let sort = 'both';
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
    await configure();
    $('add').disabled = false;
    render();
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
    await configure();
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
    const time = node('time', '', timestamp.format(reset * 1000) + ' · ' + countdown(reset));
    time.title = t('Сброс ') + timestamp.format(reset * 1000);
    time.dateTime = new Date(reset * 1000).toISOString();
    time.dataset.reset = reset;
    foot.append(time);
  } else {
    foot.append(node('span', '', t('Сброс неизвестен')));
  }
  section.append(head, track, foot);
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
  const head = node('div', 'card-head');
  const avatar = node('div', 'avatar');
  const initials = name.trim().split(/\s+/).slice(0,2).map(word => word[0]).join('').toUpperCase();
  avatar.textContent = initials;
  const picture = profile.photo || state?.identity?.picture;
  if (typeof picture === 'string' && (picture.startsWith('https://') || picture.startsWith('data:image/webp;base64,'))) {
    const image = node('img');
    image.alt = '';
    image.referrerPolicy = 'no-referrer';
    image.onerror = () => { avatar.textContent = initials; };
    image.src = picture;
    avatar.replaceChildren(image);
  }
  const identity = node('div', 'identity');
  const fallback = profile.id === 'current' ? t('Профиль на этом ПК') : t('Профиль OpenAI');
  const address = email && privateMode ? maskEmail(email) : email;
  identity.append(node('h3', '', name), node('p', '', address || fallback));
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
      actions.append(link);
    } else {
      actions.append(button(t('Войти'), 'button secondary', () => connect(profile.id)));
    }
    card.append(actions);
  }
  return card;
}

function render() {
  const items = [...profiles];
  function score(profile) {
    const data = snapshots.get(profile.id);
    if (data?.error) return -1;
    const value = key => data?.windows?.[key]?.remaining ?? -1;
    return sort === 'both' ? Math.min(value('five'), value('week')) : value(sort);
  }
  items.sort((a,b) => Number(!!b.pinned)-Number(!!a.pinned) || score(b)-score(a));
  document.querySelectorAll('[data-sort]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.sort === sort));
  });
  $('local').hidden = !items.length || profiles.some(item => item.id === 'current');
  $('count').textContent = items.filter(p=>!snapshots.get(p.id)?.conflict).length;
  $('cards').replaceChildren(...items.map(makeCard));
  if (!items.length && ready) {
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
    if(changed)render();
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
      await new Promise(resolve => setTimeout(resolve, 4000));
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
  const profile = {id:crypto.randomUUID(),name:''};
  if (await store([...profiles,profile])) connect(profile.id);
};
$('close').onclick = () => $('editor').close();
$('current').onclick = addCurrent;
const menu = $('actions');
const confirmDialog = $('confirmRemove');
let selected, selectedName, countdownTimer, unlockAt, deleting;
function openActions(profile,name,x,y) {
  selected = profile;
  selectedName = name;
  $('pin').querySelector('span').textContent = t(profile.pinned ? 'Открепить' : 'Закрепить');
  $('resetPhoto').hidden = !profile.photo;
  $('remove').disabled = false;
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
  const buttons = [...menu.querySelectorAll('button:enabled')];
  const step = event.key === 'ArrowDown' ? 1 : -1;
  buttons[(buttons.indexOf(document.activeElement)+step+buttons.length)%buttons.length].focus();
};
$('pin').onclick = async () => {
  menu.hidden = true;
  if (await store(profiles.map(item => item.id === selected.id ? {...item,pinned:!item.pinned} : item))) render();
};
let photoTarget;
async function savePhoto(id,photo) {
  const next = profiles.map(item => item.id === id ? {...item,photo} : item);
  if (await store(next)) render();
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
    await savePhoto(id,canvas.toDataURL('image/webp',0.85));
}

async function importProfileImage() {
  const request = await api('avatar','import');
  if (!request.image) return;
  for(let n=0;n<20&&!profiles.some(p=>p.name===request.name||snapshots.get(p.id)?.identity?.name===request.name);n++){
    await new Promise(resolve=>setTimeout(resolve,500));await refreshAll();
  }
  const matches = profiles.filter(item => (item.name || snapshots.get(item.id)?.identity?.name) === request.name);
  if (matches.length !== 1) return;
  const bytes = Uint8Array.from(atob(request.image), c => c.charCodeAt(0));
  const rect = request.crop;
  const bounds = rect?.split(',').map(Number);
  await setPhotoFile(matches[0].id,new Blob([bytes],{type:'image/png'}),
    bounds?.length === 4 && bounds.every(Number.isFinite) ? bounds : undefined);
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
  button.onclick = () => { sort = button.dataset.sort; render(); };
});
const settingsKey = 'orbit.preferences.v1';
const scheme = matchMedia('(prefers-color-scheme: light)');
let timer,saveTimer,configTimer;
function applySettings() {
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
$('tray').checked=prefs.tray??true;
$('low').checked=!!prefs.low;
$('resetAlerts').checked=!!prefs.resetAlerts;
$('threshold').value=prefs.threshold??20;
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
$('stream').checked = !!prefs.stream;
$('bolts').checked = !!prefs.bolts;
$('snow').checked = !$('bolts').checked && (prefs.snow ?? true);
$('speed').value = prefs.speed ?? 1;
$('interval').value = prefs.interval || 10;
$('theme').checked = prefs.theme === 'system' ? !scheme.matches : prefs.theme !== 'light';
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
    threshold:$('threshold').value,low:$('low').checked,resetAlerts:$('resetAlerts').checked,tray:$('tray').checked,stream:$('stream').checked,theme:$('theme').checked ? 'dark' : 'light', bolts:$('bolts').checked, snow:$('snow').checked, speed:$('speed').value, interval:$('interval').value
  })),100);
};
$('preferences').onclick = () => {
  $('preferences').classList.add('active');
  $('settings').showModal();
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

applySettings();
document.addEventListener('visibilitychange', refreshAll);
window.chrome?.webview?.addEventListener('message',e=>{if(e.data==='tick')refreshAll()});
setInterval(() => {
  document.querySelectorAll('time[data-reset]').forEach(time => {
    const reset = Number(time.dataset.reset);
    time.textContent = timestamp.format(reset * 1000) + ' · ' + countdown(reset);
  });
}, 10000);

loadProfiles();
const autoUpdate = $('updates');
autoUpdate.checked = localStorage.getItem('orbit.updates') !== 'off';
let updateMessage = '';
function showUpdate(message = updateMessage) {
  updateMessage = message;
  const installed = message.match(/^Версия (.+) установлена/);
  const available = message.match(/^Доступна версия (.+)$/);
  let text = t(message);
  if (installed && lang === 'en') text = 'Version '+installed[1]+' installed. Restart Orbit.';
  if (available && lang === 'en') text = 'Version '+available[1]+' available';
  $('updateStatus').textContent = text;
  if (installed || available) $('notice').textContent = text;
}
let updateTimer, updateRunning = false, installedMessage;
async function checkUpdates() {
  clearTimeout(updateTimer);
  if (installedMessage) return showUpdate(installedMessage);
  if (!autoUpdate.checked || location.protocol === 'file:') {
    showUpdate('Автообновление отключено.');
    return;
  }
  if (updateRunning) return;
  updateRunning = true;
  let delay = 15*60*1000;
  showUpdate('Проверяю GitHub Releases…');
  const progress = setInterval(async () => {
    try {
      const current = await api('updates','progress');
      if (updateRunning && autoUpdate.checked && current.status?.startsWith('Доступна версия')) showUpdate(current.status);
    } catch { /* The original request reports connection failures. */ }
  },3000);
  try {
    const data = await api('updates','check');
    if (data.status?.startsWith('Версия ')) installedMessage = data.status;
    if (data.status === 'Установлена последняя версия.') delay = 6*60*60*1000;
    if (installedMessage || autoUpdate.checked) showUpdate(data.status || data.error);
  } catch {
    showUpdate('Проверка обновлений недоступна.');
  } finally {
    clearInterval(progress);
    updateRunning = false;
    if (autoUpdate.checked && !installedMessage) updateTimer = setTimeout(checkUpdates, delay);
  }
}
autoUpdate.onchange = () => {
  localStorage.setItem('orbit.updates',autoUpdate.checked ? 'on' : 'off');
  checkUpdates();
};
checkUpdates();




let periodDays=7;
function drawStats(){
  const en=lang==='en', end=Date.now()/1000, start=end-periodDays*86400;
  document.querySelectorAll('[data-days]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.days===periodDays)));
  const points=(latestSeries[$('statsAccount').value]||[]).filter(p=>p[0]>=start&&p[0]<=end);
  const totals=[0,0];let resets=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    for(const n of [1,2]){
      if(!Number.isFinite(a[n])||!Number.isFinite(b[n]))continue;
      if(b[n]>a[n]||(a[n+2]>0&&a[n+2]<=b[0]&&b[n+2]>a[n+2]))resets++;
      else if(b[0]-a[0]<=3600)totals[n-1]+=a[n]-b[n];
    }
  }
  $('metrics').replaceChildren();
  [en?'5h window used':'Расход · 5 часов',en?'Weekly usage':'Расход · 7 дней',en?'Resets':'Сбросы'].forEach((label,i)=>{
    const box=node('div','metric');
    const seen=i===2?points.length>1:points.filter(p=>Number.isFinite(p[i+1])).length>1;
    box.append(node('span','',label),node('strong','',!seen?'—':i===2?String(resets):Math.round(totals[i])+(en?' pp':' п.п.')));
    $('metrics').append(box);
  });
  const chart=$('chart');chart.replaceChildren();
  if(!points.length){chart.append(node('p','hint',en?'History starts after your first successful check.':'История появится после первой успешной проверки.'));return}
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
  $('stats').showModal();loadStats();
};
$('statsClose').onclick=()=>$('stats').close();
$('statsAccount').onchange=drawStats;
document.querySelectorAll('[data-days]').forEach(b=>b.onclick=()=>{periodDays=+b.dataset.days;drawStats()});
window.addEventListener('resize',()=>{if($('stats').open)drawStats()});
setInterval(()=>{if($('stats').open)loadStats()},10000);
