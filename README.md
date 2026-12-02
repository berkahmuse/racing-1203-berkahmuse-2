# Midnight Harbor GP

[![make.fun competition](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/berkahmuse/racing-1203-berkahmuse-2/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/berkahmuse/racing-1203-berkahmuse-2/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

Entry for the make.fun bounty [best-racing-game-20261202-2000](https://make.fun/bounty/best-racing-game-20261202-2000).

A top-down neon harbor circuit racer that runs offline from static files.
Race 3 laps against 5 AI rivals around the docks: a long quay straight, a
lighthouse hairpin, container-yard esses and a sweeping return past moored
boats and gantry cranes.

## Play

```sh
node serve.ts          # http://localhost:8411
```

- **WASD / arrow keys** — drive and steer
- **Space / Shift** — handbrake drift (loose grip, smoke and skid marks)
- **Mouse hold** — steer toward the pointer and accelerate
- **R** restart · **M** mute · **Enter / click** start

Features: countdown start, lap counter and position, speedometer in km/h,
harbor minimap with every car, checkpoint-based lap timing with a saved best
lap, off-road drag, rubber-banded rivals, synthesized engine/countdown audio,
and a finish classification with race time, best lap and top speed.

## Layout

- `game/` — the playable static game (`game/index.html`, no network requests)
  - `game/src/track.js` — circuit spline, samples, scenery anchors
  - `game/src/physics.js` — player drift physics and rival AI
  - `game/src/render.js` — harbor, road, cars, HUD, minimap, overlays
  - `game/src/audio.js` — WebAudio synth (no audio files)
  - `game/src/main.js` — race state, input, lap logic, screenshot poses
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — 4 real renders of the running game
- `shots.json` — screenshot poses (`?shot=start|play|drift|finish`)

MIT licensed. Original idea, art, sounds and names.
