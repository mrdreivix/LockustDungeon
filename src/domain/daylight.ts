import type { EpochMs } from './time';

/**
 * Day and night outside Pufek's house follow the real sun. The game is set in Poland, so the
 * sun is computed for its middle; elsewhere dusk may come a little early or late.
 */
export interface Place {
  /** Degrees north. */
  readonly latitude: number;
  /** Degrees east. */
  readonly longitude: number;
}

export const POLAND: Place = { latitude: 52.1, longitude: 19.4 };

/** Fully light from this sun height upwards… */
const DAY_FROM_DEGREES = 2;
/** …and fully dark once the sun is this far below the horizon (end of civil twilight). */
const NIGHT_FROM_DEGREES = -6;

const RADIANS = Math.PI / 180;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The sun's height above the horizon in degrees (NOAA's approximation, within a degree). */
export function sunElevation(time: EpochMs, place: Place = POLAND): number {
  const date = new Date(time);
  const dayOfYear = Math.floor((time - Date.UTC(date.getUTCFullYear(), 0, 1)) / DAY_MS);
  const hours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const g = ((2 * Math.PI) / 365) * (dayOfYear + (hours - 12) / 24);

  const equationOfTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(g) -
      0.032077 * Math.sin(g) -
      0.014615 * Math.cos(2 * g) -
      0.040849 * Math.sin(2 * g));
  const declination =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g);

  const solarMinutes = hours * 60 + equationOfTime + 4 * place.longitude;
  const hourAngle = (solarMinutes / 4 - 180) * RADIANS;
  const latitude = place.latitude * RADIANS;
  const cosZenith =
    Math.sin(latitude) * Math.sin(declination) +
    Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle);
  return 90 - Math.acos(Math.min(1, Math.max(-1, cosZenith))) / RADIANS;
}

/** How light it is outside: 0 at night, 1 in daytime, in between at dusk and dawn. */
export function daylight(time: EpochMs, place: Place = POLAND): number {
  const elevation = sunElevation(time, place);
  const light = (elevation - NIGHT_FROM_DEGREES) / (DAY_FROM_DEGREES - NIGHT_FROM_DEGREES);
  return Math.min(1, Math.max(0, light));
}
