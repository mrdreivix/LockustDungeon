import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { NO_PLANS } from '../domain/planner';
import { pl } from './pl';

const NBSP = ' ';
const TODAY = '2026-12-10'; // a Thursday

describe('how the book says when things are', () => {
  it('counts days to a date and back', () => {
    assert.equal(pl.book.countdown(TODAY, TODAY), 'dziś');
    assert.equal(pl.book.countdown('2026-12-11', TODAY), 'jutro');
    assert.equal(pl.book.countdown('2026-12-12', TODAY), 'pojutrze');
    assert.equal(pl.book.countdown('2026-12-15', TODAY), `za 5${NBSP}dni`);
    assert.equal(pl.book.countdown('2026-12-09', TODAY), 'wczoraj');
    assert.equal(pl.book.countdown('2026-12-07', TODAY), `3${NBSP}dni temu`);
  });

  it('says by when a task is to be done', () => {
    assert.equal(pl.book.taskDue(TODAY, TODAY), 'na dziś');
    assert.equal(pl.book.taskDue('2026-12-11', TODAY), 'na jutro');
    assert.equal(pl.book.taskDue('2026-12-12', TODAY), 'na sobotę');
    assert.equal(pl.book.taskDue('2026-12-16', TODAY), 'na środę');
    assert.equal(pl.book.taskDue('2026-12-17', TODAY), `na 17${NBSP}grudnia`);
    assert.equal(pl.book.taskDue('2027-01-04', TODAY), `na 4${NBSP}stycznia 2027`);
    assert.equal(pl.book.taskDue('2026-12-08', TODAY), `2${NBSP}dni po terminie`);
  });

  it('sums up a calendar day with every kind of plan', () => {
    const none = NO_PLANS.planned;
    assert.equal(pl.calendar.summary(NO_PLANS), 'nic nie zaplanowano');
    assert.equal(
      pl.calendar.summary({
        planned: { ...none, task: 2, exam: 1, event: 1 },
        done: { ...none, task: 1 },
      }),
      `2${NBSP}zadania, 1${NBSP}egzamin, 1${NBSP}wydarzenie – odhaczone 1 z 4`,
    );
  });
});
