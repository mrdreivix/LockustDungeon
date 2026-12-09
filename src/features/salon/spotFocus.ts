import { REACTION_OUT, type SalonSpot, type SpotFocus } from '../../render/scenes/salonSpots';

/*
 * What the player is pointing at in the salon, kept as a short list of moments (see
 * `SpotFocus`). These functions are the only way the list changes; times are scene seconds.
 */

/** A tap has no "pointer left" on a touch screen, so a tapped thing reacts this long. */
export const TAP_SECONDS = 2.8;

/** The mouse pointer moved onto `spot`, or off every spot (`null`). */
export function pointAt(
  focuses: readonly SpotFocus[],
  spot: SalonSpot | null,
  now: number,
): readonly SpotFocus[] {
  const kept = forgetFaded(focuses, now).map((focus) =>
    focus.until === null && focus.spot !== spot ? { ...focus, until: now } : focus,
  );
  const alreadyPointed = kept.some((focus) => focus.spot === spot && focus.until === null);
  if (spot === null || alreadyPointed) return kept;
  return [...kept, { spot, since: now, until: null }];
}

/**
 * A tap or a click: the thing's little show starts over. Under the mouse pointer it then lasts
 * until the pointer leaves; after a tap on a touch screen, for `TAP_SECONDS`.
 */
export function tapSpot(
  focuses: readonly SpotFocus[],
  spot: SalonSpot,
  now: number,
): readonly SpotFocus[] {
  const kept = forgetFaded(focuses, now);
  const pointed = kept.some((focus) => focus.spot === spot && focus.until === null);
  const ended = kept.map((focus) =>
    focus.spot === spot && focus.until === null ? { ...focus, until: now } : focus,
  );
  return [...ended, { spot, since: now, until: pointed ? null : now + TAP_SECONDS }];
}

/** Moments whose reaction has died away are of no use any more. */
function forgetFaded(focuses: readonly SpotFocus[], now: number): readonly SpotFocus[] {
  return focuses.filter((focus) => focus.until === null || now < focus.until + REACTION_OUT);
}

/**
 * Until when a spot reacts (scene seconds): `Infinity` while it is pointed at, the end of a
 * tap's show after a tap, `null` when it does not react now. Sounds follow this.
 */
export function spotActiveUntil(
  focuses: readonly SpotFocus[],
  spot: SalonSpot,
  now: number,
): number | null {
  let until: number | null = null;
  for (const focus of focuses) {
    if (focus.spot !== spot) continue;
    if (focus.until === null) return Infinity;
    if (focus.until > now) until = Math.max(until ?? -Infinity, focus.until);
  }
  return until;
}

/**
 * The show a spot puts on now: since when (scene seconds; `-Infinity` in a still picture) and
 * until when (`Infinity` while pointed at). `null` when it does not react now.
 */
export function spotShow(
  focuses: readonly SpotFocus[],
  spot: SalonSpot,
  now: number,
): { readonly since: number; readonly until: number } | null {
  const until = spotActiveUntil(focuses, spot, now);
  if (until === null) return null;
  let since = -Infinity;
  for (const focus of focuses) {
    if (focus.spot === spot && (focus.until === null || focus.until > now)) {
      since = Math.max(since, focus.since);
    }
  }
  return { since, until };
}
