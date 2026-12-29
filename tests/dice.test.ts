import { describe, expect, it } from 'vitest';
import { DIE_SIZES, describeSkillCheck, rollDie, skillCheck } from '../src/logic/dice';
import { rolls } from './helpers';

describe('rollDie', () => {
  it('stays within 1..sides', () => {
    for (const sides of DIE_SIZES) {
      expect(rollDie(sides, () => 0)).toBe(1);
      expect(rollDie(sides, () => 0.999999)).toBe(sides);
    }
  });
});

describe('skillCheck', () => {
  it('is STAT + SKILL + 1d10', () => {
    const check = skillCheck(6, 4, rolls(10, 5));
    expect(check).toMatchObject({ die: 5, extra: null, critical: null, total: 15 });
  });

  it('adds a second die on a 10', () => {
    const check = skillCheck(6, 4, rolls(10, 10, 7));
    expect(check).toMatchObject({ extra: 7, critical: 'success', total: 27 });
    expect(describeSkillCheck(check)).toBe('STAT 6 + SKILL 4 + d10 [10] + d10 [7]');
  });

  it('subtracts a second die on a 1', () => {
    const check = skillCheck(6, 4, rolls(10, 1, 8));
    expect(check).toMatchObject({ extra: 8, critical: 'failure', total: 3 });
    expect(describeSkillCheck(check)).toBe('STAT 6 + SKILL 4 + d10 [1] − d10 [8]');
  });

  it('rolls the extra die only once', () => {
    expect(skillCheck(0, 0, rolls(10, 10, 10)).total).toBe(20);
    expect(skillCheck(5, 0, rolls(10, 1, 1)).total).toBe(5);
  });
});
