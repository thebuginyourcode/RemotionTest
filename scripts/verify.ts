// Runs every on-screen code snippet in Python and checks the shown result.
import {execFileSync} from 'node:child_process';
import {script} from '../src/script.ts';

const cases: {code: string; result: string}[] = [
  {code: script.boss.introCode, result: script.boss.introResult},
  ...script.rounds.map((r) => ({code: r.code, result: r.result})),
  {code: script.hero.code, result: script.hero.result},
];

let failed = 0;
for (const c of cases) {
  const py = `${script.pythonPrelude}\nprint(repr(${c.code}))`;
  const out = execFileSync('python3', ['-I', '-c', py], {encoding: 'utf8'}).trim();
  const ok = `# ${out}` === c.result;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${c.code.padEnd(32)} -> ${out}   (on screen: ${c.result})`);
}
if (failed) {
  console.error(`\n${failed} snippet(s) do not match what the video shows.`);
  process.exit(1);
}
console.log('\nAll on-screen results match Python.');
