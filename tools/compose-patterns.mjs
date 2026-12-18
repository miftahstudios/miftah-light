// Writes tools/source/patterns.json: one pattern string per song.
//
// Each song has its own hand-picked set of motifs below (how it moves when calm, steady and busy).
// The order follows the song: each phrase is 8 strong beats, and its measured loudness, onset
// strength and melody height (tools/source/phrases.json) decide whether it runs calm, steady or busy.
// A phrase whose melody climbs moves one step busier, so rising phrases zig-zag.
// The result is frozen; edit patterns.json by hand to retouch a song, then run build-paths.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { layTiles, deriveTurns, findOverlap, across, START_HEADING, turnHeading } from '../play/madih-light/src/path.js';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), 'source');
const read = (f) => JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8'));
const songs = read('songs.json'), charts = read('charts.json'), phrases = read('phrases.json');

// Written as if the ribbon is heading up-right; mirrored when it is heading up-left.
const M = {
  c1: 'SLSSSRSS', c2: 'SSLSSSRS', c3: 'SLSRSSLS', c4: 'SSLSRSSS', c5: 'SSSLSSRS', c6: 'SLSSRSLS',
  m1: 'SLSRLRSL', m2: 'LSRSLRSS', m3: 'LRSLRSLR', m4: 'SLLSRRSL', m5: 'LSLRSRSL', m6: 'SLRLSRLS', m7: 'LSSRLSRL', m8: 'SLRSSLRL',
  b1: 'LRLRLRLR', b2: 'LLRRLRLR', b3: 'LRRLLRLR', b4: 'LRLLRRLR', b5: 'LLRRLLRR', b6: 'RLLRLRLR', b7: 'LRLRRLLR', b8: 'LRLRSLRL',
};
//            calm        steady      busy
const BOOK = {
  'song-04': ['c2 c1', 'm1 m3', 'b1 b8'],        'song-33': ['c3 c6', 'm3 m6', 'b2 b1'],
  'song-08': ['c1 c4', 'm2 m6', 'b3 b1'],        'song-13': ['c5 c3', 'm7 m1', 'b1 b4'],
  'song-18': ['c6 c2', 'm4 m3', 'b5 b8'],        'song-05': ['c3 c1', 'm8 m5', 'b1 b7'],
  'song-19': ['c4 c5', 'm6 m2', 'b8 b1'],        'song-11': ['c2 c6', 'm5 m7', 'b4 b2'],
  'song-10': ['c1 c3', 'm1 m8', 'b7 b5'],        'song-37': ['c5 c2', 'm3 m4', 'b1 b3'],
  'song-17': ['c6 c4', 'm2 m1', 'b2 b7'],        'song-26': ['c3 c5', 'm6 m3', 'b8 b4'],
  'song-15': ['c2 c3', 'm7 m4', 'b5 b1'],        'song-28': ['c1 c6', 'm8 m2', 'b3 b2'],
  'song-12': ['c4 c1', 'm3 m5', 'b1 b7 b8'],     'song-23': ['c5 c6', 'm1 m6', 'b4 b5'],
  'song-03': ['c2 c4', 'm4 m8', 'b8 b3'],        'song-09': ['c3 c2', 'm5 m1', 'b2 b1'],
  'song-27': ['c6 c1', 'm6 m7', 'b7 b4'],        'song-39': ['c4 c3', 'm2 m3', 'b1 b5'],
  'song-06': ['c1 c5', 'm1 m4', 'b6 b2'],        'song-22': ['c5 c1', 'm3 m8', 'b8 b1'],
  'song-16': ['c2 c5', 'm7 m6', 'b3 b4'],        'song-30': ['c3 c4', 'm5 m2', 'b5 b7'],
  'song-35': ['c6 c3', 'm8 m1', 'b1 b2'],        'song-29': ['c1 c2 c5', 'm4 m6 m2', 'b4 b8 b3'],
  'song-25': ['c4 c6', 'm3 m7', 'b2 b5 b1'],     'song-31': ['c5 c4', 'm6 m1', 'b8 b1'],
  'song-32': ['c1 c3 c6', 'm2 m5', 'b7 b1 b4'],  'song-21': ['c2 c1 c4', 'm1 m3 m8', 'b1 b6 b5'],
  'song-14': ['c3 c5', 'm4 m7 m6', 'b2 b3'],     'song-20': ['c6 c5 c2', 'm8 m4', 'b8 b7'],
  'song-02': ['c4 c2 c3', 'm3 m6', 'b1 b4 b8'],  'song-38': ['c1 c4 c5', 'm7 m2 m5', 'b5 b2'],
  'song-01': ['c5 c3 c2', 'm6 m8 m1', 'b3 b1'],  'song-07': ['c6 c1 c4', 'm5 m3', 'b4 b7 b2'],
  'song-36': ['c2 c6 c1', 'm1 m7 m4', 'b1 b8'],  'song-24': ['c3 c1 c5', 'm2 m8 m6', 'b7 b5 b1'],
  'song-40': ['c4 c6 c3', 'm4 m1 m7', 'b2 b8 b3'], 'song-34': ['c5 c2 c6 c1', 'm3 m5 m8', 'b1 b5 b4'],
};

const mirror = (s) => s.replace(/[LR]/g, (c) => (c === 'L' ? 'R' : 'L'));
const rank = (v) => { const o = [...v].sort((a, b) => a - b); return v.map((x) => o.indexOf(x) / Math.max(1, v.length - 1)); };

function levels(rows) {
  const loud = rank(rows.map((r) => r[0])), flux = rank(rows.map((r) => r[1]));
  return rows.map((r, i) => {
    if (i === 0) return 0;                                         // every song opens gently
    const e = (loud[i] + flux[i]) / 2;
    let lv = e < 0.3 ? 0 : e < 0.62 ? 1 : 2;
    if (r[2] - rows[i - 1][2] > 0.12) lv = Math.min(2, lv + 1);    // the melody climbs
    return lv;
  });
}

function check(count, strong, pattern) {
  // look only as far as this phrase reaches, plus the shortest run after it
  const used = strong.filter((b) => b >= 2);
  const end = Math.min(count, used[Math.min(pattern.length, used.length) - 1] + 3);
  const { turns, flips } = deriveTurns(end, strong, pattern);
  if (flips.length) return null;
  const tiles = layTiles(end, turns);
  if (findOverlap(tiles)) return null;
  const marks = [0, ...turns.map((t) => t[0])];
  if (marks.some((b, i) => i && b - marks[i - 1] > 8)) return null; // longest straight: 8 tiles
  return { u: across(tiles.at(-1)), h: tiles.at(-1).out };
}

const out = {};
for (const s of songs) {
  const c = charts[s.id].charts, count = c.normal.length;
  const strong = c.easy.map((t) => c.normal.indexOf(t));
  const slots = strong.filter((b) => b >= 2 && b <= count - 3).length;
  const lv = levels(phrases[s.id]);
  const book = BOOK[s.id].map((r) => r.split(' '));
  const all = Object.keys(M);
  const next = [0, 0, 0];
  let pattern = '', h = START_HEADING, u = 0;
  for (let i = 0; pattern.length < slots; i += 1) {
    const L = lv[Math.min(i, lv.length - 1)], own = book[L];
    const order = [...own.map((_, k) => own[(next[L] + k) % own.length]), ...all.filter((m) => m[0] === 'cmb'[L] && !own.includes(m)), ...all.filter((m) => m[0] !== 'cmb'[L])];
    next[L] += 1;
    let best = null;
    for (const [k, name] of order.entries()) {
      const piece = h === 3 ? M[name] : mirror(M[name]);
      const r = check(count, strong, pattern + piece);
      if (!r || (r.h !== 0 && r.h !== 3)) continue;
      const drift = Math.max(0, Math.abs(r.u) - 8) * 2 + k * 0.5;  // prefer the song's own motifs, stay near the middle
      if (!best || drift < best.drift) best = { piece, drift, ...r };
    }
    if (!best) throw new Error(`${s.id}: no motif fits phrase ${i}`);
    pattern += best.piece; h = best.h; u = best.u;
  }
  out[s.id] = pattern.slice(0, slots);
}
fs.writeFileSync(path.join(SRC, 'patterns.json'), JSON.stringify(out, null, 1));
console.log('patterns written for', Object.keys(out).length, 'songs');
