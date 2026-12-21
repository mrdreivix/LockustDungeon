import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Card } from '../flashcards';
import {
  BLESSING_IDS,
  NO_EFFECTS,
  shrineOffer,
  vaultChests,
  mimicPrize,
  withEffects,
  WARES,
} from './events';
import {
  activeMechanics,
  circleWave,
  clickDamage,
  comboMultiplier,
  countsClick,
  eliteFight,
  fightStars,
  finishing,
  guardianPhase,
  guardianPlan,
  judge,
  nextCombo,
  quickShield,
  timingWindows,
} from './fight';
import { GOLD_POINTS, goldBest, goldRush, goldWave } from './goldRoom';
import { ITEMS } from './items';
import {
  mirrorHint,
  mirrorPuzzle,
  mirrorSize,
  mirrorStars,
  solved,
  traceBeam,
  turnMirror,
  type MirrorPuzzle,
} from './mirrorRoom';
import { seeded } from './random';
import {
  askedQuestions,
  riddleQuestions,
  sphinxCount,
  sphinxQuestions,
  sphinxStars,
} from './sphinxRoom';
import {
  HEARTS,
  JUMP_MS,
  jumpClears,
  TRAP_WARNING_MS,
  trapCorridor,
  trapStars,
  trapState,
} from './trapRoom';

describe('the trap corridor', () => {
  it('has more blades with a rarer key, and agility keeps them up longer', () => {
    assert.equal(trapCorridor(1, 'common', 0).length, 4);
    assert.equal(trapCorridor(1, 'legendary', 0).length, 7);
    const up = (agility: number) =>
      trapCorridor(1, 'epic', agility).map((trap) => trap.upMs / trap.periodMs);
    for (const [plain, nimble] of up(0).map((share, i) => [share, up(20)[i]!] as const)) {
      assert.ok(nimble > plain);
    }
  });

  it('shakes before it drops, so a jump started before the shaking always lands safely', () => {
    for (let seed = 0; seed < 20; seed++) {
      for (const trap of trapCorridor(seed, 'legendary', 0)) {
        assert.ok(TRAP_WARNING_MS > JUMP_MS);
        assert.ok(trap.upMs > TRAP_WARNING_MS, 'there is a moment to jump');
        for (let t = 0; t < trap.periodMs * 2; t += 10) {
          const state = trapState(trap, t);
          if (state === 'up') assert.ok(jumpClears(trap, t), `a jump at ${t} while up`);
          if (state === 'down') assert.ok(!jumpClears(trap, t), `a jump at ${t} while down`);
        }
      }
    }
  });

  it('gives stars for the hearts kept', () => {
    assert.equal(HEARTS, 3);
    assert.deepEqual([0, 1, 2, 3].map(trapStars), [3, 2, 1, 0]);
  });
});

describe('the mirror room', () => {
  it('traces the light through the mirrors and out of the floor', () => {
    const empty: MirrorPuzzle = {
      size: 3,
      cells: Array(9).fill('empty'),
      sourceRow: 1,
      target: { side: 'right', index: 1 },
    };
    assert.deepEqual(traceBeam(empty), {
      path: [3, 4, 5],
      bounces: 0,
      exit: { side: 'right', index: 1 },
    });
    assert.ok(solved(empty));
    const up = {
      ...empty,
      cells: [
        'empty',
        'empty',
        'empty',
        'empty',
        'slash',
        'empty',
        'empty',
        'empty',
        'empty',
      ] as const,
    };
    assert.deepEqual(traceBeam(up).exit, { side: 'top', index: 1 });
    assert.deepEqual(traceBeam(turnMirror(up, 4)).exit, { side: 'bottom', index: 1 });
    assert.equal(turnMirror(up, 0), up, 'an empty cell has nothing to turn');
  });

  it('makes puzzles that are not solved yet but can be, and hints lead to the solution', () => {
    for (const key of ['common', 'rare', 'legendary'] as const) {
      for (let seed = 0; seed < 25; seed++) {
        const { puzzle, solution } = mirrorPuzzle(seed, mirrorSize(key));
        assert.ok(!solved(puzzle));
        assert.ok(solved({ ...puzzle, cells: solution }));
        assert.ok(traceBeam({ ...puzzle, cells: solution }).bounces >= 3 || puzzle.size < 3);
        let hinted = puzzle;
        for (
          let hint = mirrorHint(hinted, solution);
          hint !== null;
          hint = mirrorHint(hinted, solution)
        ) {
          hinted = turnMirror(hinted, hint);
        }
        assert.ok(solved(hinted));
      }
    }
  });

  it('gives stars by time, a star less for each hint, none unsolved', () => {
    assert.equal(mirrorStars(10_000, 45_000, true, 0), 3);
    assert.equal(mirrorStars(20_000, 45_000, true, 0), 2);
    assert.equal(mirrorStars(40_000, 45_000, true, 0), 1);
    assert.equal(mirrorStars(10_000, 45_000, true, 1), 2);
    assert.equal(mirrorStars(40_000, 45_000, true, 2), 1);
    assert.equal(mirrorStars(10_000, 45_000, false, 0), 0);
  });
});

describe('the sphinx', () => {
  const card = (front: string, back: string): Card => ({
    id: front,
    deckId: 'd',
    front,
    back,
    due: '2026-12-21' as Card['due'],
    interval: 0,
    reviews: 0,
    createdAt: 0 as Card['createdAt'],
  });
  const cards = [
    card('Stolica Francji', 'Paryż'),
    card('Stolica Włoch', 'Rzym'),
    card('Stolica Hiszpanii', 'Madryt'),
    card('Stolica Niemiec', 'Berlin'),
    card('Stolica Polski', 'Warszawa'),
  ];
  const riddles = [
    { question: 'A?', answers: ['a', 'b', 'c', 'd'] },
    { question: 'B?', answers: ['b', 'a', 'c', 'd'] },
    { question: 'C?', answers: ['c', 'a', 'b', 'd'] },
    { question: 'D?', answers: ['d', 'a', 'b', 'c'] },
    { question: 'E?', answers: ['e', 'a', 'b', 'c'] },
  ];

  it('asks from flashcards: the back is the answer, other backs the wrong ones', () => {
    const questions = sphinxQuestions(3, cards, 3);
    assert.equal(questions.length, 3);
    for (const question of questions) {
      const asked = cards.find((c) => c.front === question.question);
      assert.ok(asked);
      assert.equal(question.options.length, 4);
      assert.equal(new Set(question.options).size, 4);
      assert.equal(question.options[question.answer], asked.back);
    }
  });

  it('asks riddles when there are too few cards, and more questions with a rarer key', () => {
    assert.deepEqual(sphinxQuestions(1, cards.slice(0, 3), 3), []);
    const fallback = askedQuestions(1, 'rare', cards.slice(0, 3), riddles);
    assert.equal(fallback.fromCards, false);
    assert.equal(fallback.questions.length, sphinxCount('rare'));
    for (const question of riddleQuestions(2, riddles, 5)) {
      assert.equal(
        question.options[question.answer],
        riddles.find((r) => r.question === question.question)?.answers[0],
      );
    }
    assert.equal(askedQuestions(1, 'common', cards, riddles).fromCards, true);
    assert.equal(askedQuestions(1, 'epic', cards, riddles).questions.length, 5);
  });

  it('gives stars for the share of right answers', () => {
    assert.deepEqual(
      [0, 1, 2, 3].map((right) => sphinxStars(right, 3)),
      [0, 1, 2, 3],
    );
    assert.deepEqual(
      [3, 4, 5].map((right) => sphinxStars(right, 5)),
      [2, 3, 3],
    );
  });
});

describe('the golden room', () => {
  it('is quicker than the slimes, with gems now and then, and pays what was caught', () => {
    const wave = goldWave(5, 'legendary');
    assert.ok(wave.length > 15);
    assert.ok(wave.some((popup) => popup.kind === 'gem'));
    assert.ok(wave.every((popup) => popup.kind in GOLD_POINTS));
    const best = goldBest(wave);
    assert.deepEqual(goldRush(best, best), { gold: best, stars: 3 });
    assert.deepEqual(goldRush(-10, best), { gold: 0, stars: 0 });
  });
});

describe('fights', () => {
  it('adds a mechanic with every rarer guardian, in phases for the legendary one', () => {
    assert.deepEqual(activeMechanics(guardianPlan('common'), 1500), {
      weakPoints: false,
      circles: false,
      shield: false,
    });
    assert.deepEqual(activeMechanics(guardianPlan('rare'), 2600), {
      weakPoints: true,
      circles: false,
      shield: false,
    });
    assert.deepEqual(activeMechanics(guardianPlan('epic'), 4000), {
      weakPoints: true,
      circles: true,
      shield: false,
    });
    const legend = guardianPlan('legendary');
    assert.deepEqual(
      [6500, 4000, 1000].map((hp) => guardianPhase(legend, hp)),
      [1, 2, 3],
    );
    assert.deepEqual(activeMechanics(legend, 1000), {
      weakPoints: true,
      circles: true,
      shield: true,
    });
    assert.equal(finishing(legend, 600), true);
    assert.equal(finishing(guardianPlan('epic'), 100), false);
  });

  it('builds a combo from steady clicks and lets no more than twelve a second count', () => {
    assert.equal(nextCombo(5, 300), 6);
    assert.equal(nextCombo(5, 800), 1);
    assert.equal(nextCombo(5, 600, 200), 6);
    assert.equal(comboMultiplier(0), 1);
    assert.equal(comboMultiplier(40), 3);
    assert.equal(comboMultiplier(400), 3);
    assert.equal(clickDamage(10, 20), 20);
    const clicks = Array.from({ length: 12 }, (_, i) => i * 50);
    assert.equal(countsClick(clicks, 600), false);
    assert.equal(countsClick(clicks, 1100), true);
  });

  it('judges circles by how close to the beat, more kindly with agility', () => {
    const plain = timingWindows(0);
    const nimble = timingWindows(25);
    assert.equal(judge(-50, plain), 'perfect');
    assert.equal(judge(120, plain), 'good');
    assert.equal(judge(200, plain), 'miss');
    assert.equal(judge(200, nimble), 'good');
    assert.ok(nimble.approachMs > plain.approachMs);
    const wave = circleWave(seeded(1), 1000, 5, 480);
    assert.deepEqual(
      wave.map((circle) => circle.at),
      [1000, 1480, 1960, 2440, 2920],
    );
    for (let i = 1; i < wave.length; i++) {
      assert.ok(Math.hypot(wave[i]!.x - wave[i - 1]!.x, wave[i]!.y - wave[i - 1]!.y) > 0.25);
    }
  });

  it('gives stars by the time left, and puts up a quick fight’s shield a second in three', () => {
    assert.equal(fightStars(true, 20_000, 30_000), 3);
    assert.equal(fightStars(true, 9000, 30_000), 2);
    assert.equal(fightStars(true, 1000, 30_000), 1);
    assert.equal(fightStars(false, 20_000, 30_000), 0);
    assert.deepEqual([0, 1600, 2100, 3100].map(quickShield), ['down', 'soon', 'up', 'down']);
    assert.ok(eliteFight('legendary').hp > eliteFight('common').hp);
  });
});

describe('events', () => {
  it('adds effects up: strength and luck multiply, the rest adds', () => {
    const effects = withEffects(withEffects(NO_EFFECTS, { strength: 1.2, agility: 6 }), {
      strength: 1.25,
      backpack: 1,
    });
    assert.ok(Math.abs(effects.strength - 1.5) < 1e-9);
    assert.equal(effects.agility, 6);
    assert.equal(effects.backpack, 1);
    assert.equal(effects.luck, 1);
    assert.ok(Object.values(WARES).every((ware) => ware.price > 0));
  });

  it('offers three different blessings', () => {
    for (let seed = 0; seed < 10; seed++) {
      const offer = shrineOffer(seed);
      assert.equal(new Set(offer).size, 3);
      assert.ok(offer.every((id) => BLESSING_IDS.includes(id)));
    }
  });

  it('fills three chests, sometimes one of them a mimic with nothing in it', () => {
    let mimics = 0;
    for (let seed = 0; seed < 200; seed++) {
      const chests = vaultChests(seed, 'legendary', 1);
      assert.equal(chests.length, 3);
      const biting = chests.filter((chest) => chest.mimic);
      assert.ok(biting.length <= 1);
      mimics += biting.length;
      for (const chest of chests) assert.equal(chest.items.length === 0, chest.mimic);
    }
    assert.ok(mimics > 60 && mimics < 120, `mimics: ${mimics}`);
    const prize = mimicPrize(4, 1);
    assert.ok(prize.length >= 2 && prize.every((item) => ITEMS[item.id] !== undefined));
  });
});
