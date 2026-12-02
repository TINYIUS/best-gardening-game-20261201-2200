// The six crops of Sunpatch Garden. Each is an original variety with its own
// look, grow time, seed price and harvest value. `season` is the season it loves:
// harvesting it in that season pays double. Every season has its own star:
// Frostberry is winter's, so no season is ever a dead one.
export const CROPS = {
  starberry: {
    id: 'starberry',
    name: 'Starberry',
    seedCost: 4,
    sellValue: 9,
    growDays: 2,
    season: 0, // Spring
    leaf: '#3f9e4d',
    fruit: '#ff5d8f',
    blurb: 'Quick and sweet, loves spring rain.',
  },
  sunpetal: {
    id: 'sunpetal',
    name: 'Sunpetal',
    seedCost: 5,
    sellValue: 12,
    growDays: 2,
    season: 1, // Summer
    leaf: '#4c8a3f',
    fruit: '#ffc93c',
    blurb: 'Turns its face to the summer sun.',
  },
  rubyTomato: {
    id: 'rubyTomato',
    name: 'Ruby Tomato',
    seedCost: 6,
    sellValue: 14,
    growDays: 3,
    season: 1, // Summer
    leaf: '#2f7d32',
    fruit: '#e33e2b',
    blurb: 'Slow, heavy, worth the wait.',
  },
  goldenCarrot: {
    id: 'goldenCarrot',
    name: 'Golden Carrot',
    seedCost: 5,
    sellValue: 13,
    growDays: 3,
    season: 2, // Autumn
    leaf: '#5da244',
    fruit: '#ff9f1c',
    blurb: 'Hides underground, sweetens in autumn.',
  },
  moonPumpkin: {
    id: 'moonPumpkin',
    name: 'Moon Pumpkin',
    seedCost: 10,
    sellValue: 26,
    growDays: 4,
    season: 2, // Autumn
    leaf: '#3e7d3a',
    fruit: '#ff7b2f',
    blurb: 'The big one. Four days of patience.',
  },
  frostberry: {
    id: 'frostberry',
    name: 'Frostberry',
    seedCost: 7,
    sellValue: 16,
    growDays: 3,
    season: 3, // Winter
    leaf: '#4a7a8a',
    fruit: '#bfe8ff',
    blurb: 'Pale berries that only sweeten in the cold.',
  },
};

/** A crop watered on every day of its life is Golden and pays this much more. */
export const GOLDEN_MULTIPLIER = 1.5;

/** The planting order shown in the seed belt, left to right. */
export const CROP_ORDER = ['starberry', 'sunpetal', 'rubyTomato', 'goldenCarrot', 'moonPumpkin', 'frostberry'];

/** Growth stages a crop passes through, by progress 0..1. */
export const STAGES = ['seed', 'sprout', 'growing', 'almost', 'ready'];

/** Which stage a crop of `progress` (0..1) is showing. */
export function stageOf(progress) {
  if (progress >= 1) return 4;
  if (progress >= 0.72) return 3;
  if (progress >= 0.42) return 2;
  if (progress >= 0.15) return 1;
  return 0;
}
