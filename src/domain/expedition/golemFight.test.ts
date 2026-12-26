import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  canCast,
  canUnleash,
  CRIT_TIMES,
  FROST_MS,
  GOLEM_COMBO_MS,
  golemAdvance,
  golemCast,
  golemComboBonus,
  golemLevel,
  golemLevelGold,
  golemLevelStars,
  golemRunStars,
  golemTap,
  golemTimeLeft,
  golemUnleash,
  guardianFor,
  GUARDIANS,
  isBroken,
  isFrozen,
  LANTERN_MAX,
  litWeakPoint,
  POISON_MS,
  POISON_TICK_MS,
  REGROW_IDLE_MS,
  REGROW_TICK_MS,
  poisonTick,
  SKILL_COST,
  staggerMs,
  UNLEASH_OPEN_TIMES,
  UNLEASH_TAPS,
  startGolemLevel,
  tapBase,
  WEAK_POINT_GAP_MS,
  weakPointMs,
  type GolemEvent,
  type GolemState,
  type GolemStep,
} from './golemFight';

const TUNING = { strength: 10, agility: 0, comboMs: 0 };
const T0 = 1000;

/** A level without the guardian's moves: these tests are about everything else. */
function fresh(level = 1, lantern = 0): GolemState {
  return startGolemLevel(level, TUNING, 12345, T0, { lantern, calm: true });
}

/** Taps on the lit weak point until the shield breaks, one every 200 ms. */
function breakShield(state: GolemState, from: number): { state: GolemState; at: number } {
  let s = state;
  let at = from;
  for (let i = 0; i < 100 && !isBroken(s, at); i++) {
    at += 200;
    const lit = litWeakPoint(s, at);
    if (!lit) {
      s = golemAdvance(s, at).state;
      continue;
    }
    s = golemTap(s, at, true).state;
  }
  return { state: s, at };
}

function kinds(step: GolemStep): GolemEvent['kind'][] {
  return step.events.map((event) => event.kind);
}

describe('Mszysty Strażnik – levels', () => {
  it('starts like the mock-up and grows every level', () => {
    const first = golemLevel(1);
    assert.equal(first.guardian.id, 'golem');
    assert.deepEqual([first.maxHp, first.maxShield, first.durationMs], [450, 120, 30_000]);
    const second = golemLevel(2);
    assert.equal(second.guardian.id, 'mushroom');
    assert.equal(second.maxHp, Math.round(450 * 1.5 * 0.9));
    assert.equal(second.maxShield, Math.round(120 * 1.35 * 0.9));
    assert.ok(golemLevel(6).maxHp > golemLevel(5).maxHp);
  });

  it('brings a new guardian every level, then the same five again, stronger', () => {
    const order = [1, 2, 3, 4, 5, 6, 10].map((level) => guardianFor(level).id);
    assert.deepEqual(order, ['golem', 'mushroom', 'beetle', 'forge', 'dragon', 'golem', 'dragon']);
    assert.ok(golemLevel(6).maxHp > golemLevel(1).maxHp * 7);
    // every guardian but the first is weak to a spell
    assert.deepEqual(
      GUARDIANS.map((guardian) => guardian.weakness),
      [null, 'elixir', 'spark', 'frost', 'spark'],
    );
  });

  it('opens with a full shield and a weak point on one of the runes', () => {
    const s = fresh();
    assert.equal(s.hp, 450);
    assert.equal(s.shield, 120);
    assert.ok(s.weak);
    assert.ok(s.weak.rune >= 0 && s.weak.rune < guardianFor(1).spots);
    assert.equal(litWeakPoint(s, T0), null, 'it lights up a moment after the start');
    assert.ok(litWeakPoint(s, T0 + 700));
  });

  it('gives stars for the time left, gold for won levels, run stars for depth', () => {
    const plan = golemLevel(1);
    assert.equal(golemLevelStars({ won: true, at: 0, timeLeftMs: 20_000 }, plan), 3);
    assert.equal(golemLevelStars({ won: true, at: 0, timeLeftMs: 9000 }, plan), 2);
    assert.equal(golemLevelStars({ won: true, at: 0, timeLeftMs: 1000 }, plan), 1);
    assert.equal(golemLevelStars({ won: false, at: 0, timeLeftMs: 0 }, plan), 0);
    assert.equal(golemLevelGold(1, 3), 13);
    assert.equal(golemLevelGold(3, 0), 0);
    assert.deepEqual([0, 1, 2, 3, 4, 5, 8].map(golemRunStars), [0, 1, 1, 2, 2, 3, 3]);
  });
});

describe('Mszysty Strażnik – the shield', () => {
  it('lets only a fifth of a tap through and takes a little itself', () => {
    const step = golemTap(fresh(), T0 + 100);
    assert.deepEqual(kinds(step), ['hit', 'shieldHit']);
    const base = tapBase(10) * golemComboBonus(1);
    assert.equal(step.state.hp, 450 - Math.round(base * 0.2));
    assert.equal(step.state.shield, 120 - Math.round(base * 0.3));
    const hit = step.events[0];
    assert.ok(hit?.kind === 'hit' && hit.shielded && !hit.crit);
  });

  it('cracks much faster on the weak point, which then jumps to another rune', () => {
    const s = fresh();
    const at = T0 + 800;
    const lit = litWeakPoint(s, at);
    assert.ok(lit);
    const step = golemTap(s, at, true);
    const hit = step.events[0];
    assert.ok(hit?.kind === 'shieldHit' && hit.weakPoint);
    assert.equal(step.state.shield, 120 - Math.round(tapBase(10) * golemComboBonus(1) * 3));
    assert.equal(step.state.hp, 450, 'the weak point hits the shield, not the life');
    assert.ok(step.state.weak);
    assert.notEqual(step.state.weak.rune, lit.rune);
    assert.equal(step.state.weak.from, at + WEAK_POINT_GAP_MS);
  });

  it('a tap meant for a weak point that is not lit is a body tap', () => {
    const step = golemTap(fresh(), T0 + 100, true);
    assert.deepEqual(kinds(step), ['hit', 'shieldHit']);
  });

  it('breaks, opens the guardian for the stagger, then grows back', () => {
    const { state, at } = breakShield(fresh(), T0 + 600);
    assert.ok(isBroken(state, at));
    assert.equal(state.shield, 0);
    assert.equal(state.weak, null);
    assert.equal(litWeakPoint(state, at), null);
    assert.ok(state.lantern >= 6, 'a broken shield fills the lantern');
    const back = golemAdvance(state, (state.brokenUntil ?? 0) + 1);
    assert.deepEqual(kinds(back), ['shieldBack']);
    assert.equal(back.state.shield, 120);
    assert.ok(back.state.weak);
  });

  it('only an open guardian takes crits', () => {
    let s = fresh();
    let at = T0;
    let shieldedCrits = 0;
    for (let i = 0; i < 40; i++) {
      at += 150;
      const step = golemTap(s, at);
      s = step.state;
      if (s.result) break;
      shieldedCrits += step.events.filter((e) => e.kind === 'hit' && e.shielded && e.crit).length;
    }
    assert.equal(shieldedCrits, 0);

    const broken = breakShield(fresh(), T0 + 600);
    s = broken.state;
    at = broken.at;
    let crits = 0;
    let hits = 0;
    for (let i = 0; i < 200 && !s.result; i++) {
      at += 10;
      // keep it open: the test looks at hits, not at the clock
      s = { ...s, brokenUntil: at + 1000, recentTaps: [], hp: 100_000 };
      const step = golemTap(s, at);
      s = step.state;
      for (const e of step.events) {
        if (e.kind !== 'hit') continue;
        hits += 1;
        if (e.crit) {
          crits += 1;
          assert.ok(e.amount >= tapBase(10) * CRIT_TIMES - 1);
        }
      }
    }
    assert.ok(hits > 100);
    assert.ok(crits > 15 && crits < 70, `about a fifth are crits (got ${crits} of ${hits})`);
  });
});

describe('Mszysty Strażnik – combo and fair tapping', () => {
  it('grows while taps follow closely and starts over after a pause', () => {
    let s = fresh();
    s = golemTap(s, T0 + 100).state;
    s = golemTap(s, T0 + 400).state;
    s = golemTap(s, T0 + 700).state;
    assert.equal(s.combo, 3);
    s = golemTap(s, T0 + 700 + GOLEM_COMBO_MS + 50).state;
    assert.equal(s.combo, 1);
    assert.equal(golemComboBonus(80), 1.5);
  });

  it('a campfire’s extra combo time keeps it going longer', () => {
    let s = startGolemLevel(1, { ...TUNING, comboMs: 500 }, 1, T0, { calm: true });
    s = golemTap(s, T0 + 100).state;
    s = golemTap(s, T0 + 100 + GOLEM_COMBO_MS + 300).state;
    assert.equal(s.combo, 2);
  });

  it('ignores taps past twelve a second', () => {
    let s = fresh();
    let counted = 0;
    for (let i = 0; i < 20; i++) {
      const before = s.combo;
      s = golemTap(s, T0 + 100 + i * 10).state;
      if (s.combo !== before) counted += 1;
    }
    assert.equal(counted, 12);
  });

  it('agility keeps the weak point and the opening longer', () => {
    assert.ok(weakPointMs(20) > weakPointMs(0));
    assert.ok(staggerMs(20) > staggerMs(0));
  });
});

describe('Mszysty Strażnik – the lantern and its spells', () => {
  it('fills with hits, never past the top, and pays for spells', () => {
    let s = fresh();
    s = golemTap(s, T0 + 100).state;
    assert.ok(s.lantern > 0);
    assert.equal(canCast(s, 'spark', T0 + 200), false);
    s = fresh(1, 500);
    assert.equal(s.lantern, LANTERN_MAX);
    assert.ok(canCast(s, 'spark', T0) && canCast(s, 'elixir', T0) && canCast(s, 'frost', T0));
    const cast = golemCast(s, 'elixir', T0 + 100);
    assert.equal(cast.state.lantern, LANTERN_MAX - SKILL_COST.elixir);
    assert.deepEqual(kinds(cast), ['cast']);
  });

  it('Iskra cracks the shield, or lands a sure crit while it is down', () => {
    const onShield = golemCast(fresh(1, 100), 'spark', T0 + 100);
    const spark = onShield.events.find((e) => e.kind === 'spark');
    assert.ok(spark?.kind === 'spark' && spark.onShield);
    assert.equal(onShield.state.shield, 120 - Math.round(tapBase(10) * 8));
    assert.equal(canCast(onShield.state, 'spark', T0 + 200), false, 'not twice in a blink');

    const { state, at } = breakShield(fresh(1, 0), T0 + 600);
    const open = golemCast({ ...state, lantern: 100 }, 'spark', at + 10);
    const crit = open.events.find((e) => e.kind === 'spark');
    assert.ok(crit?.kind === 'spark' && !crit.onShield);
    assert.ok(open.state.hp < state.hp - tapBase(10) * 9);
  });

  it('Eliksir poisons through the shield for six seconds', () => {
    const cast = golemCast(fresh(1, 100), 'elixir', T0);
    let s = cast.state;
    let ticks = 0;
    for (let t = T0; t <= T0 + POISON_MS + 1000; t += 100) {
      const step = golemAdvance(s, t);
      s = step.state;
      ticks += step.events.filter((e) => e.kind === 'poison').length;
    }
    assert.equal(ticks, POISON_MS / POISON_TICK_MS);
    assert.equal(s.shield, 120, 'the shield is untouched');
    assert.equal(s.hp, 450 - ticks * poisonTick(10));
    assert.equal(s.poison, null);
  });

  it('Mróz stops the clock, keeps the weak point and makes the shield brittle', () => {
    const s = fresh(1, 100);
    const before = golemTimeLeft(s, T0 + 1000);
    const frozen = golemCast(s, 'frost', T0 + 1000).state;
    assert.ok(isFrozen(frozen, T0 + 2000));
    assert.equal(canCast(frozen, 'frost', T0 + 2000), false);
    assert.equal(canCast({ ...frozen, lantern: 100 }, 'frost', T0 + 9000), false, 'once a level');
    assert.equal(golemTimeLeft(frozen, T0 + 1000 + FROST_MS), before, 'the clock stood still');
    assert.equal(golemTimeLeft(frozen, T0 + 2000 + FROST_MS), before - 1000);
    // the weak point does not jump away while frozen
    const lit = litWeakPoint(frozen, T0 + 1000);
    assert.ok(lit);
    assert.ok(litWeakPoint(golemAdvance(frozen, T0 + 4500).state, T0 + 4500)?.rune === lit.rune);
    // double damage on the shield
    const tap = golemTap(frozen, T0 + 1500, true);
    const hit = tap.events.find((e) => e.kind === 'shieldHit');
    assert.ok(hit?.kind === 'shieldHit');
    assert.equal(hit.amount, Math.round(tapBase(10) * 3 * 2));
  });

  it('Mróz on an open guardian keeps it open longer', () => {
    const { state, at } = breakShield(fresh(1, 0), T0 + 600);
    const until = state.brokenUntil ?? 0;
    const frozen = golemCast({ ...state, lantern: 100 }, 'frost', at + 10).state;
    assert.equal(frozen.brokenUntil, until + FROST_MS);
  });
});

describe('Mszysty Strażnik – the end of a level', () => {
  it('is won when the life is gone, with the time that was left', () => {
    let s = fresh();
    let at = T0 + 600;
    let won = false;
    for (let i = 0; i < 2000 && !s.result; i++) {
      at += 110;
      const lit = litWeakPoint(s, at);
      const step = golemTap(s, at, lit !== null);
      s = step.state;
      won ||= step.events.some((e) => e.kind === 'won');
    }
    assert.ok(won);
    assert.ok(s.result?.won);
    assert.equal(s.hp, 0);
    assert.ok((s.result?.timeLeftMs ?? 0) > 0);
    // nothing happens after the end
    assert.equal(golemTap(s, at + 100).events.length, 0);
  });

  it('goes on when the clock runs out: the guardian goes into a fury instead', () => {
    const step = golemAdvance(fresh(), T0 + 30_001);
    assert.ok(kinds(step).includes('enraged'));
    assert.equal(step.state.result, null);
    assert.equal(step.state.enraged, true);
    assert.equal(golemTimeLeft(step.state, T0 + 40_000), 0);
    // only once
    assert.ok(!kinds(golemAdvance(step.state, T0 + 31_000)).includes('enraged'));
  });

  it('carries the lantern into the next level', () => {
    const next = startGolemLevel(2, TUNING, 7, T0, { lantern: 55, calm: true });
    assert.equal(next.lantern, 55);
    assert.equal(next.hp, golemLevel(2).maxHp);
  });
});

describe('Mszysty Strażnik – the other guardians', () => {
  it('Grzybowy troll regrows when left alone, and poison stops it', () => {
    const level = startGolemLevel(2, TUNING, 3, T0, { lantern: 100, calm: true });
    const hurt = { ...level, hp: level.plan.maxHp - 200, lastHitAt: T0 };
    // within the pause after a hit it does not regrow yet
    const early = golemAdvance(hurt, T0 + REGROW_IDLE_MS - 100);
    assert.equal(early.state.hp, hurt.hp);
    const later = golemAdvance(hurt, T0 + REGROW_IDLE_MS + 3 * REGROW_TICK_MS);
    const heals = later.events.filter((e) => e.kind === 'heal');
    assert.ok(heals.length >= 3);
    assert.ok(later.state.hp > hurt.hp);
    assert.ok(later.state.hp <= level.plan.maxHp);
    // poisoned, it only loses life
    const poisoned = golemCast(hurt, 'elixir', T0 + 10).state;
    const after = golemAdvance(poisoned, T0 + 4000);
    assert.equal(after.events.filter((e) => e.kind === 'heal').length, 0);
    assert.ok(after.state.hp < hurt.hp);
  });

  it('a weakness doubles the spell: Eliksir against the troll', () => {
    const troll = startGolemLevel(2, TUNING, 3, T0, { lantern: 100, calm: true });
    const cast = golemCast(troll, 'elixir', T0 + 10);
    const event = cast.events.find((e) => e.kind === 'cast');
    assert.ok(event?.kind === 'cast' && event.weak);
    const tick = golemAdvance(cast.state, T0 + 10 + POISON_TICK_MS).events.find(
      (e) => e.kind === 'poison',
    );
    assert.ok(tick?.kind === 'poison');
    assert.equal(tick.amount, poisonTick(10) * 2);
    // the golem has no weakness
    const golemCastEvent = golemCast(fresh(1, 100), 'elixir', T0 + 10).events[0];
    assert.ok(golemCastEvent?.kind === 'cast' && !golemCastEvent.weak);
  });

  it('Kryształowy żuk: a tougher shield, a tenth of a tap through it, Iskra twice as strong', () => {
    const beetle = startGolemLevel(3, TUNING, 3, T0, { lantern: 100, calm: true });
    assert.equal(beetle.plan.guardian.id, 'beetle');
    const tap = golemTap(beetle, T0 + 100);
    const hit = tap.events[0];
    assert.ok(hit?.kind === 'hit' && hit.shielded);
    assert.equal(hit.amount, Math.round(tapBase(10) * 0.1));
    const spark = golemCast(beetle, 'spark', T0 + 100).events.find((e) => e.kind === 'spark');
    assert.ok(spark?.kind === 'spark');
    assert.equal(spark.amount, Math.round(tapBase(10) * 2 * 8));
  });

  it('Kuźniany golem: its shield is back sooner, Mróz cracks it four times as hard', () => {
    const forge = startGolemLevel(4, TUNING, 3, T0, { lantern: 100, calm: true });
    assert.ok(staggerMs(0, forge.plan.guardian) < staggerMs(0));
    const frozen = golemCast(forge, 'frost', T0 + 100).state;
    const at = T0 + 900;
    const lit = litWeakPoint(frozen, at);
    assert.ok(lit);
    const hit = golemTap(frozen, at, true).events.find((e) => e.kind === 'shieldHit');
    assert.ok(hit?.kind === 'shieldHit');
    assert.equal(hit.amount, Math.round(tapBase(10) * 3 * 4));
  });

  it('Drzewny smok: more life, and its weak point jumps sooner', () => {
    const dragon = golemLevel(5);
    assert.equal(dragon.guardian.id, 'dragon');
    assert.equal(dragon.maxHp, Math.round(450 * 1.5 ** 4 * 1.2));
    assert.ok(weakPointMs(0, dragon.guardian) < weakPointMs(0));
  });
});

describe('Mszysty Strażnik – Blask Latarni', () => {
  it('needs a full lantern', () => {
    const half = fresh(1, 99);
    assert.equal(canUnleash(half), false);
    assert.equal(golemUnleash(half, T0 + 100).events.length, 0);
    assert.ok(canUnleash(fresh(1, 100)));
  });

  it('spends the whole lantern, shatters the shield and strikes hard', () => {
    const s = fresh(1, 100);
    const step = golemUnleash(s, T0 + 100);
    assert.deepEqual(
      step.events.map((e) => e.kind),
      ['unleash', 'shieldBroken'],
    );
    const hit = step.events[0];
    assert.ok(hit?.kind === 'unleash');
    assert.equal(hit.amount, Math.round(tapBase(10) * UNLEASH_TAPS));
    assert.equal(step.state.hp, 450 - hit.amount);
    assert.ok(isBroken(step.state, T0 + 200));
    assert.ok(step.state.lantern < 10, 'only what the broken shield gives back');
  });

  it('strikes half as hard again when the guardian is already open', () => {
    const { state, at } = breakShield(fresh(1, 0), T0 + 600);
    const step = golemUnleash({ ...state, lantern: 100, combo: 1 }, at + 10);
    const hit = step.events.find((e) => e.kind === 'unleash');
    assert.ok(hit?.kind === 'unleash');
    assert.equal(hit.amount, Math.round(tapBase(10) * UNLEASH_TAPS * UNLEASH_OPEN_TIMES));
    assert.equal(step.events.filter((e) => e.kind === 'shieldBroken').length, 0);
  });
});
