// The rules, with no drawing and no clock of its own. Everything happens at a song time passed in,
// in strict time order, so the same taps at the same times always give the same result.
import { HEADINGS, turnHeading } from './path.js';

export const WINDOWS = { perfect: 0.070, great: 0.120, good: 0.180 }; // seconds either side of the beat
export const POINTS = { perfect: 300, great: 200, good: 100, mote: 50 };
export const LIGHT = { max: 100, stumble: -25, checkpoint: 10, mote: 1 };
export const EASE = 0.22;          // seconds for the ribbon to settle on the centre line after a turn
const REPEAT_GUARD = 0.1;          // a second finger landing with the first is the same tap

export const multiplier = (combo) => (combo >= 50 ? 4 : combo >= 25 ? 3 : combo >= 10 ? 2 : 1);
export const gradeFor = (acc) => (acc >= 0.95 ? 'S' : acc >= 0.9 ? 'A' : acc >= 0.8 ? 'B' : acc >= 0.7 ? 'C' : 'D');

// Same accuracy weights as the board game: Perfect 1, Great 2/3, Good 1/3, Missed 0.
export function accuracyOf(s) {
  const n = s.perfect + s.great + s.good + s.missed;
  return n ? (s.perfect + s.great * (2 / 3) + s.good * (1 / 3)) / n : 0;
}

export class Run {
  constructor(path, { practice = false, on = {} } = {}) {
    this.path = path;
    this.practice = practice;
    this.on = on;
    this.turns = path.turns;
    this.turnAt = path.turns.map(([b]) => path.beats[b]);
    this.k = 0;                    // next turn
    this.m = 0;                    // next mote
    this.g = 0;                    // next gate
    this.light = LIGHT.max;
    this.score = 0;
    this.combo = 0;
    this.stats = { perfect: 0, great: 0, good: 0, missed: 0, maxCombo: 0, motes: 0, stumbles: 0 };
    this.mode = 'run';             // run | off (heading over the edge) | down (faded) | done
    this.result = null;
    this.corner = null;            // the last turn taken, for drawing the settle
    this.stray = null;             // where and which way an ill-timed tap sent the ribbon
    this.leaveAt = Infinity;
    this.backBeat = -1;
    this.lastTap = -Infinity;
    this.lost = null;              // where it fell
    this.endAt = path.beats[path.count - 1];
  }

  emit(name, ...a) { this.on[name]?.(...a); }
  get progress() { return Math.max(0, Math.min(1, this.reached / (this.path.count - 1))); }
  reached = 0;

  // ---------- time ----------
  update(t) {
    while (this.mode !== 'done') {
      const ev = this.nextEvent();
      if (!(ev.at <= t)) break;
      ev.run(ev.at);
    }
    if (this.mode !== 'done') this.reached = Math.max(this.reached, Math.min(this.path.count - 1, this.path.tileAt(t)));
  }

  nextEvent() {
    const b = this.path.beats, P = this.path;
    let at = this.endAt, run = () => this.end('complete');
    const offer = (when, fn) => { if (when < at) { at = when; run = fn; } };
    if (this.mode === 'run') {
      if (this.k < this.turns.length) offer(this.turnAt[this.k] + WINDOWS.good + 1e-9, (x) => this.missTurn(x));
      if (this.m < P.motes.length) offer(b[P.motes[this.m]], () => this.takeMote());
      if (this.g < P.gates.length) offer(b[P.gates[this.g]], () => this.passGate());
    } else if (this.mode === 'off') {
      offer(this.leaveAt, (x) => this.stumble(x));
    } else if (this.mode === 'down' && this.backBeat < P.count) {
      offer(b[this.backBeat], () => this.rejoin());
    }
    return { at, run };
  }

  // ---------- input ----------
  tap(t) {
    this.update(t);
    if (this.mode !== 'run' || t - this.lastTap < REPEAT_GUARD) return null;
    if (t < this.path.beats[0] - WINDOWS.good) return null;       // before the song's first beat
    this.lastTap = t;
    const err = this.k < this.turns.length ? t - this.turnAt[this.k] : -Infinity;
    if (Math.abs(err) > WINDOWS.good) { this.strayTap(t); return 'early'; }
    const a = Math.abs(err);
    const grade = a <= WINDOWS.perfect ? 'perfect' : a <= WINDOWS.great ? 'great' : 'good';
    this.stats[grade] += 1;
    this.combo += 1;
    this.stats.maxCombo = Math.max(this.stats.maxCombo, this.combo);
    const pts = POINTS[grade] * multiplier(this.combo);
    this.score += pts;
    const [tile, dir] = this.turns[this.k];
    const inH = this.path.tiles[tile].in;
    this.corner = { tile, at: t, d: tile - this.path.tileAt(t), from: HEADINGS[inH], to: HEADINGS[turnHeading(inH, dir)] };
    this.k += 1;
    this.emit('turn', grade, pts, err);
    return grade;
  }

  // A tap with no turn in reach still turns the ribbon, straight off the edge.
  strayTap(t) {
    const p = this.headAt(t), s = this.path.tileAt(t);
    const tile = this.path.tiles[Math.max(0, Math.min(this.path.count - 1, Math.round(s)))];
    const dir = this.k < this.turns.length ? this.turns[this.k][1] : 'L';
    this.stray = { s, x: p.x, z: p.z, v: HEADINGS[turnHeading(tile.in, dir)] };
    this.mode = 'off';
    this.leaveAt = this.path.timeAt(s + 0.5);
    this.combo = 0;
    this.emit('offEdge', 'early');
  }

  missTurn(t) {
    const tile = this.turns[this.k][0];
    this.countMissed();
    this.mode = 'off';
    this.leaveAt = Math.max(t, this.path.timeAt(tile + 0.5));
    this.emit('offEdge', 'late');
  }
  countMissed() { this.stats.missed += 1; this.combo = 0; this.k += 1; }

  // ---------- events ----------
  stumble(t) {
    const p = this.headAt(t);
    this.lost = { at: t, x: p.x, z: p.z };
    this.mode = 'down';
    this.stats.stumbles += 1;
    if (!this.practice) this.changeLight(LIGHT.stumble);
    // Owner's decision, Dec 18, 2026: rejoin on the next beat where the song is now, not at the last gate.
    const b = this.path.beats;
    let i = Math.max(0, Math.floor(this.path.tileAt(t)));
    while (i < b.length && b[i] <= t) i += 1;
    this.backBeat = i;
    this.emit('stumble', this.lost);
    if (this.light <= 0) this.end('faded');
  }

  rejoin() {
    const i = this.backBeat;
    while (this.k < this.turns.length && this.turns[this.k][0] <= i) this.countMissed();
    while (this.m < this.path.motes.length && this.path.motes[this.m] < i) this.m += 1;
    while (this.g < this.path.gates.length && this.path.gates[this.g] < i) this.g += 1;
    this.mode = 'run';
    this.corner = this.stray = this.lost = null;
    this.emit('rejoin', i);
  }

  takeMote() {
    this.stats.motes += 1;
    this.score += POINTS.mote;
    this.changeLight(LIGHT.mote);
    this.emit('mote', this.m);
    this.m += 1;
  }
  passGate() {
    this.changeLight(LIGHT.checkpoint);
    this.emit('gate', this.g);
    this.g += 1;
  }
  changeLight(d) {
    this.light = Math.max(0, Math.min(LIGHT.max, this.light + d));
    this.emit('light', this.light, d);
  }
  end(result) {
    this.mode = 'done';
    this.result = result;
    if (result === 'complete') {
      this.reached = this.path.count - 1;
      while (this.k < this.turns.length) this.countMissed();
    }
    this.emit('end', result);
  }

  // ---------- where the light is ----------
  headAt(t) {
    const P = this.path, s = P.tileAt(t);
    if (this.lost) return { x: this.lost.x, z: this.lost.z };       // fallen: stays where it fell until it rejoins
    if (this.stray) { const d = s - this.stray.s; return { x: this.stray.x + this.stray.v.x * d, z: this.stray.z + this.stray.v.z * d }; }
    const c = this.corner;
    if (c && t < c.at + EASE) {                                   // just turned: slide onto the new run
      const q = P.tiles[c.tile], p = (t - c.at) / EASE, rest = (1 - p) * (1 - p), f = s - c.tile;
      return { x: q.x + c.to.x * f + c.d * (c.to.x - c.from.x) * rest, z: q.z + c.to.z * f + c.d * (c.to.z - c.from.z) * rest };
    }
    // a turn is due but not taken: carry on straight
    const due = this.mode === 'off' ? this.turns[this.k - 1] : this.turns[this.k];
    if (due && this.mode !== 'done' && s > due[0]) {
      const q = P.tiles[due[0]], v = HEADINGS[q.in];
      return { x: q.x + v.x * (s - due[0]), z: q.z + v.z * (s - due[0]) };
    }
    return P.posAt(Math.min(s, P.count - 1));
  }

  summary() {
    const accuracy = accuracyOf(this.stats);
    return { result: this.result, score: this.score, accuracy, grade: gradeFor(accuracy), light: this.light,
      moteTotal: this.path.motes.length, turnTotal: this.turns.length, ...this.stats };
  }
}
