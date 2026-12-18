// The exported copy must load, start song 1 and take a turn; and the old address must still lead to the game.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { open, PHONE, record, inputs, playSong } from './browser.mjs';
execFileSync(process.execPath, ['tools/export.mjs']); // always test a fresh export
const b = await open({ port: 3141, dir: 'dist' });
const page = await b.newPage(PHONE);
await page.goto(new URL('/', b.base).href); await page.waitForURL('**/play/madih-light/'); await page.waitForFunction(() => window.__line?.stage.path);
await record(page); const i = await inputs(page);
await page.click('#play'); await page.click('.song >> nth=0'); await playSong(page, () => i.tap);
await page.waitForFunction(() => window.__line.app.run.stats.perfect >= 2, null, { timeout: 60000, polling: 100 });
assert.deepEqual(b.errors, []); await b.close();
console.log('ok   dist/: the root address opens the game and song 1 plays');
const to = fs.mkdtempSync(path.join(os.tmpdir(), 'ml-')), run = () => execFileSync(process.execPath, ['tools/export.mjs', path.join(to, 'play')], { stdio: 'pipe' });
run(); assert.ok(fs.existsSync(path.join(to, 'play/madih-light/index.html')) && fs.existsSync(path.join(to, 'play/shared/storage.js')));
fs.writeFileSync(path.join(to, 'play/shared/storage.js'), '// different'); assert.throws(run); assert.equal(fs.readFileSync(path.join(to, 'play/shared/storage.js'), 'utf8'), '// different');
fs.rmSync(to, { recursive: true });
console.log('ok   /play/ export: adds the game, and never overwrites a shared file that differs');
process.exit(0);
