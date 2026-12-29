import { describe, expect, it } from 'vitest';
import { emptyEncounter, exportEncounter, importEncounter, parseEncounter, type Encounter } from '../src/logic/encounter';

const sample: Encounter = {
  name: 'Ambush at the Forlorn Hope',
  round: 3,
  currentId: 'a',
  combatants: [
    { id: 'a', name: 'Vex', side: 'PC', ref: 8, maxHp: 40, hp: 22, sp: 10, notes: 'Has a Militech', initiative: 17 },
    { id: 'b', name: 'Booster', side: 'NPC', ref: 6, maxHp: 25, hp: -3, sp: 4, notes: '', initiative: null },
  ],
};

describe('export and import', () => {
  it('round-trips an encounter', () => {
    expect(importEncounter(exportEncounter(sample))).toEqual(sample);
    expect(importEncounter(exportEncounter(emptyEncounter()))).toEqual(emptyEncounter());
  });

  it('rejects files that are not exports', () => {
    expect(() => importEncounter('nope')).toThrow('not valid JSON');
    expect(() => importEncounter('{"combatants": []}')).toThrow('Not a Flex Tracker export');
    expect(() => importEncounter('{"format": "flex-tracker", "version": 99}')).toThrow('Unsupported');
  });

  it('rejects combatants with missing or wrong fields', () => {
    const bad = (patch: object) => () =>
      parseEncounter({ ...sample, combatants: [{ ...sample.combatants[0], ...patch }] });
    expect(bad({ name: ' ' })).toThrow('no name');
    expect(bad({ side: 'GM' })).toThrow('PC or NPC');
    expect(bad({ hp: '12' })).toThrow('HP must be a number');
  });

  it('repairs duplicate ids, out-of-range values and a dangling current turn', () => {
    const parsed = parseEncounter({
      ...sample,
      round: 0,
      currentId: 'gone',
      combatants: [sample.combatants[0], { ...sample.combatants[0], hp: 999, sp: -2 }],
    });
    expect(parsed.combatants[0].id).not.toBe(parsed.combatants[1].id);
    expect(parsed.combatants[1]).toMatchObject({ hp: 40, sp: 0 });
    expect(parsed).toMatchObject({ round: 1, currentId: null });
  });
});
