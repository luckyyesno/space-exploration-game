# space-exploration-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/luckyyesno/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/luckyyesno/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Starward Survey** — an original space exploration game that plays offline in a desktop browser from its own files. You fly the survey cutter *Kestrel* out of Halcyon Station to chart nine procedurally painted worlds around one sun: a banded gas giant, an ocean world, an ember world of lava rivers, a crystal world, and five more. Thrust and drift are Newtonian, fuel is finite, and every route is a decision. Hold position in a world's scan ring to chart it: the survey pays data, writes its finding into the exploration log, and wakes an anomaly hiding nearby — a derelict, a beacon, a garden of stone rings — worth bonus data if you fly to it. Fuel and hull come back at the station, if you can still reach it. Chart all nine worlds to complete the survey and earn your rank.

## How to play

- **W / ↑** thrust · **A / D** or **← / →** steer · **S / ↓** brake · **SHIFT** boost (drinks fuel)
- **E** or **SPACE** (hold) — scan the world whose ring you are inside
- **Mouse** — hold to turn toward the pointer and burn
- **M** mute · **ENTER** launch / fly a new system
- Dock at Halcyon Station (slow, inside the dashed ring) to refuel and repair. Gold pods scattered in the system carry +30 fuel. Come in slow: fast arrivals cost hull, and the sun cooks anything that strays close.

## Run it

```sh
node serve.ts   # serves game/ at http://localhost:8080 — open it in desktop Chrome and play
```

The game is plain static files: `game/index.html` opens in a desktop browser and plays with no build step and no network request; every script it loads lives under `game/`.

To hand the entry in (what the grader runs, Node 22, standard library only):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` there with `buildDossier` from `vendor/makefun-game.ts` (the kit's library, copied unchanged).

## Layout

- `main.ts` — the hand-in program (see above)
- `serve.ts` — a tiny local server for playing the game
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged
- `game/index.html` — the page; everything else is under `game/src/`, one job per file:
  - `main.js` the flight director (loop, states, events) · `config.js` every tuning number · `random.js` the seeded generator and name forge
  - `world.js` the star system (sun, station, belt, pods, anomalies, the log) · `planets.js` the nine worlds and their painters · `starfield.js` parallax stars and nebulae
  - `ship.js` the Kestrel (flight, collisions, docking) · `scan.js` the survey mechanic · `particles.js` sparks and exhaust
  - `hud.js` the instruments, star chart and exploration log · `screens.js` title and endings · `shots.js` the staged scenes the screenshots were taken from · `input.js` keyboard and mouse · `audio.js` a pocket synthesiser (no audio files)
- `screenshots/` — four captures of the game running, taken from the scenes in `shots.json`
- `LICENSE` — MIT

---
Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards
