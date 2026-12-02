// The season calendar: four seasons, six days each, then the Harvest Festival
// ends the game. A crop harvested in its favourite season pays double.
import { DAYS_PER_SEASON } from './config.js';

export const SEASONS = [
  { name: 'Spring', short: 'SPR', sky: ['#aee3ff', '#e8f9d8'], leaf: '#7ec850', hill: '#a8d97a', lawn: '#9ccb6b', rainChance: 0.25 },
  { name: 'Summer', short: 'SUM', sky: ['#8fd4ff', '#fff3b0'], leaf: '#5cb85c', hill: '#8fc95e', lawn: '#7fb84e', rainChance: 0.12 },
  { name: 'Autumn', short: 'AUT', sky: ['#ffd9a0', '#ffe9c9'], leaf: '#e08a3c', hill: '#c9b06a', lawn: '#b99a58', rainChance: 0.28 },
  { name: 'Winter', short: 'WIN', sky: ['#cdd9e8', '#eef3f8'], leaf: '#8fa8bf', hill: '#dfe9ef', lawn: '#e8eef2', rainChance: 0.18 },
];

/** Season index (0..3) for a day number that starts at 1. */
export function seasonIndexOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

/** Day inside its season (1..6) for a day number that starts at 1. */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** The last day of the year, after which the Harvest Festival ends the game. */
export function lastDay() {
  return SEASONS.length * DAYS_PER_SEASON;
}
