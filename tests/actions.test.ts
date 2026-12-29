import { describe, expect, it } from 'vitest';
import { advanceTurn, damageCombatant, removeCombatant, rollAllInitiative, turnOrder } from '../src/logic/actions';
import type { Combatant, Encounter } from '../src/logic/encounter';
import { rolls } from './helpers';

const fighter = (id: string, ref: number): Combatant => ({
  id, name: id, side: 'NPC', ref, maxHp: 30, hp: 30, sp: 7, notes: '', initiative: null,
});

const fight: Encounter = {
  name: 'test',
  round: 4,
  currentId: 'slow',
  combatants: [fighter('slow', 3), fighter('fast', 8)],
};

describe('encounter actions', () => {
  it('rolls initiative for everyone and restarts at round 1 with the top of the order', () => {
    const next = rollAllInitiative(fight, rolls(10, 9, 2));
    expect(turnOrder(next).map((c) => [c.id, c.initiative])).toEqual([['slow', 12], ['fast', 10]]);
    expect(next).toMatchObject({ round: 1, currentId: 'slow' });
  });

  it('advances through the initiative order', () => {
    const started = rollAllInitiative(fight, rolls(10, 1, 1));
    const second = advanceTurn(started);
    expect(second).toMatchObject({ currentId: 'slow', round: 1 });
    expect(advanceTurn(second)).toMatchObject({ currentId: 'fast', round: 2 });
  });

  it('damages one combatant without touching the input', () => {
    const { encounter, result } = damageCombatant(fight, 'fast', 12);
    expect(result).toMatchObject({ hp: 25, sp: 6 });
    expect(encounter.combatants[1]).toMatchObject({ hp: 25, sp: 6 });
    expect(encounter.combatants[0]).toBe(fight.combatants[0]);
    expect(fight.combatants[1].hp).toBe(30);
  });

  it('keeps the turn valid when the current combatant is removed', () => {
    const started = { ...rollAllInitiative(fight, rolls(10, 1, 1)), currentId: 'slow' };
    expect(removeCombatant(started, 'slow')).toMatchObject({ currentId: 'fast', round: 2 });
  });
});
