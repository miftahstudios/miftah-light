// Audit 5: song 1 played start to finish with real presses. Run it on its own: it measures time.
import { open, PHONE, DESKTOP, record, inputs, playSong, results, spread } from './browser.mjs';
const b = await open({ port: 3118 });
const runs = [['phone 390x844, taps', PHONE, (i) => () => i.tap], ['desktop 1280x800, clicks then Space', DESKTOP, (i) => (k) => (k < 45 ? i.click : i.space)]];
let bad = 0;
try {
  for (const [name, view, pick] of runs) {
    const page = await b.newPage(view);
    await record(page);
    const i = await inputs(page);
    await page.click('#play'); await page.click('.song >> nth=0');
    await playSong(page, pick(i));
    const r = await results(page);
    console.log(`\n${name}\n  ${r.text}`);
    console.log('  press against the beat (ms, minus = early)', JSON.stringify(spread(r.log.turns)));
    console.log('  input lag: press to game (ms)             ', JSON.stringify(spread(r.log.lag)));
    console.log('  time between frames (ms)                  ', JSON.stringify(spread(r.log.gaps)), 'frames over 34 ms:', r.log.gaps.filter((g) => g > 34).length);
    if (r.result !== 'complete') bad += 1;
    await page.context().close();
  }
} finally { console.log('page errors:', b.errors.length ? b.errors : 'none'); await b.close(); }
process.exit(bad || b.errors.length ? 1 : 0);
