// Audits 1 and 3: scripted bots play every song through the real rules, in Node.
import { SONGS } from '../play/madih-light/data/songs.js';
import { PATHS } from '../play/madih-light/data/paths.js';
import { buildPath } from '../play/madih-light/src/path.js';
import { Run } from '../play/madih-light/src/state.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// fps: how often the screen asks the rules to catch up. The result must not depend on it.
export function play(id, { offset = () => 0, taps = null, fps = 60, practice = false } = {}) {
  const path = buildPath(PATHS[id]), log = [];
  const run = new Run(path, { practice, on: {
    light: (v, d) => log.push([d, v]), stumble: (p) => log.push(['stumble', +p.at.toFixed(4), +p.x.toFixed(4), +p.z.toFixed(4)]) } });
  const at = taps ?? path.turns.map(([b], k) => path.beats[b] + offset(k));
  let k = 0;
  for (let t = path.start - 0.15; run.mode !== 'done'; t += 1 / fps) {
    while (k < at.length && at[k] <= t) run.tap(at[k++]);
    run.update(t);
  }
  return { ...run.summary(), log, path: path.tiles.map((q) => `${q.x},${q.z}`).join(' ') };
}

let bad = 0;
const check = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { bad += 1; console.log('FAIL', name, '\n    ', e.message.split('\n').slice(0, 6).join('\n     ')); } };

console.log('1. determinism, perfect bot on song 1, twice (second run at a different frame rate)');
const a = play('song-04'), b = play('song-04', { fps: 37 });
for (const r of [a, b]) console.log(`   score ${r.score}  motes ${r.motes}/${r.moteTotal}  accuracy ${(r.accuracy * 100).toFixed(1)}%  grade ${r.grade}  tiles ${r.path.split(' ').length}`);
check('both runs are identical', () => assert.deepEqual(a, b));
check('identical for all 40 songs', () => SONGS.forEach((s) => assert.deepEqual(play(s.id), play(s.id, { fps: 144 }))));

console.log('3. perfect bot and never-tap bot, all 40 songs');
SONGS.forEach((s) => {
  const p = play(s.id), n = play(s.id, { taps: [] });
  console.log(`   ${s.id} perfect: ${p.result} ${(p.accuracy * 100).toFixed(0)}% ${p.grade} score ${p.score} motes ${p.motes}/${p.moteTotal} stumbles ${p.stumbles} | never: ${n.result} after ${n.stumbles} stumbles, Light ${n.log.filter((x) => typeof x[0] === 'number').map((x) => x[1]).join(' > ')}`);
  check(`${s.id}`, () => {
    assert.equal(p.result, 'complete'); assert.equal(p.accuracy, 1); assert.equal(p.grade, 'S'); assert.equal(p.motes, p.moteTotal); assert.equal(p.stumbles, 0);
    assert.equal(n.result, 'faded'); assert.equal(n.light, 0);
    const path = buildPath(PATHS[s.id]), first = n.log.find((x) => x[0] === 'stumble');
    const t0 = path.beats[path.turns[0][0]];
    assert.ok(first[1] >= t0 + 0.18 - 1e-6 && first[1] < t0 + 0.6, 'first stumble is at the first turn');
    n.log.filter((x) => typeof x[0] === 'number').forEach(([d]) => assert.ok([-25, 1, 10].includes(d)));
  });
});

console.log('rules');
const p1 = buildPath(PATHS['song-04']);
const T = p1.beats[p1.turns[0][0]];
const fresh = (o) => new Run(buildPath(PATHS['song-04']), o);
for (const [ms, want] of [[0, 'perfect'], [69, 'perfect'], [-69, 'perfect'], [71, 'great'], [-119, 'great'], [121, 'good'], [-179, 'good'], [-181, 'early']]) {
  check(`a tap ${ms} ms off is ${want}`, () => assert.equal(fresh().tap(T + ms / 1000), want));
}
check('a tap 181 ms late is a missed turn', () => { const r = fresh(); assert.equal(r.tap(T + 0.181), null); assert.equal(r.stats.missed, 1); });
check('the ribbon keeps straight on and leaves the path when a turn is missed', () => {
  const r = fresh(), v0 = r.headAt(T), step = (p1.beats[p1.turns[0][0] + 1] - T) * 0.45;
  r.update(T + step); const v1 = r.headAt(T + step);
  assert.ok(v1.z - v0.z > 0.4 && Math.abs(v1.x - v0.x) < 1e-9);
});
check('-25 per stumble, rejoins on the next beat, combo resets', () => {
  const r = fresh(); r.combo = 12; r.update(T + 0.35);
  assert.equal(r.light, 75); assert.equal(r.combo, 0); assert.equal(r.mode, 'down');
  r.update(p1.beats[p1.turns[0][0] + 1]); assert.equal(r.mode, 'run');
});
check('a stray tap sends it off the edge and costs one stumble', () => {
  const r = fresh(), t = p1.beats[2] + 0.1; r.tap(t); r.update(t + 0.4);
  assert.equal(r.stats.stumbles, 1); assert.equal(r.light, 75);
});
check('a gate gives +10, a mote +1 and 50 points, never over 100', () => {
  const r = fresh(); r.light = 50; r.passGate(); assert.equal(r.light, 60); r.takeMote(); assert.equal(r.light, 61); assert.equal(r.score, 50);
  r.light = 95; r.passGate(); assert.equal(r.light, 100);
});
check('multipliers x1 x2 x3 x4 at 0, 10, 25, 50', () => {
  const p = buildPath(PATHS['song-04']), r = new Run(p); const got = {};
  p.turns.forEach(([q], k) => { const s = r.score; r.update(p.beats[q] - 0.001); const base = r.score; r.tap(p.beats[q]); got[k + 1] = r.score - base; });
  assert.deepEqual([got[9], got[10], got[24], got[25], got[49], got[50]], [300, 600, 600, 900, 900, 1200]);
});
check('practice: 91 missed turns cost no Light and the song still completes', () => {
  const r = play('song-04', { taps: [], practice: true }); assert.equal(r.result, 'complete'); assert.equal(r.light, 100); assert.equal(r.missed, 91);
});
check('every turn is counted exactly once, even with mashing', () => {
  const p = buildPath(PATHS['song-04']); const mash = []; for (let t = 0.5; t < 150; t += 0.23) mash.push(t);
  const r = play('song-04', { taps: mash, practice: true }); assert.equal(r.perfect + r.great + r.good + r.missed, p.turns.length);
  const real = play('song-04', { taps: mash }); console.log(`     mashing on song 1: ${real.result} after ${real.stumbles} stumbles`); assert.equal(real.result, 'faded');
});
check('the head moves smoothly through early, exact and late turns', () => {
  for (const off of [-0.175, -0.1, 0, 0.1, 0.175]) {
    const p = buildPath(PATHS['song-19']), r = new Run(p); let k = 0, last = null, worst = 0;
    for (let t = p.beats[0]; t < 60; t += 1 / 240) {
      while (k < p.turns.length && p.beats[p.turns[k][0]] + off <= t) r.tap(p.beats[p.turns[k++][0]] + off);
      r.update(t); const h = r.headAt(t); if (last) worst = Math.max(worst, Math.hypot(h.x - last.x, h.z - last.z) * 240); last = h;
    }
    assert.ok(worst < 12, `jump of ${worst.toFixed(1)} tiles/s at ${off}`); assert.equal(r.stats.stumbles, 0);
  }
});
check('no Math.random in the game or its data', () => {
  for (const d of ['src', 'data']) for (const f of fs.readdirSync(new URL(`../play/madih-light/${d}/`, import.meta.url)))
    assert.ok(!/Math\s*\.\s*random/.test(fs.readFileSync(new URL(`../play/madih-light/${d}/${f}`, import.meta.url), 'utf8')), f);
});
console.log(bad ? `${bad} FAILED` : 'all passed');
process.exit(bad ? 1 : 0);
