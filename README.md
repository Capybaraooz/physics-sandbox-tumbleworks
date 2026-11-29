# physics-sandbox-tumbleworks

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Capybaraooz/physics-sandbox-tumbleworks/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Capybaraooz/physics-sandbox-tumbleworks/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Tumbleworks is a physics sandbox game that runs entirely in the browser. Spawn balls, crates, planks and wheels from the toolbar, link parts with springs, grab and throw them, clear towers with the Blast tool, and tune gravity, wind and bounciness. Boxes tumble with real angular physics: off-centre hits twist them and the floor grips and rolls them. Presets build a star-topped tower, a spring bridge, a wheeled cart run, a domino chain, a star-launching seesaw and a wrecking ball; knock every gold star off its perch, then rebuild bigger.

The game uses plain static files in `game/`, with no build step and no network requests. Physics, rendering, input and presets live in separate modules under `game/src/`.

## Run the submission check

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.
