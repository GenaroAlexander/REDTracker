import { describe, expect, it } from 'vitest';
import { nextTurn, rollInitiative, sortByInitiative, turnAfterRemoval } from '../src/logic/turns';
import { rolls } from './helpers';

describe('rollInitiative', () => {
  it('is REF + 1d10', () => {
    expect(rollInitiative(6, rolls(10, 1))).toBe(7);
    expect(rollInitiative(8, rolls(10, 10))).toBe(18);
  });

  it('does not explode on a 10', () => {
    // `rolls` throws if a second die is requested.
    expect(() => rollInitiative(5, rolls(10, 10))).not.toThrow();
  });
});

describe('sortByInitiative', () => {
  const c = (id: string, initiative: number | null, ref = 5) => ({ id, initiative, ref });
  const ids = (list: { id: string }[]) => list.map((x) => x.id);

  it('sorts descending with unrolled combatants last', () => {
    expect(ids(sortByInitiative([c('a', 9), c('b', null), c('c', 15), c('d', -1)]))).toEqual(['c', 'a', 'd', 'b']);
  });

  it('breaks ties by REF, then by the order added', () => {
    expect(ids(sortByInitiative([c('a', 12, 4), c('b', 12, 8), c('c', 12, 8)]))).toEqual(['b', 'c', 'a']);
    expect(ids(sortByInitiative([c('a', null), c('b', null)]))).toEqual(['a', 'b']);
  });

  it('does not reorder the input', () => {
    const input = [c('a', 1), c('b', 2)];
    sortByInitiative(input);
    expect(ids(input)).toEqual(['a', 'b']);
  });
});

describe('nextTurn', () => {
  const order = ['a', 'b', 'c'];

  it('starts at the top without changing the round', () => {
    expect(nextTurn(order, { currentId: null, round: 1 })).toEqual({ currentId: 'a', round: 1 });
  });

  it('advances and counts rounds on wrap', () => {
    expect(nextTurn(order, { currentId: 'a', round: 1 })).toEqual({ currentId: 'b', round: 1 });
    expect(nextTurn(order, { currentId: 'c', round: 1 })).toEqual({ currentId: 'a', round: 2 });
  });

  it('does nothing with no combatants', () => {
    expect(nextTurn([], { currentId: null, round: 3 })).toEqual({ currentId: null, round: 3 });
  });
});

describe('turnAfterRemoval', () => {
  const order = ['a', 'b', 'c'];

  it('keeps the turn when someone else leaves', () => {
    expect(turnAfterRemoval(order, { currentId: 'b', round: 2 }, 'a')).toEqual({ currentId: 'b', round: 2 });
  });

  it('passes the turn on when the current combatant leaves', () => {
    expect(turnAfterRemoval(order, { currentId: 'b', round: 2 }, 'b')).toEqual({ currentId: 'c', round: 2 });
    expect(turnAfterRemoval(order, { currentId: 'c', round: 2 }, 'c')).toEqual({ currentId: 'a', round: 3 });
  });

  it('clears the turn when the last combatant leaves', () => {
    expect(turnAfterRemoval(['a'], { currentId: 'a', round: 2 }, 'a')).toEqual({ currentId: null, round: 2 });
  });
});
