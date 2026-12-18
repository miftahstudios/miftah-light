// One command: turns the beat charts + authored patterns into the frozen game data.
//   node tools/build-paths.mjs        -> play/madih-light/data/songs.js and paths.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deriveTurns, placeGates, placeMotes } from '../play/madih-light/src/path.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => JSON.parse(fs.readFileSync(path.join(HERE, 'source', f), 'utf8'));
const songs = read('songs.json'), charts = read('charts.json'), patterns = read('patterns.json');

const THEMES = ['dawn-desert', 'oasis-night', 'mountain-pass', 'garden-courtyard', 'starlit-rooftops', 'river-delta', 'lantern-festival'];

const paths = {};
songs.forEach((s, i) => {
  const { charts: c, start_offset: start } = charts[s.id];
  const beats = c.normal;
  const strong = c.easy.map((t) => beats.indexOf(t));
  const { turns, flips } = deriveTurns(beats.length, strong, patterns[s.id]);
  const gates = placeGates(beats.length, turns);
  const motes = placeMotes(beats.length, turns, gates);
  paths[s.id] = { theme: THEMES[i % THEMES.length], start, pattern: patterns[s.id], turns, flips, gates, motes, beats };
});

const out = path.join(HERE, '..', 'play', 'madih-light', 'data');
const head = '// Frozen data, written once by tools/build-paths.mjs. Do not edit by hand.\n';
fs.writeFileSync(path.join(out, 'songs.js'), `${head}export const SONGS = ${JSON.stringify(songs.map(({ id, title, file, duration }) => ({ id, title, file, duration })), null, 1)};\n`);
fs.writeFileSync(path.join(out, 'paths.js'),
  `${head}// theme, start (s), pattern (L, R, S = straight), turns [tile, direction], flips, gates, motes (tiles), beats (s, one per tile)\nexport const PATHS = {\n${
    Object.entries(paths).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n};\n`);
console.log(`wrote ${songs.length} paths`);
