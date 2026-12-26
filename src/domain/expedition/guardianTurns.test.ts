import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  golemAdvance,
  golemCast,
  golemPopOrb,
  golemUnleash,
  MOVE_AFTER_STAGGER_MS,
  startGolemLevel,
  type GolemState,
  type GolemStep,
  type LevelStart,
} from './golemFight';
import { FIRST_MOVE_MS, MOVE_GAP_MS, type HealMove } from './guardianMoves';
import { golemTurns, moveEnd, nextMoveAt } from './guardianTurns';

const TUNING = { strength: 10, agility: 0, comboMs: 0 };
const T0 = 1000;

const kinds = (step: GolemStep) => step.events.map((event) => event.kind);

function level(n: number, start: LevelStart = {}): GolemState {
  return startGolemLevel(n, TUNING, 99, T0, start);
}

/** Time alone, in 50 ms steps from `from`, until the guardian begins a move. */
function untilMove(state: GolemState, from = T0): { state: GolemState; at: number } {
  let s = state;
  for (let at = from; at < from + 60_000; at += 50) {
    const step = golemAdvance(s, at);
    s = step.state;
    if (kinds(step).includes('move')) return { state: s, at };
  }
  throw new Error('no move');
}

const shape = (state: GolemState, now: number) =>
  golemTurns(state, now).next.map((turn) => (turn.hidden ? '?' : turn.kind));

describe('Strażnicy – the turn bar', () => {
  it('begins with the player’s turn, until the guardian’s first move', () => {
    const turns = golemTurns(level(1), T0);
    assert.equal(turns.index, 0);
    assert.equal(turns.kind, 'attack');
    assert.equal(turns.from, T0);
    assert.equal(turns.until, T0 + FIRST_MOVE_MS);
    assert.equal(turns.next.length, 5);
    // the golem has one move: the turbo blow; only the next one shows
    assert.deepEqual(shape(level(1), T0), ['turbo', 'attack', '?', 'attack', '?']);
  });

  it('follows the guardian’s own order of moves', () => {
    const dragon = golemTurns(level(5), T0).next;
    assert.deepEqual(
      dragon.map((turn) => turn.kind),
      ['dark', 'attack', 'volley', 'attack', 'turbo'],
    );
    assert.deepEqual(
      dragon.map((turn) => turn.hidden),
      [false, false, true, false, true],
    );
  });

  it('makes a move a turn of its own, over when the move is over at the latest', () => {
    const { state, at } = untilMove(level(1));
    const turns = golemTurns(state, at);
    assert.equal(turns.index, 1);
    assert.equal(turns.kind, 'turbo');
    assert.equal(turns.from, at);
    assert.equal(state.move?.kind, 'turbo');
    assert.equal(turns.until, state.move?.kind === 'turbo' ? state.move.until : NaN);
    // the move going on is not ahead any more: the next one shows now
    assert.deepEqual(shape(state, at), ['attack', 'turbo', 'attack', '?', 'attack']);
    // a volley lasts until its last shard has landed
    const beetle = untilMove(level(3));
    const volley = beetle.state.move;
    assert.equal(volley?.kind, 'volley');
    const last = volley?.kind === 'volley' ? volley.shots[volley.shots.length - 1] : undefined;
    assert.ok(last && volley?.kind === 'volley');
    assert.equal(golemTurns(beetle.state, beetle.at).until, last.arriveAt + volley.late);
    assert.equal(moveEnd(volley), last.arriveAt + volley.late);
  });

  it('starts the player’s next turn when the move ends – early, when it was stopped whole', () => {
    const { state, at } = untilMove(level(2));
    assert.equal(state.move?.kind, 'heal');
    const heal = state.move as HealMove;
    let s = state;
    const popAt = at + 400;
    for (const orb of heal.orbs) s = golemPopOrb(s, orb.id, popAt).state;
    assert.equal(s.move, null);
    const turns = golemTurns(s, popAt);
    assert.equal(turns.index, 2);
    assert.equal(turns.kind, 'attack');
    assert.equal(turns.from, popAt);
    assert.equal(turns.until, popAt + MOVE_GAP_MS[0]);
    assert.ok(turns.until < heal.until + MOVE_GAP_MS[0]);
  });

  it('pushes the end of the player’s turn back while the guardian is stunned or frozen', () => {
    // the lantern's light breaks the shield just before the first move would come
    const stunAt = T0 + FIRST_MOVE_MS - 300;
    const stunned = golemUnleash(level(1, { lantern: 100 }), stunAt).state;
    assert.ok(stunned.brokenUntil !== null);
    const until = golemTurns(stunned, stunAt).until;
    assert.equal(until, stunned.brokenUntil + MOVE_AFTER_STAGGER_MS);
    assert.ok(until > T0 + FIRST_MOVE_MS);
    // and the move does come then
    assert.equal(untilMove(stunned, stunAt).at, Math.ceil((until - stunAt) / 50) * 50 + stunAt);
    // Mróz just before the move holds it until the frost is over
    const frozen = golemCast(level(1, { lantern: 100 }), 'frost', stunAt).state;
    assert.ok(frozen.frost);
    assert.equal(golemTurns(frozen, stunAt).until, frozen.frost.until);
    assert.equal(nextMoveAt(frozen, frozen.frost.until + 1), T0 + FIRST_MOVE_MS);
    // a stun early in the turn does not move its end
    const early = golemUnleash(level(1, { lantern: 100 }), T0 + 100).state;
    assert.equal(golemTurns(early, T0 + 100).until, T0 + FIRST_MOVE_MS);
  });

  it('shows each next move as the one before it begins', () => {
    // the golem of the second round: turbo, volley, heal
    let s = level(6);
    assert.deepEqual(shape(s, T0), ['turbo', 'attack', '?', 'attack', '?']);
    const first = untilMove(s);
    s = first.state;
    assert.deepEqual(shape(s, first.at), ['attack', 'volley', 'attack', '?', 'attack']);
    // the turbo lands; the player's turn; then the volley, and the heal shows
    const turbo = s.move;
    assert.equal(turbo?.kind, 'turbo');
    const landed = golemAdvance(s, turbo?.kind === 'turbo' ? turbo.until : 0);
    assert.equal(golemTurns(landed.state, landed.state.turnFrom).index, 2);
    const second = untilMove(landed.state, landed.state.turnFrom + 50);
    assert.equal(second.state.move?.kind, 'volley');
    assert.equal(golemTurns(second.state, second.at).index, 3);
    assert.deepEqual(shape(second.state, second.at), ['attack', 'heal', 'attack', '?', 'attack']);
  });

  it('is one long turn of the player’s in a calm level, and stands still when a level is over', () => {
    const calm = golemTurns(level(1, { calm: true }), T0 + 9000);
    assert.equal(calm.kind, 'attack');
    assert.equal(calm.until, Infinity);
    assert.deepEqual(calm.next, []);
    // the clock runs out with nobody fighting
    let s = level(1);
    for (let at = T0; at <= T0 + 60_000 && !s.result; at += 100) s = golemAdvance(s, at).state;
    assert.equal(s.result?.won, false);
    assert.equal(golemTurns(s, T0 + 70_000).until, Infinity);
  });
});
