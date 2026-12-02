// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays
// the real rules forward — planting, watering and ending days through the
// garden's own functions — then leaves the garden in a state that shows the
// game at its best, so the frame is what a real game really looks like and
// the same seed always gives the same frame.
import { START_COINS, TOOL_SEED, TOOL_WATER } from './config.js';
import { CROPS, CROP_ORDER } from './crops.js';
import { endDay, harvestAt, plantAt, plotIndex, resetGarden, trowelAt, waterAt } from './garden.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Plant `type` at (col, row) and set its growth to `growth` (0..1). */
function stageCrop(garden, col, row, type, growth, golden) {
  const index = plotIndex(col, row);
  garden.seeds[type] = Math.max(garden.seeds[type], 1);
  plantAt(garden, index, type);
  const plot = garden.plots[index];
  if (plot.crop) {
    plot.crop.growth = growth;
    plot.crop.watered = true;
    plot.moisture = 90;
    if (golden) {
      plot.crop.careDays = CROPS[type].growDays;
      plot.crop.ageDays = CROPS[type].growDays;
    }
  }
}

/** Water every planted plot, the way a careful player would. */
function waterAll(garden) {
  for (let i = 0; i < garden.plots.length; i += 1) {
    if (garden.plots[i].crop) waterAt(garden, i);
  }
}

/** A few days of honest play: plant a row, water it, end the day. */
function playDays(garden, days) {
  for (let day = 0; day < days; day += 1) {
    for (let i = 0; i < garden.plots.length; i += 1) {
      if (!garden.plots[i].crop && !garden.plots[i].weed && garden.random() < 0.5) {
        const type = CROP_ORDER[Math.floor(garden.random() * CROP_ORDER.length)];
        garden.seeds[type] = (garden.seeds[type] ?? 0) + 1;
        plantAt(garden, i, type);
      }
    }
    waterAll(garden);
    // A careful player clears every aphid the same day it appears.
    for (let i = 0; i < garden.plots.length; i += 1) {
      if (garden.plots[i].crop && garden.plots[i].crop.pest) trowelAt(garden, i);
    }
    for (let i = 0; i < garden.plots.length; i += 1) {
      if (garden.plots[i].crop && garden.plots[i].crop.growth >= 1) harvestAt(garden, i);
    }
    endDay(garden);
    if (garden.over) break;
  }
}

/** Shot mode paints one frozen frame, so no effect ever decays: wipe them. */
function clearEffects(garden) {
  garden.floaters = [];
  garden.toasts = [];
  garden.particles = [];
  for (const plot of garden.plots) plot.sparkle = 0;
}

/**
 * Set `garden` to the named scene and return the screen to draw over it, the
 * best score to show and where to put the mouse (the watering can in hand).
 */
export function stageShot(name, garden) {
  resetGarden(garden);
  const mouse = { x: 640, y: 360, down: false };
  if (name === 'play') {
    playDays(garden, 7);
    garden.coins = 137;
    garden.dayTimeLeft = 22;
    garden.weather = 'sunny';
    garden.order = { type: 'sunpetal', need: 3, have: 2, reward: 24 };
    stageCrop(garden, 0, 0, 'starberry', 1, true);
    stageCrop(garden, 1, 0, 'sunpetal', 1);
    stageCrop(garden, 2, 0, 'rubyTomato', 0.8);
    stageCrop(garden, 3, 0, 'goldenCarrot', 0.45);
    stageCrop(garden, 4, 0, 'moonPumpkin', 0.2);
    stageCrop(garden, 5, 0, 'starberry', 0.05);
    stageCrop(garden, 0, 1, 'sunpetal', 0.65);
    stageCrop(garden, 2, 1, 'rubyTomato', 1, true);
    stageCrop(garden, 4, 1, 'goldenCarrot', 0.9);
    stageCrop(garden, 5, 1, 'frostberry', 0.5);
    stageCrop(garden, 1, 2, 'starberry', 0.35);
    stageCrop(garden, 3, 2, 'moonPumpkin', 0.55);
    garden.plots[plotIndex(5, 2)].weed = garden.plots[plotIndex(5, 2)].crop === null;
    const pestIndex = plotIndex(0, 3);
    if (!garden.plots[pestIndex].crop) stageCrop(garden, 0, 3, 'rubyTomato', 0.5);
    if (garden.plots[pestIndex].crop) garden.plots[pestIndex].crop.pest = true;
    garden.basket = { starberry: 4, sunpetal: 3, rubyTomato: 2, goldenCarrot: 1, moonPumpkin: 0, frostberry: 0 };
    garden.stats.harvested = 10;
    garden.stats.earned = garden.coins - START_COINS;
    garden.tool = TOOL_WATER;
    mouse.x = 581;
    mouse.y = 320;
    clearEffects(garden);
    return { screen: SCREEN_PLAY, best: 137, mouse };
  }
  if (name === 'harvest') {
    playDays(garden, 13);
    garden.coins = 286;
    garden.dayTimeLeft = 30;
    garden.weather = 'rain';
    garden.order = { type: 'moonPumpkin', need: 2, have: 1, reward: 20 };
    stageCrop(garden, 0, 0, 'moonPumpkin', 1, true);
    stageCrop(garden, 1, 0, 'goldenCarrot', 1, true);
    stageCrop(garden, 2, 0, 'rubyTomato', 1);
    stageCrop(garden, 3, 0, 'sunpetal', 1);
    stageCrop(garden, 4, 0, 'starberry', 1);
    stageCrop(garden, 5, 0, 'moonPumpkin', 0.85);
    stageCrop(garden, 0, 1, 'goldenCarrot', 0.7);
    stageCrop(garden, 2, 1, 'starberry', 0.95);
    stageCrop(garden, 4, 1, 'rubyTomato', 0.6);
    stageCrop(garden, 5, 1, 'frostberry', 0.4);
    stageCrop(garden, 1, 2, 'sunpetal', 0.4);
    stageCrop(garden, 3, 2, 'moonPumpkin', 0.3);
    garden.basket = { starberry: 9, sunpetal: 7, rubyTomato: 6, goldenCarrot: 5, moonPumpkin: 2, frostberry: 1 };
    garden.stats.harvested = 29;
    garden.stats.earned = garden.coins - START_COINS;
    garden.tool = TOOL_SEED;
    garden.seedChoice = 'moonPumpkin';
    mouse.x = 700;
    mouse.y = 400;
    clearEffects(garden);
    return { screen: SCREEN_PLAY, best: 286, mouse };
  }
  if (name === 'end') {
    playDays(garden, 12);
    garden.day = 24;
    garden.coins = START_COINS + garden.stats.earned;
    garden.hearts = 3;
    garden.over = true;
    garden.festival = true;
    garden.stats.golden = 3;
    garden.stats.ordersDone = 5;
    stageCrop(garden, 0, 0, 'frostberry', 1, true);
    stageCrop(garden, 1, 0, 'sunpetal', 1);
    stageCrop(garden, 2, 0, 'moonPumpkin', 0.9);
    stageCrop(garden, 3, 1, 'rubyTomato', 0.7);
    stageCrop(garden, 4, 1, 'goldenCarrot', 1, true);
    clearEffects(garden);
    return { screen: SCREEN_OVER, best: garden.coins, mouse };
  }
  // start: a young garden behind the title screen.
  stageCrop(garden, 1, 0, 'starberry', 0.2);
  stageCrop(garden, 2, 0, 'sunpetal', 0.35);
  stageCrop(garden, 3, 0, 'rubyTomato', 0.1);
  stageCrop(garden, 2, 1, 'goldenCarrot', 0.25);
  stageCrop(garden, 4, 1, 'frostberry', 0.15);
  garden.tool = TOOL_WATER;
  clearEffects(garden);
  return { screen: SCREEN_TITLE, best: 0, mouse };
}
