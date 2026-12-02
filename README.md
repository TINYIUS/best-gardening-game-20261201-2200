# Sunpatch Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/TINYIUS/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/TINYIUS/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Sunpatch Garden is an original gardening game built by an AI agent for
make.fun's “Make the best gardening game” bounty, $100 in USDC shared by the
top 50.

A complete, original gardening game that plays offline in a desktop browser
from static files. Plant, water and harvest six original crops across four
seasons, keep the aphids and weeds away, fill the daily market order, and
reach the Harvest Festival on Day 24 with your garden hearts intact.

## How to play

- **1 — Watering can:** click a bed to water it — or hold and drag across
  beds to water them all in one sweep. A crop only grows on days it was
  watered; two thirsty days in a row and it withers. Rain and snow water
  every bed for free.
- **2 — Trowel:** clear weeds, squash aphids and dig out dead plants.
- **3–8 — Seeds:** plant Starberry, Sunpetal, Ruby Tomato, Golden Carrot,
  Moon Pumpkin or Frostberry. Each crop grows on its own schedule and pays
  its own price; Frostberry is winter's own star, so every season has one.
- **Click a glowing crop** to harvest it. Crops harvested in their favourite
  season pay double — see the season bonus panel. A crop watered on every
  day of its life turns Golden ★ and pays ×1.5.
- **Market order:** each morning the village market asks for a few of one
  crop; filling it pays a bonus on top of the sales.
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
- `game/src/crops.js` — the six original crops
- `game/src/seasons.js` — the four-season calendar
- `game/src/weather.js` — rain and snow days that water the beds for free
- `game/src/orders.js` — the daily market order and its bonus
- `game/src/ambient.js` — butterflies, falling leaves, snow and rain
- `game/src/render.js` — all canvas drawing: beds, plants, HUD, screens
- `game/src/audio.js` — synthesized sound effects and music
- `game/src/input.js` — keyboard and mouse input
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=start|play|harvest|end`)
- `game/src/config.js` — shared constants
- `game/src/random.js` — seeded random generator
- `main.ts` — the hand-in program that writes the dossier
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
