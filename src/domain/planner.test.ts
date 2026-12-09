import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addPlan,
  dayPlans,
  EMPTY_PLANNER,
  isPlanTime,
  NO_PLANS,
  openPlans,
  PLAN_ITEMS_MAX,
  PLAN_TITLE_MAX_LENGTH,
  plansByDay,
  plansOn,
  removePlan,
  restorePlan,
  togglePlan,
  type PlanDraft,
  type Planner,
} from './planner';

const task = (title: string, day = '2026-12-07', time: string | null = null): PlanDraft => ({
  day,
  kind: 'task',
  title,
  time,
});
const meeting = (title: string, time: string | null, day = '2026-12-07'): PlanDraft => ({
  day,
  kind: 'meeting',
  title,
  time,
});

function write(drafts: readonly PlanDraft[]): Planner {
  return drafts.reduce((planner, draft, index) => {
    const added = addPlan(planner, draft, `p${index}`, 1000 + index);
    assert.ok(added, `could not add "${draft.title}"`);
    return added.planner;
  }, EMPTY_PLANNER);
}

describe('writing into the calendar', () => {
  it('adds a task, not done yet, with a tidy title', () => {
    const added = addPlan(EMPTY_PLANNER, task('  Powtórzyć   słówka '), 'a', 5);
    assert.ok(added);
    assert.deepEqual(added.item, {
      id: 'a',
      day: '2026-12-07',
      kind: 'task',
      title: 'Powtórzyć słówka',
      time: null,
      done: false,
      createdAt: 5,
    });
    assert.deepEqual(added.planner.items, [added.item]);
  });

  it('keeps a meeting with its hour', () => {
    const added = addPlan(EMPTY_PLANNER, meeting('Spotkanie z Olą', '14:30'), 'a', 5);
    assert.equal(added?.item.time, '14:30');
    assert.equal(added?.item.kind, 'meeting');
  });

  it('refuses an empty title, a day or an hour that does not exist', () => {
    assert.equal(addPlan(EMPTY_PLANNER, task('   '), 'a', 5), null);
    assert.equal(addPlan(EMPTY_PLANNER, task('X', '2026-02-30'), 'a', 5), null);
    assert.equal(addPlan(EMPTY_PLANNER, task('X', '2026-12-07', '24:00'), 'a', 5), null);
    assert.equal(addPlan(EMPTY_PLANNER, task('X', '2026-12-07', '9:00'), 'a', 5), null);
  });

  it('cuts very long titles', () => {
    const added = addPlan(EMPTY_PLANNER, task('a'.repeat(200)), 'a', 5);
    assert.equal(added?.item.title.length, PLAN_TITLE_MAX_LENGTH);
  });

  it('stops when the calendar is full', () => {
    const items = Array.from({ length: PLAN_ITEMS_MAX }, (_, index) => ({
      id: `p${index}`,
      day: '2026-12-07',
      kind: 'task' as const,
      title: 'X',
      time: null,
      done: false,
      createdAt: index,
    }));
    assert.equal(addPlan({ items }, task('Jeszcze jedno'), 'new', 5), null);
  });

  it('reads hours only as HH:MM', () => {
    assert.ok(isPlanTime('00:00'));
    assert.ok(isPlanTime('23:59'));
    assert.ok(!isPlanTime('7:05'));
    assert.ok(!isPlanTime('12:60'));
    assert.ok(!isPlanTime(null));
  });
});

describe('ticking off and crossing out', () => {
  it('marks a task done and back again', () => {
    const planner = write([task('Matematyka')]);
    const done = togglePlan(planner, 'p0');
    assert.equal(done.items[0]?.done, true);
    assert.equal(togglePlan(done, 'p0').items[0]?.done, false);
    assert.equal(togglePlan(planner, 'missing'), planner);
  });

  it('crosses out and puts back the same thing', () => {
    const planner = write([task('Matematyka'), task('Fizyka')]);
    const removed = removePlan(planner, 'p0');
    assert.ok(removed);
    assert.equal(removed.item.title, 'Matematyka');
    assert.deepEqual(
      removed.planner.items.map((item) => item.id),
      ['p1'],
    );
    const restored = restorePlan(removed.planner, removed.item);
    assert.deepEqual(plansOn(restored, '2026-12-07'), plansOn(planner, '2026-12-07'));
    assert.equal(restorePlan(restored, removed.item), restored); // not twice
    assert.equal(removePlan(planner, 'missing'), null);
  });
});

describe('a day on the calendar page', () => {
  it('lists whole-day things first, then the rest by the hour', () => {
    const planner = write([
      meeting('Kino', '18:00'),
      task('Wypracowanie'),
      meeting('Korepetycje', '09:15'),
      task('Słówka'),
      task('Inny dzień', '2026-12-08'),
    ]);
    assert.deepEqual(
      plansOn(planner, '2026-12-07').map((item) => item.title),
      ['Wypracowanie', 'Słówka', 'Korepetycje', 'Kino'],
    );
    const byDay = plansByDay(planner);
    assert.deepEqual(byDay.get('2026-12-07'), plansOn(planner, '2026-12-07'));
    assert.deepEqual(
      byDay.get('2026-12-08')?.map((item) => item.title),
      ['Inny dzień'],
    );
    assert.equal(byDay.get('2026-12-09'), undefined);
  });

  it('counts tasks and meetings, and what is still open', () => {
    let planner = write([task('A'), task('B'), meeting('C', '10:00')]);
    planner = togglePlan(planner, 'p1');
    const plans = dayPlans(plansOn(planner, '2026-12-07'));
    assert.deepEqual(plans, { tasks: 2, tasksDone: 1, meetings: 1, meetingsDone: 0 });
    assert.equal(openPlans(plans), 2);
    assert.deepEqual(dayPlans([]), NO_PLANS);
    assert.equal(openPlans(NO_PLANS), 0);
  });
});
