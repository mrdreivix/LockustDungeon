import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addPlan,
  EMPTY_PLANNER,
  plansByDay,
  togglePlan,
  type DayPlans,
  type PlanKind,
  type Planner,
} from '../../domain/planner';
import { calendarPage, dayMarks, keyboardStep, PAGE_ROWS, turnDirection } from './calendarView';

function planner(): Planner {
  let current = EMPTY_PLANNER;
  const add = (day: string, kind: 'task' | 'meeting', title: string, id: string) => {
    current = addPlan(current, { day, kind, title, time: null }, id, 0)!.planner;
  };
  add('2026-12-08', 'task', 'Słówka', 'a');
  add('2026-12-08', 'meeting', 'Ola', 'b');
  add('2026-12-10', 'task', 'Fizyka', 'c');
  return togglePlan(current, 'c');
}

describe('a calendar page', () => {
  it('always has six rows of seven days', () => {
    const page = calendarPage({ year: 2026, month: 12 }, new Map(), '2026-12-07');
    assert.equal(page.weeks.length, PAGE_ROWS);
    assert.ok(page.weeks.every((week) => week.length === 7));
    assert.deepEqual(page.weeks[5], [null, null, null, null, null, null, null]);
  });

  it('marks today, the past and what is planned', () => {
    const page = calendarPage({ year: 2026, month: 12 }, plansByDay(planner()), '2026-12-09');
    const days = page.weeks.flat().filter((day) => day !== null);
    const find = (key: string) => days.find((day) => day.day === key)!;
    assert.equal(find('2026-12-09').isToday, true);
    assert.equal(find('2026-12-08').isPast, true);
    assert.equal(find('2026-12-10').isPast, false);
    assert.deepEqual(find('2026-12-08').marks, [
      { kind: 'task', done: false },
      { kind: 'meeting', done: false },
    ]);
    assert.deepEqual(find('2026-12-10').marks, [{ kind: 'task', done: true }]);
    assert.deepEqual(find('2026-12-11').marks, []);
    assert.equal(find('2026-12-01').column, 1); // a Tuesday
  });

  it('gives a cup only when every task of the day is done', () => {
    assert.deepEqual(dayMarks(plans({ task: 2 }, { task: 1 })), [{ kind: 'task', done: false }]);
    assert.deepEqual(dayMarks(plans({ task: 2, meeting: 1 }, { task: 2, meeting: 1 })), [
      { kind: 'task', done: true },
      { kind: 'meeting', done: true },
    ]);
  });

  it('marks the weightiest other date of the day: an exam, else a test, else an event', () => {
    assert.deepEqual(dayMarks(plans({ event: 1, test: 1 }, {})), [{ kind: 'test', done: false }]);
    assert.deepEqual(dayMarks(plans({ exam: 1, event: 2 }, { exam: 1, event: 2 })), [
      { kind: 'exam', done: true },
    ]);
    assert.deepEqual(dayMarks(plans({ event: 1 }, {})), [{ kind: 'event', done: false }]);
  });
});

function plans(
  planned: Partial<Record<PlanKind, number>>,
  done: Partial<Record<PlanKind, number>>,
): DayPlans {
  const none = { task: 0, meeting: 0, exam: 0, test: 0, event: 0 };
  return { planned: { ...none, ...planned }, done: { ...none, ...done } };
}

describe('moving around the calendar', () => {
  it('turns pages forwards and backwards', () => {
    assert.equal(turnDirection({ year: 2026, month: 12 }, { year: 2027, month: 1 }), 1);
    assert.equal(turnDirection({ year: 2027, month: 1 }, { year: 2026, month: 12 }), -1);
    assert.equal(turnDirection({ year: 2026, month: 12 }, { year: 2026, month: 12 }), 0);
  });

  it('follows the keys of a date grid', () => {
    assert.deepEqual(keyboardStep('ArrowRight', 3), { days: 1 });
    assert.deepEqual(keyboardStep('ArrowUp', 3), { days: -7 });
    assert.deepEqual(keyboardStep('Home', 3), { days: -3 });
    assert.deepEqual(keyboardStep('End', 3), { days: 3 });
    assert.deepEqual(keyboardStep('PageDown', 3), { months: 1 });
    assert.equal(keyboardStep('Enter', 3), null);
  });
});
