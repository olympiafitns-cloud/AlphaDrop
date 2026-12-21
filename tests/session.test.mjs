// Run: node --test tests/
import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import {
  APP_VERSION, SESSION_SECONDS, PHASES, COUNTDOWN_TIMES, WAKE_TIMES, SPEECH, CHIME_TIMES, BODY_TIMES, DEEPER_TEXT, OUT_BREATH, INTENTION,
  GLIDE_END_S, FADE_OUT_S, VOICE_GAP_S, phaseAt, beatAt, streakDays, formatLog, planVoice,
} from '../app/session.js';

test('phases cover 0 to 600 s with no gaps', () => {
  assert.equal(PHASES[0].start, 0);
  assert.equal(PHASES.at(-1).end, SESSION_SECONDS);
  for (let i = 1; i < PHASES.length; i++) assert.equal(PHASES[i].start, PHASES[i - 1].end);
  assert.deepEqual(PHASES.map((p) => p.end - p.start), [70, 80, 60, 360, 30]);
});

test('phaseAt returns the right phase at every boundary', () => {
  const cases = [[0, 'settle'], [69.99, 'settle'], [70, 'breathe'], [149.99, 'breathe'], [150, 'countdown'],
    [209.99, 'countdown'], [210, 'focus'], [569.99, 'focus'], [570, 'wake'], [599.99, 'wake']];
  for (const [t, id] of cases) assert.equal(phaseAt(t).id, id, `t=${t}`);
  assert.equal(phaseAt(600).done, true);
  assert.equal(phaseAt(599).done, false);
});

test('breath is in for 4 s and out for 6 s, 8 full cycles', () => {
  let cycles = 0;
  let prev = null;
  for (let t = 70; t < 150; t += 0.1) {
    const b = phaseAt(t).breath;
    if (b.dir === 'in' && prev !== 'in') cycles++;
    prev = b.dir;
  }
  assert.equal(cycles, 8);
  assert.equal(phaseAt(73.9).breath.dir, 'in');
  assert.equal(phaseAt(74.1).breath.dir, 'out');
  assert.equal(phaseAt(79.9).breath.dir, 'out');
  assert.equal(phaseAt(80.1).breath.dir, 'in');
});

test('countdown goes 10 to 1 inside the countdown phase', () => {
  assert.equal(COUNTDOWN_TIMES.length, 10);
  assert.ok(COUNTDOWN_TIMES[0] > 150 && COUNTDOWN_TIMES.at(-1) < 210);
  assert.equal(phaseAt(155).number, null);
  const seen = [];
  for (let t = 150; t < 210; t += 0.5) {
    const n = phaseAt(t).number;
    if (n !== null && n !== seen.at(-1)) seen.push(n);
  }
  assert.deepEqual(seen, [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
});

test('wake up counts 1, 2, 3', () => {
  const seen = [];
  for (let t = 570; t < 600; t += 0.5) {
    const n = phaseAt(t).number;
    if (n !== null && n !== seen.at(-1)) seen.push(n);
  }
  assert.deepEqual(seen, [1, 2, 3]);
  assert.ok(WAKE_TIMES.every((t) => t >= 570 && t < 600));
});

test('beat glides 14 to 10 Hz over the first 200 s then holds', () => {
  assert.equal(GLIDE_END_S, 200);
  assert.equal(beatAt(0), 14);
  assert.equal(beatAt(100), 12);
  assert.equal(beatAt(200), 10);
  assert.equal(beatAt(500), 10);
});

test('speech lines are in time order and inside the session', () => {
  for (let i = 1; i < SPEECH.length; i++) assert.ok(SPEECH[i].t > SPEECH[i - 1].t, `line ${i}`);
  assert.ok(SPEECH.at(-1).t < SESSION_SECONDS - 5);
  // Spoken countdown matches the on screen numbers.
  const nums = SPEECH.filter((s) => /^\d+\.$/.test(s.text));
  assert.deepEqual(nums.map((s) => s.t), COUNTDOWN_TIMES);
  assert.deepEqual(nums.map((s) => s.text), ['10.', '9.', '8.', '7.', '6.', '5.', '4.', '3.', '2.', '1.']);
});

test('chimes fall in the focus phase, fade out starts in wake up', () => {
  assert.ok(CHIME_TIMES.every((t) => phaseAt(t).id === 'focus'));
  assert.equal(phaseAt(SESSION_SECONDS - FADE_OUT_S).id, 'wake');
});

test('streak counts days in a row with a complete session', () => {
  const now = new Date(2026, 11, 25, 20, 0);
  const at = (d, h = 7, complete = true) => ({ date: new Date(2026, 11, d, h).toISOString(), complete });
  assert.equal(streakDays([], now), 0);
  assert.equal(streakDays([at(23), at(24), at(25)], now), 3);
  // Today not done yet: streak from yesterday still counts.
  assert.equal(streakDays([at(23), at(24)], now), 2);
  // Gap breaks it.
  assert.equal(streakDays([at(21), at(23), at(24)], now), 2);
  // Ended early does not count.
  assert.equal(streakDays([at(24), at(25, 7, false)], now), 1);
  // Two sessions on one day count once.
  assert.equal(streakDays([at(25, 7), at(25, 19)], now), 1);
  // Month boundary.
  const jan1 = new Date(2027, 0, 1, 9);
  assert.equal(streakDays([at(30), at(31), { date: new Date(2027, 0, 1, 7).toISOString(), complete: true }], jan1), 3);
});

test('export text has one line per session', () => {
  const t = formatLog([
    { date: new Date(2026, 11, 22, 7).toISOString(), complete: true, seconds: 600, focus: 7, speed: 'Medium', note: 'calm' },
    { date: new Date(2026, 11, 23, 7).toISOString(), complete: false, seconds: 240, focus: 4, speed: 'Slow', note: '' },
  ]);
  const lines = t.split('\n');
  assert.equal(lines.length, 2);
  assert.match(lines[0], /complete \| focus 7\/10 \| drop in Medium \| calm/);
  assert.match(lines[1], /ended early at 4 min/);
});

test('recorded voice clips never overlap and never start early', () => {
  // Long clips force the planner to push later lines back.
  const durations = SPEECH.map((x) => (x.text.length > 40 ? 9 : 1.2));
  const plan = planVoice(durations);
  plan.forEach((p, i) => {
    assert.ok(p.start >= SPEECH[i].t, `line ${i} starts early`);
    if (i) assert.ok(p.start >= plan[i - 1].end + VOICE_GAP_S - 1e-9, `line ${i} overlaps`);
  });
  // Countdown numbers stay on their beat when clips are short.
  const real = planVoice(SPEECH.map((x) => (/^\d+\.$/.test(x.text) ? 0.8 : x.text === DEEPER_TEXT ? 1.6 : 4)));
  const nums = SPEECH.map((x, i) => (/^\d+\.$/.test(x.text) ? real[i].start : null)).filter((x) => x !== null);
  assert.deepEqual(nums, COUNTDOWN_TIMES);
  assert.ok(real.at(-1).end < SESSION_SECONDS, 'last line ends inside the session');
  // A missing clip is skipped.
  assert.equal(planVoice(SPEECH.map((_, i) => (i === 3 ? null : 1)))[3], null);
});

test('eyes closed cue, body release, deeper cues and mind awake line are in place', () => {
  assert.ok(SPEECH.some((s) => phaseAt(s.t).id === 'settle' && /close your eyes/.test(s.text)));
  // Body release: 6 cues, each at the start of an out breath, all inside Breathe.
  assert.equal(BODY_TIMES.length, 6);
  BODY_TIMES.forEach((t) => {
    assert.equal(phaseAt(t).id, 'breathe');
    assert.ok(SPEECH.some((s) => s.t === t), `line at ${t}`);
    assert.equal((t - 70) % 10, 4, `${t} is an out breath`);
  });
  assert.equal(OUT_BREATH(0), 74);
  // Deeper cues sit between numbers: after 8, 5 and 2, and before the next number.
  const deeper = SPEECH.filter((s) => s.text === DEEPER_TEXT).map((s) => s.t);
  assert.deepEqual(deeper, [170.5, 185.5, 200.5]);
  deeper.forEach((t) => assert.ok(COUNTDOWN_TIMES.some((c) => t > c && t < c + 5)));
  // Gateway line opens Focus, then the calm place, then the breath.
  const mind = SPEECH.find((s) => /Mind awake/.test(s.text));
  assert.equal(phaseAt(mind.t).id, 'focus');
  const order = ['Mind awake', 'calm, peaceful place', 'one rep'].map((w) => SPEECH.findIndex((s) => s.text.includes(w)));
  assert.ok(order[0] < order[1] && order[1] < order[2]);
});

test('intention is set in Settle, repeated at depth, and carried into the wake up', () => {
  assert.equal(INTENTION, 'I am feeling calm and focused.');
  const lines = SPEECH.filter((s) => s.text.includes(INTENTION));
  assert.deepEqual(lines.map((s) => phaseAt(s.t).id), ['settle', 'focus']);
  // Repeat comes after the calm place and before the breath focus.
  const at = (w) => SPEECH.findIndex((s) => s.text.includes(w));
  assert.ok(at('calm, peaceful place') < at('say your intention again') && at('say your intention again') < at('one rep'));
  assert.equal(SPEECH.at(-1).text, 'Three. Gently open your eyes, feeling calm, focused and grounded, better than before.');
});

test('beginner guide: welcome, explains alpha and the wave, then checks in all the way through', () => {
  const settle = SPEECH.filter((s) => phaseAt(s.t).id === 'settle').map((s) => s.text).join(' ');
  assert.match(SPEECH[0].text, /^Welcome/);
  for (const w of ['guide you every step', 'alpha', 'close your eyes', 'set your intention', 'wave rises', 'as it falls']) {
    assert.ok(settle.toLowerCase().includes(w.toLowerCase()), `settle explains: ${w}`);
  }
  // The first guided breaths land on the wave: in at 70 and 80, out at 74 and 84.
  for (const [t, w] of [[70, 'Breathe in'], [74, 'out'], [80, 'In'], [84, 'Out']]) {
    assert.ok(SPEECH.some((s) => s.t === t && s.text.includes(w)), `${w} at ${t}`);
    assert.equal(phaseAt(t + 0.1).breath.dir, /in/i.test(w.split(' ').at(-1)) ? 'in' : 'out');
  }
  // In Focus, the voice checks in at least every 65 s, so a beginner is never left alone too long.
  const focus = SPEECH.filter((s) => phaseAt(s.t).id === 'focus').map((s) => s.t);
  const gaps = focus.slice(1).map((t, i) => t - focus[i]);
  assert.ok(Math.max(...gaps, 570 - focus.at(-1)) <= 65, `longest quiet stretch ${Math.max(...gaps)} s`);
  // A heads up before the wake up count.
  assert.ok(SPEECH.some((s) => phaseAt(s.t).id === 'focus' && s.text.includes('count from one to three')));
});

test('app version tags the scripts and matches the version list', () => {
  const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  assert.match(APP_VERSION, /^V\d+$/);
  assert.ok(read('app/index.html').includes(`app.js?v=${APP_VERSION}`), 'index.html loads app.js with the version');
  assert.ok(read('app/app.js').includes(`./session.js?v=${APP_VERSION}`), 'app.js loads session.js with the version');
  assert.ok(read('docs/VERSIONS.md').includes(`Live now: **${APP_VERSION}**`), 'docs/VERSIONS.md says this version is live');
});
