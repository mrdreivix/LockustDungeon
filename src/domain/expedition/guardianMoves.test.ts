import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  canCast,
  canUnleash,
  golemAdvance,
  golemCast,
  golemFindLight,
  golemGuard,
  golemLevel,
  golemPopOrb,
  golemTap,
  golemTimeLeft,
  golemTrace,
  golemTraceLift,
  golemUnleash,
  isBroken,
  MOVE_AFTER_STAGGER_MS,
  isDark,
  LANTERN_GAIN,
  litWeakPoint,
  startGolemLevel,
  tapBase,
  type GolemEvent,
  type GolemState,
  type GolemStep,
  type LevelStart,
} from './golemFight';
import {
  COUNTER_TAPS,
  FIRST_MOVE_MS,
  guardianMoves,
  HEAL_ORB_SHARE,
  HEAL_ORBS,
  makeMove,
  MOVE_GAP_MS,
  RUNES,
  runeSize,
  SHOT_COST_MS,
  TURBO_COST_MS,
  VOLLEY_SHOTS,
  WHIFF_MS,
  type GuardianMove,
  type HealMove,
  type VolleyMove,
} from './guardianMoves';

const TUNING = { strength: 10, agility: 0, comboMs: 0 };
const T0 = 1000;

const kinds = (step: GolemStep) => step.events.map((event) => event.kind);
const done = (step: GolemStep) =>
  step.events.find(
    (event): event is Extract<GolemEvent, { kind: 'moveDone' }> => event.kind === 'moveDone',
  );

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

function moveOf<K extends GuardianMove['kind']>(
  state: GolemState,
  kind: K,
): Extract<GuardianMove, { kind: K }> {
  const move = state.move;
  assert.equal(move?.kind, kind);
  return move as Extract<GuardianMove, { kind: K }>;
}

describe('Strażnicy – the guardian’s moves', () => {
  it('come in each guardian’s order, the first some seconds into the level', () => {
    const { state, at } = untilMove(level(1));
    assert.equal(at, T0 + FIRST_MOVE_MS);
    assert.equal(state.move?.kind, 'turbo');
    assert.equal(untilMove(level(2)).state.move?.kind, 'heal');
    assert.equal(untilMove(level(3)).state.move?.kind, 'volley');
    assert.equal(untilMove(level(4)).state.move?.kind, 'turbo');
    assert.equal(untilMove(level(5)).state.move?.kind, 'dark');
    assert.deepEqual(guardianMoves('dragon', 5), ['dark', 'volley', 'turbo']);
    // the second round of guardians has more moves
    assert.ok(guardianMoves('golem', 6).includes('volley'));
    assert.ok(guardianMoves('golem', 6).includes('heal'));
  });

  it('never start while the shield is broken or the guardian frozen', () => {
    // the lantern's light breaks the shield just before the first move would come
    let s = level(1, { lantern: 100 });
    s = golemUnleash(s, T0 + FIRST_MOVE_MS - 100).state;
    assert.ok(isBroken(s, T0 + FIRST_MOVE_MS));
    const during = golemAdvance(s, T0 + FIRST_MOVE_MS + 500);
    assert.ok(!kinds(during).includes('move'));
    // once the shield is back, the move comes
    const later = untilMove(during.state, T0 + FIRST_MOVE_MS + 550);
    assert.ok(later.at >= (s.brokenUntil ?? 0) + MOVE_AFTER_STAGGER_MS);
    // frozen: Mróz before the first move holds it off until the frost is over
    let f = golemCast(level(1, { lantern: 100 }), 'frost', T0 + FIRST_MOVE_MS - 100).state;
    f = golemAdvance(f, T0 + FIRST_MOVE_MS + 1000).state;
    assert.equal(f.move, null);
  });

  it('wait a gap after the last one is over', () => {
    const { state, at } = untilMove(level(1));
    const turbo = moveOf(state, 'turbo');
    const landed = golemAdvance(state, turbo.until);
    assert.ok(kinds(landed).includes('turboHit'));
    assert.equal(landed.state.nextMoveAt, turbo.until + MOVE_GAP_MS[0]);
    assert.ok(at < turbo.until);
  });
});

describe('Strażnicy – the turbo blow', () => {
  it('lands when nobody draws its rune, and takes seconds off the clock', () => {
    const { state } = untilMove(level(1));
    const turbo = moveOf(state, 'turbo');
    assert.equal(turbo.nodes.length, 3);
    const before = golemTimeLeft(state, turbo.until);
    const step = golemAdvance(state, turbo.until);
    assert.ok(kinds(step).includes('turboHit'));
    assert.equal(step.state.penaltyMs, TURBO_COST_MS[0]);
    assert.equal(golemTimeLeft(step.state, turbo.until), before - TURBO_COST_MS[0]);
    assert.equal(done(step)?.clean, false);
    assert.equal(step.state.move, null);
  });

  it('is broken by drawing the rune node by node, and the guardian reels', () => {
    const { state, at } = untilMove(level(1));
    let s = state;
    const events: string[] = [];
    for (let node = 0; node < 3; node++) {
      const step = golemTrace(s, node, at + 300 + node * 200);
      s = step.state;
      events.push(...kinds(step));
    }
    assert.deepEqual(
      events.filter((kind) => kind !== 'shieldBack'),
      ['runeNode', 'runeNode', 'runeNode', 'turboBroken', 'moveDone', 'shieldBroken'],
    );
    assert.equal(s.move, null);
    assert.equal(s.penaltyMs, 0);
    assert.ok(isBroken(s, at + 800));
  });

  it('counts only the next node, and a lifted finger starts the rune again', () => {
    const { state, at } = untilMove(level(1));
    // the second node first: nothing
    let step = golemTrace(state, 1, at + 100);
    assert.equal(step.events.length, 0);
    step = golemTrace(step.state, 0, at + 200);
    assert.equal(moveOf(step.state, 'turbo').reached, 1);
    step = golemTraceLift(step.state, at + 300);
    assert.deepEqual(kinds(step), ['runeFizzle']);
    assert.equal(moveOf(step.state, 'turbo').reached, 0);
    // lifting with nothing drawn says nothing
    assert.equal(golemTraceLift(step.state, at + 400).events.length, 0);
  });

  it('stops when Mróz freezes the guardian', () => {
    const { state, at } = untilMove(level(1, { lantern: 100 }));
    const cast = golemCast(state, 'frost', at + 100);
    const step = golemAdvance(cast.state, at + 120);
    assert.ok(step.events.some((event) => event.kind === 'turboStopped' && event.by === 'frost'));
    assert.equal(done(step)?.clean, true);
    assert.equal(step.state.move, null);
    assert.equal(step.state.penaltyMs, 0);
  });

  it('has longer runes deeper down', () => {
    assert.equal(runeSize(1), 3);
    assert.equal(runeSize(4), 4);
    assert.equal(runeSize(7), 5);
    assert.equal(runeSize(12), 6);
  });
});

describe('Strażnicy – healing orbs', () => {
  it('every orb left heals the guardian, popped ones do not', () => {
    let s = level(2);
    // hurt it first (at its weak point, so that its shield breaks and the taps bite)
    for (let i = 0; i < 30; i++) {
      const at = T0 + 100 + i * 120;
      s = golemTap(s, at, litWeakPoint(s, at) !== null).state;
    }
    const hurt = s.hp;
    const { state, at } = untilMove(s, T0 + 3700);
    const heal = moveOf(state, 'heal');
    assert.equal(heal.orbs.length, HEAL_ORBS[0]);
    let step = golemPopOrb(state, 0, at + 200);
    assert.deepEqual(kinds(step), ['orbPopped']);
    assert.equal(step.state.lantern, state.lantern + LANTERN_GAIN.orb);
    // the same orb again: nothing
    assert.equal(golemPopOrb(step.state, 0, at + 250).events.length, 0);
    step = golemPopOrb(step.state, 1, at + 300);
    // keep hitting it, so that it does not regrow on its own meanwhile
    for (let t = at + 500; t < heal.until; t += 500) step = golemTap(step.state, t, false);
    const end = golemAdvance(step.state, heal.until);
    const heals = end.events.filter((event) => event.kind === 'orbHeal');
    assert.equal(heals.length, HEAL_ORBS[0] - 2);
    const each = Math.round(golemLevel(2).maxHp * HEAL_ORB_SHARE);
    assert.ok(hurt + 2 * each <= golemLevel(2).maxHp);
    const given = heals.reduce(
      (sum, event) => sum + (event.kind === 'orbHeal' ? event.amount : 0),
      0,
    );
    assert.equal(given, 2 * each);
    assert.equal(end.state.move, null);
  });

  it('ends at once when every orb is popped', () => {
    const { state, at } = untilMove(level(2));
    const heal = moveOf(state, 'heal');
    let step: GolemStep = { state, events: [] };
    for (const orb of heal.orbs) step = golemPopOrb(step.state, orb.id, at + 200 + orb.id * 100);
    assert.equal(done(step)?.clean, true);
    assert.equal(step.state.move, null);
    // nothing heals it at the time the orbs would have gone back
    const later = golemAdvance(step.state, heal.until + 10);
    assert.ok(!kinds(later).includes('orbHeal'));
  });

  it('never heals past the guardian’s whole life', () => {
    const { state } = untilMove(level(2));
    const heal = moveOf(state, 'heal') as HealMove;
    const end = golemAdvance(state, heal.until);
    assert.equal(end.state.hp, golemLevel(2).maxHp);
  });
});

describe('Strażnicy – a volley of shards', () => {
  it('shards nobody knocks away get through one by one, each costing time', () => {
    const { state } = untilMove(level(3));
    const volley = moveOf(state, 'volley');
    assert.equal(volley.shots.length, VOLLEY_SHOTS[0]);
    // to the three lanes, never the same one twice in a row
    for (let i = 1; i < volley.shots.length; i++) {
      assert.notEqual(volley.shots[i]?.lane, volley.shots[i - 1]?.lane);
    }
    const last = volley.shots.at(-1);
    assert.ok(last);
    const end = golemAdvance(state, last.arriveAt + 1000);
    assert.equal(kinds(end).filter((kind) => kind === 'shotFired').length, VOLLEY_SHOTS[0]);
    assert.equal(kinds(end).filter((kind) => kind === 'shotHit').length, VOLLEY_SHOTS[0]);
    assert.equal(end.state.penaltyMs, VOLLEY_SHOTS[0] * SHOT_COST_MS);
    assert.equal(done(end)?.clean, false);
    assert.equal(end.state.move, null);
  });

  it('all shards knocked away: the volley ends clean with the last one', () => {
    const { state } = untilMove(level(3));
    const volley = moveOf(state, 'volley');
    let step: GolemStep = { state, events: [] };
    for (const shot of volley.shots) step = golemGuard(step.state, shot.arriveAt - 100, shot.id);
    assert.equal(done(step)?.clean, true);
    assert.equal(step.state.penaltyMs, 0);
  });

  it('a tap right on time sends a shard back, a bit early only knocks it away', () => {
    const { state } = untilMove(level(3));
    const volley = moveOf(state, 'volley') as VolleyMove;
    const [first, second] = volley.shots;
    assert.ok(first && second);
    let step = golemGuard(state, first.arriveAt);
    assert.ok(step.events.some((event) => event.kind === 'shotDeflected' && event.counter));
    const counter = step.events.find((event) => event.kind === 'counter');
    assert.ok(counter?.kind === 'counter' && counter.onShield);
    assert.equal(counter.amount, Math.round(tapBase(10) * COUNTER_TAPS));
    assert.equal(step.state.shield, state.shield - counter.amount);
    step = golemGuard(step.state, second.arriveAt - volley.perfect - 40);
    assert.ok(step.events.some((event) => event.kind === 'shotDeflected' && !event.counter));
    assert.ok(!step.events.some((event) => event.kind === 'counter'));
    assert.equal(step.state.penaltyMs, 0);
  });

  it('only the ring of the shard arriving counts', () => {
    const { state } = untilMove(level(3));
    const [first] = (moveOf(state, 'volley') as VolleyMove).shots;
    assert.ok(first);
    const wrong = golemGuard(state, first.arriveAt, first.id + 1);
    assert.ok(kinds(wrong).includes('whiff'));
    assert.ok(!kinds(wrong).includes('shotDeflected'));
  });

  it('a tap with no shard in reach leaves the guard open for a moment', () => {
    const { state } = untilMove(level(3));
    const first = (moveOf(state, 'volley') as VolleyMove).shots[0];
    assert.ok(first);
    const early = golemGuard(state, first.arriveAt - 500);
    assert.deepEqual(
      kinds(early).filter((kind) => kind !== 'shotFired'),
      ['whiff'],
    );
    // while the guard is open a tap does nothing, even with the shard in reach…
    const open = golemGuard(early.state, first.arriveAt - 500 + WHIFF_MS - 50);
    assert.deepEqual(
      kinds(open).filter((kind) => kind !== 'shotFired'),
      [],
    );
    // …and then it works again
    const blocked = golemGuard(open.state, first.arriveAt);
    assert.ok(blocked.events.some((event) => event.kind === 'shotDeflected'));
  });

  it('a stunned guardian throws no more shards', () => {
    const { state, at } = untilMove(level(3, { lantern: 100 }));
    const volley = moveOf(state, 'volley');
    const broken = golemUnleash(state, at + 100);
    const step = golemAdvance(broken.state, at + 200);
    assert.ok(!kinds(step).includes('shotFired'));
    assert.equal(step.state.move, null);
    const later = golemAdvance(step.state, (volley.shots.at(-1)?.arriveAt ?? at) + 500);
    assert.equal(later.state.penaltyMs, 0);
  });
});

describe('Strażnicy – darkness', () => {
  it('kills the lantern, the spells and the weak point until the light is found', () => {
    const { state, at } = untilMove(level(5, { lantern: 100 }));
    assert.ok(isDark(state));
    assert.ok(!canCast(state, 'spark', at + 100));
    assert.ok(!canUnleash(state));
    assert.equal(litWeakPoint(state, at + 100), null);
    const s = golemTap(state, at + 100, false).state;
    assert.equal(s.lantern, state.lantern);
    const found = golemFindLight(s, at + 400);
    assert.ok(found.events.some((event) => event.kind === 'light' && event.found));
    assert.ok(!isDark(found.state));
    assert.ok(canUnleash(found.state));
  });

  it('lifts by itself when nobody finds the light', () => {
    let s = level(5, { lantern: 20 });
    const start = untilMove(s);
    s = start.state;
    const dark = moveOf(s, 'dark');
    const step = golemAdvance(s, dark.until);
    assert.ok(step.events.some((event) => event.kind === 'light' && !event.found));
    assert.ok(!isDark(step.state));
    assert.equal(step.state.lantern, 20);
  });
});

describe('Strażnicy – the end of a level', () => {
  it('blows that land bring the end of the clock sooner', () => {
    let s = level(1);
    let at = T0;
    let lost = false;
    for (; at < T0 + 40_000 && !lost; at += 50) {
      const step = golemAdvance(s, at);
      s = step.state;
      lost = kinds(step).includes('lost');
    }
    assert.ok(lost);
    assert.ok(s.penaltyMs > 0);
    assert.ok(at - T0 < 30_000);
    assert.equal(s.result?.won, false);
  });
});

describe('Strażnicy – runes', () => {
  it('have their nodes well apart', () => {
    for (const [size, runes] of Object.entries(RUNES)) {
      for (const rune of runes) {
        assert.equal(rune.length, Number(size));
        for (let i = 0; i < rune.length; i++) {
          for (let j = i + 1; j < rune.length; j++) {
            const a = rune[i];
            const b = rune[j];
            assert.ok(a && b);
            assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 0.3, `${size}: ${i}–${j}`);
          }
        }
      }
    }
  });

  it('come out the same for the same seed', () => {
    const context = { level: 4, now: 0, agility: 0, enraged: false, rng: 42 };
    assert.deepEqual(makeMove('turbo', context), makeMove('turbo', context));
    assert.deepEqual(makeMove('heal', context), makeMove('heal', context));
  });
});
