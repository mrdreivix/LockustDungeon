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
  KEEPER_FIRST_MOVE_MS,
  KEEPER_HOLD_SHARE,
  KEEPER_HP,
  KEEPER_MOVE_GAP_MS,
  keeperLevel,
  lessonHolds,
  litWeakPoint,
  MOVE_AFTER_STAGGER_MS,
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

/** Time alone, in 50 ms steps from `from`, until the keeper begins a move. */
function untilMove(state: GolemState, from: number): { state: GolemState; at: number } {
  let s = state;
  for (let at = from; at < from + 60_000; at += 50) {
    const step = golemAdvance(s, at);
    s = step.state;
    if (kinds(step).includes('move')) return { state: s, at };
  }
  throw new Error('no move');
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

  it('has more life and more time than a level, and his moves come closer together', () => {
    const plan = keeperLevel();
    assert.equal(plan.guardian, KEEPER);
    assert.equal(plan.maxHp, KEEPER_HP);
    assert.equal(plan.durationMs, KEEPER_FIGHT_MS);
    assert.ok(plan.maxHp > golemLevel(1).maxHp && plan.durationMs > golemLevel(1).durationMs);
    assert.equal(plan.maxShield, golemLevel(1).maxShield);
    assert.deepEqual(plan.lesson, {
      moves: 4,
      holdHp: Math.round(KEEPER_HP * KEEPER_HOLD_SHARE),
    });
    const first = untilMove(keeper(), T0);
    assert.equal(first.at, T0 + KEEPER_FIRST_MOVE_MS);
    assert.ok(KEEPER_FIRST_MOVE_MS < golemLevel(1).firstMoveMs);
    const over = untilMoveDone(first.state, first.at + 50);
    assert.equal(over.state.nextMoveAt, over.at + KEEPER_MOVE_GAP_MS);
    assert.ok(KEEPER_MOVE_GAP_MS < golemLevel(1).moveGapMs);
  });

  it('shows every kind of move once, in the lesson’s order, then from the first again', () => {
    assert.deepEqual(guardianMoves('keeper', 1), ['turbo', 'heal', 'volley', 'dark']);
    let s = keeper();
    let at = T0;
    const seen: MoveKind[] = [];
    for (let move = 0; move < 5; move++) {
      const started = untilMove(s, at);
      seen.push(started.state.move?.kind ?? 'turbo');
      const over = untilMoveDone(started.state, started.at + 50);
      s = over.state;
      at = over.at + 50;
    }
    assert.deepEqual(seen, ['turbo', 'heal', 'volley', 'dark', 'turbo']);
  });

  it('keeps his last life until he has shown all his moves and the last one is over', () => {
    const plan = keeperLevel();
    const hold = plan.lesson?.holdHp ?? 0;
    let s = keeper(MIGHTY);
    let at = T0 + 100;
    // blows that would take ten times his life: he stays standing on his last life
    for (let tap = 0; tap < 40; tap++, at += 60) {
      const step = golemTap(s, at, false);
      assert.ok(!kinds(step).includes('won'));
      s = step.state;
    }
    assert.equal(s.hp, hold);
    assert.ok(lessonHolds(s));
    // he goes through his moves (the player stops none of them)
    for (let move = 0; move < 4; move++) {
      const started = untilMove(s, at);
      assert.ok(lessonHolds(started.state));
      const over = untilMoveDone(started.state, started.at + 50);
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
    for (let at = T0 + 100; at < T0 + 60_000 && starts.length < 4; at += 50) {
      const step = golemTap(s, at, litWeakPointAt(s, at));
      s = step.state;
      if (kinds(step).includes('move')) starts.push(at);
      // nobody stops his moves: they end by themselves
    }
    assert.equal(starts.length, 4);
    // each comes on time, though he is stunned then (at most the moment a guardian gathers
    // itself after its shield is back)
    assert.ok((starts[0] ?? 0) - T0 <= KEEPER_FIRST_MOVE_MS + MOVE_AFTER_STAGGER_MS + 50);
    assert.ok((starts[3] ?? 0) - T0 < 60_000);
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

  it('the turn bar shows his next move, the ones after it are a surprise', () => {
    const turns = golemTurns(keeper(), T0);
    assert.equal(turns.kind, 'attack');
    assert.deepEqual(
      turns.next.map((turn) => (turn.hidden ? '?' : turn.kind)),
      ['turbo', 'attack', '?', 'attack', '?'],
    );
  });
});
