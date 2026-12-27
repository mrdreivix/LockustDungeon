import { MOVE_AFTER_STAGGER_MS, type GolemState } from './golemFight';
import { guardianMoves, type GuardianMove, type MoveKind } from './guardianMoves';

/*
 * The turns of a guardian's level, for the bar over the fight: the player's own turns (the
 * guardian only stands there and takes the blows) and the guardian's moves between them, one
 * after another — attack, move, attack, move… The moves come in the guardian's own order, so the
 * turns ahead are known, but only its next move shows what it is; the ones after it are still a
 * question mark.
 *
 * A turn's end is how things stand now: the guardian's move ends early when the player stops all
 * of it, and its next move waits while it is stunned or frozen.
 *
 * A teaching guardian (the keeper) makes its moves as it loses life: the player's turn before its
 * next move lasts until its life is down to that move's share, so the turn is measured in life
 * taken, not in time — and after its last move there are no more turns of its.
 */

export type TurnKind = 'attack' | MoveKind;

export interface UpcomingTurn {
  readonly kind: TurnKind;
  /** A move further off than the guardian's next one: what it is stays a secret. */
  readonly hidden: boolean;
}

export interface Turns {
  /** The turn going on, counted in the level from 0 (the player's first; moves are the odd ones). */
  readonly index: number;
  readonly kind: TurnKind;
  /** When it began, and when it ends as things stand (Infinity: not while the level lasts). */
  readonly from: number;
  readonly until: number;
  /** The turns after it, nearest first. */
  readonly next: readonly UpcomingTurn[];
  /**
   * A turn that lasts until the guardian's life is down to `at` (a share of its life): how much of
   * the way there is done (0…1). Null for a turn of time.
   */
  readonly life: { readonly done: number; readonly at: number } | null;
}

/** How many turns the bar shows after the one going on. */
export const TURNS_AHEAD = 5;

/** When the guardian's next move can come: not before it is back on its feet and thawed. */
export function nextMoveAt(state: GolemState, now: number): number {
  let at = state.nextMoveAt;
  if (state.brokenUntil !== null) at = Math.max(at, state.brokenUntil + MOVE_AFTER_STAGGER_MS);
  if (state.frost && now < state.frost.until) at = Math.max(at, state.frost.until);
  return at;
}

/** When a move is over at the latest (a volley: when its last shard has landed). */
export function moveEnd(move: GuardianMove): number {
  if (move.kind !== 'volley') return move.until;
  const last = move.shots[move.shots.length - 1];
  return last ? last.arriveAt + move.late : move.from;
}

export function golemTurns(state: GolemState, now: number, ahead = TURNS_AHEAD): Turns {
  const index = state.move ? 2 * state.movesMade - 1 : 2 * state.movesMade;
  const kind: TurnKind = state.move?.kind ?? 'attack';
  // a calm level is one long turn of the player's; an ended one stands still
  if (state.calm) {
    return { index, kind, from: state.turnFrom, until: Infinity, next: [], life: null };
  }
  const until = state.result ? Infinity : state.move ? moveEnd(state.move) : nextMoveAt(state, now);
  const kinds = guardianMoves(state.plan.guardian.id, state.plan.level);
  const lesson = state.plan.lesson;
  const next: UpcomingTurn[] = [];
  let shown = false;
  for (let turn = index + 1; turn <= index + ahead; turn++) {
    // a lesson ends with the player's turn after its last move
    if (lesson && turn > 2 * lesson.at.length) break;
    if (turn % 2 === 0) {
      next.push({ kind: 'attack', hidden: false });
    } else {
      // turn 2n + 1 is the guardian's move number n (from 0)
      const move = kinds[((turn - 1) / 2) % kinds.length] ?? 'turbo';
      next.push({ kind: move, hidden: shown });
      shown = true;
    }
  }
  return { index, kind, from: state.turnFrom, until, next, life: lifeTurn(state) };
}

/** The player's turn before a teaching guardian's next move, measured in the life it lost. */
function lifeTurn(state: GolemState): Turns['life'] {
  const at = state.plan.lesson?.at;
  const cue = at?.[state.movesMade];
  if (!at || cue === undefined || state.move || state.result) return null;
  // once its move is due, the turn ends with the time left (nextMoveAt)
  if (Number.isFinite(state.nextMoveAt)) return null;
  const from = state.movesMade === 0 ? 1 : (at[state.movesMade - 1] ?? 1);
  const life = state.hp / state.plan.maxHp;
  return { done: Math.max(0, Math.min(1, (from - life) / Math.max(0.001, from - cue))), at: cue };
}
