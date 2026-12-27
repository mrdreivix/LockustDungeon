import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  golemAdvance,
  golemLevel,
  golemTap,
  guardianFor,
  GUARDIANS,
  KEEPER,
  KEEPER_FIGHT_MS,
  KEEPER_HOLD_SHARE,
  KEEPER_HP,
  KEEPER_MOVES_AT,
  keeperLevel,
  LESSON_GAP_MS,
  lessonHolds,
  litWeakPoint,
  startGolemFight,
  type GolemState,
  type GolemStep,
  type GolemTuning,
} from './golemFight';
import { guardianMoves, type MoveKind } from './guardianMoves';
import { golemTurns } from './guardianTurns';

const TUNING: GolemTuning = { strength: 10, agility: 0, comboMs: 0 };
/** Strong enough to take the whole of his life in a few taps. */
const MIGHTY: GolemTuning = { strength: 1000, agility: 0, comboMs: 0 };
const T0 = 1000;

const kinds = (step: GolemStep) => step.events.map((event) => event.kind);
/** Whether the weak point is lit (the player always hits it when it is). */
const litWeakPointAt = (state: GolemState, at: number) => litWeakPoint(state, at) !== null;

function keeper(tuning: GolemTuning = TUNING): GolemState {
  return startGolemFight(keeperLevel(), tuning, 7, T0);
}

/** His life down to a share of it (as if the player had hit him that much). */
function downTo(state: GolemState, share: number): GolemState {
  return { ...state, hp: Math.round(state.plan.maxHp * share) };
}

/** Time alone, in 50 ms steps from `from`, until he begins a move (null: none by `limit`). */
function untilMove(
  state: GolemState,
  from: number,
  limit = 60_000,
): { state: GolemState; at: number } | null {
  let s = state;
  for (let at = from; at < from + limit; at += 50) {
    const step = golemAdvance(s, at);
    s = step.state;
    if (kinds(step).includes('move')) return { state: s, at };
  }
  return null;
}

/** Time alone until the move going on is over (nobody stops any of it). */
function untilMoveDone(state: GolemState, from: number): { state: GolemState; at: number } {
  let s = state;
  for (let at = from; at < from + 60_000; at += 50) {
    const step = golemAdvance(s, at);
    s = step.state;
    if (kinds(step).includes('moveDone')) return { state: s, at };
  }
  throw new Error('the move never ended');
}

describe('Klucznik – the keeper in the cellar', () => {
  it('is not one of the lands’ guardians', () => {
    assert.ok(!GUARDIANS.includes(KEEPER));
    for (let level = 1; level <= 20; level++) assert.notEqual(guardianFor(level).id, 'keeper');
    assert.equal(golemLevel(1).lesson, null);
  });

  it('has much more life and time than a level', () => {
    const plan = keeperLevel();
    assert.equal(plan.guardian, KEEPER);
    assert.equal(plan.maxHp, KEEPER_HP);
    assert.equal(plan.durationMs, KEEPER_FIGHT_MS);
    assert.ok(plan.maxHp > 5 * golemLevel(1).maxHp && plan.durationMs > golemLevel(1).durationMs);
    assert.equal(plan.maxShield, golemLevel(1).maxShield);
    assert.deepEqual(plan.lesson, {
      at: [0.8, 0.6, 0.4, 0.2],
      holdHp: Math.round(KEEPER_HP * KEEPER_HOLD_SHARE),
    });
  });

  it('makes no moves with time alone: they come with the life he loses', () => {
    assert.equal(untilMove(keeper(), T0, 100_000), null);
    // a fifth of his life gone: his first move
    const first = untilMove(downTo(keeper(), 0.8), T0);
    assert.equal(first?.state.move?.kind, 'turbo');
    // not before a moment of the fight has passed
    assert.equal(first?.at, T0 + LESSON_GAP_MS);
    // a little less than that: still nothing
    assert.equal(untilMove(downTo(keeper(), 0.81), T0, 30_000), null);
  });

  it('shows every kind of move once, each at its share of his life, in the lesson’s order', () => {
    assert.deepEqual(guardianMoves('keeper', 1), ['turbo', 'heal', 'volley', 'dark']);
    let s = keeper();
    let at = T0;
    const seen: MoveKind[] = [];
    for (const share of KEEPER_MOVES_AT) {
      // above the share nothing comes …
      assert.equal(untilMove(downTo(s, share + 0.02), at, 5000), null);
      // … at it, the next move
      const started = untilMove(downTo(s, share), at);
      assert.ok(started);
      seen.push(started.state.move?.kind ?? 'turbo');
      const over = untilMoveDone(started.state, started.at + 50);
      // the next one waits for its own share
      assert.equal(over.state.nextMoveAt, Infinity);
      s = over.state;
      at = over.at + 50;
    }
    assert.deepEqual(seen, ['turbo', 'heal', 'volley', 'dark']);
    // after the last one, no more moves however low his life
    assert.equal(untilMove(downTo(s, 0.15), at, 60_000), null);
  });

  it('keeps his last life until he has shown all his moves and the last one is over', () => {
    const plan = keeperLevel();
    const hold = plan.lesson?.holdHp ?? 0;
    let s = keeper(MIGHTY);
    let at = T0 + 100;
    // blows that would take his life many times over: he stays standing on his last life
    for (let tap = 0; tap < 40; tap++, at += 60) {
      const step = golemTap(s, at, false);
      assert.ok(!kinds(step).includes('won'));
      s = step.state;
    }
    assert.equal(s.hp, hold);
    assert.ok(lessonHolds(s));
    // down so low, his moves come one after another (the player stops none of them, but keeps
    // him down to his last life; the first ones may have come while he was being hit)
    for (let guard = 0; guard < 10 && (s.movesMade < 4 || s.move); guard++) {
      if (!s.move) {
        const started = untilMove(downTo(s, KEEPER_HOLD_SHARE), at);
        assert.ok(started && lessonHolds(started.state));
        s = started.state;
        at = started.at + 50;
      }
      const over = untilMoveDone(s, at);
      s = over.state;
      at = over.at + 50;
      // healing orbs may give him back some of his life, never above the whole of it
      assert.ok(s.hp >= hold && s.hp <= plan.maxHp);
    }
    assert.equal(s.movesMade, 4);
    assert.ok(!lessonHolds(s));
    // now he can be beaten
    let won = false;
    for (let tap = 0; tap < 40 && !won; tap++, at += 60) {
      const step = golemTap(s, at, false);
      won = kinds(step).includes('won');
      s = step.state;
    }
    assert.ok(won);
    assert.equal(s.hp, 0);
    assert.equal(s.result?.won, true);
  });

  it('keeps his lesson’s pace: when a move is due, he shakes off a stun to make it', () => {
    // the player breaks his shield again and again, as fast as it comes back
    let s = keeper(MIGHTY);
    const starts: number[] = [];
    for (let at = T0 + 100; at < T0 + 90_000 && starts.length < 4; at += 50) {
      const step = golemTap(s, at, litWeakPointAt(s, at));
      s = step.state;
      if (kinds(step).includes('move')) starts.push(at);
    }
    assert.equal(starts.length, 4);
    // a guardian of the lands, stunned the same way, puts its moves off
    let g = startGolemFight(golemLevel(1), MIGHTY, 7, T0);
    let moved = false;
    for (let at = T0 + 100; at < T0 + 20_000 && !moved && !g.result; at += 50) {
      const step = golemTap(g, at, litWeakPointAt(g, at));
      g = step.state;
      moved = kinds(step).includes('move');
    }
    assert.ok(!moved);
  });

  it('a guardian of the lands has no lesson: it falls as soon as its life runs out', () => {
    let s = startGolemFight(golemLevel(1), MIGHTY, 7, T0);
    let won = false;
    for (let tap = 0, at = T0 + 100; tap < 40 && !won; tap++, at += 60) {
      const step = golemTap(s, at, false);
      won = kinds(step).includes('won');
      s = step.state;
    }
    assert.ok(won);
    assert.equal(s.movesMade, 0);
  });

  it('the turn bar measures the player’s turn in his life, and ends with the last move', () => {
    const fresh = golemTurns(keeper(), T0);
    assert.equal(fresh.kind, 'attack');
    assert.equal(fresh.until, Infinity);
    assert.deepEqual(fresh.life, { done: 0, at: 0.8 });
    assert.deepEqual(
      fresh.next.map((turn) => (turn.hidden ? '?' : turn.kind)),
      ['turbo', 'attack', '?', 'attack', '?'],
    );
    // half of the way to his first move
    assert.equal(golemTurns(downTo(keeper(), 0.9), T0).life?.done, 0.5);
    // during a move the turn is one of time
    const started = untilMove(downTo(keeper(), 0.8), T0);
    assert.ok(started);
    const during = golemTurns(started.state, started.at);
    assert.equal(during.kind, 'turbo');
    assert.equal(during.life, null);
    assert.ok(Number.isFinite(during.until));
    // after it, the way to the next share starts from his first one
    const over = untilMoveDone(started.state, started.at + 50);
    const after = golemTurns(downTo(over.state, 0.7), over.at);
    assert.equal(after.life?.at, 0.6);
    assert.ok(Math.abs((after.life?.done ?? 0) - 0.5) < 1e-9);
    // his last turns: the dark, then the player's, and nothing after it
    let s = over.state;
    let at = over.at + 50;
    for (const share of KEEPER_MOVES_AT.slice(1)) {
      const next = untilMove(downTo(s, share), at);
      assert.ok(next);
      if (share === 0.2) {
        assert.deepEqual(
          golemTurns(next.state, next.at).next.map((turn) => turn.kind),
          ['attack'],
        );
      }
      const done = untilMoveDone(next.state, next.at + 50);
      s = done.state;
      at = done.at + 50;
    }
    const last = golemTurns(s, at);
    assert.equal(last.kind, 'attack');
    assert.deepEqual(last.next, []);
    assert.equal(last.life, null);
  });
});
