// Shared helpers for the browser checks: a private server, headless Edge, real taps and keys, real time.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SHOTS = path.join(ROOT, 'shots');
export const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
export const DESKTOP = { viewport: { width: 1280, height: 800 } };

// LINE_URL points the checks at a deployed copy instead of a local server.
export async function open({ port = 3117, dir = '' } = {}) {
  fs.mkdirSync(SHOTS, { recursive: true });
  let server = null, base = process.env.LINE_URL;
  if (!base) {
    server = spawn(process.execPath, [path.join(ROOT, 'tools', 'serve.mjs')], { env: { ...process.env, PORT: String(port), SERVE_DIR: dir }, stdio: ['ignore', 'pipe', 'inherit'] });
    await new Promise((ok, no) => { server.stdout.once('data', ok); server.once('exit', () => no(new Error(`could not serve on port ${port}`))); });
    base = `http://localhost:${port}/play/madih-light/`;
  }
  const browser = await chromium.launch({ channel: 'msedge', args: ['--mute-audio', '--autoplay-policy=user-gesture-required'] });
  const errors = [];
  async function newPage(options, store = {}) {
    const ctx = await browser.newContext(options), page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && errors.push(`${m.type()}: ${m.text()}`));
    page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
    await page.addInitScript((s) => { for (const [k, v] of Object.entries(s)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v); }, store);
    await page.goto(base);
    await page.waitForFunction(() => window.__line?.stage.path);
    return page;
  }
  return { newPage, errors, base, close: async () => { await browser.close(); server?.kill(); } };
}

// A save file with the first n songs finished, so later songs are open.
export const unlocked = (songs, n) => ({ 'madih-light-line-save-v1': JSON.stringify({ noticeSeen: true, completed: songs.slice(0, n).map((s) => s.id), best: {}, settings: { muted: false, volume: 1, offsetMs: 0 } }) });

// Notes every press, judgement and light change inside the page, so nothing has to poll while a song plays.
export const record = (page) => page.evaluate(() => {
  const { app, player, stage } = window.__line, L = window.__log = { turns: [], lag: [], light: [], stumbles: 0, gaps: [], camera: [] };
  const note = (e) => { if (app.screen === 'play') L.lag.push(performance.now() - e.timeStamp); };
  addEventListener('pointerdown', note, true);
  addEventListener('keydown', note, true);
  let last = performance.now(), seen = null;
  const tick = (now) => {
    if (app.screen === 'play') L.gaps.push(now - last);
    last = now;
    if (app.run && app.run !== seen) {
      seen = app.run;
      const { turn, light, stumble } = seen.on;
      seen.on.turn = (g, p, err) => { L.turns.push(Math.round(err * 1000)); turn(g, p, err); };
      seen.on.light = (v, d) => { L.light.push([d, v]); light(v, d); };
      seen.on.stumble = (x) => { L.stumbles += 1; stumble(x); };
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  // camera audit: once a second, how many of the next tiles are on screen and clear of the score bar
  setInterval(() => {
    if (app.screen !== 'play' || app.finishing) return;
    const p = app.run.path, s = p.tileAt(player.time()), from = Math.floor(s) + 1;
    if (s < 0 || from >= p.count) return;
    const bar = document.querySelector('#light').getBoundingClientRect().bottom;
    let n = 0;
    while (from + n < p.count) { const q = stage.project(p.tiles[from + n].x, p.tiles[from + n].z); if (q.x < 0 || q.x > innerWidth || q.y < bar || q.y > innerHeight) break; n += 1; }
    L.camera.push({ n, end: from + n >= p.count });
  }, 1000);
});

export const inputs = async (page) => {
  const session = await page.context().newCDPSession(page), at = { x: 190, y: 600 };
  const cdp = { send: (...a) => session.send(...a).catch(() => {}) }; // a press booked for after the page has closed
  return {
    tap: () => { cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] }); cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); },
    click: () => { for (const type of ['mousePressed', 'mouseReleased']) cdp.send('Input.dispatchMouseEvent', { type, ...at, button: 'left', clickCount: 1 }); },
    space: () => { for (const type of ['keyDown', 'keyUp']) cdp.send('Input.dispatchKeyEvent', { type, code: 'Space', key: ' ', windowsVirtualKeyCode: 32 }); },
  };
};

// Waits for the song to start, reads its clock once, then sends a real press at every turn by wall clock.
export async function playSong(page, pressFor) {
  await page.waitForFunction(() => window.__line.app.screen === 'play', null, { timeout: 60000, polling: 100 });
  const { turns, zero } = await page.evaluate(async () => {
    const { app, player } = window.__line, est = [];
    for (let i = 0; i < 20; i += 1) { await new Promise(requestAnimationFrame); est.push(Date.now() - player.time() * 1000); }
    est.sort((a, b) => a - b);
    return { turns: app.run.turnAt, zero: est[10] };
  });
  turns.forEach((t, k) => { const press = pressFor(k); const ms = zero + t * 1000 - Date.now(); if (press && ms > 0) setTimeout(press, ms); });
}
export const results = async (page, timeout = 300000) => {
  await page.waitForFunction(() => window.__line.app.screen === 'results', null, { timeout, polling: 500 });
  return page.evaluate(() => ({ ...window.__line.app.result, log: window.__log, text: document.querySelector('#results').innerText.replace(/\n+/g, ' | ') }));
};
export const spread = (v) => { const s = [...v].sort((a, b) => a - b), q = (p) => Math.round(s[Math.floor((s.length - 1) * p)] * 10) / 10; return { n: s.length, min: q(0), median: q(0.5), p95: q(0.95), max: q(1) }; };
