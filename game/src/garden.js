// The garden itself: plots, planting, watering, pests, weeds, days and the
// purse. Every rule the player feels lives here; rendering only draws it.
import {
  DAY_SECONDS, GRID_COLS, GRID_ROWS, GRID_X, GRID_Y, PLOT_GAP, PLOT_SIZE, START_COINS, START_HEARTS, TOOL_SEED, TOOL_TROWEL, TOOL_WATER,
} from './config.js';
import { CROPS, CROP_ORDER, GOLDEN_MULTIPLIER, stageOf } from './crops.js';
import { lastDay, seasonIndexOf } from './seasons.js';
import { pickWeighted } from './random.js';
import { rollWeather, weatherWaters, WEATHER_SUNNY } from './weather.js';
import { deliverToOrder, newMarketOrder } from './orders.js';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1;
export const EVENT_HARVEST = 2;
export const EVENT_HEART_LOST = 4;

const PLOT_COUNT = GRID_COLS * GRID_ROWS;

/** A fresh plot: empty soil, half damp, no weed. */
function newPlot() {
  return { crop: null, weed: false, moisture: 55, sparkle: 0 };
}

/** A fresh garden: day 1 of spring, a starter purse and a few seeds. */
export function createGarden(random) {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) plots.push(newPlot());
  return {
    random,
    day: 1,
    dayTimeLeft: DAY_SECONDS,
    coins: START_COINS,
    hearts: START_HEARTS,
    seeds: { starberry: 3, sunpetal: 2, rubyTomato: 2, goldenCarrot: 1, moonPumpkin: 1, frostberry: 1 },
    basket: { starberry: 0, sunpetal: 0, rubyTomato: 0, goldenCarrot: 0, moonPumpkin: 0, frostberry: 0 },
    plots,
    weather: WEATHER_SUNNY,
    order: newMarketOrder(random, 1),
    tool: TOOL_WATER,
    seedChoice: 'starberry',
    over: false,
    festival: false,
    toasts: [],
    particles: [],
    floaters: [],
    stats: { planted: 0, harvested: 0, earned: 0, watered: 0, pestsCleared: 0, golden: 0, ordersDone: 0 },
  };
}

/** Reset a garden to a fresh start, keeping its random stream. */
export function resetGarden(garden) {
  const fresh = createGarden(garden.random);
  for (const key of Object.keys(fresh)) garden[key] = fresh[key];
}

export function plotAt(garden, col, row) {
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
  return garden.plots[row * GRID_COLS + col];
}

export function plotIndex(col, row) {
  return row * GRID_COLS + col;
}

export function cropIsReady(plot) {
  return plot.crop !== null && !plot.crop.dead && plot.crop.growth >= 1;
}

/** A Golden crop: watered on every single day of its life. */
export function cropIsGolden(crop) {
  return (crop.ageDays ?? 0) > 0 && crop.careDays >= (crop.ageDays ?? 0);
}

export function harvestValue(garden, crop) {
  const def = CROPS[crop.type];
  let value = def.sellValue;
  if (seasonIndexOf(garden.day) === def.season) value *= 2;
  if (cropIsGolden(crop)) value = Math.round(value * GOLDEN_MULTIPLIER);
  return value;
}

/** A short floating message above the garden (toast). */
export function toast(garden, text, kind) {
  garden.toasts.push({ text, kind: kind ?? 'info', life: 2.6 });
  if (garden.toasts.length > 4) garden.toasts.shift();
}

function floater(garden, x, y, text, color) {
  garden.floaters.push({ x, y, text, color, life: 1.4 });
}

export function plotCenter(index) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return {
    x: GRID_X + col * (PLOT_SIZE + PLOT_GAP) + PLOT_SIZE / 2,
    y: GRID_Y + row * (PLOT_SIZE + PLOT_GAP) + PLOT_SIZE / 2,
  };
}

/** Plant the chosen seed in an empty, weed-free plot. Returns true when planted. */
export function plantAt(garden, index, type) {
  const plot = garden.plots[index];
  if (!plot || plot.crop || plot.weed) return false;
  if ((garden.seeds[type] ?? 0) <= 0) return false;
  garden.seeds[type] -= 1;
  plot.crop = { type, growth: 0, watered: false, dryStreak: 0, careDays: 0, ageDays: 0, pest: false, pestDays: 0, dead: false };
  plot.moisture = Math.max(plot.moisture, 40);
  garden.stats.planted += 1;
  const at = plotCenter(index);
  floater(garden, at.x, at.y - 20, CROPS[type].name, '#2f7d32');
  return true;
}

/** Water a plot: damp soil, and a crop there counts as watered for the day. */
export function waterAt(garden, index) {
  const plot = garden.plots[index];
  if (!plot) return false;
  plot.moisture = 100;
  plot.sparkle = 0.6;
  if (plot.crop && !plot.crop.dead) plot.crop.watered = true;
  garden.stats.watered += 1;
  const at = plotCenter(index);
  for (let i = 0; i < 7; i += 1) {
    garden.particles.push({
      x: at.x + (garden.random() - 0.5) * 56, y: at.y - 30 - garden.random() * 10,
      vx: (garden.random() - 0.5) * 20, vy: 90 + garden.random() * 60,
      life: 0.5 + garden.random() * 0.3, color: '#5db9ff', size: 2.5 + garden.random() * 2,
    });
  }
  return true;
}

/** The trowel: clears a weed, squashes aphids, or digs out a dead crop. */
export function trowelAt(garden, index) {
  const plot = garden.plots[index];
  if (!plot) return false;
  if (plot.weed) {
    plot.weed = false;
    const at = plotCenter(index);
    floater(garden, at.x, at.y - 20, 'Weed cleared', '#5d7a3a');
    return true;
  }
  if (plot.crop && plot.crop.pest) {
    plot.crop.pest = false;
    plot.crop.pestDays = 0;
    garden.stats.pestsCleared += 1;
    const at = plotCenter(index);
    floater(garden, at.x, at.y - 20, 'Aphids gone!', '#2f7d32');
    return true;
  }
  if (plot.crop && plot.crop.dead) {
    plot.crop = null;
    const at = plotCenter(index);
    floater(garden, at.x, at.y - 20, 'Cleared', '#8a7a5a');
    return true;
  }
  return false;
}

/** Harvest a ready crop: coins in, one more in the basket, one toward the order. */
export function harvestAt(garden, index) {
  const plot = garden.plots[index];
  if (!plot || !cropIsReady(plot)) return 0;
  const crop = plot.crop;
  const value = harvestValue(garden, crop);
  const golden = cropIsGolden(crop);
  const bonus = value > CROPS[crop.type].sellValue;
  garden.coins += value;
  garden.basket[crop.type] += 1;
  garden.stats.harvested += 1;
  garden.stats.earned += value;
  if (golden) garden.stats.golden += 1;
  const at = plotCenter(index);
  floater(garden, at.x, at.y - 24, golden ? `+${value} ★ Golden!` : bonus ? `+${value} ★` : `+${value}`, '#b8860b');
  const orderBonus = deliverToOrder(garden, crop.type);
  if (orderBonus > 0) {
    garden.coins += orderBonus;
    toast(garden, `Market order filled! +${orderBonus} coins`, 'good');
    floater(garden, at.x, at.y - 44, `Order +${orderBonus}`, '#b8860b');
  }
  for (let i = 0; i < 10; i += 1) {
    garden.particles.push({
      x: at.x, y: at.y - 10, vx: (garden.random() - 0.5) * 140, vy: -40 - garden.random() * 90,
      life: 0.7, color: CROPS[crop.type].fruit, size: 3 + garden.random() * 2,
    });
  }
  plot.crop = null;
  plot.moisture = 45;
  return value;
}

/** Buy one seed of `type` when the purse covers it. */
export function buySeed(garden, type) {
  const def = CROPS[type];
  if (garden.coins < def.seedCost) {
    toast(garden, `Not enough coins for ${def.name} seeds`, 'warn');
    return false;
  }
  garden.coins -= def.seedCost;
  garden.seeds[type] = (garden.seeds[type] ?? 0) + 1;
  garden.seedChoice = type;
  garden.tool = TOOL_SEED;
  return true;
}

/** What a click on a plot does with the tool in hand. Returns an event mask. */
export function useToolAt(garden, index) {
  const plot = garden.plots[index];
  if (!plot) return EVENT_NONE;
  if (cropIsReady(plot)) {
    const value = harvestAt(garden, index);
    return value > 0 ? EVENT_HARVEST : EVENT_NONE;
  }
  if (garden.tool === TOOL_WATER) return waterAt(garden, index) ? EVENT_NONE : EVENT_NONE;
  if (garden.tool === TOOL_TROWEL) return trowelAt(garden, index) ? EVENT_NONE : EVENT_NONE;
  if (garden.tool === TOOL_SEED) {
    const ok = plantAt(garden, index, garden.seedChoice);
    if (!ok) {
      if (plot.weed) toast(garden, 'Clear the weed first (trowel)', 'warn');
      else if (plot.crop) toast(garden, 'Something already grows here', 'warn');
      else toast(garden, `No ${CROPS[garden.seedChoice].name} seeds — buy some below`, 'warn');
    }
    return EVENT_NONE;
  }
  return EVENT_NONE;
}

/** A heart is lost: a crop withered. At zero hearts the game is over. */
function loseHeart(garden, reason) {
  garden.hearts -= 1;
  toast(garden, reason, 'bad');
  if (garden.hearts <= 0) {
    garden.hearts = 0;
    garden.over = true;
  }
}

/**
 * End the day: watered crops grow, thirsty ones dry out, aphids chew, weeds
 * sprout. Then the calendar turns; after the last winter day the festival
 * ends the game.
 */
export function endDay(garden) {
  let events = EVENT_NONE;
  const skyWaters = weatherWaters(garden.weather);
  for (let i = 0; i < garden.plots.length; i += 1) {
    const plot = garden.plots[i];
    const crop = plot.crop;
    if (crop && !crop.dead) {
      const def = CROPS[crop.type];
      if (skyWaters) {
        // Rain or snow waters every bed for free.
        crop.watered = true;
        plot.moisture = 100;
      }
      crop.ageDays = (crop.ageDays ?? 0) + 1;
      if (crop.pest) {
        // Aphids chew the crop back; a second day with them kills it, so the
        // player has a full day to clear them with the trowel.
        crop.pestDays = (crop.pestDays ?? 0) + 1;
        crop.growth = Math.max(0.05, crop.growth - 0.2);
        if (crop.pestDays >= 2) {
          crop.dead = true;
          events |= EVENT_HEART_LOST;
          loseHeart(garden, 'Aphids ate a crop!');
        }
      } else if (crop.watered) {
        const stageBefore = stageOf(crop.growth);
        crop.growth = Math.min(1, crop.growth + 1 / def.growDays);
        crop.careDays = (crop.careDays ?? 0) + 1;
        crop.dryStreak = 0;
        if (stageOf(crop.growth) > stageBefore) {
          // Growth you can see: green sparkles where the crop just jumped a stage.
          const at = plotCenter(i);
          for (let s = 0; s < 6; s += 1) {
            garden.particles.push({
              x: at.x + (garden.random() - 0.5) * 60, y: at.y - 10 - garden.random() * 30,
              vx: (garden.random() - 0.5) * 30, vy: -30 - garden.random() * 40,
              life: 0.8, color: '#8be04e', size: 2.5 + garden.random() * 2,
            });
          }
        }
      } else {
        crop.dryStreak += 1;
        if (crop.dryStreak >= 2) {
          crop.dead = true;
          events |= EVENT_HEART_LOST;
          loseHeart(garden, 'A crop withered from thirst!');
        }
      }
      crop.watered = false;
    }
    plot.moisture = Math.max(8, plot.moisture - 45);
  }

  // Overnight trouble: weeds on empty beds, aphids on living crops.
  for (let i = 0; i < garden.plots.length; i += 1) {
    const plot = garden.plots[i];
    if (!plot.crop && !plot.weed && garden.random() < 0.1) plot.weed = true;
    else if (plot.crop && !plot.crop.dead && !plot.crop.pest && garden.random() < 0.11) {
      plot.crop.pest = true;
    }
  }

  if (garden.over) return events;
  if (garden.day >= lastDay()) {
    garden.festival = true;
    garden.over = true;
    return events | EVENT_OVER;
  }
  garden.day += 1;
  garden.dayTimeLeft = DAY_SECONDS;
  garden.weather = rollWeather(garden.random, garden.day);
  garden.order = newMarketOrder(garden.random, garden.day);
  if (garden.weather !== 'sunny') toast(garden, garden.weather === 'rain' ? 'Rain today — the sky waters your crops!' : 'Snow today — the sky waters your crops!', 'info');
  return events;
}

/** Advance the clock by `dt` seconds; the day ends when the timer runs out. */
export function tickGarden(garden, dt) {
  garden.dayTimeLeft -= dt;
  if (garden.dayTimeLeft <= 0) return endDay(garden);
  return EVENT_NONE;
}

/** Decay toasts, floaters and particles by `dt` seconds. */
export function tickEffects(garden, dt) {
  for (const toastItem of garden.toasts) toastItem.life -= dt;
  garden.toasts = garden.toasts.filter((t) => t.life > 0);
  for (const floaterItem of garden.floaters) {
    floaterItem.life -= dt;
    floaterItem.y -= 26 * dt;
  }
  garden.floaters = garden.floaters.filter((f) => f.life > 0);
  for (const particle of garden.particles) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 60 * dt;
  }
  garden.particles = garden.particles.filter((p) => p.life > 0);
  for (const plot of garden.plots) if (plot.sparkle > 0) plot.sparkle = Math.max(0, plot.sparkle - dt);
}

/** Which seed the number keys 3..7 pick, in belt order. */
export function seedForKey(key) {
  const index = Number.parseInt(key, 10) - 3;
  return index >= 0 && index < CROP_ORDER.length ? CROP_ORDER[index] : null;
}

/** A weighted pick of a crop type the garden likes to start with. */
export function randomCropType(random) {
  return pickWeighted(random, CROP_ORDER.map((type) => ({ value: type, weight: 1 })));
}
