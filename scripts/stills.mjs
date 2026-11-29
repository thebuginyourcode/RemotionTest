// Render preview stills of chosen frames: `npm run stills -- 0 120 300`
// Output: out/stills/fNNN.jpg (half size). Set BROWSER to use a specific Chrome.
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outDir = process.env.OUT ?? path.join(root, 'out/stills');
fs.mkdirSync(outDir, {recursive: true});
const frames = process.argv.slice(2).map(Number);
const browserExecutable = process.env.BROWSER ?? null;
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.ts'), rootDir: root});
const composition = await selectComposition({browserExecutable, serveUrl, id: 'Short'});
for (const frame of frames) {
  const output = path.join(outDir, `f${String(frame).padStart(3, '0')}.jpg`);
  await renderStill({browserExecutable, composition, serveUrl, frame, output, imageFormat: 'jpeg', jpegQuality: 75, scale: 0.5});
  console.log(output);
}
