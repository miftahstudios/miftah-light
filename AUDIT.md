# Madih Light redesign: audit, December 18, 2026

Camera: orthographic, 45° azimuth, 50° elevation, distance 60. At least 12 tiles fit across and 16 down.
It centres on the average of the path from 3 tiles back to 8 ahead, with the view lifted 4% of its height.

## Turn charts (audit 2)

```
 # song     tiles turns flips shortest longest  band(from..to) motes theme
 1 song-04    272    91     0        2       8       -4..10       34 dawn-desert
 2 song-33    300   109     0        2       6       -9..7        38 oasis-night
 3 song-08    367   133     0        2       8       -6..8        40 mountain-pass
 4 song-13    289    98     0        2       8       -8..8        38 garden-courtyard
 5 song-18    432   152     0        2       8      -10..8        46 starlit-rooftops
 6 song-05    341   115     0        2       8      -11..9        40 river-delta
 7 song-19    564   189     0        2       8      -10..10       65 lantern-festival
 8 song-11    358   112     0        2       8       -8..10       44 dawn-desert
 9 song-10    330   107     0        2       8       -7..9        45 oasis-night
10 song-37    376   147     0        2       8       -3..9        46 mountain-pass
11 song-17    370   137     0        2       8       -5..7        47 garden-courtyard
12 song-26    487   168     0        2       8       -4..10       59 starlit-rooftops
13 song-15    456   170     0        2       8      -10..10       51 river-delta
14 song-28    367   126     0        2       8      -10..8        42 lantern-festival
15 song-12    451   151     0        2       8       -8..12       53 dawn-desert
16 song-23    436   151     0        2       8       -7..5        56 oasis-night
17 song-03    593   192     0        2       8       -7..11       69 mountain-pass
18 song-09    493   169     0        2       8      -10..6        63 garden-courtyard
19 song-27    488   175     0        2       8       -7..7        57 starlit-rooftops
20 song-39    643   234     0        2       8       -9..9        81 river-delta
21 song-06    450   146     0        2       8       -4..12       54 lantern-festival
22 song-22    824   289     0        2       8       -7..13       85 dawn-desert
23 song-16    537   180     0        2       8       -9..9        54 oasis-night
24 song-30    493   166     0        2       8       -9..9        66 mountain-pass
25 song-35    706   250     0        2       6      -10..4        91 garden-courtyard
26 song-29    577   196     0        2       8      -10..6        62 starlit-rooftops
27 song-25    685   260     0        2       8       -8..8        76 river-delta
28 song-31    970   329     0        2       8       -8..8       113 lantern-festival
29 song-32    722   253     0        2       8       -8..10       97 dawn-desert
30 song-21    805   274     0        2       8      -10..8        90 oasis-night
31 song-14    793   283     0        2       8      -10..8        94 mountain-pass
32 song-20    999   337     0        2       8       -8..8       116 garden-courtyard
33 song-02   1069   383     0        2       8       -8..10      130 starlit-rooftops
34 song-38    868   280     0        2       8       -9..11      116 river-delta
35 song-01    920   335     0        2       8      -10..10       97 lantern-festival
36 song-07    866   312     0        2       8      -11..9       117 dawn-desert
37 song-36   1047   361     0        2       8       -9..11      130 oasis-night
38 song-24    924   325     0        2       8       -9..13      107 mountain-pass
39 song-40   1008   336     0        2       8       -8..8       155 garden-courtyard
40 song-34   1110   389     0        2       8      -10..12      125 starlit-rooftops
flip rule self-test: 1 flip(s) recorded at 32; stays -11..18
40 songs, 8610 turns, 0 flips, 0 problems
```

## Rules and bots (audits 1 and 3)

```
1. determinism, perfect bot on song 1, twice (second run at a different frame rate)
   score 86300  motes 34/34  accuracy 100.0%  grade S  tiles 272
   score 86300  motes 34/34  accuracy 100.0%  grade S  tiles 272
ok   both runs are identical
ok   identical for all 40 songs
3. perfect bot and never-tap bot, all 40 songs
   song-04 perfect: complete 100% S score 86300 motes 34/34 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 2 > 0
ok   song-04
   song-33 perfect: complete 100% S score 108100 motes 38/38 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 0
ok   song-33
   song-08 perfect: complete 100% S score 137000 motes 40/40 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-08
   song-13 perfect: complete 100% S score 94900 motes 38/38 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 2 > 0
ok   song-13
   song-18 perfect: complete 100% S score 160100 motes 46/46 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-18
   song-05 perfect: complete 100% S score 115400 motes 40/40 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-05
   song-19 perfect: complete 100% S score 205450 motes 65/65 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 2 > 0
ok   song-19
   song-11 perfect: complete 100% S score 112000 motes 44/44 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-11
   song-10 perfect: complete 100% S score 106050 motes 45/45 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-10
   song-37 perfect: complete 100% S score 154100 motes 46/46 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 2 > 3 > 0
ok   song-37
   song-17 perfect: complete 100% S score 142150 motes 47/47 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-17
   song-26 perfect: complete 100% S score 179950 motes 59/59 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 0
ok   song-26
   song-15 perfect: complete 100% S score 181950 motes 51/51 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-15
   song-28 perfect: complete 100% S score 128700 motes 42/42 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-28
   song-12 perfect: complete 100% S score 159250 motes 53/53 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-12
   song-23 perfect: complete 100% S score 159400 motes 56/56 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-23
   song-03 perfect: complete 100% S score 209250 motes 69/69 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-03
   song-09 perfect: complete 100% S score 181350 motes 63/63 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-09
   song-27 perfect: complete 100% S score 188250 motes 57/57 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 0
ok   song-27
   song-39 perfect: complete 100% S score 260250 motes 81/81 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-39
   song-06 perfect: complete 100% S score 153300 motes 54/54 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 2 > 0
ok   song-06
   song-22 perfect: complete 100% S score 326450 motes 85/85 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 2 > 3 > 0
ok   song-22
   song-16 perfect: complete 100% S score 194100 motes 54/54 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-16
   song-30 perfect: complete 100% S score 177900 motes 66/66 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-30
   song-35 perfect: complete 100% S score 279950 motes 91/91 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 0
ok   song-35
   song-29 perfect: complete 100% S score 213700 motes 62/62 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-29
   song-25 perfect: complete 100% S score 291200 motes 76/76 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 0
ok   song-25
   song-31 perfect: complete 100% S score 375850 motes 113/113 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 2 > 0
ok   song-31
   song-32 perfect: complete 100% S score 283850 motes 97/97 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-32
   song-21 perfect: complete 100% S score 308700 motes 90/90 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 0
ok   song-21
   song-14 perfect: complete 100% S score 319700 motes 94/94 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-14
   song-20 perfect: complete 100% S score 385600 motes 116/116 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-20
   song-02 perfect: complete 100% S score 441500 motes 130/130 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 2 > 3 > 0
ok   song-02
   song-38 perfect: complete 100% S score 317200 motes 116/116 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 0
ok   song-38
   song-01 perfect: complete 100% S score 382250 motes 97/97 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 2 > 0
ok   song-01
   song-07 perfect: complete 100% S score 355650 motes 117/117 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-07
   song-36 perfect: complete 100% S score 415100 motes 130/130 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-36
   song-24 perfect: complete 100% S score 370750 motes 107/107 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-24
   song-40 perfect: complete 100% S score 386350 motes 155/155 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 0
ok   song-40
   song-34 perfect: complete 100% S score 448450 motes 125/125 stumbles 0 | never: faded after 5 stumbles, Light 100 > 75 > 76 > 51 > 52 > 27 > 28 > 3 > 4 > 0
ok   song-34
rules
ok   a tap 0 ms off is perfect
ok   a tap 69 ms off is perfect
ok   a tap -69 ms off is perfect
ok   a tap 71 ms off is great
ok   a tap -119 ms off is great
ok   a tap 121 ms off is good
ok   a tap -179 ms off is good
ok   a tap -181 ms off is early
ok   a tap 181 ms late is a missed turn
ok   the ribbon keeps straight on and leaves the path when a turn is missed
ok   -25 per stumble, rejoins on the next beat, combo resets
ok   a stray tap sends it off the edge and costs one stumble
ok   a gate gives +10, a mote +1 and 50 points, never over 100
ok   multipliers x1 x2 x3 x4 at 0, 10, 25, 50
ok   practice: 91 missed turns cost no Light and the song still completes
     mashing on song 1: faded after 5 stumbles
ok   every turn is counted exactly once, even with mashing
ok   the head moves smoothly through early, exact and late turns
ok   no Math.random in the game or its data
all passed
```

## Real-time timing, song 1, real presses (final code)

```

phone 390x844, taps
  Song complete | أول ما وصلنا الحجرة | S | 86,300 | New best score | Accuracy | 100% | Max combo | 91 | Motes | 34 / 34 | Perfect | 91 | Great | 0 | Good | 0 | Missed | 0 | Next song open: هي هي هي المشاريع المحمية | Next song | Play again | Songs
  press against the beat (ms, minus = early) {"n":91,"min":-6,"median":7,"p95":17,"max":29}
  input lag: press to game (ms)              {"n":91,"min":20.4,"median":29.1,"p95":38.1,"max":40.4}
  time between frames (ms)                   {"n":9085,"min":14.1,"median":16.7,"p95":16.8,"max":50.1} frames over 34 ms: 4

desktop 1280x800, clicks then Space
  Song complete | أول ما وصلنا الحجرة | S | 86,300 | New best score | Accuracy | 100% | Max combo | 91 | Motes | 34 / 34 | Perfect | 91 | Great | 0 | Good | 0 | Missed | 0 | Next song open: هي هي هي المشاريع المحمية | Next song | Play again | Songs
  press against the beat (ms, minus = early) {"n":91,"min":-5,"median":6,"p95":15,"max":25}
  input lag: press to game (ms)              {"n":91,"min":0.3,"median":0.9,"p95":5.1,"max":9.4}
  time between frames (ms)                   {"n":9099,"min":13.7,"median":16.7,"p95":16.8,"max":33.2} frames over 34 ms: 0
page errors: none
timing exit 0
```

## Export (final code)

```
ok   dist/: the root address opens the game and song 1 plays
ok   /play/ export: adds the game, and never overwrites a shared file that differs
export exit 0
```

## Browser runs (Edge, phone 390x844 and desktop 1280x800)

- Fastest song (song-19, 172.3 bpm), full bot run: desktop 100%, 0 stumbles, least 15 tiles visible ahead; phone 99.1%, 1 stumble from a late press by the test driver, least 20. These two runs predate the last change to `src/audio.js` (slow resume after a pause).
- 98,984 camera positions over all 40 songs: least 12 tiles visible ahead on the phone, 15 on desktop (6 required).
- Reload keeps best score, grade, unlock and mute; the old save is unchanged. Practice saves and unlocks nothing.
- Layout checked at 360x640, 390x844, 844x390, 900x520 and 1280x800.
- Pause and resume (Escape, leaving the tab, 25 cycles, a slow resume): passed, no page errors.

Not tested: a real phone, an iPhone, Bluetooth sound, or the feel of the turns by ear.
