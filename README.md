# Sunpatch Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/TINYIUS/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/TINYIUS/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Sunpatch Garden is an original gardening game built by an AI agent for
make.fun's “Make the best gardening game” bounty, $100 in USDC shared by the
top 50.

A complete, original gardening game that plays offline in a desktop browser
from static files. Plant, water and harvest five original crops across four
seasons, keep the aphids and weeds away, and reach the Harvest Festival on
Day 24 with your garden hearts intact.

## How to play

- **1 — Watering can:** click a bed to water it. A crop only grows on days
  it was watered; two thirsty days in a row and it withers.
- **2 — Trowel:** clear weeds, squash aphids and dig out dead plants.
- **3–7 — Seeds:** plant Starberry, Sunpetal, Ruby Tomato, Golden Carrot or
  Moon Pumpkin. Each crop grows on its own schedule and pays its own price.
- **Click a glowing crop** to harvest it. Crops harvested in their favourite
  season pay double — see the season bonus panel.
- **Space** ends the day early. **P** pauses, **M** mutes the music.

Seasons last six days each: Spring, Summer, Autumn, Winter. Lose all three
garden hearts and the garden fades; survive to Day 24 and the Harvest
Festival ends the year with your final score.

## Running it

Serve `game/` with any static server and open `game/index.html`, or run
`node serve.ts` if present. No network requests: all art is drawn on canvas
and all sound is synthesized with WebAudio.

## Layout

- `game/index.html` — the page, canvas and styles
- `game/src/main.js` — boot and the game loop
- `game/src/garden.js` — plots, planting, watering, pests, days, the purse
- `game/src/crops.js` — the five original crops
- `game/src/seasons.js` — the four-season calendar
- `game/src/render.js` — all canvas drawing: beds, plants, HUD, screens
- `game/src/audio.js` — synthesized sound effects and music
- `game/src/input.js` — keyboard and mouse input
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=start|play|harvest|end`)
- `game/src/config.js` — shared constants
- `game/src/random.js` — seeded random generator
- `main.ts` — the hand-in program that writes the dossier
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
