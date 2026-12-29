import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { applyDamage, applyHealing, woundState } from '../src/logic/combat';

describe('applyDamage', () => {
  it('is stopped entirely by armor when damage is below SP', () => {
    expect(applyDamage({ hp: 40, sp: 11 }, 8)).toEqual({ hp: 40, sp: 11, hpLost: 0, spLost: 0 });
  });

  it('does not ablate armor when damage only equals SP', () => {
    expect(applyDamage({ hp: 40, sp: 11 }, 11)).toEqual({ hp: 40, sp: 11, hpLost: 0, spLost: 0 });
  });

  it('ablates SP by 1 and applies the remainder, measured before ablation', () => {
    expect(applyDamage({ hp: 40, sp: 11 }, 18)).toEqual({ hp: 33, sp: 10, hpLost: 7, spLost: 1 });
  });

  it('applies everything to HP with no armor, and SP never goes negative', () => {
    expect(applyDamage({ hp: 20, sp: 0 }, 6)).toEqual({ hp: 14, sp: 0, hpLost: 6, spLost: 0 });
  });

  it('lets HP drop below zero', () => {
    expect(applyDamage({ hp: 3, sp: 4 }, 20).hp).toBe(-13);
  });

  it('ignores negative and non-numeric damage', () => {
    for (const bad of [-5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(applyDamage({ hp: 10, sp: 0 }, bad).hp).toBe(10);
    }
  });

  it('uses the configured ablation amount', () => {
    const config = { ...CONFIG, armor: { ablation: 2 } };
    expect(applyDamage({ hp: 30, sp: 1 }, 5, config)).toEqual({ hp: 26, sp: 0, hpLost: 4, spLost: 1 });
  });
});

describe('applyHealing', () => {
  it('adds HP up to the maximum', () => {
    expect(applyHealing({ hp: 10, maxHp: 40 }, 5)).toBe(15);
    expect(applyHealing({ hp: 38, maxHp: 40 }, 10)).toBe(40);
  });

  it('heals up from below zero', () => {
    expect(applyHealing({ hp: -4, maxHp: 40 }, 6)).toBe(2);
  });
});

describe('woundState', () => {
  it('is seriously wounded only below half of max HP', () => {
    expect(woundState(20, 40)).toBe('ok');
    expect(woundState(19, 40)).toBe('seriously');
    // Odd max: half of 35 is 17.5, so 17 is below it.
    expect(woundState(18, 35)).toBe('ok');
    expect(woundState(17, 35)).toBe('seriously');
  });

  it('is mortally wounded at 0 or below', () => {
    expect(woundState(1, 40)).toBe('seriously');
    expect(woundState(0, 40)).toBe('mortally');
    expect(woundState(-7, 40)).toBe('mortally');
  });

  it('follows the config thresholds', () => {
    const config = { ...CONFIG, wounds: { seriouslyWoundedBelowFraction: 0.25, mortallyWoundedAtOrBelow: 1 } };
    expect(woundState(12, 40, config)).toBe('ok');
    expect(woundState(9, 40, config)).toBe('seriously');
    expect(woundState(1, 40, config)).toBe('mortally');
  });
});
