// Records every guide line with a Mac voice into app/voice/ (one .m4a per line) plus manifest.json.
// Usage: node scripts/render_voice.mjs "Ava (Premium)" [words per minute, default 140]
// List voices: say -v '?'
// Runs only on this Mac (uses the built in `say` and `afconvert` tools). Nothing is sent online.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync, readdirSync, mkdtempSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { SPEECH } from '../app/session.js';

const voice = process.argv[2];
const rate = Number(process.argv[3] || 140);
if (!voice) {
  console.error('Usage: node scripts/render_voice.mjs "Voice Name" [rate]');
  process.exit(1);
}
const installed = execFileSync('say', ['-v', '?'], { encoding: 'utf8' });
if (!installed.split('\n').some((l) => l.startsWith(voice + ' ') || l.startsWith(voice + '\t'))) {
  console.error(`Voice "${voice}" is not installed. Installed English voices:\n` +
    installed.split('\n').filter((l) => /\ben_/.test(l)).map((l) => '  ' + l.split(/\s{2,}/)[0]).join('\n'));
  process.exit(1);
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'app', 'voice');
mkdirSync(outDir, { recursive: true });
for (const f of readdirSync(outDir)) if (/\.(m4a|json)$/.test(f)) rmSync(join(outDir, f));
const tmp = mkdtempSync(join(tmpdir(), 'alphadrop-voice-'));

const lines = SPEECH.map((s, i) => {
  const file = `${String(i).padStart(2, '0')}.m4a`;
  const aiff = join(tmp, `${i}.aiff`);
  execFileSync('say', ['-v', voice, '-r', String(rate), '-o', aiff, '--', s.text]);
  execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac@44100', '-b', '96000', aiff, join(outDir, file)]);
  process.stdout.write(`${file}  ${s.text}\n`);
  return { t: s.t, text: s.text, file };
});
rmSync(tmp, { recursive: true, force: true });
writeFileSync(join(outDir, 'manifest.json'), JSON.stringify({ voice, rate, made: new Date().toISOString(), lines }, null, 2) + '\n');
console.log(`\nDone: ${lines.length} clips in app/voice/ with "${voice}" at ${rate} wpm.`);
