// The weather: most days are sunny, but some bring rain — or snow in winter.
// A wet day waters every bed for free, so a rainy day is a gift: the crops
// still grow, and the player can spend the day planting and harvesting
// instead of hauling the watering can.
import { SEASONS, seasonIndexOf } from './seasons.js';

export const WEATHER_SUNNY = 'sunny';
export const WEATHER_RAIN = 'rain';
export const WEATHER_SNOW = 'snow';

/** Roll tomorrow's weather from the season's own rain chance. */
export function rollWeather(random, day) {
  const season = SEASONS[seasonIndexOf(day)];
  if (random() >= season.rainChance) return WEATHER_SUNNY;
  return seasonIndexOf(day) === 3 ? WEATHER_SNOW : WEATHER_RAIN;
}

/** Rain and snow both water the beds; only a sunny day leaves them thirsty. */
export function weatherWaters(weather) {
  return weather === WEATHER_RAIN || weather === WEATHER_SNOW;
}

/** The one-line weather word the HUD shows for a day. */
export function weatherLabel(weather) {
  if (weather === WEATHER_RAIN) return 'Rain today — the sky waters your crops';
  if (weather === WEATHER_SNOW) return 'Snow today — the sky waters your crops';
  return 'A sunny day';
}
