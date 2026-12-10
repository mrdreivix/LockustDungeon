import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addPlan,
  datesAhead,
  datesOn,
  dayPlans,
  doneTasks,
  editPlan,
  EMPTY_PLANNER,
  isPlanTime,
  NO_PLANS,
  openPlans,
  openTasksByPriority,
  overdueTasks,
  PLAN_ITEMS_MAX,
  PLAN_TITLE_MAX_LENGTH,
  plansByDay,
  plansOn,
  removePlan,
  restorePlan,
  tasksOn,
  togglePlan,
  upcomingDates,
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
      endTime: null,
      priority: 'normal',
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
      endTime: null,
      priority: 'normal' as const,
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

  it('counts each kind of plan, and what is still open', () => {
    let planner = write([
      task('A'),
      task('B'),
      meeting('C', '10:00'),
      { day: '2026-12-07', kind: 'exam', title: 'Egzamin', time: null },
    ]);
    planner = togglePlan(planner, 'p1');
    const plans = dayPlans(plansOn(planner, '2026-12-07'));
    assert.deepEqual(plans, {
      planned: { task: 2, meeting: 1, exam: 1, test: 0, event: 0 },
      done: { task: 1, meeting: 0, exam: 0, test: 0, event: 0 },
    });
    assert.equal(openPlans(plans), 3);
    assert.deepEqual(dayPlans([]), NO_PLANS);
    assert.equal(openPlans(NO_PLANS), 0);
  });
});

describe('importance, kinds and hours of plans', () => {
  it('keeps the importance of tasks only', () => {
    const urgent = addPlan(EMPTY_PLANNER, { ...task('Referat'), priority: 'high' }, 'a', 5);
    assert.equal(urgent?.item.priority, 'high');
    const exam = addPlan(
      EMPTY_PLANNER,
      { day: '2026-12-07', kind: 'exam', title: 'Matura', time: null, priority: 'high' },
      'b',
      5,
    );
    assert.equal(exam?.item.priority, 'normal');
  });

  it('keeps an end hour only after the start', () => {
    const consult = addPlan(
      EMPTY_PLANNER,
      { ...meeting('Konsultacje', '10:00'), endTime: '11:30' },
      'a',
      5,
    );
    assert.equal(consult?.item.endTime, '11:30');
    assert.equal(
      addPlan(EMPTY_PLANNER, { ...meeting('X', '10:00'), endTime: '09:00' }, 'a', 5),
      null,
    );
    assert.equal(
      addPlan(EMPTY_PLANNER, { ...meeting('X', '10:00'), endTime: '10:00' }, 'a', 5),
      null,
    );
    assert.equal(addPlan(EMPTY_PLANNER, { ...meeting('X', null), endTime: '11:00' }, 'a', 5), null);
  });

  it('rewrites a plan and keeps whether it is done', () => {
    const planner = togglePlan(write([task('Referat')]), 'p0');
    const edited = editPlan(planner, 'p0', {
      ...task('Referat z historii', '2026-12-09'),
      priority: 'low',
    });
    assert.ok(edited);
    assert.deepEqual(edited.items[0], {
      ...planner.items[0],
      title: 'Referat z historii',
      day: '2026-12-09',
      priority: 'low',
    });
    assert.equal(editPlan(planner, 'p0', task('  ')), null);
    assert.equal(editPlan(planner, 'missing', task('X')), null);
  });
});

describe('the book’s task and date pages', () => {
  const draft = (title: string, day: string, extra: Partial<PlanDraft> = {}): PlanDraft => ({
    day,
    kind: 'task',
    title,
    time: null,
    ...extra,
  });

  it('groups open tasks by importance, the nearest first', () => {
    let planner = write([
      draft('Później', '2026-12-20', { priority: 'high' }),
      draft('Zaległe', '2026-12-01', { priority: 'high' }),
      draft('Zwykłe', '2026-12-07'),
      draft('Drobiazg', '2026-12-08', { priority: 'low' }),
      draft('Zrobione', '2026-12-05', { priority: 'high' }),
      draft('Egzamin', '2026-12-06', { kind: 'exam' }),
    ]);
    planner = togglePlan(planner, 'p4');
    const groups = openTasksByPriority(planner);
    assert.deepEqual(
      groups.high.map((item) => item.title),
      ['Zaległe', 'Później'],
    );
    assert.deepEqual(
      groups.normal.map((item) => item.title),
      ['Zwykłe'],
    );
    assert.deepEqual(
      groups.low.map((item) => item.title),
      ['Drobiazg'],
    );
    assert.deepEqual(
      doneTasks(planner).map((item) => item.title),
      ['Zrobione'],
    );
    assert.deepEqual(
      overdueTasks(planner, '2026-12-07').map((item) => item.title),
      ['Zaległe'],
    );
  });

  it('lists today’s tasks with the most important first', () => {
    const planner = write([
      draft('Mało ważne', '2026-12-07', { priority: 'low' }),
      draft('Ważne', '2026-12-07'),
      draft('Bardzo ważne', '2026-12-07', { priority: 'high' }),
      draft('Spotkanie', '2026-12-07', { kind: 'meeting' }),
    ]);
    assert.deepEqual(
      tasksOn(planner, '2026-12-07').map((item) => item.title),
      ['Bardzo ważne', 'Ważne', 'Mało ważne'],
    );
    assert.deepEqual(
      datesOn(planner, '2026-12-07').map((item) => item.title),
      ['Spotkanie'],
    );
  });

  it('splits dates into this week, later and gone by', () => {
    const planner = write([
      draft('Za tydzień', '2026-12-14', { kind: 'event' }),
      draft('Dziś', '2026-12-07', { kind: 'meeting', time: '12:00' }),
      draft('Wczoraj', '2026-12-06', { kind: 'test' }),
      draft('Za sześć dni', '2026-12-13', { kind: 'exam' }),
      draft('Dawno', '2026-11-01', { kind: 'exam' }),
      draft('Zadanie', '2026-12-08'),
    ]);
    const dates = datesAhead(planner, '2026-12-07');
    assert.deepEqual(
      dates.week.map((item) => item.title),
      ['Dziś', 'Za sześć dni'],
    );
    assert.deepEqual(
      dates.later.map((item) => item.title),
      ['Za tydzień'],
    );
    assert.deepEqual(
      dates.past.map((item) => item.title),
      ['Wczoraj', 'Dawno'],
    );
    assert.deepEqual(
      upcomingDates(planner, '2026-12-07', 1).map((item) => item.title),
      ['Za sześć dni'],
    );
  });
});
