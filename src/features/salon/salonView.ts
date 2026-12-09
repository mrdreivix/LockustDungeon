import { isRunning, type ActiveSession } from '../../domain/session';
import type { FireLevel } from '../../domain/streak';
import type { ClockFace } from '../../domain/time';
import type { SalonActivity, SalonSceneProps } from '../../render/scenes/salon';

const FIRE_STRENGTH: Readonly<Record<FireLevel, number>> = {
  embers: 0.55,
  small: 0.8,
  steady: 1,
  roaring: 1.25,
};

/** Studying feeds the fire a little — instant feedback that the session counts. */
const STUDY_FIRE_BOOST = 0.1;

export function salonActivity(session: ActiveSession | null): SalonActivity {
  if (!session) return 'resting';
  return isRunning(session) ? 'studying' : 'onBreak';
}

/** The salon picture without Pufek's look (every room adds the same one: `usePufek`). */
export type SalonPicture = Omit<SalonSceneProps, 'creature'>;

/**
 * Translates game state into what the salon picture shows. `openToday`: things planned for
 * today that are not ticked off yet — a pin in the calendar on the mantel reminds of them.
 */
export function salonSceneProps(
  session: ActiveSession | null,
  fireLevel: FireLevel,
  clock: ClockFace,
  daylight: number,
  openToday = 0,
): SalonPicture {
  const activity = salonActivity(session);
  return {
    activity,
    fire: FIRE_STRENGTH[fireLevel] + (activity === 'studying' ? STUDY_FIRE_BOOST : 0),
    clock,
    daylight,
    calendarReminder: openToday > 0,
  };
}
