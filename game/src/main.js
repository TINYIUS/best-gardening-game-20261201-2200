// Boot and the one loop: input is read every frame, the garden advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and game over.
//
// ?seed=N fixes the random pattern. ?shot=start|play|harvest|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { TOOL_SEED, TOOL_TROWEL, TOOL_WATER } from './config.js';
import { createRandom } from './random.js';
import {
  buySeed, createGarden, endDay, EVENT_HARVEST, EVENT_OVER, resetGarden,
  seedForKey, tickEffects, tickGarden, useToolAt,
} from './garden.js';
import {
  createAudio, ensureAudio, playCoinSound, playDaySound, playGameOverSound,
  playHarvestSound, playPestSound, playPlantSound, playWaterSound, toggleMute,
} from './audio.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput, takeActions, takeClick, takeKey } from './input.js';
import { createRenderer, draw, hoverPlotIndex, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
let best = 0;
let beltCards = [];

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, garden);
  let painted = 0;
  function paint() {
    beltCards = draw(renderer, garden, scene.screen, scene.best, scene.mouse);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let lastDragIndex = -1;
  // A read-only handle for play-testing in the browser console.
  window.__sunpatch = { garden, get screen() { return screen; } };

  function startGame() {
    resetGarden(garden);
    garden.random = createRandom(Math.floor(Math.random() * 4294967296));
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Water your crops every day.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (garden.coins > best) best = garden.coins;
    playGameOverSound(audio);
    announce(`Game over. Final score ${garden.coins} coins. Best ${best}.`);
  }

  /** A click on the seed belt: select the seed, or buy one when out. */
  function beltClick(at) {
    for (const card of beltCards) {
      if (at.x >= card.x && at.x <= card.x + card.w && at.y >= card.y && at.y <= card.y + card.h) {
        if (card.tool) {
          garden.tool = card.tool;
          if (card.tool === TOOL_WATER) playWaterSound(audio);
          return true;
        }
        if (card.seed) {
          if ((garden.seeds[card.seed] ?? 0) > 0) {
            garden.seedChoice = card.seed;
            garden.tool = TOOL_SEED;
            playPlantSound(audio);
          } else {
            buySeed(garden, card.seed);
          }
          return true;
        }
        return false;
      }
    }
    return false;
  }

  function handleClick() {
    const at = takeClick(input);
    if (!at) return;
    ensureAudio(audio);
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (beltClick(at)) return;
    const index = hoverPlotIndex(at);
    if (index >= 0) {
      const before = garden.stats.planted + garden.stats.watered;
      const events = useToolAt(garden, index);
      if (events & EVENT_HARVEST) {
        playHarvestSound(audio);
        playCoinSound(audio);
      } else if (garden.tool === TOOL_WATER) playWaterSound(audio);
      else if (garden.tool === TOOL_TROWEL) playPestSound(audio);
      else if (garden.tool === TOOL_SEED && garden.stats.planted > before) playPlantSound(audio);
    }
  }

  /** Hold and drag across the beds: the tool paints each bed it enters. */
  function handleDrag() {
    if (!input.mouseDown || screen !== SCREEN_PLAY) {
      lastDragIndex = -1;
      return;
    }
    const index = hoverPlotIndex({ x: input.mouseX, y: input.mouseY });
    if (index < 0 || index === lastDragIndex) return;
    lastDragIndex = index;
    const events = useToolAt(garden, index);
    if (events & EVENT_HARVEST) {
      playHarvestSound(audio);
      playCoinSound(audio);
    } else if (garden.tool === TOOL_WATER) playWaterSound(audio);
    else if (garden.tool === TOOL_TROWEL) playPestSound(audio);
    else if (garden.tool === TOOL_SEED) playPlantSound(audio);
  }

  function handleKeys() {
    if (takeKey(input, '1')) { garden.tool = TOOL_WATER; playWaterSound(audio); }
    if (takeKey(input, '2')) { garden.tool = TOOL_TROWEL; }
    for (const key of ['3', '4', '5', '6', '7', '8']) {
      if (takeKey(input, key)) {
        const type = seedForKey(key);
        if (type) {
          if ((garden.seeds[type] ?? 0) > 0) {
            garden.seedChoice = type;
            garden.tool = TOOL_SEED;
          } else {
            buySeed(garden, type);
          }
        }
      }
    }
    if (takeKey(input, ' ')) {
      if (screen === SCREEN_PLAY) {
        const events = endDay(garden);
        playDaySound(audio);
        if (events & EVENT_OVER || garden.over) endGame();
      }
    }
  }

  function handleActions() {
    const actions = takeActions(input);
    if (actions & ACTION_MUTE) {
      const on = toggleMute(audio);
      announce(on ? 'Sound on.' : 'Sound off.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen !== SCREEN_PLAY) return;
    const events = tickGarden(garden, 1 / 60);
    if (events & EVENT_OVER || garden.over) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleKeys();
    handleClick();
    handleDrag();
    tickEffects(garden, Math.min(0.05, accumulator));
    if (screen === SCREEN_PLAY) {
      const dayBefore = garden.day;
      while (accumulator >= 1 / 60 && screen === SCREEN_PLAY) {
        step();
        accumulator -= 1 / 60;
      }
      if (garden.day !== dayBefore && screen === SCREEN_PLAY) playDaySound(audio);
    } else {
      accumulator = 0;
    }
    const mouse = { x: input.mouseX, y: input.mouseY, down: input.mouseDown };
    beltCards = draw(renderer, garden, screen, best, mouse);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunpatch Garden. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
