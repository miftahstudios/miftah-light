# Madih Light

A one-tap rhythm game for the browser. A ribbon of light travels a winding path through the dark, one tile per beat. Tap to turn it at each corner, on the music.

Play it: https://miftahstudios.github.io/miftah-light/

## Run it locally

    node tools/serve.mjs

Then open http://localhost:3001/. There is no build step.

## Where things are

- `play/madih-light/`: the game. `src/state.js` holds the rules, `src/path.js` the path and turn-chart rules, `src/render.js` and `src/worlds.js` the drawing.
- `play/madih-light/data/`: `songs.js` and `paths.js`, frozen data. Nothing in the game is random.
- `play/shared/`: library files shared with the other Miftah games. Keep them identical across games.
- `tools/source/`: the beat charts measured from the songs, and `patterns.json`, one pattern per song.

## Changing a path

Edit the song's letters in `tools/source/patterns.json`, one letter per strong beat: `L` left, `R` right, `S` straight on. Then:

    node tools/build-paths.mjs
    node tools/audit-paths.mjs

`tools/compose-patterns.mjs` rewrites every pattern from scratch, so don't run it after editing by hand.

## Export

    node tools/export.mjs                  writes dist/, the standalone site
    node tools/export.mjs <site>/play      adds the game to another site's /play/ folder

## Checks

    node tools/audit-paths.mjs      all 40 turn charts
    node tools/audit-rules.mjs      the rules, and bots on every song
    npm ci                          once, for the two below (they use Microsoft Edge)
    node tools/audit-timing.mjs     song 1 with real presses; run it on its own, it measures time
    node tools/audit-browser.mjs    camera, save, practice, pause, layout; pictures in shots/
    node tools/audit-export.mjs     the exported copy (run the export first)

Set `LINE_URL` to the address of a deployed copy to check that one instead.
