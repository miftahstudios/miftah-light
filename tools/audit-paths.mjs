// Audit 2: the turn charts of all 40 songs. Exits with an error if any rule is broken.
import fs from 'node:fs';
import { SONGS } from '../play/madih-light/data/songs.js';
import { PATHS } from '../play/madih-light/data/paths.js';
import { layTiles, deriveTurns, findOverlap, across, MIN_RUN, BAND } from '../play/madih-light/src/path.js';

const charts = JSON.parse(fs.readFileSync(new URL('./source/charts.json', import.meta.url), 'utf8'));
let bad = 0, total = 0, flipped = 0;
const fail = (id, m) => { bad += 1; console.log(`  FAIL ${id}: ${m}`); };
console.log(' # song     tiles turns flips shortest longest  band(from..to) motes theme');
SONGS.forEach((s, i) => {
  const p = PATHS[s.id], c = charts[s.id].charts, n = p.beats.length;
  const marks = [0, ...p.turns.map((t) => t[0]), n - 1];
  const runs = marks.slice(1).map((b, k) => b - marks[k]);
  const tiles = layTiles(n, p.turns), u = tiles.map(across);
  const strong = c.easy.map((t) => c.normal.indexOf(t));
  const again = deriveTurns(n, strong, p.pattern);
  if (Math.min(...runs) < MIN_RUN) fail(s.id, 'a run is under 2 tiles');
  if (Math.min(...u) < -BAND / 2 || Math.max(...u) >= BAND / 2) fail(s.id, 'path leaves the band');
  if (findOverlap(tiles)) fail(s.id, `path touches itself at ${findOverlap(tiles)}`);
  if (p.turns.some((t) => !strong.includes(t[0]))) fail(s.id, 'a turn is not on a strong beat');
  if (JSON.stringify(p.beats) !== JSON.stringify(c.normal)) fail(s.id, 'beats differ from the source chart');
  if (JSON.stringify(again.turns) !== JSON.stringify(p.turns)) fail(s.id, 'frozen turns differ from the rules');
  if (p.motes.some((m) => p.gates.includes(m))) fail(s.id, 'a mote sits on a gate');
  total += p.turns.length; flipped += p.flips.length;
  console.log(`${String(i + 1).padStart(2)} ${s.id} ${String(n).padStart(6)} ${String(p.turns.length).padStart(5)} ${String(p.flips.length).padStart(5)} ${String(Math.min(...runs)).padStart(8)} ${String(Math.max(...runs)).padStart(7)} ${String(Math.min(...u)).padStart(8)}..${String(Math.max(...u)).padEnd(4)} ${String(p.motes.length).padStart(6)} ${p.theme}`);
});
// the flip rule itself, on a made-up path that runs straight at the edge of the band
const t = deriveTurns(60, Array.from({ length: 30 }, (_, k) => k * 2), 'SSSSSSSSLRLRLRLRSSSSSSSSSSSSSS');
const u = layTiles(60, t.turns).map(across);
console.log(`flip rule self-test: ${t.flips.length} flip(s) recorded at ${t.flips.join(', ') || '-'}; stays ${Math.min(...u)}..${Math.max(...u)}`);
if (!t.flips.length) fail('self-test', 'no flip recorded');
console.log(`${SONGS.length} songs, ${total} turns, ${flipped} flips, ${bad} problems`);
process.exit(bad ? 1 : 0);
