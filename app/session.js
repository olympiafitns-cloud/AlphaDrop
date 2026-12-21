// AlphaDrop session: timeline, audio engine and log helpers.
// Pure logic. No DOM here, so it can be tested in Node and in an OfflineAudioContext.

// App version (see docs/VERSIONS.md). Also used to tag the script files so a phone
// never runs an old script with new voice clips.
export const APP_VERSION = 'V7';
export const SESSION_SECONDS = 600;
export const CARRIER_HZ = 400;
export const BEAT_START_HZ = 14;
export const BEAT_END_HZ = 10;
export const GLIDE_END_S = SESSION_SECONDS / 3; // 200 s
export const TONE_LEVEL = 0.25; // per ear, before the user volume
export const FADE_IN_S = 5;
export const FADE_OUT_S = 10;
export const BREATH_IN_S = 4;
export const BREATH_OUT_S = 6;
// Ocean wave for breathing: louder and brighter on the in breath, darker on the out breath.
export const WAVE_LEVEL = 0.35;        // during the Breathe step
export const WAVE_FOCUS_LEVEL = 0.12;  // optional soft waves during Focus
export const WAVE_LOW_HZ = 300;        // filter at the bottom of the wave
export const WAVE_HIGH_HZ = 1600;      // filter at the crest of the wave
export const CHIME_HZ = 880;
export const CHIME_LEVEL = 0.08;
export const CHIME_TIMES = [330, 450];
export const CHIME_RING_S = 4; // bell rings out over 4 s
export const MAX_VOLUME = 1; // user slider top; tones never exceed TONE_LEVEL

export const PHASES = [
  { id: 'settle', start: 0, end: 70, title: 'Settle', text: 'Get comfortable. Close your eyes. Set your intention.' },
  { id: 'breathe', start: 70, end: 150, title: 'Breathe', text: 'Breathe in as the wave rises. Breathe out as it falls. Let each part of your body go loose.' },
  { id: 'countdown', start: 150, end: 210, title: 'Count down', text: 'With each number, go deeper.' },
  { id: 'focus', start: 210, end: 570, title: 'Focus', text: 'Mind awake, body asleep. Rest on the breath at your nose. If you wander, come back. That is one rep.' },
  { id: 'wake', start: 570, end: 600, title: 'Wake up', text: 'Coming back. Slowly open your eyes.' },
];

// Countdown: 10 at 158 s, then one number every 5 s, 1 at 203 s.
export const COUNTDOWN_TIMES = Array.from({ length: 10 }, (_, i) => 158 + 5 * i);
// Wake up: 1, 2, 3.
export const WAKE_TIMES = [572, 579, 586];

// Body release: one cue at the start of each out breath (breaths start at 70 s, every 10 s,
// out breath 4 s in), from 94 s to 144 s. Silva and Monroe Gateway style head to toe release.
export const BREATHE_START = 70;
export const OUT_BREATH = (k) => BREATHE_START + BREATH_IN_S + k * (BREATH_IN_S + BREATH_OUT_S);
export const IN_BREATH = (k) => BREATHE_START + k * (BREATH_IN_S + BREATH_OUT_S);
export const BODY_TIMES = [2, 3, 4, 5, 6, 7].map(OUT_BREATH); // 94 to 144 s
const BODY_LINES = [
  'As you breathe out, relax your forehead, and the little muscles around your eyes.',
  'Breathing out, let your jaw go loose. Let your tongue rest.',
  'Let your shoulders sink. Your arms grow heavy and warm.',
  'Relax your chest and your belly. Each breath out takes you a little deeper.',
  'Let your legs and feet go heavy, sinking down.',
  'Your whole body is calm and loose. You are doing beautifully.',
];
// "Deeper and deeper" after 8, 5 and 2, in the gap before the next number.
export const DEEPER_AFTER = [8, 5, 2];
export const DEEPER_TEXT = 'Deeper and deeper.';
const deeperTime = (n) => COUNTDOWN_TIMES[10 - n] + 2.5;

// Coach K's intention: set at the start, repeated at depth, and carried out at the wake up.
export const INTENTION = 'I am feeling calm and focused.';

// Spoken guide. Written for someone who has never meditated: Ava explains each step
// before it happens and stays with them the whole way (Dec 20 rewrite, Coach K's request).
export const SPEECH = [
  // Settle: welcome, what we are doing, eyes closed, intention, how the wave works.
  { t: 0, text: 'Welcome. Find a comfortable seat, sit tall, and let your hands rest in your lap.' },
  { t: 8, text: 'For the next ten minutes, I will guide you every step of the way. There is nothing to get right. Just listen, and follow along.' },
  { t: 19, text: 'In your headphones, you will hear a soft, steady tone. It gently helps your mind slow down into a calm, focused state called alpha.' },
  { t: 30, text: 'Now, gently close your eyes, and keep them closed until the end. Let your shoulders drop. Let your face soften.' },
  { t: 40, text: 'Before we begin, set your intention. Silently say to yourself: ' + INTENTION },
  { t: 50, text: 'Soon you will hear ocean waves. Breathe in slowly as the wave rises, and breathe out slowly as it falls. Let the wave keep the time for you.' },
  { t: 65, text: 'Here comes the first wave.' },
  // Breathe: two guided breaths, then a head to toe release on each out breath.
  { t: IN_BREATH(0), text: 'Breathe in through your nose.' },
  { t: OUT_BREATH(0), text: 'And slowly out.' },
  { t: IN_BREATH(1), text: 'In. Feel your belly rise.' },
  { t: OUT_BREATH(1), text: 'Out. Let it all go.' },
  { t: IN_BREATH(2), text: 'Keep breathing with the wave.' },
  ...BODY_TIMES.map((t, i) => ({ t, text: BODY_LINES[i] })),
  // Count down: Silva style, deeper with each number.
  { t: 150, text: 'Now I will count down from ten to one. With each number, you drift deeper.' },
  ...COUNTDOWN_TIMES.flatMap((t, i) => {
    const n = 10 - i;
    const line = [{ t, text: String(n) + '.' }];
    if (DEEPER_AFTER.includes(n)) line.push({ t: deeperTime(n), text: DEEPER_TEXT });
    return line;
  }),
  { t: 206, text: 'Now gently touch your thumb and first two fingers together. This is your calm cue.' },
  // Focus: Gateway line, calm place, intention again, then the breath with gentle reminders.
  { t: 213, text: 'Mind awake. Body asleep.' },
  { t: 217, text: 'You are resting deeper now. Well done.' },
  { t: 221, text: 'Picture a calm, peaceful place that is all your own. Maybe a beach, a forest, or a quiet room.' },
  { t: 231, text: 'See the colors. Hear the sounds. Feel how safe and peaceful it is. Rest there.' },
  { t: 242, text: 'From this calm place, say your intention again: ' + INTENTION },
  { t: 252, text: 'Now let the picture fade, and rest your attention on the breath at your nose. Feel the cool air coming in, and the warm air going out.' },
  { t: 266, text: 'Thoughts will come. That is normal. When you notice your mind has wandered, gently come back to the breath.' },
  { t: 278, text: 'Each return is one rep, like a rep in the gym. That is how focus grows.' },
  { t: 300, text: 'Just the breath. In, and out.' },
  { t: CHIME_TIMES[0] + 5, text: 'That soft bell is a reminder. If you drifted, smile, and come back to the breath.' },
  { t: 390, text: 'Mind awake. Body asleep. Resting on the breath.' },
  { t: CHIME_TIMES[1] + 5, text: 'Stay with the breath. Calm, and focused.' },
  { t: 510, text: 'Notice how still and quiet you feel. Remember this feeling. You can come back to it any time with your calm cue.' },
  { t: 550, text: 'In a moment, I will count from one to three. On three, you will open your eyes, feeling calm, focused and grounded.' },
  // Wake up: 1, 2, 3, gently.
  { t: WAKE_TIMES[0], text: 'Coming back now. One. Wiggle your fingers and toes.' },
  { t: WAKE_TIMES[1], text: 'Two. Take a deep breath in.' },
  { t: WAKE_TIMES[2], text: 'Three. Gently open your eyes, feeling calm, focused and grounded, better than before.' },
];

// Recorded voice guide (natural voice clips made with scripts/render_voice.mjs).
export const DUCK_LEVEL = 0.4; // music drops to 40% while the voice speaks
export const VOICE_GAP_S = 0.4; // minimum silence between two clips
export const VOICE_LEVEL = 0.7; // recorded voice level (leaves headroom at full volume)

// Start and end time of each clip. A clip starts at its line time, or just after
// the previous clip if that one is still talking. durations[i] = null skips a line.
export function planVoice(durations) {
  let prevEnd = -Infinity;
  return SPEECH.map((s, i) => {
    const d = durations[i];
    if (d == null) return null;
    const start = Math.max(s.t, prevEnd + VOICE_GAP_S);
    prevEnd = start + d;
    return { start, end: prevEnd };
  });
}

// Evens out a recorded clip so every voice and every line peaks at the same level.
export const CLIP_PEAK = 0.9;
export function normalizeClip(buffer, target = CLIP_PEAK) {
  let peak = 0;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const d = buffer.getChannelData(c);
    for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  }
  if (peak > 0) {
    const k = target / peak;
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const d = buffer.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] *= k;
    }
  }
  return buffer;
}

// Plays the clips on the audio clock and dips the music (duckParam) under each one.
// Clips that would start in the past (test mode) are skipped. Returns the sources.
export function scheduleVoice(ctx, destination, duckParam, t0, buffers) {
  const plan = planVoice(buffers.map((b) => (b ? b.duration : null)));
  const sources = [];
  const level = ctx.createGain();
  level.gain.value = VOICE_LEVEL;
  level.connect(destination);
  plan.forEach((p, i) => {
    if (!p) return;
    const start = t0 + p.start;
    const end = t0 + p.end;
    if (start < ctx.currentTime - 0.05) return;
    const src = ctx.createBufferSource();
    src.buffer = buffers[i];
    src.connect(level);
    src.start(start);
    sources.push(src);
    duckParam.setTargetAtTime(DUCK_LEVEL, Math.max(0, start - 0.25), 0.12);
    duckParam.setTargetAtTime(1, end + 0.3, 0.6);
  });
  return sources;
}

export function phaseAt(t) {
  const tt = Math.max(0, Math.min(t, SESSION_SECONDS - 1e-9));
  const p = PHASES.find((x) => tt >= x.start && tt < x.end);
  const out = { id: p.id, title: p.title, text: p.text, number: null, breath: null, done: t >= SESSION_SECONDS };
  if (p.id === 'breathe') {
    const c = (tt - p.start) % (BREATH_IN_S + BREATH_OUT_S);
    out.breath = c < BREATH_IN_S
      ? { dir: 'in', progress: c / BREATH_IN_S }
      : { dir: 'out', progress: (c - BREATH_IN_S) / BREATH_OUT_S };
  }
  if (p.id === 'countdown') {
    COUNTDOWN_TIMES.forEach((s, i) => { if (tt >= s) out.number = 10 - i; });
  }
  if (p.id === 'wake') {
    WAKE_TIMES.forEach((s, i) => { if (tt >= s) out.number = i + 1; });
  }
  return out;
}

// Beat frequency (Hz) at time t: glides 14 to 10 over the first third, then holds.
export function beatAt(t) {
  if (t >= GLIDE_END_S) return BEAT_END_HZ;
  const x = Math.max(0, t) / GLIDE_END_S;
  return BEAT_START_HZ + (BEAT_END_HZ - BEAT_START_HZ) * x;
}

// Ocean like noise: deep brown noise with a little hiss, normalized to peak 1.
function makeOceanNoise(ctx, seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  let peak = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    d[i] = last * 3.5 + white * 0.08;
    peak = Math.max(peak, Math.abs(d[i]));
  }
  for (let i = 0; i < len; i++) d[i] /= peak || 1;
  return buf;
}

// Schedules the whole session on the audio clock, starting at t0 (seconds on ctx.currentTime).
// Works with AudioContext and OfflineAudioContext.
export function scheduleSession(ctx, destination, t0, opts = {}) {
  const focusWaves = !!opts.focusWaves;
  // at(s): audio clock time for session second s. Never negative (test mode can start partway in).
  const at = (s) => Math.max(0, t0 + s);
  const end = at(SESSION_SECONDS);
  const sources = [];

  // Envelope: fade in, hold, fade out. Everything goes through it.
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at(0));
  env.gain.exponentialRampToValueAtTime(1, at(FADE_IN_S));
  env.gain.setValueAtTime(1, at(SESSION_SECONDS - FADE_OUT_S));
  env.gain.exponentialRampToValueAtTime(0.0001, end);
  env.connect(destination);

  // Binaural tones: left = carrier, right = carrier + beat.
  const tone = ctx.createGain();
  tone.gain.value = TONE_LEVEL;
  tone.connect(env);

  const left = ctx.createOscillator();
  left.type = 'sine';
  left.frequency.setValueAtTime(CARRIER_HZ, at(0));
  const panL = ctx.createStereoPanner();
  panL.pan.value = -1;
  left.connect(panL).connect(tone);

  const right = ctx.createOscillator();
  right.type = 'sine';
  right.frequency.setValueAtTime(CARRIER_HZ + BEAT_START_HZ, at(0));
  right.frequency.linearRampToValueAtTime(CARRIER_HZ + BEAT_END_HZ, at(GLIDE_END_S));
  const panR = ctx.createStereoPanner();
  panR.pan.value = 1;
  right.connect(panR).connect(tone);

  left.start(at(0)); left.stop(end);
  right.start(at(0)); right.stop(end);
  sources.push(left, right);

  // Ocean waves: two separate noise streams (left and right) for a wide sound.
  // Each 10 s wave rises for 4 s (breathe in) and falls for 6 s (breathe out).
  const breathPhase = PHASES.find((p) => p.id === 'breathe');
  const focusPhase = PHASES.find((p) => p.id === 'focus');
  const cycle = BREATH_IN_S + BREATH_OUT_S;
  const merger = ctx.createChannelMerger(2);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 0.7;
  lp.frequency.setValueAtTime(WAVE_LOW_HZ, at(0));
  const wave = ctx.createGain();
  wave.gain.setValueAtTime(0.0001, at(0));
  const waves = (from, to, level) => {
    for (let s = from; s + cycle <= to; s += cycle) {
      wave.gain.setValueAtTime(0.0001, at(s));
      wave.gain.exponentialRampToValueAtTime(level, at(s + BREATH_IN_S));
      wave.gain.exponentialRampToValueAtTime(0.0001, at(s + cycle));
      lp.frequency.setValueAtTime(WAVE_LOW_HZ, at(s));
      lp.frequency.exponentialRampToValueAtTime(WAVE_HIGH_HZ, at(s + BREATH_IN_S));
      lp.frequency.exponentialRampToValueAtTime(WAVE_LOW_HZ, at(s + cycle));
    }
  };
  waves(breathPhase.start, breathPhase.end, WAVE_LEVEL);
  if (focusWaves) waves(focusPhase.start, focusPhase.end, WAVE_FOCUS_LEVEL);
  const waveEnd = focusWaves ? focusPhase.end : breathPhase.end;
  for (const ch of [0, 1]) {
    const n = ctx.createBufferSource();
    n.buffer = makeOceanNoise(ctx, 7);
    n.loop = true;
    n.connect(merger, 0, ch);
    n.start(at(breathPhase.start));
    n.stop(at(waveEnd));
    sources.push(n);
  }
  merger.connect(lp).connect(wave).connect(env);

  // Chimes during focus: a soft bell in both ears.
  for (const c of CHIME_TIMES) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = CHIME_HZ;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at(c));
    g.gain.linearRampToValueAtTime(CHIME_LEVEL, at(c + 0.02));
    g.gain.exponentialRampToValueAtTime(0.0001, at(c + CHIME_RING_S));
    o.connect(g).connect(env);
    o.start(at(c));
    o.stop(at(c + CHIME_RING_S + 0.1));
    sources.push(o);
  }

  return {
    // Gentle early stop (End early button).
    stop(when = ctx.currentTime) {
      const v = Math.max(env.gain.value, 0.0001);
      env.gain.cancelScheduledValues(when);
      env.gain.setValueAtTime(v, when);
      env.gain.exponentialRampToValueAtTime(0.0001, when + 1.5);
      for (const s of sources) {
        try { s.stop(when + 1.6); } catch (e) { /* already stopped */ }
      }
    },
  };
}

// Headphone check: 400 Hz in one ear for 2 s.
export function playTestTone(ctx, destination, side) {
  const t = ctx.currentTime + 0.05;
  const o = ctx.createOscillator();
  o.frequency.value = CARRIER_HZ;
  const p = ctx.createStereoPanner();
  p.pan.value = side === 'left' ? -1 : 1;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(TONE_LEVEL, t + 0.15);
  g.gain.setValueAtTime(TONE_LEVEL, t + 1.8);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 2);
  o.connect(p).connect(g).connect(destination);
  o.start(t);
  o.stop(t + 2.05);
}

// Log helpers.
export function dayKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

// Days in a row with at least one complete session, ending today (or yesterday if today is not done yet).
export function streakDays(entries, now = new Date()) {
  const done = new Set(entries.filter((e) => e.complete).map((e) => dayKey(new Date(e.date))));
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!done.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (done.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function formatLog(entries) {
  return entries.map((e) => {
    const d = new Date(e.date);
    const when = `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
    const status = e.complete ? 'complete' : `ended early at ${Math.round(e.seconds / 60)} min`;
    return `${when} | ${status} | focus ${e.focus}/10 | drop in ${e.speed}${e.note ? ' | ' + e.note : ''}`;
  }).join('\n');
}
