// Generate all voice clips with Kokoro: `npm run voice` (`-- --list` lists voices).
// Writes public/voice/<id>.wav and src/voice.json (durations the timeline reads).
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {script} from '../src/script.ts';
import {voiceLines} from '../src/voiceLines.ts';

const root = path.resolve(import.meta.dirname, '..');
const py = path.join(root, 'tts/.venv/bin/python');
if (!fs.existsSync(py) || !fs.existsSync(path.join(root, 'tts/models/voices-v1.0.bin'))) {
  console.log('Setting up Kokoro (one time)...');
  execFileSync(path.join(root, 'tts/setup.sh'), {stdio: 'inherit'});
}
const run = (req: object) =>
  execFileSync(py, ['-I', path.join(root, 'tts/generate.py')], {
    input: JSON.stringify(req),
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'inherit'],
    maxBuffer: 1 << 24,
  });

if (process.argv.includes('--list')) {
  console.log(JSON.parse(run({list: true})).join('  '));
  process.exit(0);
}

const outDir = path.join(root, 'public/voice');
fs.rmSync(outDir, {recursive: true, force: true});
const lines = voiceLines();
console.log(`Synthesizing ${lines.length} lines with Kokoro...`);
const res: Record<string, {seconds: number}> = JSON.parse(run({speed: script.tts.speed, outDir, lines}));
const manifest = Object.fromEntries(
  lines.map((l) => [l.id, {file: `voice/${l.id}.wav`, seconds: res[l.id].seconds, frames: Math.ceil(res[l.id].seconds * script.fps), say: l.say, voice: l.voice}]),
);
fs.writeFileSync(path.join(root, 'src/voice.json'), JSON.stringify(manifest, null, 2) + '\n');
const total = Object.values(manifest).reduce((a, m) => a + m.seconds, 0);
console.log(`Wrote src/voice.json (${total.toFixed(1)}s of speech).`);
