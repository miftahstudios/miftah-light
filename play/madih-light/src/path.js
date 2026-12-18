// Path geometry and the turn-chart rules. Shared by the game, the generator and the audit.
// Nothing here reads a clock or a random number: the same data always gives the same path.

// Headings, counter-clockwise seen from above. On screen: 0 = up-left, 1 = down-left,
// 2 = down-right, 3 = up-right. A left turn adds one, a right turn takes one away.
export const HEADINGS = [{ x: 1, z: 0 }, { x: 0, z: -1 }, { x: -1, z: 0 }, { x: 0, z: 1 }];
export const START_HEADING = 3;
export const MIN_RUN = 2;        // tiles between two turns
export const BAND = 40;          // world band, in tiles, measured across the direction of travel
export const CHECKPOINTS = [0.25, 0.5, 0.75];

export const turnHeading = (h, dir) => (h + (dir === 'L' ? 1 : 3)) % 4;
export const across = (p) => p.z - p.x;               // position across the band (screen left to right)
export const inBand = (p) => across(p) >= -BAND / 2 && across(p) < BAND / 2;

// Lay one tile per beat. turns = [[beatIndex, 'L' | 'R'], ...]
export function layTiles(count, turns) {
  const tiles = [];
  let h = START_HEADING, x = 0, z = 0, k = 0;
  for (let i = 0; i < count; i += 1) {
    const inH = h;
    if (k < turns.length && turns[k][0] === i) { h = turnHeading(h, turns[k][1]); k += 1; }
    tiles.push({ x, z, in: inH, out: h });             // in = heading on arrival, out = heading on leaving
    x += HEADINGS[h].x; z += HEADINGS[h].z;
  }
  return tiles;
}

/**
 * The turn-chart rules (brief section 3, with the owner's addition of S on Dec 18, 2026):
 *  - candidates are the chart's strong beats
 *  - a candidate closer than MIN_RUN to the last kept turn (or to either end of the path) is skipped
 *  - the pattern is consumed in order: L, R = turn, S = run straight through this strong beat
 *  - a turn whose run would leave the band is flipped, and the flip is recorded
 */
export function deriveTurns(count, strong, pattern) {
  const slots = [];
  let last = 0, p = 0;
  for (const b of strong) {
    if (b - last < MIN_RUN || b > count - 1 - MIN_RUN) continue;
    const c = pattern[p];
    if (!c) throw new Error(`pattern too short: no letter for beat ${b}`);
    p += 1;
    if (c === 'S') continue;
    slots.push([b, c]);
    last = b;
  }
  const turns = [], flips = [];
  let h = START_HEADING, x = 0, z = 0, at = 0;
  slots.forEach(([b, c], k) => {
    x += HEADINGS[h].x * (b - at); z += HEADINGS[h].z * (b - at); at = b;
    const run = (k + 1 < slots.length ? slots[k + 1][0] : count - 1) - b;
    const end = (d) => { const v = HEADINGS[turnHeading(h, d)]; return { x: x + v.x * run, z: z + v.z * run }; };
    let dir = c;
    if (!inBand(end(dir))) { dir = dir === 'L' ? 'R' : 'L'; flips.push(b); }
    turns.push([b, dir]);
    h = turnHeading(h, dir);
  });
  return { turns, flips, used: p };
}

// Two path tiles may only touch if they follow each other. Returns the first clash, or null.
export function findOverlap(tiles) {
  const seen = new Map();
  const key = (x, z) => `${x},${z}`;
  for (let i = 0; i < tiles.length; i += 1) {
    const { x, z } = tiles[i];
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const j = seen.get(key(x + a, z + b));
      if (j !== undefined && i - j > 1) return [j, i];
    }
    seen.set(key(x, z), i);
  }
  return null;
}

// Gates sit on a straight tile at each quarter of the path.
export function placeGates(count, turns) {
  const t = new Set(turns.map((a) => a[0]));
  return CHECKPOINTS.map((q) => { let i = Math.round((count - 1) * q); while (t.has(i)) i += 1; return i; });
}

// Motes: the middle tile of every run of 4 tiles or more, and in long zig-zags
// the middle tile of a short run once 16 tiles have gone by without one.
export function placeMotes(count, turns, gates) {
  const marks = [0, ...turns.map((a) => a[0]), count - 1];
  const out = [];
  let last = 0;
  for (let k = 0; k + 1 < marks.length; k += 1) {
    const a = marks[k], b = marks[k + 1];
    if (b - a < 2) continue;
    const mid = Math.floor((a + b) / 2);
    if (gates.includes(mid)) continue;
    if (b - a >= 4 || mid - last >= 16) { out.push(mid); last = mid; }
  }
  return out;
}

// Everything the game needs for one song, from its frozen data.
export function buildPath(data) {
  const tiles = layTiles(data.beats.length, data.turns);
  const beats = data.beats;
  return {
    ...data, tiles, count: beats.length,
    // song seconds -> tiles travelled (fractional); before the first beat it runs negative
    tileAt(t) {
      const n = beats.length;
      if (t <= beats[0]) return (t - beats[0]) / (beats[1] - beats[0]);
      if (t >= beats[n - 1]) return n - 1 + (t - beats[n - 1]) / (beats[n - 1] - beats[n - 2]);
      let a = 0, b = n - 1;
      while (b - a > 1) { const m = (a + b) >> 1; if (beats[m] <= t) a = m; else b = m; }
      return a + (t - beats[a]) / (beats[a + 1] - beats[a]);
    },
    timeAt(s) {
      const n = beats.length, i = Math.max(0, Math.min(n - 2, Math.floor(s)));
      return beats[i] + (s - i) * (beats[i + 1] - beats[i]);
    },
    // centre-line position; runs on straight before the start and past the end
    posAt(s) {
      const i = Math.max(0, Math.min(tiles.length - 1, Math.floor(s)));
      const tile = tiles[i], v = HEADINGS[i === 0 && s < 0 ? tile.in : tile.out], f = s - i;
      return { x: tile.x + v.x * f, z: tile.z + v.z * f };
    },
  };
}
