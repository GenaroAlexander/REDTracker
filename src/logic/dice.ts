import { CONFIG, type RulesConfig } from '../config';

/** Returns a number in [0, 1). Injected so tests can fix the rolls. */
export type Rng = () => number;

export const DIE_SIZES = [4, 6, 8, 10, 12, 20] as const;

export function rollDie(sides: number, rng: Rng = Math.random): number {
  return Math.floor(rng() * sides) + 1;
}

export interface SkillCheck {
  stat: number;
  skill: number;
  die: number;
  /** The second die after a critical, or null if there was none. */
  extra: number | null;
  critical: 'success' | 'failure' | null;
  total: number;
}

/**
 * STAT + SKILL + 1d10. A 10 adds one more die, a 1 subtracts one more die.
 * The extra die never explodes again.
 */
export function skillCheck(
  stat: number,
  skill: number,
  rng: Rng = Math.random,
  config: RulesConfig = CONFIG,
): SkillCheck {
  const { die: sides, criticalSuccess, criticalFailure } = config.skillCheck;
  const die = rollDie(sides, rng);
  const critical = die === criticalSuccess ? 'success' : die === criticalFailure ? 'failure' : null;
  const extra = critical ? rollDie(sides, rng) : null;
  const signedExtra = extra === null ? 0 : critical === 'success' ? extra : -extra;
  return { stat, skill, die, extra, critical, total: stat + skill + die + signedExtra };
}

export function describeSkillCheck(check: SkillCheck, config: RulesConfig = CONFIG): string {
  const { die: sides } = config.skillCheck;
  let text = `STAT ${check.stat} + SKILL ${check.skill} + d${sides} [${check.die}]`;
  if (check.extra !== null) {
    text += ` ${check.critical === 'success' ? '+' : '−'} d${sides} [${check.extra}]`;
  }
  return text;
}
