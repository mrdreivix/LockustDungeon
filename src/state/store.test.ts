import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStore } from './store';

describe('createStore', () => {
  it('notifies subscribers about changes', () => {
    const store = createStore({ count: 0 });
    let calls = 0;
    store.subscribe(() => calls++);
    store.setState((state) => ({ count: state.count + 1 }));
    assert.equal(store.getState().count, 1);
    assert.equal(calls, 1);
  });

  it('stays quiet when the state did not change', () => {
    const store = createStore({ count: 0 });
    let calls = 0;
    store.subscribe(() => calls++);
    store.setState((state) => state);
    assert.equal(calls, 0);
  });

  it('stops notifying after unsubscribe', () => {
    const store = createStore(1);
    let calls = 0;
    const unsubscribe = store.subscribe(() => calls++);
    unsubscribe();
    store.setState(() => 2);
    assert.equal(calls, 0);
  });
});
