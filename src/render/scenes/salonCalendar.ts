import calendarUrl from '../../assets/rooms/salon-calendar.webp';
import { bump, wave } from '../core/math';
import { addGlow, dot, ellipse, fill, type Ctx, type Point } from '../core/paint';
import { picture } from '../core/picture';
import type { Rect } from '../core/scene';
import { showOnce, type SpotReaction } from './salonSpots';

/*
 * The desk calendar on the salon mantel, between the trophy and the candle (it stands where a
 * small candle used to be painted). The sprite is cut out of the player's own picture of it.
 * Pointed at, it glows and gives a little hop; when something for today is not ticked off yet,
 * a red pin sticks in its page as a reminder.
 */

/** Where the calendar stands (scene units): its base rests on the mantel. */
export const SALON_CALENDAR: Rect = { x: 232, y: 258.5, width: 50, height: 39.5 };

/** The tappable place around it: a little bigger than the calendar, for fingers. */
export const SALON_CALENDAR_SPOT: Rect = { x: 226, y: 248, width: 62, height: 54 };

/**
 * Where its tag goes (fractions of the spot): under the mantel shelf, on the carved stone, so
 * the small calendar itself stays in view.
 */
export const SALON_CALENDAR_TAG: readonly [number, number] = [0.5, 1.62];

const calendar = picture(calendarUrl);
/** Middle of the calendar's base on the mantel, and the middle of its page. */
const BASE: Point = [257, 298];
const PAGE: Point = [255, 277];
/** The reminder pin: stuck in the top right of the page, under the rings. */
const PIN: Point = [266.5, 268.5];

export function drawSalonCalendar(
  ctx: Ctx,
  t: number,
  reaction: SpotReaction,
  reminder: boolean,
): void {
  const level = reaction.level;
  if (level > 0) addGlow(ctx, PAGE[0], PAGE[1], 44, '#FFE3A0', 0.32 * level);
  // a hop when the pointer comes over it (a still picture shows it standing)
  const hop = level > 0 ? 2.4 * bump(showOnce(reaction.age, 0.45), 0, 1) : 0;
  ellipse(ctx, BASE[0] + 1, BASE[1] - 0.5, 27 - hop, 2.2);
  fill(ctx, `rgba(46, 22, 18, ${0.28 - 0.08 * hop})`);
  const { x, y, width, height } = SALON_CALENDAR;
  calendar.draw(ctx, x, y - hop, width, height);
  if (reminder) drawPin(ctx, t, hop);
}

function drawPin(ctx: Ctx, t: number, hop: number): void {
  const [x, y] = [PIN[0], PIN[1] - hop];
  // it glows softly now and then, like a nudge
  addGlow(ctx, x, y, 9, '#FF7A5C', 0.18 + 0.14 * (0.5 + 0.5 * wave(t, 0.5)));
  dot(ctx, x + 0.9, y + 1.1, 2.6, 'rgba(46, 22, 18, 0.35)');
  dot(ctx, x, y, 2.6, '#D63C2F');
  dot(ctx, x, y, 2.6 * 0.62, '#E8574A');
  dot(ctx, x - 0.8, y - 0.9, 0.85, '#FFD9CF');
}
