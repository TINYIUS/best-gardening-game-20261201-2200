// The daily market order: each morning the village market asks for a few of
// one crop, and filling the order pays a bonus on top of the sales. It gives
// every day a small target — plant toward the order, or chase the season
// bonus instead — and it is the one thing in the garden that expires: an
// unfinished order is gone by tomorrow.
import { CROPS, CROP_ORDER } from './crops.js';
import { seasonIndexOf } from './seasons.js';

/** A fresh order for the day: a crop, how many, and the bonus for filling it. */
export function newMarketOrder(random, day) {
  const season = seasonIndexOf(day);
  const inSeason = CROP_ORDER.filter((type) => CROPS[type].season === season);
  const pool = inSeason.length > 0 && random() < 0.65 ? inSeason : CROP_ORDER;
  const type = pool[Math.floor(random() * pool.length)];
  const need = 2 + Math.floor(random() * 3);
  return { type, need, have: 0, reward: need * 4 + 12 };
}

/**
 * Hand one harvested crop to the market. Returns the bonus coins when the
 * order is filled, or 0 while it is still open.
 */
export function deliverToOrder(garden, type) {
  const order = garden.order;
  if (!order || order.have >= order.need || order.type !== type) return 0;
  order.have += 1;
  if (order.have < order.need) return 0;
  garden.stats.ordersDone += 1;
  return order.reward;
}
