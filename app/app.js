import {
  APP_VERSION, SESSION_SECONDS, SPEECH, DUCK_LEVEL, VOICE_LEVEL, phaseAt, scheduleSession, scheduleVoice, normalizeClip,
  playTestTone, streakDays, formatLog,
} from './session.js?v=V7';

const $ = (id) => document.getElementById(id);
const LOG_KEY = 'alphadrop.log.v1';
const SAFETY_KEY = 'alphadrop.safety.v1';
const VOICE_KEY = 'alphadrop.voice.v1';
const VOL_KEY = 'alphadrop.volume.v1';
const VOICE_NAME_KEY = 'alphadrop.voicename.v1';
const FOCUS_WAVES_KEY = 'alphadrop.focuswaves.v1';
const RECORDED = '__recorded__'; // voice picker value for the natural recorded voice

// Robotic or novelty voices we never offer.
const SKIP_VOICES = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Eddy|Flo|Fred|Good News|Grandma|Grandpa|Jester|Junior|Kathy|Nicky|Organ|Ralph|Reed|Rocko|Sandy|Shelley|Superstar|Trinoids|Whisper|Wobble|Zarvox)\b/i;
const GOOD_VOICES = /Ava|Zoe|Evan|Nathan|Allison|Susan|Tom|Samantha|Serena|Daniel|Moira|Karen|Tessa|Google US English|Google UK English/i;

// For testing only: ?skip=150 starts the session 150 seconds in.
// Works only on this Mac (localhost) and always shows a TEST MODE banner.
const IS_LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const SKIP = IS_LOCAL
  ? Math.max(0, Math.min(SESSION_SECONDS - 5, Number(new URLSearchParams(location.search).get('skip')) || 0))
  : 0;
if (SKIP) {
  const b = document.createElement('div');
  b.id = 'testBanner';
  b.textContent = `TEST MODE: session starts at ${Math.floor(SKIP / 60)}:${String(SKIP % 60).padStart(2, '0')}. Remove ?skip from the address for a real session.`;
  b.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9;background:#f2c46d;color:#1a1200;font:600 14px/1.3 sans-serif;padding:10px 14px;text-align:center';
  document.body.appendChild(b);
}

let ctx = null;
let volume = null;
let duck = null; // lowers the music while the voice speaks
let manifest = null; // app/voice/manifest.json when recorded clips exist
let manifestState = 'loading'; // loading | ok | mismatch | error
let clips = null; // decoded AudioBuffers, one per SPEECH line
let clipsLoading = null;
let run = null; // { handle, t0, timer, spoken:Set, wakeLock }
let pending = null; // { complete, seconds }
let answer = { focus: null, speed: null };

const show = (id) => {
  document.querySelectorAll('section').forEach((s) => s.classList.toggle('on', s.id === id));
  window.scrollTo(0, 0);
};

const loadLog = () => { try { return JSON.parse(localStorage.getItem(LOG_KEY)) || []; } catch { return []; } };
const saveLog = (entries) => localStorage.setItem(LOG_KEY, JSON.stringify(entries));

function renderHome() {
  const entries = loadLog();
  $('streak').textContent = streakDays(entries);
  $('total').textContent = entries.filter((e) => e.complete).length;
  const list = $('log');
  list.innerHTML = '';
  if (!entries.length) {
    list.innerHTML = '<p class="muted">No sessions yet. Your first one starts the streak.</p>';
  }
  [...entries].reverse().forEach((e) => {
    const d = new Date(e.date);
    const div = document.createElement('div');
    div.className = 'entry';
    const status = e.complete ? '' : ' · ended early';
    div.innerHTML = `<b>${d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}</b>${status}<br>Focus ${e.focus}/10 · Drop in: ${e.speed}`;
    if (e.note) {
      const n = document.createElement('div');
      n.textContent = e.note;
      div.appendChild(n);
    }
    list.appendChild(div);
  });
  $('voiceOn').checked = localStorage.getItem(VOICE_KEY) !== 'off';
  $('focusWaves').checked = localStorage.getItem(FOCUS_WAVES_KEY) !== 'off';
  fillVoicePicker();
  show('home');
}

function ensureAudio() {
  if (!ctx) {
    // iPhone: play through silent mode when supported (Safari 17+).
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* ignore */ }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    volume = ctx.createGain();
    volume.gain.value = Number($('vol').value);
    volume.connect(ctx.destination);
    duck = ctx.createGain();
    duck.connect(volume);
    loadClips();
  }
  if (ctx.state !== 'running') ctx.resume();
  return ctx;
}

function setVolume(v) {
  localStorage.setItem(VOL_KEY, String(v));
  $('volWarn').textContent = v > 0.8 ? 'That is loud. Lower is better for a calm session.' : '';
  if (volume) volume.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
}

function englishVoices() {
  if (!('speechSynthesis' in window)) return [];
  const score = (v) => (/premium/i.test(v.name) ? 30 : 0) + (/enhanced/i.test(v.name) ? 20 : 0)
    + (GOOD_VOICES.test(v.name) ? 10 : 0) + (v.lang === 'en-US' ? 2 : 0);
  return speechSynthesis.getVoices()
    .filter((v) => v.lang.startsWith('en') && !SKIP_VOICES.test(v.name))
    .sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
}

// Natural recorded voice: use it only if every line matches the current script.
async function loadManifest() {
  try {
    const m = await (await fetch('voice/manifest.json', { cache: 'no-cache' })).json();
    const ok = m.lines.length === SPEECH.length && m.lines.every((l, i) => l.text === SPEECH[i].text);
    manifest = ok ? m : null;
    manifestState = ok ? 'ok' : 'mismatch';
  } catch { manifest = null; manifestState = 'error'; }
  fillVoicePicker();
  if (manifest && ctx) loadClips();
  setVoiceStatus();
}

// One clip, with up to 3 tries. Tagged with the recording date so a phone never plays an
// old cached clip under a new script (Dec 20 bug: old wake up clips played at 3:50).
async function fetchClip(l) {
  const url = `voice/${l.file}?v=${encodeURIComponent(manifest.made)}`;
  for (let tries = 0; tries < 3; tries++) {
    try {
      const r = await fetch(url, { cache: tries ? 'reload' : 'no-cache' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = await r.arrayBuffer();
      return await new Promise((res, rej) => ctx.decodeAudioData(data, (b) => res(normalizeClip(b)), rej));
    } catch { await new Promise((res) => setTimeout(res, 600 * (tries + 1))); }
  }
  return null;
}

// Loads every clip. A clip that fails is skipped on its own (V6 dropped the whole voice
// if one clip failed). If none load, the next call tries again.
function loadClips() {
  if (!manifest || !ctx) return Promise.resolve(null);
  if (clipsLoading) return clipsLoading;
  clipsLoading = Promise.all(manifest.lines.map(fetchClip)).then((b) => {
    if (b.some(Boolean)) clips = b;
    else { clips = null; clipsLoading = null; }
    setVoiceStatus();
    return clips;
  });
  setVoiceStatus();
  return clipsLoading;
}

// Tells the user before they begin whether Ava is ready, so a silent session never surprises them.
function setVoiceStatus() {
  const el = $('voiceStatus');
  if (!el) return;
  if (localStorage.getItem(VOICE_KEY) === 'off') { el.textContent = 'Voice guide is off. Turn it on at the home screen to hear Ava.'; return; }
  if (manifestState === 'mismatch') { el.textContent = 'AlphaDrop is updating. Close the app fully, open it again, then begin.'; return; }
  if (manifestState === 'error') { el.textContent = 'Could not reach the voice guide. Check your internet, then close and reopen the app.'; return; }
  if (manifestState === 'loading') { el.textContent = 'Voice guide: loading Ava...'; return; }
  if (!usingRecorded()) { el.textContent = `Voice guide: ${chosenVoice()?.name || 'phone voice'}. For the best voice, pick "Natural: Ava" at the home screen.`; return; }
  if (clips) {
    const n = clips.filter(Boolean).length;
    el.textContent = n === clips.length ? 'Voice guide: Ava is ready \u2713' : `Voice guide: Ava is ready (${n} of ${clips.length} lines loaded).`;
  } else el.textContent = clipsLoading ? 'Voice guide: loading Ava...' : 'Could not load Ava. Check your internet, then tap Begin to try again.';
}

const usingRecorded = () => !!manifest && (localStorage.getItem(VOICE_NAME_KEY) || RECORDED) === RECORDED;

function chosenVoice() {
  const list = englishVoices();
  return list.find((v) => v.name === localStorage.getItem(VOICE_NAME_KEY)) || list[0] || null;
}

function fillVoicePicker() {
  const sel = $('voicePick');
  const list = englishVoices();
  const current = usingRecorded() ? RECORDED : chosenVoice()?.name;
  sel.innerHTML = '';
  const add = (value, label) => {
    const o = document.createElement('option');
    o.value = value;
    o.textContent = label;
    if (value === current) o.selected = true;
    sel.appendChild(o);
  };
  if (manifest) add(RECORDED, `Natural: ${manifest.voice.replace(/\s*\(.*\)/, '')} (best)`);
  for (const v of list) {
    add(v.name, v.name.replace(/\s*\(English \((United States|United Kingdom)\)\)/, '') + (v.lang === 'en-US' ? '' : ` (${v.lang})`));
  }
  sel.disabled = !sel.options.length;
  const hasGood = !!manifest || list.some((v) => /premium|enhanced/i.test(v.name));
  $('voiceTip').style.display = hasGood ? 'none' : '';
}

function duckTo(level) {
  if (!duck) return;
  duck.gain.setTargetAtTime(level, ctx.currentTime, level < 1 ? 0.15 : 0.6);
}

function speak(text, force = false) {
  if (!('speechSynthesis' in window)) return;
  if (!force && localStorage.getItem(VOICE_KEY) === 'off') return;
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.8;
  u.pitch = 0.95;
  const v = chosenVoice();
  if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = 'en-US'; }
  u.onstart = () => duckTo(DUCK_LEVEL);
  const release = () => setTimeout(() => { if (!speechSynthesis.speaking) duckTo(1); }, 200);
  u.onend = release;
  u.onerror = release;
  speechSynthesis.speak(u);
}

async function startSession() {
  ensureAudio();
  const voiceOn = localStorage.getItem(VOICE_KEY) !== 'off';
  // Live phone voice: unlock speech inside the tap, or iPhone blocks it later.
  if (voiceOn && 'speechSynthesis' in window && !usingRecorded()) speechSynthesis.speak(new SpeechSynthesisUtterance(' '));
  const btn = $('beginBtn');
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Getting Ava ready...';
  if (voiceOn && manifestState !== 'ok') await loadManifest();
  const recorded = voiceOn && usingRecorded() && (clips || await loadClips());
  btn.disabled = false;
  btn.textContent = label;
  if (ctx.state !== 'running') await ctx.resume();
  // Start the clock only after the voice is ready, so the first line is never skipped.
  const t0 = ctx.currentTime + 0.1 - SKIP;
  duck.gain.cancelScheduledValues(0);
  duck.gain.setValueAtTime(1, ctx.currentTime);
  const handle = scheduleSession(ctx, duck, t0, { focusWaves: localStorage.getItem(FOCUS_WAVES_KEY) !== 'off' });
  let voiceSources = [];
  if (recorded) voiceSources = scheduleVoice(ctx, volume, duck.gain, t0, clips);
  let wakeLock = null;
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { /* not supported */ }
  run = { handle, t0, spoken: new Set(), wakeLock, timer: null, recorded: !!recorded, voiceSources };
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  show('session');
  tick();
  run.timer = setInterval(tick, 100);
}

function tick() {
  if (!run) return;
  const t = ctx.currentTime - run.t0;
  // Spoken guide: say each line once, skip lines that are more than 3 s late.
  SPEECH.forEach((s, i) => {
    if (!run.recorded && !run.spoken.has(i) && t >= s.t) {
      run.spoken.add(i);
      if (t - s.t < 3) speak(s.text);
    }
  });
  const p = phaseAt(t);
  $('phaseTitle').textContent = p.title;
  $('phaseText').textContent = p.text;
  $('orbNum').textContent = p.number ?? '';
  let scale = 0.6;
  if (p.breath) scale = p.breath.dir === 'in' ? 0.6 + 0.4 * p.breath.progress : 1 - 0.4 * p.breath.progress;
  if (p.id === 'countdown' || p.id === 'wake') scale = 0.8;
  $('orb').style.transform = `scale(${scale.toFixed(3)})`;
  const left = Math.max(0, SESSION_SECONDS - t);
  $('bar').style.width = `${Math.min(100, (t / SESSION_SECONDS) * 100)}%`;
  $('timeLeft').textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} left`;
  if (p.done) finish(true, SESSION_SECONDS);
}

function finish(complete, seconds) {
  if (!run) return;
  clearInterval(run.timer);
  if (!complete) {
    run.handle.stop(ctx.currentTime);
    for (const v of run.voiceSources) { try { v.stop(); } catch { /* done */ } }
    duck.gain.cancelScheduledValues(0);
    duck.gain.setTargetAtTime(1, ctx.currentTime, 0.3);
  }
  try { run.wakeLock?.release(); } catch { /* ignore */ }
  if (!complete && 'speechSynthesis' in window) speechSynthesis.cancel();
  run = null;
  pending = { complete, seconds: Math.round(seconds) };
  answer = { focus: null, speed: null };
  $('askTitle').textContent = complete ? 'Session done. Nice work.' : 'Session ended early';
  $('note').value = '';
  document.querySelectorAll('#focusBtns button, #speedBtns button').forEach((b) => b.classList.remove('sel'));
  $('saveBtn').disabled = true;
  show('ask');
}

// Wire up.
const fb = $('focusBtns');
for (let i = 1; i <= 10; i++) {
  const b = document.createElement('button');
  b.textContent = i;
  b.dataset.v = i;
  fb.appendChild(b);
}
fb.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  answer.focus = Number(b.dataset.v);
  fb.querySelectorAll('button').forEach((x) => x.classList.toggle('sel', x === b));
  $('saveBtn').disabled = !(answer.focus && answer.speed);
});
$('speedBtns').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  answer.speed = b.dataset.v;
  $('speedBtns').querySelectorAll('button').forEach((x) => x.classList.toggle('sel', x === b));
  $('saveBtn').disabled = !(answer.focus && answer.speed);
});
$('saveBtn').addEventListener('click', () => {
  if (!pending) return;
  const entries = loadLog();
  entries.push({ date: new Date().toISOString(), complete: pending.complete, seconds: pending.seconds,
    focus: answer.focus, speed: answer.speed, note: $('note').value.trim() });
  saveLog(entries);
  pending = null;
  renderHome();
});

$('safetyOk').addEventListener('click', () => { localStorage.setItem(SAFETY_KEY, 'yes'); renderHome(); });
$('startBtn').addEventListener('click', () => { ensureAudio(); loadClips(); setVoiceStatus(); show('check'); });
$('backBtn').addEventListener('click', renderHome);
$('testL').addEventListener('click', () => playTestTone(ensureAudio(), volume, 'left'));
$('testR').addEventListener('click', () => playTestTone(ensureAudio(), volume, 'right'));
$('beginBtn').addEventListener('click', startSession);
$('endBtn').addEventListener('click', () => { if (run) finish(false, ctx.currentTime - run.t0); });
$('vol').addEventListener('input', (e) => setVolume(Number(e.target.value)));
$('voiceOn').addEventListener('change', (e) => { localStorage.setItem(VOICE_KEY, e.target.checked ? 'on' : 'off'); setVoiceStatus(); });
$('exportBtn').addEventListener('click', async () => {
  const text = formatLog(loadLog()) || 'No sessions yet.';
  try { await navigator.clipboard.writeText(text); $('exportMsg').textContent = 'Log copied. Paste it anywhere.'; }
  catch { $('exportMsg').textContent = 'Could not copy. Here it is:\n' + text; }
});
if ('speechSynthesis' in window) {
  speechSynthesis.getVoices(); // warm up voice list
  speechSynthesis.addEventListener?.('voiceschanged', fillVoicePicker);
}
$('voicePick').addEventListener('change', (e) => { localStorage.setItem(VOICE_NAME_KEY, e.target.value); setVoiceStatus(); });
$('appVersion').textContent = `AlphaDrop ${APP_VERSION}`;
loadManifest();
$('previewVoice').addEventListener('click', async () => {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (usingRecorded()) {
    ensureAudio();
    const b = await loadClips();
    if (b) {
      // The countdown intro, then 10, 9, 8.
      const previewLevel = ctx.createGain();
      previewLevel.gain.value = VOICE_LEVEL;
      previewLevel.connect(volume);
      const first = SPEECH.findIndex((x) => x.t === 150);
      let t = ctx.currentTime + 0.1;
      for (const i of [first, first + 1, first + 2, first + 3]) {
        const src = ctx.createBufferSource();
        src.buffer = b[i];
        src.connect(previewLevel);
        src.start(t);
        t += b[i].duration + (i === first ? 1.2 : 1.6);
      }
      return;
    }
  }
  speak('Now count down with me. With each number, you go deeper. Ten. Nine. Eight.', true);
});
$('focusWaves').addEventListener('change', (e) => localStorage.setItem(FOCUS_WAVES_KEY, e.target.checked ? 'on' : 'off'));

const savedVol = Number(localStorage.getItem(VOL_KEY));
if (savedVol) { $('vol').value = savedVol; }
setVolume(Number($('vol').value));

if (localStorage.getItem(SAFETY_KEY) === 'yes') renderHome(); else show('safety');
