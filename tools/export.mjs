// One command, no build step: copies the game, ready to serve.
//   node tools/export.mjs                 -> dist/ (the standalone GitHub Pages site)
//   node tools/export.mjs <folder>/play   -> adds madih-light/ and any missing shared file to an existing /play/ folder
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = process.argv[2] && path.resolve(process.argv[2]);
const copy = (from, to) => fs.cpSync(path.join(ROOT, from), to, { recursive: true });

if (target) {
  for (const f of fs.readdirSync(path.join(ROOT, 'play/shared'))) {
    const to = path.join(target, 'shared', f), ours = path.join(ROOT, 'play/shared', f);
    if (!fs.existsSync(to)) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(ours, to); }
    else if (!fs.readFileSync(to).equals(fs.readFileSync(ours))) throw new Error(`${to} differs from this game's copy. Nothing was overwritten; compare the two first.`);
  }
  copy('play/madih-light', path.join(target, 'madih-light'));
  console.log(`added madih-light to ${target}`);
} else {
  const dist = path.join(ROOT, 'dist');
  fs.rmSync(dist, { recursive: true, force: true });
  for (const f of ['index.html', '.nojekyll', 'play']) copy(f, path.join(dist, f));
  console.log('wrote dist/');
}
