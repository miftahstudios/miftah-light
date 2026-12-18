// Audits 4, 6, 7 and 8 in a real browser: camera, save, practice, pause, layout and pictures.
import assert from 'node:assert/strict';
import { open, PHONE, DESKTOP, SHOTS, unlocked, record, inputs, playSong, results } from './browser.mjs';
import { SONGS } from '../play/madih-light/data/songs.js';

const b = await open({ port: 3131 });
const KEY = 'madih-light-line-save-v1', OLD = 'madih-light-save-v1';
const oldSave = JSON.stringify({ playerName: 'Tester', completedLevels: ['song-04'], tutorialDone: true, best: { 'song-04:normal': 12345 }, leaderboard: {}, settings: { volume: 0.4, offsetMs: 20, difficulty: 'hard' } });
let bad = 0;
const check = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { bad += 1; console.log('FAIL', name, '\n    ', String(e.message).split('\n').slice(0, 4).join(' ')); } };
const shot = (page, name) => page.screenshot({ path: `${SHOTS}/${name}.png` });
const startSong = async (page, n) => { await page.click('#play'); await page.click(`.song >> nth=${n - 1}`); };
const playing = (page) => page.waitForFunction(() => window.__line.app.screen === 'play', null, { timeout: 60000, polling: 100 });

// 4 + 6: a full bot run of the fastest song, then save, reload and look again
async function fastest(kind, view) {
  const page = await b.newPage(view, { ...unlocked(SONGS, 6), [OLD]: oldSave });
  await record(page);
  const i = await inputs(page);
  await startSong(page, 7);
  await playSong(page, () => (kind === 'phone' ? i.tap : i.space));
  const r = await results(page);
  await page.waitForTimeout(300);
  await shot(page, `results-${kind}`);
  const cam = r.log.camera.filter((c) => !c.end).map((c) => c.n);
  console.log(`   ${kind}: song-19 ${r.result}, ${(r.accuracy * 100).toFixed(1)}%, ${r.stumbles} stumbles; ${cam.length} camera samples, tiles ahead on screen: least ${Math.min(...cam)}, most ${Math.max(...cam)}`);
  check(`camera, ${kind}: at least 6 tiles ahead in every sample`, () => assert.ok(cam.length > 150 && Math.min(...cam) >= 6));
  await page.click('#results [data-go=songs]');
  await page.click('#songs [data-go=title]'); await page.click('#title [data-go=settings]');
  await page.click('#mute');
  const before = await page.evaluate((k) => localStorage.getItem(k), KEY);
  await page.reload(); await page.waitForFunction(() => window.__line?.stage.path);
  const after = await page.evaluate(([k, o]) => ({ now: localStorage.getItem(k), old: localStorage.getItem(o), best: window.__line.save.best('song-19'), muted: window.__line.player.muted }), [KEY, OLD]);
  await page.click('#play');
  const row7 = await page.innerText('.song >> nth=6'), row8 = await page.isEnabled('.song >> nth=7'), row9 = await page.isEnabled('.song >> nth=8');
  console.log(`   ${kind}: after reload best ${after.best.score} grade ${after.best.grade}, muted ${after.muted}, row 7 "${row7.replace(/\s+/g, ' ')}", song 8 open ${row8}, song 9 open ${row9}`);
  check(`save, ${kind}: best score, grade, unlock and mute survive a reload`, () => { assert.equal(after.now, before); assert.equal(after.best.score, r.score); assert.equal(after.best.grade, r.grade); assert.equal(after.muted, true); assert.ok(row8 && !row9); });
  check(`save, ${kind}: the old game's save is untouched`, () => assert.equal(after.old, oldSave));
  await page.context().close();
}

// 4: the camera at every quarter tile of every song
async function sweep(kind, view) {
  const page = await b.newPage(view);
  await startSong(page, 1); await playing(page);
  const out = await page.evaluate(async () => {
    const { app, stage, SONGS: list } = window.__line;
    const bar = document.querySelector('#light').getBoundingClientRect().bottom;
    app.running = false; app.screen = 'loading';
    const { PATHS } = await import(new URL('data/paths.js', location.href)), { buildPath } = await import(new URL('src/path.js', location.href));
    const keep = stage.path; let least = 99, where = '', samples = 0;
    for (const s of list) {
      const p = stage.path = buildPath(PATHS[s.id]);
      for (let at = 0; at < p.count - 1; at += 0.25) {
        stage.aimAt(at); samples += 1;
        const from = Math.floor(at) + 1; let n = 0;
        while (from + n < p.count && n < 40) { const q = stage.project(p.tiles[from + n].x, p.tiles[from + n].z); if (q.x < 0 || q.x > innerWidth || q.y < bar || q.y > innerHeight) break; n += 1; }
        if (from + n < p.count && n < least) { least = n; where = `${s.id} tile ${at}`; }
      }
    }
    stage.path = keep; return { least, where, samples };
  });
  console.log(`   ${kind}: ${out.samples} camera positions over all 40 songs, least ${out.least} tiles ahead (${out.where})`);
  check(`camera sweep, ${kind}: at least 6 tiles ahead everywhere`, () => assert.ok(out.least >= 6));
  await page.context().close();
}

// 7: practice, with no taps at all
async function practice() {
  const page = await b.newPage({ ...PHONE, deviceScaleFactor: 1 });
  await record(page);
  await page.click('#title-practice');
  const r = await results(page);
  await shot(page, 'practice-results-phone');
  const store = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
  await page.click('#results [data-go=songs]');
  const two = await page.isEnabled('.song >> nth=1');
  console.log(`   practice: ${r.result}, ${r.missed} missed, ${r.stumbles} stumbles, Light ${r.light}; saved best ${JSON.stringify(store?.best ?? {})}, finished ${JSON.stringify(store?.completed ?? [])}; song 2 open ${two}`);
  check('practice: full song, no Light lost, nothing saved, song 2 locked', () => { assert.equal(r.result, 'complete'); assert.equal(r.light, 100); assert.equal(r.missed, 91); assert.ok(!store || (!Object.keys(store.best).length && !store.completed.length)); assert.equal(two, false); });
  await page.context().close();
}

// 8, pause and layout
async function pictures(kind, view) {
  const page = await b.newPage(view);
  await page.waitForTimeout(700);
  await shot(page, `title-${kind}`);
  const quiet = await page.evaluate(() => window.__line.player.ctx === null);
  check(`${kind}: no sound before the first press`, () => assert.ok(quiet));
  await page.click('#title [data-go=howto]'); await shot(page, `howto-${kind}`); await page.click('#howto [data-go=title]');
  await page.click('#title [data-go=settings]'); await shot(page, `settings-${kind}`); await page.click('#settings [data-go=title]');
  await page.click('#play'); await shot(page, `songs-${kind}`);
  const first = await page.isVisible('#notice'); await page.click('#songs [data-go=title]'); await page.click('#play'); const second = await page.isVisible('#notice');
  check(`${kind}: the fresh-start note shows once`, () => { assert.equal(first, true); assert.equal(second, false); });

  // pause with Escape, and by leaving the tab
  await page.click('.song >> nth=0'); await playing(page);
  await page.waitForTimeout(900);
  for (const how of ['Escape', 'leaving the tab']) {
    if (how === 'Escape') await page.keyboard.press('Escape');
    else await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; });
    await page.waitForFunction(() => window.__line.player.ctx.state === 'suspended');
    if (how === 'Escape') await shot(page, `paused-${kind}`);
    const a = await page.evaluate(() => window.__line.player.time()); await page.waitForTimeout(1200);
    const c = await page.evaluate(() => window.__line.player.time());
    await page.click('#resume'); await page.waitForFunction(() => window.__line.player.ctx.state === 'running');
    const d = await page.evaluate(() => window.__line.player.time());
    check(`${kind}: ${how} pauses, and play resumes at the same point (${a.toFixed(3)} s > ${c.toFixed(3)} s > ${d.toFixed(3)} s)`, () => { assert.equal(a, c); assert.ok(d - a >= 0 && d - a < 0.25); });
  }
  await page.waitForFunction(() => window.__line.app.run.mode === 'down', null, { timeout: 30000 });
  await shot(page, `stumble-${kind}`);
  await results(page); await shot(page, `faded-${kind}`);
  const faded = await page.innerText('#results');
  check(`${kind}: at 0 Light the run ends with "The light faded" and Retry`, () => assert.ok(/The light faded/.test(faded) && /Retry/.test(faded)));
  await page.context().close();

  for (const n of [1, 2, 3, 4, 5, 6, 7]) {
    const p = await b.newPage(view, unlocked(SONGS, 10)), i = await inputs(p);
    await startSong(p, n); await playSong(p, () => (kind === 'phone' ? i.tap : i.click));
    await p.waitForFunction(() => window.__line.app.run.progress > 0.045 || window.__line.app.run.k >= 7, null, { timeout: 60000, polling: 100 });
    await shot(p, `world-${n}-${kind}`);
    await p.context().close();
  }
}

// pausing and resuming over and over never leaves the game and the music out of step
async function pausing() {
  const page = await b.newPage(DESKTOP);
  await page.click('#title [data-go=howto]'); await page.click('#howto [data-practice]'); await playing(page);
  let wrong = 0;
  for (let n = 0; n < 25; n += 1) {
    await page.waitForTimeout(120 + (n % 5) * 60);
    await page.keyboard.press('Escape');
    const held = await page.waitForFunction(() => window.__line.app.paused && window.__line.player.ctx.state === 'suspended', null, { timeout: 3000 }).then(() => true, () => false);
    if (n % 2) await page.waitForTimeout(600); // long enough to look like a dead sound clock
    const from = await page.evaluate(() => window.__line.player.time());
    await page.keyboard.press('Escape');
    const going = await page.waitForFunction((t) => !window.__line.app.paused && window.__line.player.time() > t + 0.1, from, { timeout: 3000 }).then(() => true, () => false);
    if (!held || !going) { wrong += 1; console.log('   pause', n, 'held', held, 'going', going); }
  }
  // a slow phone: the sound takes a full second to wake up
  await page.evaluate(() => { const c = window.__line.player.ctx, wake = c.resume.bind(c); c.resume = () => new Promise((r) => { setTimeout(() => r(wake()), 1000); }); });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__line.player.ctx.state === 'suspended');
  const at = await page.evaluate(() => window.__line.player.time());
  await page.keyboard.press('Escape');
  const woke = await page.waitForFunction((t) => !window.__line.app.paused && window.__line.player.time() > t + 0.1, at, { timeout: 5000 }).then(() => true, () => false);
  check('a resume that takes a second to wake the sound does not pause the game again', () => assert.ok(woke));
  check('25 pauses and resumes in a row: the music always matches the game', () => assert.equal(wrong, 0));
  await page.context().close();
}

// every screen must fit its window; only the song list and How to Play may scroll
async function layout() {
  for (const [w, h] of [[360, 640], [390, 844], [844, 390], [900, 520], [1280, 800]]) {
    const page = await b.newPage({ viewport: { width: w, height: h } });
    const over = await page.evaluate(() => [...document.querySelectorAll('.panel')].flatMap((p) => {
      p.hidden = false; const d = document.createElement('div');
      if (p.id === 'results') { d.innerHTML = '<div><dt>Perfect</dt><dd>1</dd></div>'.repeat(7); document.querySelector('#result-stats').replaceChildren(...d.childNodes); for (const id of ['result-title', 'result-song', 'result-grade', 'result-score', 'result-note']) document.querySelector(`#${id}`).textContent = 'S'; document.querySelector('#unlocked').hidden = false; }
      const size = `${p.id} ${p.scrollWidth}x${p.scrollHeight} in ${p.clientWidth}x${p.clientHeight}`;
      const bad = p.scrollWidth > p.clientWidth || (p.scrollHeight > p.clientHeight + 1 && !['songs', 'howto'].includes(p.id)); p.hidden = true; return bad ? [size] : [];
    }));
    check(`layout ${w}x${h}${over.length ? `: ${over}` : ''}`, () => assert.equal(over.length, 0));
    await page.context().close();
  }
}

const jobs = { fastest: () => Promise.all([fastest('phone', PHONE), fastest('desktop', DESKTOP)]), practice, pausing, sweep: () => Promise.all([sweep('phone', PHONE), sweep('desktop', DESKTOP)]), pictures: async () => { await pictures('phone', PHONE); await pictures('desktop', DESKTOP); }, layout };
const want = process.argv.slice(2);
const done = await Promise.allSettled(Object.entries(jobs).filter(([k]) => !want.length || want.includes(k)).map(([, f]) => f()));
for (const d of done) if (d.status === 'rejected') { bad += 1; console.log('FAIL', d.reason); }
check('no errors on any page', () => assert.deepEqual(b.errors, []));
await b.close();
console.log(bad ? `${bad} FAILED` : 'all passed');
process.exit(bad ? 1 : 0);
