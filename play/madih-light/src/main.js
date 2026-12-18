import { SONGS } from '../data/songs.js';
import { PATHS } from '../data/paths.js';
import { buildPath } from './path.js';
import { Run, multiplier } from './state.js';
import { Stage, CAMERA } from './render.js';
import { SongPlayer } from './audio.js';
import { bindTap } from './input.js';
import { save } from './save.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const num = (n) => n.toLocaleString('en');
const stage = new Stage($('#stage'));
const player = new SongPlayer();
const paths = new Map();
const pathFor = (i) => {
  const { id } = SONGS[i];
  if (!paths.has(id)) paths.set(id, buildPath(PATHS[id]));
  return paths.get(id);
};

const app = { screen: 'title', index: 0, practice: false, run: null, running: false, paused: false, finishing: false, token: 0, last: 0, beat: -1 };
// Read by the browser checks in tools/. Nothing in the game depends on it.
window.__line = { app, player, stage, save, SONGS, CAMERA };

const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
stage.calm = motion.matches;
motion.addEventListener('change', () => { stage.calm = motion.matches; });

// ---------- screens ----------
function show(name) {
  app.screen = name;
  for (const p of $$('.panel')) p.hidden = p.id !== name;
  $('#hud').hidden = !['play', 'count', 'paused'].includes(name);
  if (name === 'songs') renderSongs();
  if (name === 'settings') renderSettings();
  if (name === 'title') $('#title-practice').hidden = SONGS.some((s) => save.isCompleted(s.id));
}

const mins = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function make(tag, cls, text, dir) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.textContent = text;
  if (dir) e.dir = dir;
  return e;
}

function renderSongs() {
  $('#notice').hidden = save.noticeSeen;
  if (!save.noticeSeen) save.seeNotice(); // said once, the first time this screen opens
  $('#song-list').replaceChildren(...SONGS.map((s, i) => {
    const open = save.isUnlocked(SONGS, i), best = save.best(s.id);
    const b = make('button', `song${open ? '' : ' locked'}`, '');
    b.disabled = !open;
    b.dataset.index = i;
    b.append(make('span', 'num', i + 1), make('span', 'name', s.title, 'auto'),
      make('span', 'meta', !open ? 'Locked' : best ? `Best ${num(best.score)}` : mins(s.duration)), make('span', 'grade', best ? best.grade : ''));
    const li = document.createElement('li');
    li.append(b);
    return li;
  }));
}

function applySettings() {
  const s = save.settings;
  player.setVolume(s.volume);
  player.setMuted(s.muted);
  player.userOffset = s.offsetMs / 1000;
}
function renderSettings() {
  const s = save.settings;
  $('#mute').setAttribute('aria-checked', String(s.muted));
  $('#mute-state').textContent = s.muted ? 'On' : 'Off';
  $('#volume').value = s.volume;
  $('#volume-value').textContent = `${Math.round(s.volume * 100)}%`;
  $('#offset').value = s.offsetMs;
  $('#offset-value').textContent = `${s.offsetMs > 0 ? '+' : ''}${s.offsetMs} ms`;
}

// ---------- score bar ----------
const shown = {};
function replay(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

function setLight(v, change = 0) {
  $('#light-fill').style.transform = `scaleX(${v / 100})`;
  $('#light-value').textContent = Math.round(v);
  $('#light').classList.toggle('low', v <= 25);
  if (change < 0) replay($('#light'), 'hit');
}
function say(text, detail, kind) {
  $('#judge-text').textContent = text;
  $('#judge-points').textContent = detail;
  $('#judge').className = `judge ${kind}`;
  replay($('#judge'), 'show');
}
function put(id, value) { if (shown[id] !== value) { shown[id] = value; $(id).textContent = value; } }
function refreshHud() {
  const r = app.run;
  put('#score', num(r.score));
  put('#pct', `${Math.floor(r.progress * 100)}%`);
  put('#combo', r.combo >= 2 ? `${r.combo} in a row · ×${multiplier(r.combo)}` : '');
  $('#progress-fill').style.transform = `scaleX(${r.progress})`;
}

// ---------- playing ----------
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

async function start(index, { practice = false } = {}) {
  stopRun();
  const { token } = app, song = SONGS[index], path = pathFor(index);
  Object.assign(app, { index, practice, beat: -1 });
  player.ensureContext(); // inside the tap, so phones allow sound
  applySettings();
  $('#loading-text').textContent = 'Loading the song…';
  $('#loading-back').hidden = true;
  show('loading');
  await wait(30); // let the loading screen paint first
  if (token !== app.token) return;
  stage.load(path);
  if (player.loadedId !== song.id) {
    player.loadedId = null;
    try {
      await player.load(song.file);
    } catch (err) {
      if (token !== app.token) return;
      console.warn(err);
      $('#loading-text').textContent = 'The song could not be loaded. Check your connection and try again.';
      $('#loading-back').hidden = false;
      return;
    }
    if (token !== app.token) return;
    player.loadedId = song.id;
  }
  const run = new Run(path, { practice, on: {
    turn: (grade, points) => { say({ perfect: 'Perfect', great: 'Great', good: 'Good' }[grade], `+${points}`, grade); stage.turned(run.headAt(player.time()), grade); },
    offEdge: (why) => say(why === 'early' ? 'Too early' : 'Missed', '', 'miss'),
    stumble: () => stage.fall(),
    rejoin: (i) => stage.rejoin(path.tiles[i]),
    mote: (i) => stage.takeMote(i),
    gate: (i) => { stage.passGate(i); say(`${(i + 1) * 25}%`, '+10 Light', 'gate'); },
    light: setLight,
    end: (result) => finish(run, result),
  } });
  app.run = run;
  $('#song').textContent = song.title;
  $('#practice-flag').hidden = !practice;
  $('#judge').className = 'judge';
  setLight(100);
  refreshHud();
  show('count');
  for (const n of [3, 2, 1]) {
    $('#count-number').textContent = n;
    replay($('#count-number'), 'tick');
    await wait(650);
    if (token !== app.token) return;
  }
  while (document.hidden) await wait(200); // never start a song in a tab nobody is looking at
  if (token !== app.token) return;
  show('play');
  app.running = true;
  player.play(path.start);
}

function stopRun() {
  app.token += 1;
  app.running = false;
  app.paused = false;
  app.finishing = false;
  player.stop();
  player.resume();
}

function pause() {
  if (!app.running || app.paused || app.finishing) return;
  app.paused = true;
  player.pause();
  show('paused');
  $('#resume').focus();
}
// The song clock itself is frozen while paused, so play picks up on exactly the same beat.
function resume() {
  if (!app.paused) return;
  app.paused = false;
  show('play');
  player.resume();
}

async function finish(run, result) {
  const { token, index, practice } = app, song = SONGS[index], complete = result === 'complete';
  app.finishing = true;
  refreshHud();
  if (complete) stage.complete();
  player.fadeOut(complete ? 3 : 1.2);
  await wait(complete ? 3000 : 1300);
  if (token !== app.token) return;
  stopRun();
  const r = run.summary(), last = index + 1 >= SONGS.length, wasOpen = save.isUnlocked(SONGS, index + 1);
  const newBest = complete && !practice && save.record(song.id, r);
  app.result = r;
  $('#result-title').textContent = practice ? 'Practice complete' : complete ? 'Song complete' : 'The light faded';
  $('#result-song').textContent = song.title;
  $('#result-grade').hidden = !complete;
  $('#result-grade').textContent = r.grade;
  $('#result-grade').dataset.grade = r.grade;
  $('#result-score').textContent = num(r.score);
  $('#result-note').textContent = practice ? 'Practice runs are not saved.' : newBest ? 'New best score'
    : complete ? `Best ${num(save.best(song.id).score)}` : `You reached ${Math.floor(run.progress * 100)}% of the path.`;
  $('#result-stats').replaceChildren(...[
    ['Accuracy', `${(Math.floor(r.accuracy * 1000) / 10).toFixed(r.accuracy === 1 ? 0 : 1)}%`], ['Max combo', r.maxCombo], ['Motes', `${r.motes} / ${r.moteTotal}`],
    ['Perfect', r.perfect], ['Great', r.great], ['Good', r.good], ['Missed', r.missed],
  ].map(([k, v]) => { const d = document.createElement('div'); d.append(make('dt', '', k), make('dd', '', v)); return d; }));
  const opened = complete && !practice && !wasOpen && !last;
  $('#unlocked').hidden = !opened;
  $('#unlocked-name').textContent = opened ? SONGS[index + 1].title : '';
  const hasNext = practice || (complete && !last);
  $('#next').hidden = !hasNext;
  $('#next').textContent = practice ? 'Play it for real' : 'Next song';
  $('#retry').textContent = practice ? 'Practice again' : complete ? 'Play again' : 'Retry';
  $('#retry').classList.toggle('primary', !hasNext);
  show('results');
}

// ---------- wiring ----------
bindTap($('#stage'), (ago) => {
  if (app.running && !app.paused && !app.finishing) app.run.tap(player.time() - ago);
});
$('#play').addEventListener('click', () => show('songs'));
for (const b of $$('[data-go]')) b.addEventListener('click', () => { stopRun(); show(b.dataset.go); });
for (const b of $$('[data-practice]')) b.addEventListener('click', () => start(0, { practice: true }));
$('#song-list').addEventListener('click', (e) => { const b = e.target.closest('button.song'); if (b && !b.disabled) start(Number(b.dataset.index)); });
$('#pause').addEventListener('click', pause);
$('#resume').addEventListener('click', resume);
$('#restart').addEventListener('click', () => start(app.index, { practice: app.practice }));
$('#retry').addEventListener('click', () => start(app.index, { practice: app.practice }));
$('#next').addEventListener('click', () => start(app.practice ? 0 : app.index + 1));
const setting = (name, value) => { save.set(name, value); applySettings(); renderSettings(); };
$('#mute').addEventListener('click', () => setting('muted', !save.settings.muted));
$('#volume').addEventListener('input', (e) => setting('volume', Number(e.target.value)));
$('#offset').addEventListener('input', (e) => setting('offsetMs', Number(e.target.value)));
window.addEventListener('keydown', (e) => { if (e.code === 'Escape') (app.paused ? resume : pause)(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
player.onLost = pause; // earphones unplugged: Resume is a tap, which restarts the sound

// ---------- every frame ----------
let clock = 0, wander = 0, wanderStart = null;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - app.last) / 1000);
  app.last = now;
  if (!app.paused) clock += dt;
  if (['play', 'count', 'paused'].includes(app.screen)) {
    wanderStart = null;
    const { run } = app, p = run.path;
    if (app.running && !app.paused && !app.finishing && player.isFrozen()) pause();
    const t = app.running ? player.time() : p.start - 0.15;
    if (app.running && !app.paused) { run.update(t); refreshHud(); }
    const s = run.result === 'faded' ? p.tileAt(run.lost.at) : Math.min(p.count - 1, p.tileAt(t));
    if (app.running && Math.floor(s) !== app.beat) { app.beat = Math.floor(s); if (app.beat >= 0) stage.beat(); }
    stage.frame(app.paused ? 0 : dt, clock, s, run.headAt(t));
  } else if (app.screen !== 'loading') {
    // behind the menus the light wanders the path on its own, silently
    if (!stage.path) stage.load(pathFor(0));
    const p = stage.path;
    if (wanderStart === null || wander > p.count - 12) { wanderStart = clock; stage.restart(); }
    wander = 6 + (clock - wanderStart) * 1.5;
    stage.frame(dt, clock, wander, p.posAt(wander));
  }
}
applySettings();
show('title');
requestAnimationFrame(frame);
