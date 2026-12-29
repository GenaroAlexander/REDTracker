import { CONFIG, type RulesConfig } from '../config';

export interface DamageResult {
  hp: number;
  sp: number;
  hpLost: number;
  spLost: number;
}

/** Keypad and import values: whole numbers, never negative, garbage counts as zero. */
function toAmount(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

/**
 * Armor stops damage up to its SP. Damage past SP ablates the armor,
 * and the remainder (measured against the SP before ablation) comes off HP.
 */
export function applyDamage(
  target: { hp: number; sp: number },
  damage: number,
  config: RulesConfig = CONFIG,
): DamageResult {
  const through = toAmount(damage) - target.sp;
  if (through <= 0) return { hp: target.hp, sp: target.sp, hpLost: 0, spLost: 0 };

  const sp = Math.max(0, target.sp - config.armor.ablation);
  return { hp: target.hp - through, sp, hpLost: through, spLost: target.sp - sp };
}

/** Healing stops at max HP. */
export function applyHealing(target: { hp: number; maxHp: number }, amount: number): number {
  return Math.min(target.maxHp, target.hp + toAmount(amount));
}

export type WoundState = 'ok' | 'seriously' | 'mortally';

export function woundState(hp: number, maxHp: number, config: RulesConfig = CONFIG): WoundState {
  const { seriouslyWoundedBelowFraction, mortallyWoundedAtOrBelow } = config.wounds;
  if (hp <= mortallyWoundedAtOrBelow) return 'mortally';
  if (hp < maxHp * seriouslyWoundedBelowFraction) return 'seriously';
  return 'ok';
}
