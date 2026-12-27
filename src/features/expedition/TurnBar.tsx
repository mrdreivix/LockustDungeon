import { useRef, type CSSProperties } from 'react';
import type { TurnKind, Turns } from '../../domain/expedition/guardianTurns';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { GOLEM_ART } from './golemArt';
import styles from './TurnBar.module.css';

/*
 * The turn bar over the fight, after the player's picture: the turn going on in the golden TERAZ
 * medallion, the next ones in rings to its right. The medallion's painting darkens like a clock
 * as its turn runs out, and the rings ride to the left: a slow creep through the turn, then in its
 * last stretch the next turn slides into the medallion, over the one ending, just as it begins; a
 * new ring comes out from under the closed ring at the end. A turn that ends early (the player
 * stopped all of a move) lets the next one catch up quickly, and one that gets longer (a stunned
 * guardian's move waits) sends the rings back a little. The guardian's moves after its next one
 * are question marks; they turn round to show themselves when their time comes nearer. The next
 * turn carries a badge: in how many seconds it begins — or, for a teaching guardian whose moves
 * come with its life, at what share of its life (the ride then follows the life taken).
 */

const ART = GOLEM_ART.turns;
/** The turn that ended fades in the medallion this long; a ring behind catches up this fast. */
const LEAVE_MS = 380;
const CATCH_UP_MS = 110;
/** The ride follows the turn's clock this softly (a turn's end that moves glides). */
const FOLLOW_MS = 140;
const FLASH_MS = 620;
/**
 * Through most of a turn the rings creep this share of the way to the next place; from this share
 * of the turn on, the next one slides into the medallion (slowing down as it gets there).
 */
const CREEP = 0.32;
const SLIDE_FROM = 0.82;
/** The places along the bar: the medallion (0), the four rings (1–4), the end ring (5). */
const XS = [ART.now.x, ...ART.slots, ART.end.x] as const;
const YS = [ART.now.y, ART.slotY, ART.slotY, ART.slotY, ART.slotY, ART.end.y] as const;
/** The radius of a painting there: the medallion's hole, the rings', small under the end ring. */
const RS = [ART.now.r, ART.slotR, ART.slotR, ART.slotR, ART.slotR, ART.slotR * 0.55] as const;
/** A painting is a little bigger than its ring's hole, so the ring covers its edge. */
const DISC = 1.03;

interface Motion {
  /** A new level (its start) begins the bar afresh. */
  epoch: number;
  index: number;
  kind: TurnKind;
  /** How much of the turn going on is gone (0…1), softly: the medallion darkens as much. */
  q: number;
  /** What a turn that ended early still owes the ride (≤ 0); it melts away quickly. */
  lag: number;
  /** Game time of the last step. */
  at: number;
  leaving: {
    readonly turn: number;
    readonly kind: TurnKind;
    readonly at: number;
    readonly q: number;
  } | null;
  changedAt: number;
  /** Turns that were question marks once: they turn round when they show. */
  secret: Set<number>;
  /** The turns the bar shows: the fight's, until the level is over. */
  shown: Turns;
}

interface Item {
  readonly turn: number;
  readonly kind: TurnKind;
  readonly hidden: boolean;
  /** Where along the bar (0 the medallion … 5 the end ring). */
  readonly pos: number;
  readonly role: 'later' | 'next' | 'now' | 'leaving';
  /** How dark the painting is (0…1), as a clock. */
  readonly dark: number;
  readonly fade: number;
}

function share(turns: Turns, now: number): number {
  if (turns.life) return turns.life.done;
  if (!Number.isFinite(turns.until)) return 0;
  return Math.max(0, Math.min(1, (now - turns.from) / Math.max(1, turns.until - turns.from)));
}

/** A value along the places (`pos` 0…5; the x goes on past the end ring). */
function along(values: readonly number[], pos: number, extend = false): number {
  const last = values.length - 1;
  const at = (i: number) => values[i] ?? 0;
  if (pos <= 0) return at(0);
  if (pos >= last) return extend ? at(last) + (pos - last) * (at(last) - at(last - 1)) : at(last);
  const i = Math.floor(pos);
  const t = pos - i;
  return at(i) * (1 - t) + at(i + 1) * t;
}

/** How far the rings have ridden when `q` of the turn is gone (0…1 of the way to the next place). */
function rideOf(q: number): number {
  if (q <= SLIDE_FROM) return (CREEP * Math.max(0, q)) / SLIDE_FROM;
  const t = Math.min(1, (q - SLIDE_FROM) / (1 - SLIDE_FROM));
  // a Hermite curve: on at the creep's speed, into the medallion slowing down to a stop
  const start = ((CREEP / SLIDE_FROM) * (1 - SLIDE_FROM)) / (1 - CREEP);
  const eased = start * (t * t * t - 2 * t * t + t) + (3 * t * t - 2 * t * t * t);
  return CREEP + (1 - CREEP) * eased;
}

const percent = (value: number) => `${(value * 100).toFixed(3)}%`;

/** What is painted over what: the medallion and the end ring over the riding turns, then the rest. */
const LAYER = { later: 1, leaving: 2, now: 3, next: 4, top: 5, flash: 6, badge: 7 } as const;

export function TurnBar({
  turns: live,
  now,
  epoch,
  over,
  box,
  unit,
}: {
  readonly turns: Turns;
  /** Game time (it stands still while the fight is paused, and so does the bar). */
  readonly now: number;
  readonly epoch: number;
  /** The level is over: the bar keeps what it showed then (the end clears the guardian's move). */
  readonly over: boolean;
  readonly box: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly unit: number;
}) {
  const motion = useRef<Motion | null>(null);

  // one step of the ride (a second render at the same moment changes nothing)
  let m = motion.current;
  if (!m || m.epoch !== epoch) {
    m = {
      epoch,
      index: live.index,
      kind: live.kind,
      q: share(live, now),
      lag: 0,
      at: now,
      leaving: null,
      changedAt: -Infinity,
      secret: new Set(),
      shown: live,
    };
    motion.current = m;
  } else {
    const dt = Math.max(0, now - m.at);
    m.at = now;
    if (!over) {
      m.shown = live;
      if (live.index !== m.index) {
        const step = live.index - m.index;
        m.leaving = step > 0 ? { turn: m.index, kind: m.kind, at: now, q: m.q } : null;
        // the ring that was still on its way goes on from where it was
        m.lag = step === 1 ? Math.min(0, rideOf(m.q) + m.lag - 1) : 0;
        m.index = live.index;
        m.kind = live.kind;
        m.q = share(live, now);
        m.changedAt = now;
      } else if (dt > 0) {
        // follow the turn's clock as things stand now (its end may move)
        m.q += (share(live, now) - m.q) * (1 - Math.exp(-dt / FOLLOW_MS));
      }
    }
    // what is still moving finishes, even when the level is over
    m.lag *= Math.exp(-dt / CATCH_UP_MS);
    if (m.lag > -0.003) m.lag = 0;
  }
  const state = m;
  const turns = state.shown;
  turns.next.forEach((turn, i) => {
    if (turn.hidden) state.secret.add(state.index + i + 1);
  });

  const ride = rideOf(state.q) + state.lag;
  const timed = Number.isFinite(turns.until) || turns.life !== null;
  const secondsLeft =
    Number.isFinite(turns.until) && !over
      ? Math.max(0, Math.ceil((turns.until - now) / 1000))
      : null;
  // a turn measured in the guardian's life: its next move comes at this share of it (in %)
  const lifeAt = turns.life && !over ? Math.round(turns.life.at * 100) : null;
  const leaving =
    state.leaving && now - state.leaving.at < LEAVE_MS && now >= state.leaving.at
      ? state.leaving
      : null;

  const name = (kind: TurnKind, hidden: boolean) =>
    hidden ? pl.lab.golem.turns.hidden : pl.lab.golem.turns.names[kind];
  const label = pl.lab.golem.turns.label(
    name(turns.kind, false),
    secondsLeft,
    turns.next.map((turn) => name(turn.kind, turn.hidden)),
    lifeAt,
  );

  const upcoming = (r: number): Item | null => {
    const turn = turns.next[r - 1];
    if (!turn) return null;
    return {
      turn: state.index + r,
      kind: turn.kind,
      hidden: turn.hidden,
      pos: r - ride,
      role: r === 1 ? 'next' : 'later',
      dark: 0,
      fade: 1,
    };
  };
  // in the page in the order of the turns (a node moved in the page would start its animations
  // again); painted by LAYER: the later turns, the one that ended, the one going on, and the next
  // over them (it slides into the medallion over the turn ending)
  const items: Item[] = [];
  if (leaving) {
    items.push({
      turn: leaving.turn,
      kind: leaving.kind,
      hidden: false,
      pos: 0,
      role: 'leaving',
      dark: leaving.q,
      fade: 1 - (now - leaving.at) / LEAVE_MS,
    });
  }
  items.push({
    turn: state.index,
    kind: turns.kind,
    hidden: false,
    pos: Math.max(0, -ride),
    role: 'now',
    dark: timed ? state.q : 0,
    fade: 1,
  });
  for (let r = 1; r <= turns.next.length; r++) {
    const item = upcoming(r);
    if (item) items.push(item);
  }

  const ringSize = (r: number) => (2 * r) / ART.ring.hole;
  const next = items.find((item) => item.role === 'next');

  return (
    <div
      className={styles.bar}
      style={{ left: box.x, top: box.y, width: box.w, height: box.h, ['--u' as string]: unit }}
      role="img"
      aria-label={label}
    >
      <img className={styles.track} src={ART.track} alt="" draggable={false} />
      {items.map((item) => {
        const x = along(XS, item.pos, true);
        const y = along(YS, item.pos);
        const r = along(RS, item.pos);
        // past the last ring a turn sinks into the end ring
        const sink = item.pos > 4.3 ? Math.max(0, Math.min(1, (4.95 - item.pos) / 0.65)) : 1;
        const leavingScale = item.role === 'leaving' ? 0.82 + 0.18 * item.fade : 1;
        // a question mark that shows its move turns round (only while it is still ahead)
        const shown =
          (item.role === 'next' || item.role === 'later') &&
          !item.hidden &&
          item.kind !== 'attack' &&
          state.secret.has(item.turn);
        const style: CSSProperties = {
          left: percent(x / ART.w),
          top: percent(y / ART.h),
          width: percent(ringSize(r) / ART.w),
          opacity: Math.max(0, Math.min(1, sink * item.fade)),
          transform: `translate(-50%, -50%) scale(${leavingScale})`,
          zIndex: LAYER[item.role],
        };
        return (
          <div
            key={`${item.role === 'leaving' ? 'left' : 'turn'}-${item.turn}`}
            className={cx(
              styles.item,
              item.role === 'now' && styles.itemNow,
              item.role === 'leaving' && styles.itemLeaving,
            )}
            style={style}
          >
            <div
              className={styles.disc}
              style={{
                width: percent(DISC * ART.ring.hole),
                height: percent(DISC * ART.ring.hole),
              }}
            >
              <img
                key={item.hidden ? 'secret' : 'shown'}
                className={cx(styles.paint, shown && styles.reveal)}
                src={item.hidden ? ART.hidden : ART.icons[item.kind]}
                alt=""
                draggable={false}
              />
              {item.dark > 0 && (
                <span className={styles.shade} style={{ ['--turn' as string]: item.dark }} />
              )}
            </div>
            <img
              className={styles.ring}
              src={ART.ring.url}
              alt=""
              draggable={false}
              style={{ opacity: Math.max(0, Math.min(1, item.pos * 1.6)) }}
            />
          </div>
        );
      })}
      <img
        className={styles.top}
        src={ART.top}
        alt=""
        draggable={false}
        style={{ zIndex: LAYER.top }}
      />
      {now - state.changedAt < FLASH_MS && (
        <span
          key={state.changedAt}
          className={styles.flash}
          style={{
            left: percent(ART.now.x / ART.w),
            top: percent(ART.now.y / ART.h),
            width: percent((ART.now.r * 3.4) / ART.w),
            zIndex: LAYER.flash,
          }}
        />
      )}
      {next && secondsLeft !== null && secondsLeft > 0 && (
        <span
          className={cx(styles.badge, secondsLeft <= 3 && styles.badgeSoon)}
          style={{
            left: percent((along(XS, next.pos, true) + along(RS, next.pos) * 0.78) / ART.w),
            top: percent((along(YS, next.pos) - along(RS, next.pos) * 0.82) / ART.h),
            zIndex: LAYER.badge,
          }}
        >
          {pl.lab.golem.turns.badge(secondsLeft)}
        </span>
      )}
      {next && lifeAt !== null && (
        <span
          className={cx(
            styles.badge,
            styles.badgeLife,
            (turns.life?.done ?? 0) >= 0.85 && styles.badgeSoon,
          )}
          style={{
            left: percent((along(XS, next.pos, true) + along(RS, next.pos) * 0.78) / ART.w),
            top: percent((along(YS, next.pos) - along(RS, next.pos) * 0.82) / ART.h),
            zIndex: LAYER.badge,
          }}
        >
          {pl.lab.golem.turns.lifeBadge(lifeAt)}
        </span>
      )}
    </div>
  );
}
