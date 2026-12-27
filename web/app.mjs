import { buildGroups, QUIZ_SIZE, quizSize, makeListeningQuiz, completeQuiz, emptyState, makeQuiz, meaningsOverlap, parseGrammar,
  recordAnswer, rememberQuizQuestions, replacePendingVocabularyQuestions, replaceUnfairVocabularyQuestions, skipQuiz, wordStats } from './quiz.mjs';
import {profiles, saveDeviceValue, loadDeviceValue, recordUsage} from './storage.mjs';
import {vocabulary, grammar as grammarText, listening as listeningBank} from './bank.mjs';
import { grammarForm, starTerms, studyForQuestion, studyNote, termKey } from './study.mjs';
import { bindDockDrag, bindAndroidDockViewport } from './dock.mjs';
import { animateNewYearPopup, installNewYear, themeModeIcon, customSwipeGlass } from './newyear.mjs';
const newYear=document.documentElement.dataset.newyear==='2027';
import {clozePassages,makeClozeQuiz} from './cloze.mjs';
import {isQuizVocabulary,vocabularyRationale,cleanStudyNote} from './question-quality.mjs';
import { solarTheme } from './theme.mjs';
const screen = document.querySelector('#screen');
let pageScroll = document.querySelector('#page-scroll');
const profileTools = document.querySelector('#profile-tools');
const profileToggle = document.querySelector('#current-profile');
const profileMenu = document.querySelector('#profile-menu');
const photoInput = document.querySelector('#profile-photo');
const accountDialog = document.querySelector('#account-dialog');
const accountContent = document.querySelector('#account-content');
const exampleDialog = document.querySelector('#example-dialog');
const termTemplate = document.querySelector('#term-dialog-template');
const termDialogs = new Map();
let termDialogCount = 0;
const changelogDialog = document.querySelector('#changelog-dialog');
const dock = document.querySelector('#practice-nav');
const customDialog = document.querySelector('#custom-dialog');
const customConfirm = document.querySelector('#custom-confirm');
const changelogKey = newYear ? 'changelog:2027:' : 'changelog:';
const changelogList = changelogDialog.querySelector('.changelog-list');
const changelogGroups = changelogDialog.querySelector('.changelog-groups');
const versionEntries = [...changelogList.children];
const versionLabel = versionEntries[0].firstElementChild.textContent.trim();
const versionGroup = () => '預覽';
const entryGroup = entry => versionGroup(entry.firstElementChild.textContent);
const popupMotions = new WeakMap();
let selectedRecord;
let customDraft;

function updateNotices() {
  const seen = selectedProfile && loadDeviceValue(changelogKey + selectedRecord);
  const updates = seen ? Math.max(0, versionEntries.findIndex(entry => entry.firstElementChild.textContent.trim() === seen)) : 0;
  document.querySelector('#changelog-dot').hidden = !updates;
  profileToggle.replaceChildren(document.createTextNode(selectedProfile ? profiles[selectedProfile] + ' ' : ''));
  const count = updates;
  profileToggle.removeAttribute('aria-label');
  if (count) {
    const badge = document.createElement('span');
    badge.className = 'profile-notice';
    badge.textContent = count;
    badge.setAttribute('aria-hidden', 'true');
    profileToggle.append(badge);
    profileToggle.setAttribute('aria-label', profiles[selectedProfile] + '，' + count + ' 則提醒');
  } else if (selectedProfile) profileToggle.append('▾');
}

function showVersionGroup(group) {
  for (const entry of versionEntries) entry.hidden = entryGroup(entry) !== group;
  for (const button of changelogGroups.children) button.setAttribute('aria-pressed', String(button.dataset.group === group));
  changelogList.scrollTop = 0;
}

const versionGroups = [...new Set(versionEntries.map(entryGroup).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
for (const group of versionGroups) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'secondary';
  button.dataset.action = 'changelog-group';
  button.dataset.group = group;
  button.textContent = group;
  changelogGroups.append(button);
}

function popupOrigin(trigger) {
  const rect = trigger?.getBoundingClientRect();
  const usable = rect?.width && rect?.height;
  return { trigger, rect: usable ? rect : undefined };
}

function popupFrames(dialog, rect) {
  const target = dialog.getBoundingClientRect();
  const x = rect ? rect.left + (rect.width - target.width) / 2 - target.left : 0;
  const y = rect ? rect.top + (rect.height - target.height) / 2 - target.top : 10;
  const sx = rect ? Math.min(.65, rect.width / target.width) : .92;
  const sy = rect ? Math.min(.65, rect.height / target.height) : .92;
  return [
    { transform: `translate(${x}px, ${y}px) scale(${sx}, ${sy})`, opacity: .18, borderRadius: '48px',
      easing: 'cubic-bezier(.25,.48,.35,1)' },
    { transform: 'scale(1.018)', opacity: 1, offset: .76, easing: 'ease-in-out' },
    { transform: 'none', opacity: 1 },
  ];
}

function animateCustomPopup(dialog, rect, opening, initial) {
  const target = dialog.getBoundingClientRect();
  const x = rect ? rect.left + rect.width / 2 - target.left - target.width / 2 : 0;
  const y = rect ? rect.top + rect.height / 2 - target.top - target.height / 2 : 0;
  dialog.style.transformOrigin='center';
  const drop={transform:`translate(${x}px,${y}px) scale(${rect?rect.width/target.width:.14},${rect?rect.height/target.height:.11})`,opacity:1,borderRadius:'50%'};
  const expanded={transform:'translate(0,0) scale(1)',opacity:1,borderRadius:getComputedStyle(dialog).borderRadius};
  const frames=opening?[initial??drop,{...expanded,transform:'scale(1.014)',offset:.82},expanded]
    :[initial??expanded,{opacity:1,borderRadius:'38%',transform:`translate(${x*.38}px,${y*.24}px) scale(.66,.72)`,offset:.46},{...drop,opacity:0}];
  dialog.toggleAttribute('data-popup-returning',!opening);
  dialog.setAttribute('data-popup-animating','');
  return dialog.animate(frames,{duration:opening?340:280,easing:opening?'cubic-bezier(.18,.66,.32,1)':'cubic-bezier(.26,.5,.26,1)',fill:'both'});
}

// WebKit 在背景可能延後動畫結束事件，需在時限內解除鎖定。

function popupAnimationSettled(animation, timeout = 440) {
  return new Promise(resolve => {
    const timer = setTimeout(resolve, timeout);
    animation.finished.then(resolve, resolve).finally(() => clearTimeout(timer));
  });
}

function fitNestedPopup(dialog, parent) {
  function fit() {
    const width = parent.offsetWidth;
    const height = parent.offsetHeight;
    const inset = Math.min(16, width * .08, height * .08);
    dialog.style.setProperty('--nested-left', (parent.offsetLeft + inset) + 'px');
    dialog.style.setProperty('--nested-top', (parent.offsetTop + inset) + 'px');
    dialog.style.setProperty('--nested-width', (width - 2 * inset) + 'px');
    dialog.style.setProperty('--nested-height', (height - 2 * inset) + 'px');
  }
  fit();
  const observer = new ResizeObserver(fit);
  observer.observe(parent, { box: 'border-box' });
  window.addEventListener('resize', fit);
  dialog.addEventListener('close', () => {
    observer.disconnect();
    window.removeEventListener('resize', fit);
  }, { once: true });
}

function openPopup(dialog, origin = popupOrigin(document.activeElement)) {
  if (dialog.open) return;
  const inline = dialog.id === 'custom-help';
  const editor = newYear && (dialog === customDialog || dialog.id === 'reminder-dialog');
  const liquid = newYear && !!origin.rect && (inline || editor || dialog.id === 'ranking-help-dialog' || dialog.id === 'history-modal');
  const waterDrop = liquid || inline || dialog === customDialog || dialog.id === 'ranking-help-dialog';
  const motion = { origin, inline, editor, liquid, waterDrop, closing: false };
  dialog.removeAttribute('data-popup-returning');
  if(dialog.id==='ranking-help-dialog'&&origin.rect){
    const rect=origin.rect,width=Math.max(200,Math.min(360,innerWidth-32,rect.right-16));
    dialog.dataset.anchored='';
    dialog.style.setProperty('--anchor-left',Math.max(16,rect.right-width)+'px');
    dialog.style.setProperty('--anchor-top',Math.max(16,rect.top)+'px');
    dialog.style.setProperty('--anchor-width',width+'px');
    origin.trigger?.setAttribute('data-popup-origin-hidden','');
  }
  popupMotions.set(dialog, motion);
  const parent = origin.trigger?.closest('dialog[open]');
  dialog.toggleAttribute('data-nested', Boolean(parent));
  if (parent && !inline) fitNestedPopup(dialog, parent);
  // Android 先讓視窗展開，再顯示鍵盤，避免動畫途中重新計算可視範圍。
  let reminderTitle;
  if (editor && isAndroid && dialog.id === 'reminder-dialog') {
    const defer = liquid && !reducedMotion.matches;
    reminderTitle = dialog.querySelector('h2');
    reminderTitle.tabIndex = -1;
    reminderTitle.autofocus = defer;
    dialog.querySelector('textarea').autofocus = !defer;
  }
  if (inline) dialog.show();
  else dialog.showModal();
  syncStatusBarColor();
  if (!reducedMotion.matches && dialog.dataset.popupStyle !== 'fade') {
    if (liquid) {
      origin.trigger.setAttribute('data-popup-origin-hidden', '');
      motion.animation = animateNewYearPopup(dialog, origin.trigger, origin.rect, true);
    } else motion.animation = waterDrop ? animateCustomPopup(dialog, origin.rect, true) : dialog.animate(popupFrames(dialog, origin.rect), {
      duration: 585,
    });
    if (waterDrop) {
      const animation = motion.animation;
      void popupAnimationSettled(animation, liquid ? 490 : 440).then(() => {
        if (liquid && motion.closing) return;
        animation.cancel();
        dialog.removeAttribute('data-popup-animating');
        if (reminderTitle && dialog.open && document.activeElement === reminderTitle) {
          dialog.querySelector('textarea').focus({ preventScroll: true });
        }
      }).catch(() => {});
    }
  }
}

function dismissBackdrop(event) {
  const dialog = event.currentTarget;
  if (event.target !== dialog) return;
  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
    void closePopup(dialog);
  }
}

async function closePopup(dialog) {
  if (!dialog.open) return;
  const motion = popupMotions.get(dialog);
  if (motion?.closing) return motion.closing;
  const finish = async () => {
    // 排名可能在輸入留言時重新整理，收合時仍要回到同一人的新頭像。
    if (motion?.editor && !motion.origin.trigger?.isConnected) {
      const trigger = dialog.id === 'reminder-dialog'
        ? screen.querySelector(`[data-action="remind"][data-to="${CSS.escape(dialog.dataset.to)}"]`)
        : screen.querySelector('[data-action="add-custom"]');
      if (trigger) motion.origin.trigger = trigger;
    }
    // 先顯示原按鈕，避免 WebKit 延遲觸發結束事件而留下空白。

    motion?.origin.trigger?.removeAttribute('data-popup-origin-hidden');
    dialog.setAttribute('data-popup-returning','');
    syncStatusBarColor();
    if (motion?.animation) {
      const start = getComputedStyle(dialog).transform;
      const opacity = getComputedStyle(dialog).opacity;
      const borderRadius = getComputedStyle(dialog).borderRadius;
      motion.animation.cancel();
      if (!reducedMotion.matches && dialog.isConnected) {
        const { trigger, rect } = motion.origin;
        const current = popupOrigin(trigger).rect;
        const [end] = motion.waterDrop ? [] : popupFrames(dialog, current ?? rect);
        const initial = { transform: start, opacity, borderRadius };
        let animation;
        if (motion.liquid) animation = animateNewYearPopup(dialog, trigger, current ?? rect, false, initial);
        else if (motion.waterDrop) animation = animateCustomPopup(dialog, current ?? rect, false, initial);
        else animation = dialog.animate([
          { transform: start, opacity, easing: 'ease-out' },
          { transform: 'scale(1.012)', opacity: 1, offset: .22, easing: 'cubic-bezier(.42,0,.52,1)' },
          { ...end, opacity: 0 },
        ], { duration: 433, fill: 'forwards' });
        await popupAnimationSettled(animation, motion.liquid ? 405 : motion.waterDrop ? 310 : 470);
        // 移除動畫前先還原來源，避免畫面閃爍。

        motion.origin.trigger?.removeAttribute('data-popup-origin-hidden');
        dialog.close();
        animation.cancel();
      } else dialog.close();
    } else dialog.close();
    dialog.removeAttribute('data-popup-returning');
    dialog.removeAttribute('data-popup-animating');
    popupMotions.delete(dialog);
    motion?.origin.trigger?.removeAttribute('data-popup-origin-hidden');
    syncStatusBarColor();
    const trigger = motion?.origin.trigger;
    if (motion?.inline) trigger?.setAttribute('aria-expanded', 'false');
    // 觸控或滑鼠關閉後，清掉瀏覽器自動還給加號或頭像的焦點，鍵盤仍可接著操作。
    if (motion?.editor && !motion.origin.keyboard) {
      if (document.activeElement === trigger) trigger.blur();
      return;
    }
    if (trigger?.isConnected && trigger.getClientRects().length) trigger.focus({ preventScroll: true });
    else if (trigger && profileMenu.contains(trigger)) profileToggle.focus({ preventScroll: true });
    if (!motion?.editor && document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };
  const closing = finish();
  if (motion) motion.closing = closing;
  return closing;
}

function privateEntries() {
  return Object.values(state.custom ?? {});
}

function studyWords() {
  return new Map([...words, ...privateEntries().map(entry => [termKey(entry.word), entry])]);
}

function quizVocabulary(){
 const pool=new Map();
 const add=entry=>{if(!entry?.word||!entry.meaning||!entry.part||entry.part==='待查')return;const id=termKey(entry.word);pool.set(id,{...entry,id,family:entry.family??[]});};
 for(const [form,entry] of lexicon??[])add({...entry,word:form,family:[...(entry.family??[]),[entry.word,entry.part,entry.meaning]]});
 for(const entry of familyTerms?.values()??[])add(entry);
 for(const item of Object.values(listeningBank))for(const [word,part,meaning]of item.terms??[])add({word,part,meaning});
 for(const entry of vocabulary??[]){add(entry);for(const [word,part,meaning]of entry.family??[])add({word,part,meaning});}
 for(const note of supplements?.values()??[])for(const [word,part,meaning]of note.family??[])add({word,part,meaning});
 for(const entry of Object.values(state.lexicon??{}))add(entry);
 // 優先採用個人詞庫的解釋。
 for(const entry of privateEntries())add(entry);
 return [...pool.values()].filter(isQuizVocabulary);
}

function repairPendingQuestions(){
 return replacePendingVocabularyQuestions(state,grammar,groups)||replaceUnfairVocabularyQuestions(state,quizVocabulary(),groups);
}

function customCards(entries) {
  const cards = entries.map((entry, i) => `
    <div class="custom-row" style="order:${i}">
      <div class="personal-item panel">
        <button class="example-card" data-action="custom-entry" data-id="${escape(entry.id)}"
          ${newYear ? 'aria-expanded="false"' : 'aria-haspopup="dialog"'} aria-keyshortcuts="Delete">
          <strong lang="en">${escape(entry.word)}</strong><span class="example-meaning">${escape(entry.meaning)}</span>
        </button>
      </div>
      <button class="custom-delete" data-action="delete-custom" data-id="${escape(entry.id)}" aria-label="刪除 ${escape(entry.word)}" disabled>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg>
      </button>
    </div>`);
  if (!newYear) return '<div class="example-grid custom-list">'+cards.join('')+'</div>';
  if (!cards.length) return '';
  return '<div class="star-columns custom-list">'+[0,1].map(side=>
    '<div>'+cards.filter((_,i)=>i%2===side).join('')+'</div>'
  ).join('')+'</div>';
}

function customSection() {
  const entries = privateEntries().sort((a, b) => a.word.localeCompare(b.word, 'en'));
  return '<section class="custom-section" aria-labelledby="custom-page-title"><div class="custom-heading"><h2 id="custom-page-title">自行增設</h2>' +
    '<div class="custom-help-anchor"><button class="glass-control custom-circle custom-help" data-action="custom-help" aria-label="自行增設說明" aria-expanded="false" aria-controls="custom-help">' +
    '<span class="custom-help-icon" aria-hidden="true"></span></button>' +
    '<dialog id="custom-help" class="study-dialog" aria-labelledby="custom-help-title">' +
    '<div class="dialog-top"><h2 id="custom-help-title" tabindex="-1">自行增設說明</h2>' +
    '<button class="icon-button" data-action="close-custom-help" aria-label="關閉自行增設說明">×</button></div>' +
    '<p>按 ＋ 加入自己的單字或片語。系統會比對本機題庫的中文詞義、同義詞與同字族。你可以採用建議或保留原文。</p>' +
    '<p>詞條只儲存在目前的身分，會納入單字練習。點詞條可看補充及加星，向左滑可刪除。</p></dialog></div></div>' +
    customCards(entries) +
    (!entries.length ? '<p class="muted">按下 ＋ 新增自己的單字或片語。</p>' : '') +
    '<button class="glass-control custom-circle custom-add" data-action="add-custom" aria-label="新增詞條" aria-haspopup="dialog" aria-controls="custom-dialog">＋</button></section>';
}

async function saveCustom(entry) {
  if (!selectedProfile) {
    document.querySelector('#custom-status').textContent = '請先選擇本機身分。';
    if (customConfirm.open) await closePopup(customConfirm);
    return;
  }
  if (privateEntries().some(item => termKey(item.word) === termKey(entry.word)) || privateEntries().length >= 500) {
    document.querySelector('#custom-status').textContent = '這個詞條已存在，或已達個人詞庫上限。';
    if (customConfirm.open) await closePopup(customConfirm);
    return;
  }
  const id = 'personal-' + crypto.randomUUID();
  state.custom ??= {};
  state.custom[id] = { ...entry, id };
  customDraft = undefined;
  if (customConfirm.open) await closePopup(customConfirm);
  await closePopup(customDialog);
  document.querySelector('#custom-form').reset();
  render();
  sync.save(state);
}

async function submitCustom(form) {
  const origin = popupOrigin(form.querySelector('[type="submit"]'));
  const status = document.querySelector('#custom-status');
  const data = new FormData(form);
  const raw = Object.fromEntries(['word', 'meaning', 'part'].map(key => [key, String(data.get(key)).trim()]));
  if (!/^[a-z][a-z0-9’' .-]{0,159}$/i.test(raw.word) || !/\p{Script=Han}/u.test(raw.meaning)) {
    status.textContent = '請填入英文單字或片語，以及中文意思。';
    return;
  }
  const known = lookupTerm(raw.word);
  const match = known && meaningsOverlap(known.meaning, raw.meaning);
  const original = {
    ...raw,
    part: raw.part || known?.part || (raw.word.includes(' ') ? '片語' : '詞性待確認'),
    sentence: '',
    family: known?.family ?? [],
    synonyms: known?.synonyms ?? []
  };
  if (match) return saveCustom(original);
  const proposal = { ...original, meaning: known?.meaning || raw.meaning };
  const note = known ? '輸入的中文與本機詞義不同，請依想學的用法核對。' : '本機詞庫沒有此詞，請確認拼字和詞義。';
  customDraft = { original, proposal };
  document.querySelector('#custom-confirm-content').innerHTML =
    '<p class="muted">' + escape(note) + '</p>' +
    '<dl><dt>英文</dt><dd lang="en">' + escape(proposal.word) + '</dd><dt>中文意思</dt><dd>' +
    escape(proposal.meaning) + '</dd><dt>詞性</dt><dd>' + escape(proposal.part) +
    '</dd><dt>同義詞／同字族</dt><dd>' + escape([...proposal.synonyms,
      ...proposal.family.map(([word, part, meaning]) => word + '（' + part + '，' + meaning + '）')].join('、') || '查無可靠補充') + '</dd></dl>';
  status.textContent = '';
  openPopup(customConfirm, origin);
}


const renderedTerms = new Map();
let nextTermIndex = 0;
const names = { listening: '多益聽力', vocabulary: '單字選擇題', grammar: '多益文法題',cloze:'克漏字選題' };
const accents = { 'en-US': '美式', 'en-GB': '英式', 'en-AU': '澳洲' };
const labels = ['A', 'B', 'C', 'D', 'E'];
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => entities[char]);
const formatter = new Intl.DateTimeFormat('zh-TW', { dateStyle: 'medium', timeStyle: 'short' });
let state = emptyState();
let page = 'profiles';
let selectedProfile = null;
let grammar, groups, words, familyTerms, grammarByPrompt, lexicon, supplements;
let sync, result, practiceScroll=0, photoProfile, toast="", installPrompt, busy=false, starsChanged=false, examples, exampleQuery="", activeSpeech, lastRenderedPage;
const browserInfo = navigator.userAgentData;
const isAndroid = browserInfo?.platform === 'Android' || /\bAndroid\b/i.test(navigator.userAgent);
if (isAndroid) document.documentElement.dataset.android = '';

// Android 沿用 Safari 的玻璃效果，避免邊緣折射到外側文字。

if (!isAndroid && browserInfo?.brands?.some(({ brand }) => brand === 'Chromium')) {
  document.documentElement.dataset.rimRefraction = '';
}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let theme;
let themeOverride = loadDeviceValue('theme-override');
let themeTimer;

function syncStatusBarColor() {
  const color = getComputedStyle(document.documentElement).getPropertyValue('--status-bar-color').trim();
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    if (meta.content !== color) meta.content = color;
  }
}

function updateTheme() {
  const now = Date.now();
  const automatic = solarTheme(now);
  const override = themeOverride?.until > now && ['light', 'dark'].includes(themeOverride.theme);
  const nextTheme = override ? themeOverride.theme : automatic.theme;
  if (theme !== nextTheme) {
    theme = nextTheme;
    applyTheme();
  }
  clearTimeout(themeTimer);
  const next = override ? Math.min(automatic.next, themeOverride.until) : automatic.next;
  themeTimer = setTimeout(updateTheme, next - now);
}

function applyTheme() {
  document.documentElement.dataset.theme = theme;
  syncStatusBarColor();
  const toggle = document.querySelector('#theme-toggle');
  toggle.textContent = theme === 'dark' ? '🔔' : '⛄';
  toggle.setAttribute('aria-label', theme === 'dark' ? '切換綠色耶誕主題' : '切換紅色耶誕主題');
  if(newYear){
    toggle.innerHTML=themeModeIcon(theme);
    toggle.setAttribute('aria-label',theme==='dark'?'切換晨曦紫':'切換星夜藍');
  }
  toggle.title = toggle.getAttribute('aria-label');
}

function updateSyncNotice() {
  const warning = screen.querySelector('#sync-warning');
  if (warning) warning.hidden = !sync?.failed;
  const status = screen.querySelector('#score-sync-status');
  if (status) status.textContent = sync?.failed ? '，儲存失敗' : '，已存於此瀏覽器';
}

function enterProfile(id) {
  if (!Object.hasOwn(profiles, id)) return;
  selectedProfile = selectedRecord = id;
  state = loadDeviceValue('practice:' + id) ?? emptyState();
  sync = {
    save(value) {
      this.failed = !saveDeviceValue('practice:' + id, value);
      updateSyncNotice();
    }
  };
  result = undefined;
  practiceScroll = 0;
  page = state.active ? 'quiz' : 'home';
  if (repairPendingQuestions()) sync.save(state);
  render('page');
}

function profilePhotoSource(id) {
  const photo = loadDeviceValue('photo:' + id);
  return /^data:image\/jpeg;base64,/.test(photo) ? photo : '';
}

async function saveProfilePhoto(id, file) {
  if (!Object.hasOwn(profiles, id) || file.size > 5000000) return;
  const image = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 160;
  const side = Math.min(image.width,image.height);
  canvas.getContext('2d').drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,0,0,160,160);
  image.close();
  saveDeviceValue('photo:'+id,canvas.toDataURL('image/jpeg',.85));
  render();
}

function profileView() {
  return `<section class="profile-picker"><div class="profile-heading"><div>
    <p class="eyebrow">TOEIC STUDY ROOM</p><h1>今天誰要練習？</h1>
    <p class="muted">示範題庫 · 此瀏覽器的使用者可查看本機紀錄。</p>
    <p class="muted">${document.body.dataset.usage === 'true' ? '完成測驗時會送出隨機識別碼與題數供統計。' : '統計已關閉。'}</p>
    </div></div><div class="profile-grid">${Object.entries(profiles).map(([id,name],index)=>{
      const source = profilePhotoSource(id);
      return `<div class="profile-tile"><button class="profile-card" data-action="enter" data-profile="${id}">
        <span class="profile-symbol color-${index%3}">${escape([...name][0])}${source ? '<img src="'+escape(source)+'" alt="">' : ''}</span>
        <strong>${escape(name)}</strong><small>開始練習</small></button>
        <button class="photo-button" data-action="photo" data-profile="${id}">選擇照片</button></div>`;
    }).join('')}</div>
    <button class="secondary" data-action="add-profile">新增本機身分</button>
    <button class="secondary" data-action="usage">使用統計</button></section>`;
}

function lookupTerm(text) {
  const id = termKey(text);
  const known = privateEntries().find(entry => termKey(entry.word) === id) ?? (Object.hasOwn(state.lexicon ?? {}, id) ? state.lexicon[id] : undefined) ?? words.get(id) ?? familyTerms.get(id);
  if (known) return known;
  const entry = lexicon.get(id);
  return entry?.id === id ? entry : entry && { ...entry, id, word: text };
}

function studyDetails(entry) {
  if (newYear && entry.exam2027) return entry;
  const spelling = termKey(entry.word);
  const bank = words.get(spelling) ?? familyTerms.get(spelling);
  if (newYear && bank?.exam2027 && bank.meaning === entry.meaning && bank.part === entry.part) return {...bank, ...entry, detail:bank.detail, family:bank.family, synonyms:bank.synonyms};
  const extra = supplements.get(spelling);
  const dictionary = lexicon.get(spelling);
  const family = new Map([...(bank?.family ?? []), ...(extra?.family ?? []), ...(entry.family ?? [])]
    .map(row => [termKey(row[0]), row]));
  const synonyms = new Map([...(dictionary?.synonyms ?? []), ...(bank?.synonyms ?? []),
    ...(extra?.synonyms ?? []), ...(entry.synonyms ?? [])]
    .map(value => [termKey(value.split(/[（(]/)[0]), value]));
  return {
    ...entry,
    part: !entry.part || /待查|待確認/.test(entry.part) ? bank?.part || dictionary?.part || entry.part : entry.part,
    detail: cleanStudyNote(entry.detail || bank?.detail || extra?.note || dictionary?.detail || entry.sentence),
    family: [...family.values()],
    synonyms: [...synonyms.values()].slice(0, 10),
  };
}

function familyMarkup(word) {
  return word.family.map(([name, part, meaning]) => {
    const id = termKey(name);
    const entry = { id, word: name, part, meaning, synonyms: lexicon.get(id)?.synonyms ?? [] };
    return `${termButton({ text: name, entry })}（${escape(part)}，${escape(meaning)}）`;
  }).join('\n');
}

function synonymMarkup(word, synonyms) {
  return synonyms.map(value => {
    const split = value.search(/[（(]/);
    const text = split < 0 ? value : value.slice(0, split).trim();
    if (!text) return escape(value);
    const match=lookupTerm(text);
    const entry = word.exam2027 && (!match || match.meaning!==word.meaning)
      ? { id:termKey(text), word:text, part:text.includes(' ')?'近義說法':word.part, meaning:word.meaning,
          detail:'在「'+word.word+'」的這個意思下可作近義參考，實際用法依句型而定。', synonyms:[word.word],family:[],exam2027:true }
      : match ?? {
      id: termKey(text), word: text, part: word.part,
      meaning: `（此處近義）${word.meaning}`, synonyms: [word.word],
    };
    return termButton({ text, entry }) + (split < 0 ? '' : escape(value.slice(split)));
  }).join('、');
}

function definition(question, mode=state.active?.mode) {
  if(mode==='grammar'){
    const canonical=grammarByPrompt.get(question.prompt)??question;
    return `<section class="grammar-rationale" aria-label="文法解析"><h2>文法解析</h2><p>${escape(canonical.explanation)}</p></section>`;
  }
  const correctWord=question.personalLookup?question.answer:question.prompt;
  const entry = state.custom?.[question.wordId] ?? question.personalEntry ?? lookupTerm(correctWord) ?? words.get(question.wordId) ?? state.lexicon?.[question.wordId] ?? quizVocabulary().find(entry=>termKey(entry.word)===termKey(correctWord));
  if (!entry) return `<p class="vocabulary-rationale">${escape(question.explanation??('本題英文為「'+correctWord+'」，中文意思為「'+(question.personalLookup?question.prompt:question.answer)+'」。'))}</p>`;
  const word = studyDetails(entry);
    const note=cleanStudyNote(word.detail), synonyms=word.synonyms;
    const usage=!word.exam2027 && grammar.find(q=>{
      const sentence=' '+q.prompt.replace('___',()=>q.answer).toLowerCase().replace(/[^a-z0-9-]+/g,' ')+' ';
      return sentence.includes(' '+word.word.toLowerCase()+' ');
    });
    return `<section class="vocabulary-study" aria-label="單字解析">
    <h2>單字解析</h2>
    <p><strong lang="en">${termButton({ text: word.word, entry: word })}</strong> <span class="part-badge">${escape(word.part)}</span></p>
    <p><strong>中文意思</strong>　${escape(word.meaning)}</p>
    <p class="vocabulary-rationale">${word.exam2027 ? note.split('\n').map(escape).join('<br>') : escape(question.vocabularyPrompt&&question.explanation?question.explanation:vocabularyRationale(word,question))}</p>
    ${note && !word.exam2027 ? `<p><strong>補充說明</strong>　${studyNote(note, lookupTerm).map(termButton).join('')}</p>` : ''}
    ${usage?`<p><strong>例句</strong>　<span lang="en">${escape(usage.prompt.replace('___',()=>usage.answer))}</span><br>${escape(usage.translation??'')}</p>`:''}
    ${word.family?.length ? `<p><strong>同字族</strong>\n${familyMarkup(word)}</p>` : ''}
    ${synonyms?.length ? `<p><strong>同義詞或近義說法</strong>　${synonymMarkup(word, synonyms)}</p>` : ''}
  </section>`;
}

function termButton(segment) {
  if (!segment.entry && /^[a-z]+(?:[-'’][a-z]+)*$/i.test(segment.text)) {
    segment = { ...segment, entry: lookupTerm(segment.text) ?? {
      id: termKey(segment.text), word: segment.text, part: '待查', meaning: '本機詞庫尚無此詞的解釋。', unresolved: true,
    } };
  }
  if (!segment.entry) return escape(segment.text);
  const index = nextTermIndex++;
  renderedTerms.set(index, { ...studyDetails(segment.entry), display: segment.text });
  const starred = state.words[segment.entry.id]?.star;
  const label = escape(segment.text) + (starred ? '<span aria-hidden="true">★</span>' : '');
  if (segment.starCard) {
    return `<button type="button" class="star-summary${starred ? ' is-starred' : ''}" data-action="term" data-term="${index}" aria-expanded="false">
      <strong class="term" lang="en">${label}</strong>
      <small>${escape(segment.entry.part)} · ${escape(segment.entry.meaning)}</small></button>`;
  }
  return `<button class="term${starred ? ' is-starred' : ''}" data-action="term" data-term="${index}" aria-haspopup="dialog" lang="en">${label}</button>`;
}

function pronunciationControls(text, label, { sentence = false } = {}) {
  return `<div class="pronunciation" role="group" aria-label="${label}" data-speech-text="${escape(text)}" data-speech-mode="${sentence ? 'sentence' : 'term'}">
    <span class="pronunciation-label">${label}</span>
    <svg class="pronunciation-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <path d="M11 5 6 9H3v6h3l5 4zM15 9a4.2 4.2 0 0 1 0 6m3-9a8.5 8.5 0 0 1 0 12"/>
    </svg>
    ${Object.entries(accents).map(([locale, name]) => `<button type="button" data-action="pronounce" data-locale="${locale}" aria-label="${name}發音">${name}</button>`).join('')}
    <span class="pronunciation-status" role="status"></span></div>`;
}

function stopPronunciation() {
  if (!activeSpeech) return;
  activeSpeech.status.textContent = '';
  activeSpeech = undefined;
  window.speechSynthesis.cancel();
}

function speakPronunciation(button) {
  for (const audio of screen.querySelectorAll('.listening-replay audio')) audio.pause();
  const container = button.closest('[data-speech-text]');
  const status = container.querySelector('.pronunciation-status');
  const locale = button.dataset.locale;
  const synth = window.speechSynthesis;
  stopPronunciation();
  if (!synth || !window.SpeechSynthesisUtterance) {
    status.textContent = '這個瀏覽器目前無法播放發音。';
    return;
  }
  const voices = synth.getVoices();
  const matches = voices.filter(voice => voice.localService && voice.lang.replaceAll('_', '-').toLowerCase() === locale.toLowerCase());
  const voice = matches.find(voice => voice.default) ??
    matches.find(voice => /Samantha|Daniel|Karen|Google|Microsoft/i.test(voice.name)) ?? matches[0];
  if (!voice) {
    status.textContent = voices.length ? `裝置尚未提供${accents[locale]}語音。` : '裝置語音尚未就緒，請稍後再試。';
    return;
  }
  const sentence = container.dataset.speechMode === 'sentence';
  // 使用原文，避免互動標記影響發音。
  const text = container.dataset.speechText.replace(/\s+/g, ' ').trim()
    .replace(/\bsth\b/gi, 'something').replace(/\bsb\b/gi, 'somebody');
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = locale;
  utterance.voice = voice;
  utterance.rate = sentence ? 1 : .92;
  activeSpeech = { utterance, status };
  status.textContent = `正在播放${accents[locale]}發音…`;
  const finish = error => {
    if (activeSpeech?.utterance !== utterance) return;
    activeSpeech = undefined;
    status.textContent = error ? '發音播放失敗，請再試一次。' : '';
  };
  utterance.onend = () => finish(false);
  utterance.onerror = () => finish(true);
  synth.speak(utterance);
}

function studyView(question) {
  if (!question.explanation) return '';
  const canonical=grammarByPrompt.get(question.prompt);
  const study = canonical?(canonical.study??=studyForQuestion(canonical,studyWords(),lexicon)):
    question.study??studyForQuestion(question,studyWords(),lexicon);
  return `<section class="sentence-study" aria-label="句子翻譯與單字解析">
    ${study.translation ? `<span class="eyebrow">整句翻譯</span><p class="translation">${escape(study.translation)}</p>` : ''}
    <span class="eyebrow">點選底線查看解析</span>
    <p class="study-sentence" lang="en">${study.segments.map(termButton).join('')}</p>
    ${pronunciationControls(question.prompt.replace('___', () => question.answer), '整句發音', { sentence: true })}
    ${study.phrases.length ? `<div class="study-phrases"><span>片語</span>${study.phrases.map(termButton).join('')}</div>` : ''}
  </section>`;
}

function starLabel(starred) {
  return starred ? '★ 已加入星號' : '☆ 加入星號';
}

function termSegments(text) {
  return studyNote(text, lookupTerm).map(termButton).join('');
}

function dedupeDialogTerms(root) {
  const duplicates = new Map();
  for (const button of root.querySelectorAll('button[data-term]')) {
    const entry = renderedTerms.get(Number(button.dataset.term));
    if (!entry) continue;
    // 只合併顯示文字相同的詞條。
    const list = duplicates.get(entry.display) ?? [];
    list.push(button);
    duplicates.set(entry.display, list);
  }
  for (const [label, buttons] of duplicates) {
    const keep = Math.floor(Math.random() * buttons.length);
    buttons.forEach((button, index) => {
      if (index === keep) return;
      renderedTerms.delete(Number(button.dataset.term));
      button.replaceWith(document.createTextNode(label));
    });
  }
}

function showTerm(term, trigger) {
  const row = newYear && !trigger.closest('.word-content') && trigger.closest('.starred-row,.personal-item');
  const previous = row && row.querySelector('.star-inline');
  if (previous) {
    stopPronunciation();
    previous.inert = !previous.inert;
    trigger.setAttribute('aria-expanded',String(!previous.inert));
    return;
  }
  const wordDialog = termTemplate.content.firstElementChild.cloneNode(true);
  const wordContent = wordDialog.querySelector('.word-content');
  const title = wordDialog.querySelector('h2');
  title.id = 'term-title-' + ++termDialogCount;
  wordDialog.setAttribute('aria-labelledby', title.id);
  termDialogs.set(wordDialog, term);
  stopPronunciation();
  title.textContent = term.display ?? term.word;
  const starred = !!state.words[term.id]?.star;
  const question = page === 'stars' ? state.grammarStars?.[term.id] : null;
  const savedAnswer = question && (question.answer ?? grammarByPrompt.get(question.prompt)?.answer);
  wordContent.innerHTML = `<div class="term-details">
    <p class="kk-pronunciation" hidden>KK 音標 <span lang="en-fonipa"></span></p>
    <p class="dictionary-pronunciation" hidden>IPA 音標 <span lang="en-fonipa"></span></p>
    <span class="part-badge">${escape(term.part ?? '單字')}</span>
    <p class="term-meaning">${termSegments(term.meaning)}</p>
    ${pronunciationControls(term.display ?? term.word, '字詞發音')}
    ${term.detail ? `<h3>用法與搭配</h3><p>${termSegments(term.detail)}</p>` : ''}
    <div class="term-synonyms">${term.synonyms?.length ? `<h3>同義詞或近義說法</h3><p>${synonymMarkup(term, term.synonyms)}</p>` : ''}</div>
    ${term.family?.length ? `<h3>同字族</h3><ul class="term-family">${term.family.map(([name, part, meaning]) =>
      `<li><strong lang="en">${termButton({text: name, entry: { id: termKey(name), word: name, part, meaning }})}</strong>（${escape(part)}）${termSegments(meaning)}</li>`).join('')}</ul>` : ''}
    <button class="secondary term-star" data-action="toggle-term" aria-pressed="${starred}">${starLabel(starred)}</button></div>
    ${question ? `<details class="saved-question">
      <summary>查看加星時的文法題與選項</summary>
      <p lang="en">${termSegments(question.prompt)}</p>
      ${pronunciationControls(question.prompt.replace('___', () => savedAnswer ?? 'blank'),
        savedAnswer ? '整句發音' : '題幹發音', { sentence: true })}
      <ol type="A" lang="en">${question.options.map(option => `<li>${termSegments(option)}</li>`).join('')}</ol>
    </details>` : ''}`;
  dedupeDialogTerms(wordContent);
  if (row) {
    const inline = document.createElement('div');
    inline.className='star-inline';
    inline.id='term-inline-' + termDialogCount;
    trigger.setAttribute('aria-controls',inline.id);
    inline.inert=true;
    inline.append(wordContent);
    termDialogs.delete(wordDialog);
    termDialogs.set(inline,term);
    row.append(inline);
    trigger.setAttribute('aria-expanded','true');
    inline.getBoundingClientRect();
    inline.inert=false;
  } else {
  document.body.append(wordDialog);
  wordDialog.addEventListener('click', dismissBackdrop);
  wordDialog.addEventListener('close', () => closeWord(wordDialog), { once: true });
  openPopup(wordDialog, popupOrigin(trigger));
  wordDialog.scrollTop = 0;
  }
  if (term.unresolved) wordContent.querySelector('.term-meaning').textContent = '本機詞庫尚無此詞的解釋。';
  if (!row) title.focus({ preventScroll: true });
}

function updateStarMarkers(id, starred) {
  for (const button of document.querySelectorAll('button[data-term]')) {
    if (renderedTerms.get(Number(button.dataset.term))?.id !== id) continue;
    button.classList.toggle('is-starred', starred);
    const label = button.querySelector('strong') ?? button;
    const marker = label.querySelector('span');
    if (!starred) marker?.remove();
    else if (!marker) label.insertAdjacentHTML('beforeend', '<span aria-hidden="true">★</span>');
  }
  for (const [dialog, term] of termDialogs) {
    if (term.id !== id) continue;
    const button = dialog.querySelector('[data-action="toggle-term"]');
    button.setAttribute('aria-pressed', starred);
    button.textContent = starLabel(starred);
  }
  if (page === 'stars') starsChanged = true;
  if (page === 'quiz' && state.active.questions[state.active.index].wordId === id) {
    const button = screen.querySelector('.star');
    button.setAttribute('aria-pressed', starred);
    button.setAttribute('aria-label', starred ? '取消加星' : '加星');
    button.firstElementChild.textContent = starred ? '★' : '☆';
    button.querySelector('.star-copy').textContent = starred ? '已加星' : '加星';
  }
}

function closeWord(dialog) {
  stopPronunciation();
  termDialogs.delete(dialog);
  for (const button of dialog.querySelectorAll('button[data-term]')) renderedTerms.delete(Number(button.dataset.term));
  dialog.remove();
  if (!termDialogs.size && starsChanged) {
    starsChanged = false;
    render();
    screen.focus({ preventScroll: true });
  }
}

function searchableStars(terms) {
  return `<section class="history stars-view"><p class="eyebrow">YOUR STARRED WORDS</p><h1>星號</h1>
    <input type="search" id="star-search" placeholder="搜尋英文或中文意思" aria-label="搜尋星號單字">
    <p class="muted" role="status" id="star-count">共 ${terms.length} 個。加星的詞會優先在之後的測驗出現。</p>
    <div class="star-columns">${[0,1].map(side=>`<div>${terms.map((term,i)=>i%2!==side?'':`
      <div class="panel starred-row" style="order:${i}">${termButton({text:term.word,entry:term,starCard:true})}</div>`).join('')}</div>`).join('')}</div></section>${customSection()}`;
}
screen.addEventListener('input',event=>{
  if(event.target.id!=='star-search')return;
  const query=event.target.value.trim().toLowerCase();
  const columns=screen.querySelector('.star-columns').children;
  let count=0;
  const rows=[...screen.querySelectorAll('.starred-row')].sort((a,b)=>a.style.order-b.style.order);
  for(const row of rows){
    row.hidden=!row.firstElementChild.textContent.toLowerCase().includes(query);
    if(!row.hidden)columns[count++%2].append(row);
  }
  screen.querySelector('#star-count').textContent=count?'共 '+count+' 個。加星的詞會優先在之後的測驗出現。':'沒有符合的星號單字';
});
function starsView() {
  const terms = starTerms(state, new Map([...words, ...privateEntries().map(entry => [entry.id, entry])]));
  if(newYear)return searchableStars([...terms].sort((a,b)=>a.word.localeCompare(b.word)));
  const groups = new Map();
  for (const term of terms) {
    const initial = term.word.trim().normalize('NFD').replace(/^([a-z]).*/i, '$1').toUpperCase();
    const letter = /^[A-Z]$/.test(initial) ? initial : '#';
    if (!groups.has(letter)) groups.set(letter, []);
    groups.get(letter).push(term);
  }
  return `<section class="history stars-view"><p class="eyebrow">YOUR STARRED WORDS</p><h1>星號</h1>
    <p class="muted">${terms.length ? `共 ${terms.length} 個。加星的詞會優先在之後的測驗出現。` : '在測驗、例句或解析中點星號，就能把想複習的詞加到這裡。'}</p>
    ${terms.length ? [...groups].sort(([a], [b]) => a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b)).map(([letter, entries]) =>
      `<section class="star-group"><h2>${letter}</h2><div class="panel starred-list">${entries.map(term => `<div class="starred-row">
      <div><strong lang="en">${termButton({ text: term.word, entry: term })}</strong>
        <small>${escape(term.part)} · ${escape(term.meaning)}</small></div></div>`).join('')}</div></section>`).join('') :
      '<div class="panel empty-stars"><span aria-hidden="true">☆</span><p>還沒有星號</p></div>'}</section>${customSection()}`;
}

function homeView() {
  const ongoing = state.active;
  return `<section class="hero" aria-labelledby="home-title">
    <div><p class="eyebrow">${newYear?'TAIPEI · NEW YEAR 2027':'MY TOEIC PRACTICE'}</p><h1 id="home-title">${newYear?'把進步，帶進 2027。':'多益練習室'}</h1>
    <p class="muted">${newYear?'從每天的小小練習開始，<br>讓新一年的自己，閃閃發光。':'練習多益聽力、單字、文法與克漏字。'}</p></div>
    <div class="hero-art" aria-hidden="true">Aa<small>STUDY NOTES</small></div>
  </section>
  ${ongoing ? `<section class="resume"><p><strong>${names[ongoing.mode]}進行中</strong><br><span class="muted">已作答 ${ongoing.answers.length} / ${quizSize(ongoing.mode,ongoing.questions.length)} 題</span></p>
    <button class="primary" data-action="resume">繼續測驗 →</button></section>` : ''}
  <div class="section-title"><h2>選擇練習</h2></div>
  <div class="modes">
    <section class="mode"><span class="mode-tag">01　LISTENING</span><h3>聽力</h3>
      <p class="muted">多益 Part 2 問答題，每回隨機抽 10 題。</p>
      <button class="primary" data-action="start" data-mode="listening" ${ongoing ? 'disabled' : ''}>開始聽力測驗 →</button>
    </section>
    <section class="mode"><span class="mode-tag">02　READING</span><h3>閱讀</h3>
      <p class="muted">選擇單字、文法或克漏字測驗。</p>
      <button class="primary" data-action="reading">選擇閱讀測驗 →</button>
    </section>
    <section class="mode"><span class="mode-tag">03　EXAMPLES &amp; COLLOCATIONS</span><h3>例句與常見搭配</h3>
      <p class="muted">看常見片語在辦公室、客服和其他多益情境中怎麼用。</p>
      <button class="primary" data-action="examples">查看例句與搭配 →</button>
    </section>
  </div>
  <div class="home-tools">

    ${installPrompt ? '<button class="secondary" data-action="install">安裝練習室</button>' : ''}
  </div>`;
}

function readingView() {
  const disabled = state.active ? 'disabled' : '';
  return `<section class="reading-view" aria-labelledby="reading-title">
    <header class="reading-heading">
      <button class="secondary" data-action="home">← 首頁</button>
      <h1 id="reading-title">閱讀</h1>
    </header>
    ${state.active ? '<button class="secondary" data-action="resume">繼續目前的測驗 →</button>' : ''}
    <div class="modes">
      <section class="mode"><h2>單字選擇題</h2>
        <p class="muted">從網站、同字族與個人新增的 ${quizVocabulary().length} 筆單字與片語抽題，練習英文選中文、中文選英文。</p>
        <button class="primary" data-action="start" data-mode="vocabulary" ${disabled}>開始單字測驗 →</button>
      </section>
      <section class="mode"><h2>多益文法題</h2>
        <p class="muted">從 ${grammar.length} 題多益風格的句子抽題，練習詞性、搭配和句型。</p>
        <button class="primary" data-action="start" data-mode="grammar" ${disabled}>開始文法測驗 →</button>
      </section>
      <section class="mode"><h2>克漏字選題</h2><p class="muted">${clozePassages.length} 篇原創文章，每回 2 篇、共 10 題，每題 10 分、滿分 100 分。每篇前四題考字彙、文法與搭配，第五題依上下文選擇完整句子。</p><button class="primary" data-action="start" data-mode="cloze" ${disabled}>開始克漏字測驗</button></section>
    </div></section>`;
}

function practiceView() {
  return `<section aria-labelledby="practice-title">
    <h1 id="practice-title">練習</h1>
    <div class="panel"><p>目前沒有進行中的測驗。</p>
      <button class="primary" data-action="home">到首頁選擇測驗</button></div>
  </section>`;
}

function loadExamples() { examples = vocabulary.map(entry => ({...entry, topic:'商務情境'})); }
function showExample(entry, origin) {
  stopPronunciation();
  const sentence = /^The glossary includes the term [“"]/i.test(entry.sentence) ? '' : entry.sentence;
  const study = studyForQuestion({ prompt: sentence, translation: entry.translation }, studyWords(), lexicon);
  const firstTerm = renderedTerms.size;
  exampleDialog.querySelector('#example-dialog-title').textContent = entry.word;
  exampleDialog.querySelector('#example-dialog-content').innerHTML = `<p><span class="part-badge">${escape(entry.part)}</span></p>
    <p class="translation">${escape(entry.meaning)}</p>
    <section class="sentence-study" aria-label="例句">
      <h3>例句</h3>
      ${sentence ? `<p class="study-sentence" lang="en">${study.segments.map(termButton).join('')}</p>` : '<p class="muted">尚無例句。</p>'}
      <p class="muted">${escape(entry.translation)}</p>
    </section>
    ${sentence ? pronunciationControls(sentence, '整句發音', { sentence: true }) : ''}
    <div class="study-phrases"><span>片語</span>${termButton({ text: entry.word, entry })}
      ${study.phrases.filter(phrase => phrase.entry.id !== entry.id).map(termButton).join('')}</div>`;
  const exampleTerms = [...renderedTerms.entries()].slice(firstTerm);
  exampleDialog.addEventListener('close', () => {
    stopPronunciation();
    for (const [id, term] of exampleTerms) {
      if (renderedTerms.get(id) === term) renderedTerms.delete(id);
    }
  }, { once: true });
  dedupeDialogTerms(exampleDialog);
  openPopup(exampleDialog, origin);
}

function examplesView() {
  return `<section class="example-library" aria-labelledby="examples-title">
    <p class="eyebrow">EXAMPLES &amp; COLLOCATIONS</p><h1 id="examples-title">例句與常見搭配</h1>
    <p class="muted">依主題分類，點選搭配查看意思與例句。</p>
    ${examples ? `<label class="examples-search" for="example-search">搜尋例句或片語
      <input type="search" id="example-search" placeholder="例如 mount、牆上、會議" value="${escape(exampleQuery)}"></label>
      <p id="example-count" class="muted" role="status"></p>
      ${[...new Set(examples.map(entry=>entry.topic))].map(topic=>`<section class="example-topic" data-example-topic><h2>${escape(topic)}</h2><div class="example-grid">${examples.map((entry, index) => entry.topic !== topic ? '' :
        `<button type="button" class="panel example-card" data-example="${escape(termKey(Object.values(entry).join(' ')))}"
          data-action="example-sentence" data-example-index="${index}" aria-haspopup="dialog" aria-controls="example-dialog">
          <span class="eyebrow">${escape(entry.topic)}</span>
          <strong lang="en">${escape(entry.word)}</strong>
          <span class="example-meaning">${escape(entry.meaning)}</span>
        </button>`).join('')}</div></section>`).join('')}
      <p id="examples-empty" class="panel" hidden>找不到符合的例句，試試其他英文或中文關鍵字。</p>`
      : false ? '<p role="status">暫時無法載入例句。</p><button class="secondary" data-action="examples">重試載入</button>'
        : '<p role="status">正在載入例句…</p>'}
  </section>`;
}

function filterExamples() {
  const count = screen.querySelector('#example-count');
  if (!count) return;
  const query = termKey(exampleQuery);
  let visible = 0;
  for (const card of screen.querySelectorAll('[data-example]')) {
    card.hidden = !card.dataset.example.includes(query);
    if (!card.hidden) visible++;
  }
  for(const group of screen.querySelectorAll('[data-example-topic]')) group.hidden = !group.querySelector('[data-example]:not([hidden])');
  count.textContent = `顯示 ${visible} / ${examples.length} 筆`;
  screen.querySelector('#examples-empty').hidden = visible > 0;
}

function grammarOption(question, option) {
  const id = termKey(option);
  const original = grammarByPrompt.get(question.prompt);
  const entry = state.custom?.[question.wordId];
  if (entry && id === termKey(entry.word)) return entry;
  const gloss = original?.glossary?.[id] ?? question.glossary?.[id];
  const known = lookupTerm(option);
  const form = grammarForm(option);
  const meaning = gloss?.meaning ?? known?.meaning ?? '';
  const part = gloss?.part ?? form ?? known?.part ?? '詞性待確認';
  return {
    id, word: option, part, meaning,
    label: [meaning, part].filter(Boolean).join(' · '),
    synonyms: gloss?.synonyms ?? known?.synonyms ?? [],
  };
}

function loadOptionMeaning(question, option, target) {
  if (target?.isConnected) {
    target.textContent = grammarOption(question, option).label;
    target.hidden = !target.textContent;
  }
}

function vocabularyOptionWord(question, index) {
  if (question.optionWords) return question.optionWords[index];
  const meaning = question.options[index];
  const entries = [...vocabulary, ...privateEntries(), ...Object.values(state.lexicon ?? {})];
  const matches = new Set(entries.filter(entry => entry.meaning === meaning).map(entry => entry.word));
  return matches.size === 1 ? [...matches][0] : '';
}

function clozePassageMarkup(question){
 const quiz=state.active;
 return question.passage.split(/(\[[1-5]\])/).map(text=>{
  const match=/^\[([1-5])\]$/.exec(text);
  if(!match)return escape(text);
  const number=Number(match[1]),i=question.articleIndex*5+number-1,answered=quiz.answers[i];
  return `<mark class="cloze-blank ${number===question.blank?'is-current':''}">${answered?escape(quiz.questions[i].answer):'【'+number+'】'}</mark>`;
 }).join('').replace(/\n/g,'<br>');
}
function clozeFeedback(question){
 const finished=state.active?.mode!=='cloze'||state.active.answers.length>question.articleIndex*5+4;
 return `<section class="cloze-explanation"><h3>解析</h3><p>${escape(question.explanation)}</p><p class="translation">${escape(question.translation??'')}</p>${finished?`<details><summary>查看完整文章翻譯</summary><p>${escape(question.passageTranslation)}</p></details>`:'<p class="muted">完成本篇五題後可查看全文翻譯。</p>'}</section>`;
}
function clozeView(){
 const quiz=state.active,question=quiz.questions[quiz.index],answer=quiz.answers[quiz.index];
 return `<section class="quiz cloze-quiz" aria-labelledby="cloze-title"><div class="quiz-head"><p class="eyebrow">克漏字選題 · 文章 ${question.articleIndex+1} / ${quiz.questions.length/5}</p><p class="step">第 ${quiz.index+1} / ${quiz.questions.length} 題</p></div>
  <progress max="${quiz.questions.length}" value="${quiz.answers.length}" aria-label="作答進度"></progress>
  <article class="panel cloze-passage"><p class="eyebrow">${escape(question.genre)}</p><h1 id="cloze-title" lang="en">${escape(question.title)}</h1><div class="cloze-text" lang="en">${clozePassageMarkup(question)}</div></article>
  <div class="panel cloze-answer"><h2>空格 ${question.blank}：${question.blank===5?'選出最符合上下文的完整句子':'選出最適合的字詞或搭配'}</h2>
  <ol class="choices">${question.options.map((option,i)=>`<li><button class="choice ${answer&&option===question.answer?'correct':answer&&!answer.correct&&option===answer.option?'wrong':''}" data-action="answer" data-index="${i}" ${answer?'disabled':''}><span class="letter" aria-hidden="true">${labels[i]}</span><span class="choice-label" lang="en">${escape(option)}</span></button></li>`).join('')}</ol>
  ${answer?`<div id="answer-feedback" tabindex="-1"><p>${answer.correct?'答對了':'正確答案：'+escape(question.answer)}</p>${clozeFeedback(question)}</div>`:''}
  <div class="quiz-actions"><button class="secondary" data-action="previous" ${quiz.index?'':'disabled'}>上一題</button><button class="primary" data-action="next" ${answer?'':'disabled'}>${quiz.index===quiz.questions.length-1?'看結果':question.blank===5?'下一篇文章':'下一題'}</button></div></div></section>`;
}

function quizView(focus) {
  const quiz = state.active;
  if (quiz.mode === 'listening') return listeningView();
  if(quiz.mode==='cloze')return clozeView();
  const question = quiz.questions[quiz.index];
  const answer = quiz.answers[quiz.index];
  const stats = state.groups[question.group];
  const starred = !!state.words[question.wordId]?.star;
  return `<section class="quiz" aria-labelledby="question-title">
    <div class="quiz-head"><p class="eyebrow">${names[quiz.mode]}</p>
      <p class="step">第 ${quiz.index + 1} / ${QUIZ_SIZE} 題
      ${stats?.streak >= 2 ? `<span class="wrong-count" title="同詞或同字族連續答錯至少兩次">這組累計錯 ${stats.wrong} 次</span>` : ''}</p>
    </div>
    <progress max="${QUIZ_SIZE}" value="${quiz.answers.length}" aria-label="作答進度"></progress>
    <div class="panel">
      <div class="question"><div><p class="eyebrow">${question.personalLookup ? '選出對應的英文' : quiz.mode === 'grammar' ? '選出最適合填入空格的答案' : '選出這個單字的中文意思'}</p>
        <h1 id="question-title" lang="${question.personalLookup ? 'zh-Hant' : 'en'}">${escape(question.prompt)}</h1>${question.customMeaning ? `<p class="muted">${escape(question.customMeaning)}</p>` : ''}</div>
        <button class="star${focus === 'star' ? ' press-release' : ''}" data-action="star" aria-pressed="${starred}" aria-label="${starred ? '取消加星' : '加星'}"><span aria-hidden="true">${starred ? '★' : '☆'}</span><span class="star-copy">${starred ? '已加星' : '加星'}</span></button>
      </div>
      ${quiz.mode === 'grammar' && !question.personalLookup && !answer
        ? pronunciationControls(question.prompt.replace('___', 'blank'), '題幹發音', { sentence: true }) : ''}
      <ol class="choices">${question.options.map((option, index) => {
        const correct = answer && option === question.answer;
        const wrong = answer && !answer.correct && option === answer.option;
        const release = focus === 'feedback' && answer?.option === option;
        if (answer && quiz.mode === 'grammar') {
          const term = grammarOption(question, option);
          const active = !!state.words[term.id]?.star;
          return `<li class="choice choice-review ${correct ? 'correct' : wrong ? 'wrong' : ''}">
            <span class="letter" aria-hidden="true">${labels[index]}</span>
            <span class="choice-label"><span lang="en">${escape(option)}</span>
              <small data-option-meaning="${index}" ${term.label ? '' : 'hidden'}>${escape(term.label)}</small></span>
            ${correct ? '<span class="mark">正確答案</span>' : wrong ? '<span class="mark">你的答案</span>' : ''}
            <button class="option-star star" data-action="option-star" data-index="${index}" aria-pressed="${active}"
              aria-label="為 ${escape(option)} 加星或取消加星">${active ? '★' : '☆'}</button>
          </li>`;
        }
        const optionWord = wrong && quiz.mode === 'vocabulary'
          ? question.personalLookup ? question.optionMeanings?.[index] ?? lookupTerm(option)?.meaning ?? state.lexicon?.[termKey(option)]?.meaning ?? ''
            : vocabularyOptionWord(question, index) : '';
        return `<li><button class="choice ${correct ? 'correct' : wrong ? 'wrong' : ''}${release ? ' press-release' : ''}" data-action="answer" data-index="${index}" ${answer ? 'disabled' : ''}>
          <span class="letter" aria-hidden="true">${labels[index]}</span><span class="choice-label" ${quiz.mode === 'grammar' ? 'lang="en"' : ''}>${escape(option)}${optionWord ? ` <small class="option-word" lang="${question.personalLookup ? 'zh-Hant':'en'}">${escape(optionWord)}</small>` : ''}</span>
          ${correct ? '<span class="mark">正確答案</span>' : wrong ? '<span class="mark">你的答案</span>' : ''}
        </button></li>`;
      }).join('')}</ol>
      ${answer ? `<div class="feedback ${answer.correct ? '' : 'incorrect'}" id="answer-feedback" role="status" tabindex="-1">
        <strong>${answer.correct ? '答對了' : '答錯了'} · ${escape(question.answer)}</strong>
        ${definition(question)}
        ${quiz.mode === 'grammar' && !question.personalLookup ? studyView(question) : ''}
      </div>` : ''}
      <div class="quiz-actions">
        <button class="secondary" data-action="previous" ${quiz.index ? '' : 'disabled'}>← 上一題</button>
        <button class="primary" data-action="next" ${answer ? '' : 'disabled'}>${quiz.index === QUIZ_SIZE - 1 ? '看結果' : '下一題'} →</button>
      </div>
    </div>
  </section>`;
}

function listeningExplanation(question) {
  const item = listeningBank[question.id];
  const order = [0,1,2];
  return `<button class='secondary' data-action='replay' data-id='${escape(question.id)}'>重播本題語音</button>
    <h3>解析</h3><p>${termSegments(item.explanation)}</p>
    <h3>聽力逐字稿</h3>
    <p><strong lang="en">${termSegments(item.prompt)}</strong><br>${escape(item.translation)}</p>
    <ol class="listening-transcript" type="A">${order.map(index =>
      `<li><span lang="en">${termSegments(item.options[index])}</span><br>${escape(item.translations[index])}</li>`).join('')}</ol>
    <h3>易聽錯與重點字詞</h3><ul class="listening-terms">${item.terms.map(([word, part, meaning]) =>
      `<li>${termButton({ text: word, entry: { id: termKey(word), word, part, meaning } })} <span class="muted">${escape(part)} · ${escape(meaning)}</span></li>`).join('')}</ul>`;
}

function listeningView() {
  const quiz = state.active;
  const question = quiz.questions[quiz.index];
  const answer = quiz.answers[quiz.index];
  const total = quiz.questions.length;
  return `<section class="quiz" aria-labelledby="question-title">
    <div class="quiz-head"><p class="eyebrow">多益聽力 · PART 2</p><p class="step">第 ${quiz.index + 1} / ${total} 題</p></div>
    <progress max="${total}" value="${quiz.answers.length}" aria-label="作答進度"></progress>
    <div class="panel">
      <h1 id="question-title">選出最合適的回應</h1>
      <p class="muted">選出最合適的回應，可隨時作答。</p>
      ${answer ? '' : `<div class="listening-controls">
        <button class="secondary" data-action="play-listening" ${question.heard ? 'disabled' : ''}>${question.heard ? '已播放' : '▶ 播放語音'}</button>
        <progress id="listening-progress" max="1" value="${question.heard ? 1 : 0}" aria-label="語音播放進度"></progress>
        <span class="muted" id="listening-status" role="status"></span>
      </div>`}
      <ol class="choices listening-choices" style="--listening-columns: ${question.options.length}">${question.options.map((option, index) => {
        const correct = answer && option === question.answer;
        const wrong = answer && !answer.correct && option === answer.option;
        return `<li><button class="choice ${correct ? 'correct' : wrong ? 'wrong' : ''}" data-action="answer" data-index="${index}" ${answer ? 'disabled' : ''}>
          <span class="letter">${option}</span>${correct ? '<span class="mark">正確答案</span>' : wrong ? '<span class="mark">你的答案</span>' : ''}
        </button></li>`;
      }).join('')}</ol>
      ${answer ? `<div class="feedback ${answer.correct ? '' : 'incorrect'}" id="answer-feedback" tabindex="-1">
        <strong role="status">${answer.correct ? '答對了' : '答錯了'} · 正確答案 ${question.answer}</strong>
        ${listeningExplanation(question)}</div>` : ''}
      <div class="quiz-actions">
        <button class="secondary" data-action="previous" ${quiz.index ? '' : 'disabled'}>← 上一題</button>
        <button class="primary" data-action="next" ${answer ? '' : 'disabled'}>${quiz.index === total - 1 ? '看結果' : '下一題'} →</button>
      </div>
    </div></section>`;
}

let listeningAudio;
function stopListening() {
  if (listeningAudio) {
    listeningAudio = null;
    speechSynthesis.cancel();
  }
}

function playListening(button, replayId) {
  const question = state.active?.questions[state.active.index];
  const item = listeningBank[replayId ?? question?.id];
  if (!item || listeningAudio) return;
  const voice = window.speechSynthesis?.getVoices().find(v => v.localService && /^en[-_]/i.test(v.lang));
  const status = screen.querySelector('#listening-status');
  if (!voice) {
    if (status) status.textContent = '請安裝裝置英文語音，或直接作答後看逐字稿。';
    else button.textContent = '裝置無本機英文語音';
    return;
  }
  const lines = [item.prompt, ...item.options.map((text, index) => labels[index] + '. ' + text)];
  const progress = screen.querySelector('#listening-progress');
  const playback = {};
  listeningAudio = playback;
  button.disabled = true;
  const finish = failed => {
    if (playback !== listeningAudio) return;
    listeningAudio = null;
    button.disabled = !failed && !replayId;
    if (!replayId) {
      button.textContent = failed ? '重試播放' : '已播放';
      status.textContent = failed ? '裝置語音播放失敗。' : '請作答。';
      if (!failed) {
        question.heard = true;
        sync.save(state);
      }
    }
  };
  lines.forEach((text,index) => {
    const speech = new SpeechSynthesisUtterance(text);
    speech.voice = voice;
    speech.lang = voice.lang;
    speech.onend = () => {
      if (playback !== listeningAudio) return;
      if (progress) progress.value = (index + 1) / lines.length;
      if (index === lines.length - 1) finish(false);
    };
    speech.onerror = () => finish(true);
    speechSynthesis.speak(speech);
  });
}

function historyView() {
  const now = new Date(Date.now() + 28800000);
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (now.getUTCDay() + 6) % 7) - 28800000;
  const entries = Object.entries(profiles).map(([id,name]) => {
    const history = loadDeviceValue('practice:' + id)?.history ?? [];
    const scores = history.filter(entry => Date.parse(entry.at) >= start && Date.parse(entry.at) < start + 604800000)
      .map(entry => Math.round(100 * entry.correct / entry.total));
    return {name, scores};
  }).sort((a,b) => b.scores.length - a.scores.length);
  const rows = entries.map(({name,scores}) => {
    const rank = entries.findIndex(entry => entry.scores.length === scores.length) + 1;
    return `<li><span>${escape(name)} · ${scores.length ? rank : '—'}</span>
      <span>${scores.length ? Math.max(...scores) + ' / ' + Math.min(...scores) : '—'}</span><span>${scores.length} 回</span></li>`;
  }).join('');
  return `<section class="history"><h1>本機排名</h1><section class="panel ranking-panel"><h2>本週累積</h2>
    <p class="muted">台灣時間週一開始，計算此瀏覽器內的完成回數。</p>
    <div class="ranking-columns"><span>身分 · 名次</span><span>最高／最低分</span><span>回數</span></div>
    <ol class="ranking-list">${rows}</ol></section>
    <button class="secondary history-launch" data-action="history-dialog">歷史紀錄</button>
    <button class="secondary" data-action="usage">使用統計</button></section>`;
}

function historyDialogContent(){
  return Object.entries(names).map(([mode, title]) => {
      const entries = state.history.filter(entry => entry.mode === mode);
      return `<section class="star-group"><h2>${title}</h2><div class="panel">${entries.length ? `<table class="history-table">
        <thead><tr><th>完成時間</th><th>分數</th></tr></thead>
        <tbody>${entries.map(entry => `<tr><td>${formatter.format(new Date(entry.at))}</td>
          <td><strong>${Math.round(entry.correct * 100 / entry.total)}</strong> / 100</td></tr>`).join('')}</tbody>
      </table>` : '<p class="muted">還沒有完成的測驗。</p>'}</div></section>`;
    }).join('');
}

function resultView() {
  return `<section class="result"><div class="result-banner"><p class="eyebrow">測驗完成　·　${names[result.mode]}</p>
    <h1 class="score">${Math.round(result.correct * 100 / result.total)} <small>/ 100 分</small></h1>
    <p>答對 ${result.correct} / ${result.total} 題<span id="score-sync-status"></span>。</p>
    ${result.mode === 'listening' ? '<p class="example-credit">聽力使用裝置的英文語音。</p>' : ''}
  </div>
  <div class="result-buttons"><button class="primary" data-action="start" data-mode="${result.mode}">再練一回</button>
      <button class="secondary" data-action="history">查看排名</button></div>
  ${result.mistakes.length ? `<div class="section-title"><h2>錯題回顧（${result.mistakes.length}）</h2></div>
    ${result.mistakes.map(question => `<details><summary lang="en">${escape(question.prompt ?? listeningBank[question.id].prompt)}</summary>
      <div class="details-copy"><p>你的答案：${escape(question.selected)}<br><strong>正確答案：${escape(question.answer)}</strong></p>
      ${result.mode === 'listening' ? listeningExplanation(question) : result.mode==='cloze'?`<p lang="en">${escape(question.passage)}</p>`+clozeFeedback(question):definition(question,result.mode) + (result.mode==='grammar'?studyView(question):'')}</div></details>`).join('')}` : ''}</section>`;
}

function updateDockSelection() {
  const activeTab = ['quiz', 'result', 'practice'].includes(page) ? 'practice' : ['reading', 'examples'].includes(page) ? 'home' : page;
  dock.style.setProperty('--nav-slot', Math.max(0, ['home', 'practice', 'stars', 'history'].indexOf(activeTab)));
  dock.querySelectorAll('[data-nav]').forEach(button => {
    if (button.dataset.nav === activeTab) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
}

function render(focus, lateral = true) {
  for(const el of screen.querySelectorAll('.star-inline')) termDialogs.delete(el);
  stopPronunciation();
  stopListening();
  for (const audio of screen.querySelectorAll('.listening-replay audio')) audio.pause();
  const views = { profiles: profileView, home: homeView, history: historyView, stars: starsView,
    reading: readingView, examples: examplesView, practice: practiceView, quiz: quizView, result: resultView };
  for (const button of screen.querySelectorAll('button[data-term]')) renderedTerms.delete(Number(button.dataset.term));
  dock.hidden = page === 'profiles';
  profileTools.hidden = page === 'profiles';
  updateNotices();
  profileMenu.querySelector('[data-action="skip"]').disabled = !state.active;
  if (lastRenderedPage && page !== lastRenderedPage) {
    // 換頁時重設舊頁面的捲動慣性。
    const next = pageScroll.cloneNode(false);
    pageScroll.replaceWith(next);
    next.append(...pageScroll.childNodes);
    pageScroll = next;
  }
  screen.innerHTML = `<div class="storage-warning" id="sync-warning" role="status" hidden>儲存空間不足，請保留此頁並釋出空間。</div>
    ${toast ? `<p class="resume" role="status">${escape(toast)}</p>` : ''}${views[page](focus)}`;
  updateSyncNotice();
  if (page === 'quiz' && state.active.mode === 'grammar' && state.active.answers[state.active.index]) {
    const question = state.active.questions[state.active.index];
    for (const target of screen.querySelectorAll('[data-option-meaning]')) {
      const option = question.options[Number(target.dataset.optionMeaning)];
      if (!grammarOption(question, option).meaning) void loadOptionMeaning(question, option, target);
    }
  }
  if (page === 'examples') filterExamples();
  toast = '';
  updateDockSelection();
  lastRenderedPage = page;
  if (focus === 'feedback') {
    const feedback = document.querySelector('#answer-feedback');
    feedback?.focus({ preventScroll: true });
    if (feedback && matchMedia('(max-width: 620px)').matches &&
        feedback.getBoundingClientRect().top > innerHeight * .55) {
      feedback.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
  } else if (focus === 'star') {
    screen.querySelector('.star')?.focus({ preventScroll: true });
  } else if(focus==='cloze-question'){
    screen.querySelector('.cloze-answer')?.scrollIntoView({block:'start',behavior:'instant'});
  } else if (focus === 'page' || focus === 'resume') {
    pageScroll.scrollTo({ top: focus === 'resume' ? practiceScroll : 0, behavior: 'instant' });
    screen.focus({ preventScroll: true });
  }
}

function bindCustomSwipe() {
  const motions = new WeakMap();
  let gesture, openRow, suppressClick;

  function takeOver(row) {
    let motion = motions.get(row);
    if (!motion) {
      motion = customSwipeGlass(row);
      motions.set(row, motion);
    }
    cancelAnimationFrame(motion.frame);
    return motion;
  }

  function settle(row, open, focus = false) {
    if (!row.isConnected) {
      if (openRow === row) openRow = undefined;
      return;
    }
    const remove = row.querySelector('.custom-delete');
    const motion = takeOver(row);
    const from = motion.progress;
    const target = open ? 1 : 0;
    const start = performance.now();
    const duration = (open ? 380 : 320) * Math.sqrt(Math.abs(target - from));
    if (open) openRow = row;
    else if (openRow === row) openRow = undefined;
    row.toggleAttribute('data-revealed', open);
    remove.disabled = true;
    function tick(now) {
      if (reducedMotion.matches || !row.isConnected || now - start >= duration) {
        motion.clear();
        motions.delete(row);
        remove.disabled = !open;
        if (focus) (open ? remove : row.querySelector('.example-card')).focus({ preventScroll: true });
        return;
      }
      const t = Math.max(0, (now - start) / duration);
      // 脫開時輕微回彈，合併則從圓鈕接觸單字卡的位置一路收回。
      const u = t * t * (3 - 2 * t);
      const ease = open ? 1 + (u - 1) ** 2 * (1.96 * u - 1) : 1 - (1 - t) ** 2.4;
      motion.draw(from + (target - from) * ease);
      motion.frame = requestAnimationFrame(tick);
    }
    tick(start);
  }

  // 快速甩動也要經過細腰，再把剩餘行程交給放手動畫。
  function follow(now) {
    if (!gesture?.moving) return;
    const { motion, goal, last } = gesture;
    const step = Math.min(1, (now - last) / 34);
    const delta = goal - motion.progress;
    gesture.last = now;
    if (Math.abs(delta) < .004) {
      motion.draw(goal);
      motion.frame = 0;
    } else {
      motion.draw(motion.progress + delta * Math.max(0, step));
      motion.frame = requestAnimationFrame(follow);
    }
  }
  // Chrome 可能會把空隙的觸控吸附到鄰近按鈕，必須比對手指實際落點。
  function inside(control, event) {
    return control.contains(document.elementFromPoint(event.clientX, event.clientY));
  }
  document.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = undefined;
    const control = event.target.closest('[data-action="custom-entry"],.custom-delete');
    const row = control?.closest('.custom-row');
    if (openRow && row === openRow && !inside(control, event)) {
      suppressClick = row;
      settle(row, false);
      return;
    }
    if (openRow && openRow !== row) settle(openRow, false);
    if (!row) return;
    gesture = { row, control, id: event.pointerId, x: event.clientX, y: event.clientY,
      wasOpen: openRow === row, moving: false };
  }, true);
  screen.addEventListener('pointermove', event => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const { row, x, y, wasOpen } = gesture;
    const dx = event.clientX - x, dy = event.clientY - y;
    if (!gesture.moving) {
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) { gesture = undefined; return; }
      if (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(dy) || (!wasOpen && dx > 0)) return;
      row.setPointerCapture(event.pointerId);
      gesture.moving = true;
      gesture.motion = takeOver(row);
      gesture.from = gesture.motion.progress;
      gesture.motion.frame = 0;
      row.querySelector('.custom-delete').disabled = true;
    }
    if (!reducedMotion.matches) {
      const { motion, from } = gesture;
      gesture.goal = Math.max(0, Math.min(1, from - dx / motion.distance));
      if (!motion.frame) {
        gesture.last = performance.now() - 8;
        motion.frame = requestAnimationFrame(follow);
      }
    }
  });
  function finish(event, cancelled) {
    if (!gesture || gesture.id !== event.pointerId) return;
    const { row, control, moving, x, wasOpen } = gesture;
    gesture = undefined;
    if (moving) {
      if (!cancelled) suppressClick = row;
      settle(row, cancelled ? wasOpen : wasOpen ? event.clientX - x < 22 : x - event.clientX >= 24);
    } else if (wasOpen && !cancelled && control.matches('.custom-delete') && !inside(control, event)) {
      suppressClick = row;
      settle(row, false);
    }
  }
  document.addEventListener('pointerup', event => finish(event, false), true);
  document.addEventListener('pointercancel', event => finish(event, true), true);
  screen.addEventListener('lostpointercapture', event => {
    if (gesture?.row === event.target) finish(event, true);
  });
  screen.addEventListener('click', event => {
    const row = event.target.closest('.custom-row');
    if (!row) return;
    if (event.detail && suppressClick === row) {
      suppressClick = undefined;
      event.stopImmediatePropagation();
    } else if (row === openRow && event.target.closest('.example-card')) {
      settle(row, false);
      event.stopImmediatePropagation();
    } else if (row === openRow && event.target.closest('.custom-delete')) {
      // 刪除後會重建清單，不再保留原本的卡片。
      openRow = undefined;
    }
  }, true);
  screen.addEventListener('keydown', event => {
    if (event.key === 'Escape' && openRow) {
      event.preventDefault();
      settle(openRow, false, true);
      return;
    }
    const card = event.target.closest('[data-action="custom-entry"]');
    if (!card || event.key !== 'Delete' || event.repeat) return;
    event.preventDefault();
    const row = card.closest('.custom-row');
    if (openRow && openRow !== row) settle(openRow, false);
    settle(row, true, true);
  });
}

function bindChoicePress() {
  let press;
  function clearPress() {
    press?.button.removeAttribute('data-pressing');
    press = undefined;
  }
  function release(event) {
    if (press?.id === event.pointerId) clearPress();
  }
  screen.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    const button = event.target.closest('button.choice:enabled');
    if (!button) return;
    clearPress();
    press = { id: event.pointerId, button };
    button.setAttribute('data-pressing', '');
  });
  window.addEventListener('pointerup', release, true);
  window.addEventListener('pointercancel', release, true);
  window.addEventListener('blur', clearPress);
  screen.addEventListener('contextmenu', event => {
    if (press?.button.contains(event.target)) event.preventDefault();
  });
}

function bindEdgeBack() {
  let start;
  document.addEventListener('touchstart',event=>{
    if(!['reading','examples'].includes(page)||document.querySelector('dialog[open]')||event.touches.length!==1) return;
    const t=event.touches[0]; start=t.clientX<=32?{x:t.clientX,y:t.clientY,page}:null;
  },{passive:true});
  document.addEventListener('touchmove',event=>{
    if(!start||event.touches.length!==1)return;
    const t=event.touches[0];
    if(Math.abs(t.clientY-start.y)>45){start=null;return;}
    if(t.clientX-start.x>18&&event.cancelable)event.preventDefault();
  },{passive:false});
  document.addEventListener('touchend',event=>{
    const t=event.changedTouches[0]; const from=start;start=null;
    if(from&&page===from.page&&t.clientX-from.x>=85&&Math.abs(t.clientY-from.y)<45){page='home';render('page');}
  },{passive:true});
  document.addEventListener('touchcancel',()=>{start=null;},{passive:true});
}

let profileMenuMotion;
function setProfileMenu(open, restoreFocus = false) {
  const wasOpen = profileToggle.getAttribute('aria-expanded') === 'true';
  if (open === wasOpen) return;
  const current = profileMenuMotion ? getComputedStyle(profileMenu) : null;
  const interrupted = current && { transform: current.transform, opacity: current.opacity, borderRadius: current.borderRadius };
  profileMenuMotion?.cancel();
  profileMenuMotion = null;
  profileToggle.setAttribute('aria-expanded', open);
  if(open)profileToggle.setAttribute('data-popup-origin-hidden','');
  else profileToggle.removeAttribute('data-popup-origin-hidden');
  profileMenu.inert = !open;
  if (restoreFocus || (!open && profileMenu.contains(document.activeElement))) {
    profileToggle.focus({ preventScroll: true });
  }
  if (reducedMotion.matches) {
    profileMenu.hidden = !open;
    if(!open)profileToggle.removeAttribute('data-popup-origin-hidden');
    return;
  }
  profileMenu.hidden = false;
  const trigger = profileToggle.getBoundingClientRect();
  const motion = newYear
    ? animateNewYearPopup(profileMenu, profileToggle, trigger, open, interrupted)
    : animateCustomPopup(profileMenu, trigger, open, interrupted);
  profileMenuMotion = motion;
  void popupAnimationSettled(motion, newYear ? (open ? 490 : 405) : (open ? 400 : 310)).then(() => {
    if (profileMenuMotion !== motion) return;
    if(!open)profileToggle.removeAttribute('data-popup-origin-hidden');
    if (!open) profileMenu.hidden = true;
    profileMenu.removeAttribute('data-popup-returning');
    profileMenu.removeAttribute('data-popup-animating');
    if(!open)profileToggle.blur();
    profileMenuMotion = null;
    motion.cancel();
  }).catch(() => {});
}

async function handleAction(button, keyboard) {
  const action = button.dataset.action;
  const origin = popupOrigin(button);
  if (newYear && (action === 'add-custom' || action === 'remind')) origin.keyboard = keyboard;
  if (action !== 'profile-menu' && !profileMenu.hidden) {
    setProfileMenu(false, action === 'skip' || action === 'changelog');
  }
  if (page === 'quiz' && ['home', 'history', 'stars', 'custom'].includes(action)) practiceScroll = pageScroll.scrollTop;
  switch (action) {
    case 'theme':
      themeOverride = { theme: theme === 'dark' ? 'light' : 'dark', until: solarTheme().next };
      saveDeviceValue('theme-override', themeOverride);
      updateTheme();
      break;
    case 'add-profile':
      accountContent.innerHTML = '<form id="new-profile-form"><label for="nickname">暱稱</label><input id="nickname" required maxlength="16"><button class="primary">新增</button></form>';
      openPopup(accountDialog, origin);
      break;
    case 'usage':
      await showUsage(origin);
      break;
    case 'replay':
      playListening(button, button.dataset.id);
      break;
    case 'close-account':
      await closePopup(accountDialog);
      break;
    case 'term': {
      const term = renderedTerms.get(Number(button.dataset.term));
      if (term) showTerm(term, button);
      break;
    }
    case 'example-sentence': {
      const entry = examples?.[Number(button.dataset.exampleIndex)];
      if (entry) showExample(entry, origin);
      break;
    }
    case 'pronounce':
      speakPronunciation(button);
      break;
    case 'toggle-term': {
      const term = termDialogs.get(button.closest('dialog,.star-inline'));
      if (!term) return;
      const { id, word, part, meaning, synonyms = [] } = term;
      const stats = wordStats(state, id);
      stats.star = !stats.star;
      state.lexicon ??= {};
      state.lexicon[id] = { id, word, part, meaning, synonyms: synonyms.slice(0, 10) };
      updateStarMarkers(id, stats.star);
      sync.save(state);
      break;
    }
    case 'option-star': {
      const quiz = state.active;
      if (quiz?.mode !== 'grammar' || !quiz.answers[quiz.index]) return;
      const question = quiz.questions[quiz.index];
      const option = question.options[Number(button.dataset.index)];
      let term = grammarOption(question, option);
      if (!term.meaning && !term.label) {
        await loadOptionMeaning(question, option, screen.querySelector(`[data-option-meaning="${button.dataset.index}"]`));
        term = grammarOption(question, option);
      }
      const stats = wordStats(state, term.id);
      stats.star = !stats.star;
      state.lexicon ??= {};
      state.lexicon[term.id] = { id: term.id, word: term.word, part: term.meaning ? term.part : '待查',
        meaning: term.meaning || term.label || '文法選項', synonyms: (term.synonyms ?? []).slice(0, 10) };
      button.setAttribute('aria-pressed', stats.star);
      button.textContent = stats.star ? '★' : '☆';
      updateStarMarkers(term.id, stats.star);
      sync.save(state);
      break;
    }
    case 'photo':
      photoProfile = button.dataset.profile;
      photoInput.value = '';
      photoInput.click();
      break;
    case 'enter':
      await enterProfile(button.dataset.profile, undefined, origin);
      break;
    case 'profiles':
      if (sync?.failed) return;
      selectedProfile = null;
      sync = null;
      state = emptyState();
      page = 'profiles';
      render('page');
      break;
    case 'home':
    case 'history':
    case 'stars':
      if (!selectedProfile) return;
      if (page === action) {
        pageScroll.scrollTo({ top: 0, behavior: 'instant' });
        screen.focus({ preventScroll: true });
        return;
      }
      page = button.dataset.action;
      render('page', !button.hasAttribute('data-dock-swipe'));
      break;
    case 'examples':
      if (!selectedProfile) return;
      page = 'examples';
      loadExamples();
      render('page');
      break;
    case 'reading':
      if (!selectedProfile) return;
      page = 'reading';
      render('page');
      break;
    case 'profile-menu':
      setProfileMenu(profileToggle.getAttribute('aria-expanded') !== 'true');
      break;
    case 'reload-page':
      if (sync?.failed) return;
      try {
        sessionStorage.setItem('toeic-reload-profile', selectedProfile);
      } catch {
        toast = '瀏覽器目前無法保留重整後的身分，請稍後再試。';
        render();
        return;
      }
      location.reload();
      break;
    case 'custom-entry': {
      const entry = state.custom?.[button.dataset.id];
      if (entry) showTerm(studyDetails(entry), button);
      break;
    }
    case 'delete-custom': {
      const id = button.dataset.id;
      const entry = state.custom?.[id];
      if (!entry) return;
      for (const question of state.active?.questions ?? []) {
        if (question.wordId === id) question.personalEntry = entry;
      }
      delete state.custom[id];
      if (state.words[id]) state.words[id].star = false;
      delete state.lexicon?.[id];
      delete state.grammarStars?.[id];
      render();
      sync.save(state);
      break;
    }
    case 'add-custom':
      document.querySelector('#custom-status').textContent = '';
      openPopup(customDialog, origin);
      break;
    case 'custom-help': {
      const dialog = button.nextElementSibling;
      const viewport = pageScroll.getBoundingClientRect();
      const x = button.getBoundingClientRect().left;
      const width = Math.min(320, viewport.width - 32);
      const left = Math.min(x, viewport.right - width - 16);
      dialog.style.setProperty('--help-offset', (left - x) + 'px');
      dialog.style.setProperty('--help-width', width + 'px');
      button.setAttribute('aria-expanded', 'true');
      openPopup(dialog, origin);
      dialog.querySelector('h2').focus({ preventScroll: true });
      break;
    }
    case 'close-custom-help': {
      const dialog = button.closest('dialog');
      await closePopup(dialog);
      break;
    }
    case 'accept-custom':
    case 'keep-custom':
      if (customDraft) await saveCustom(action === 'accept-custom' ? customDraft.proposal : customDraft.original);
      break;
    case 'changelog':
      if (selectedRecord) saveDeviceValue(changelogKey + selectedRecord, versionLabel);
      updateNotices();
      showVersionGroup(versionGroup(versionLabel) ?? changelogGroups.firstElementChild?.dataset.group);
      openPopup(changelogDialog, origin);
      break;
    case 'changelog-group':
      showVersionGroup(button.dataset.group);
      break;
    case 'install':
      installPrompt?.prompt();
      installPrompt = null;
      break;
    case 'start': {
      if (state.active) return;
      try {
        state.active = button.dataset.mode === 'listening'
          ? makeListeningQuiz(state, listeningBank)
          : button.dataset.mode==='cloze'?makeClozeQuiz(state,quizVocabulary()):makeQuiz(button.dataset.mode, state, button.dataset.mode==='vocabulary'?quizVocabulary():vocabulary, grammar, groups);
      } catch (error) {
        if (error.code !== 'QUESTION_COOLDOWN') throw error;
        toast = `目前有 ${error.available} 題符合出題間隔，湊滿 ${error.required} 題後即可再開一回。`;
        render();
        return;
      }
      practiceScroll = 0;
      result = undefined;
      state.active.eventId = crypto.randomUUID();
      rememberQuizQuestions(state, state.active);
      page = 'quiz';
      render('page');
      sync.save(state);
      if(state.active.repeatFallback)openPopup(document.querySelector('#repeat-notice-dialog'),origin);
      break;
    }
    case 'history-dialog':
      document.querySelector('#history-modal-content').innerHTML=historyDialogContent();
      openPopup(document.querySelector('#history-modal'),origin);
      break;
    case 'close-study-modal':
      void closePopup(button.closest('dialog'));
      break;
    case 'practice':
    case 'resume': {
      if (!selectedProfile) return;
      const target = state.active ? 'quiz' : result ? 'result' : 'practice';
      if (page === target) return;
      page = target;
      render(page === 'quiz' ? 'resume' : 'page', !button.hasAttribute('data-dock-swipe'));
      break;
    }
    case 'star': {
      const question = state.active.questions[state.active.index];
      const stats = wordStats(state, question.wordId);
      stats.star = !stats.star;
      if (stats.star && question.personalEntry && !words.has(question.wordId)) {
        state.lexicon ??= {};
        state.lexicon[question.wordId] = question.personalEntry;
      }
      if (stats.star && state.active.mode === 'grammar') {
        state.grammarStars ??= {};
        state.grammarStars[question.wordId] = { prompt: question.prompt, options: [...question.options], answer: question.answer };
      }
      render('star');
      sync.save(state);
      break;
    }
    case 'answer': {
      if (!state.active || state.active.answers[state.active.index]) return;
      const question = state.active.questions[state.active.index];
      if (recordAnswer(state, question.options[Number(button.dataset.index)])) {
        render('feedback');
        sync.save(state);
      }
      break;
    }
    case 'play-listening':
      if (state.active?.mode === 'listening') void playListening(button);
      break;
    case 'previous': {
      if (!state.active?.index) return;
      const oldArticle=state.active.mode==='cloze'?Math.floor(state.active.index/5):-1;
      state.active.index--;
      render(oldArticle>=0&&oldArticle===Math.floor(state.active.index/5)?'cloze-question':'page');
      sync.save(state);
      break;
    }
    case 'next': {
      if (!state.active?.answers[state.active.index]) return;
      const oldArticle=state.active.mode==='cloze'?Math.floor(state.active.index/5):-1;
      if (state.active.index === quizSize(state.active.mode,state.active.questions.length) - 1) {
        const eventId = state.active.eventId;
        result = completeQuiz(state);
        if (result && document.body.dataset.usage === "true") recordUsage(selectedProfile, result.total, eventId);
        page = 'result';
      } else state.active.index++;
      render(page==='quiz'&&oldArticle>=0&&oldArticle===Math.floor(state.active.index/5)?'cloze-question':'page');
      sync.save(state);
      break;
    }
    case 'skip':
      if (!state.active) return;
      skipQuiz(state);
      practiceScroll = 0;
      result = undefined;
      if (page === 'quiz') page = 'practice';
      toast = '已跳過本次測驗。這次分數未列入紀錄。';
      render('page');
      sync.save(state);
      break;
  }
}

async function showUsage(origin) {
  const dialog = document.querySelector('#usage');
  const body = dialog.querySelector('p');
  body.textContent = '正在讀取統計…';
  openPopup(dialog, origin);
  try {
    const data = await (await fetch('./api/stats', {cache:'no-store'})).json();
    body.textContent = data.enabled ? `統計開始日 ${data.since}（台灣時間）\n本週活躍身分 ${data.weekly}\n本月活躍身分 ${data.monthly}\n累計完成練習 ${data.sessions} 回\n累計完成題目 ${data.questions} 題` : '此站未啟用統計。';
  } catch {
    body.textContent = '目前無法讀取統計。';
  }
}

try {
  updateTheme();
  installNewYear({openDialog:openPopup,closeDialog:closePopup});
  syncStatusBarColor();
  window.addEventListener('pageshow', updateTheme);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateTheme();
  });
  if (isAndroid) bindAndroidDockViewport(dock);
  grammar = parseGrammar(grammarText, vocabulary);
  groups = buildGroups(vocabulary);
  words = new Map(vocabulary.map(word => [word.id, word]));
  familyTerms = new Map(vocabulary.flatMap(word => word.family.map(([name, part, meaning]) =>
    [termKey(name), {id: termKey(name), word: name, part, meaning}])));
  grammarByPrompt = new Map(grammar.map(question => [question.prompt, question]));
  lexicon = new Map(words);
  supplements = new Map();
  const config = await fetch('./api/config').then(r => r.json()).catch(() => ({enabled:false}));
  document.body.dataset.usage = String(config.enabled);
  render();
  bindDockDrag(dock);
  bindChoicePress();
  bindEdgeBack();
  bindCustomSwipe();
  screen.addEventListener('play', event => {
    if (!event.target.matches?.('.listening-replay audio')) return;
    stopPronunciation();
    for (const audio of screen.querySelectorAll('.listening-replay audio')) {
      if (audio !== event.target) audio.pause();
    }
  }, true);
  screen.addEventListener('toggle', event => {
    if (event.target.matches?.('details:not([open])')) event.target.querySelector('.listening-replay audio')?.pause();
  }, true);
  try {
    const restore = sessionStorage.getItem('toeic-reload-profile');
    sessionStorage.removeItem('toeic-reload-profile');
    if (restore && profiles[restore]) await enterProfile(restore);
  } catch {
    // 部分瀏覽器在私密模式會停用工作階段儲存。
  }
  for (const dialog of [exampleDialog, changelogDialog]) dialog.addEventListener('click', dismissBackdrop);
  if (newYear) {
    for (const dialog of document.querySelectorAll('#ranking-help-dialog, #history-modal')) {
      dialog.addEventListener('click', dismissBackdrop);
    }
  }
  document.addEventListener('cancel', event => {
    if (!(event.target instanceof HTMLDialogElement)) return;
    event.preventDefault();
    void closePopup(event.target);
  }, true);
  screen.addEventListener('input', event => {
    if (event.target.id !== 'example-search') return;
    exampleQuery = event.target.value;
    filterExamples();
  });
  window.speechSynthesis?.getVoices();
  photoInput.addEventListener('change', () => {
    if (photoProfile && photoInput.files[0]) void saveProfilePhoto(photoProfile, photoInput.files[0]);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') screen.querySelector('#custom-help[open] [data-action="close-custom-help"]')?.click();
    if (event.key === 'Escape' && !profileMenu.hidden) {
      event.preventDefault();
      setProfileMenu(false, true);
    }
  });
  document.addEventListener('click', async event => {
    if (!profileMenu.hidden && !profileTools.contains(event.target)) setProfileMenu(false);
    const button = event.target.closest('button[data-action]');
    if (!button || button.disabled || busy) return;
    busy = true;
    screen.setAttribute('aria-busy', 'true');
    try {
      await handleAction(button, event.detail === 0);
    } catch (error) {
      console.error(error.name, error.message);
      toast = '暫時無法完成這個操作，請再試一次。';
      render();
    } finally {
      busy = false;
      screen.removeAttribute('aria-busy');
    }
  });
  document.addEventListener('submit', async event => {
    const form = event.target;
    if (form.method === 'dialog') {
      event.preventDefault();
      void closePopup(form.closest('dialog'));
      return;
    }
    if (!['new-profile-form', 'activation-form', 'custom-form'].includes(form.id)) return;
    event.preventDefault();
    if (busy) return;
    busy = true;
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      if (form.id === 'custom-form') await submitCustom(form);
      else {
        const name = form.querySelector('input').value.trim();
        if (!name) return;
        const id = crypto.randomUUID();
        if (!saveDeviceValue('profiles', {...profiles, [id]:name})) return;
        profiles[id] = name;
        await closePopup(accountDialog);
        render();
      }
    } finally {
      busy = false;
      button.disabled = false;
    }
  });
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    if (page === 'home') render();
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
} catch (error) {
  console.error(error);
  screen.innerHTML = '<p class="storage-warning" role="alert">單字資料載入失敗。請重新整理後再試一次。</p>';
}
