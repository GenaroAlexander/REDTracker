/** House-rule knobs. Change the numbers here; all the logic reads from this object. */
export interface RulesConfig {
  wounds: {
    /** Seriously Wounded when HP is below this fraction of max HP. */
    seriouslyWoundedBelowFraction: number;
    /** Mortally Wounded when HP is at or below this value. */
    mortallyWoundedAtOrBelow: number;
  };
  armor: {
    /** SP lost each time damage gets past the armor. */
    ablation: number;
  };
  initiative: {
    /** Initiative is REF + one roll of this die. */
    die: number;
  };
  skillCheck: {
    die: number;
    /** Rolling this adds one extra die. */
    criticalSuccess: number;
    /** Rolling this subtracts one extra die. */
    criticalFailure: number;
  };
}

export const CONFIG: RulesConfig = {
  wounds: {
    seriouslyWoundedBelowFraction: 0.5,
    mortallyWoundedAtOrBelow: 0,
  },
  armor: { ablation: 1 },
  initiative: { die: 10 },
  skillCheck: { die: 10, criticalSuccess: 10, criticalFailure: 1 },
};
