// Local save, on this device only. The board game's save ('madih-light-save-v1') is never read or changed.
import { readStore, writeStore } from '../../shared/storage.js';

export const KEY = 'madih-light-line-save-v1';
const ORDER = 'DCBAS';
const fresh = () => ({ best: {}, completed: [], noticeSeen: false, settings: { muted: false, volume: 1, offsetMs: 0 } });

const stored = readStore(KEY, null);
const data = { ...fresh(), ...(stored || {}), settings: { ...fresh().settings, ...(stored?.settings || {}) } };
const persist = () => writeStore(KEY, data);

export const save = {
  get settings() { return data.settings; },
  set(name, value) { data.settings[name] = value; persist(); },
  get noticeSeen() { return data.noticeSeen; },
  seeNotice() { data.noticeSeen = true; persist(); },
  best: (id) => data.best[id] || null,
  isCompleted: (id) => data.completed.includes(id),
  isUnlocked: (songs, i) => i === 0 || (i < songs.length && data.completed.includes(songs[i - 1].id)),
  // A finished run: keeps the best score and the best grade, and opens the next song.
  record(id, { score, grade }) {
    const old = data.best[id];
    const newBest = !old || score > old.score;
    data.best[id] = {
      score: newBest ? score : old.score,
      grade: !old || ORDER.indexOf(grade) > ORDER.indexOf(old.grade) ? grade : old.grade,
    };
    if (!data.completed.includes(id)) data.completed.push(id);
    persist();
    return newBest;
  },
};
