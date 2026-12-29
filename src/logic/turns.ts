import { CONFIG, type RulesConfig } from '../config';
import { rollDie, type Rng } from './dice';

export function rollInitiative(ref: number, rng: Rng = Math.random, config: RulesConfig = CONFIG): number {
  return ref + rollDie(config.initiative.die, rng);
}

/**
 * Highest initiative first. Ties go to the higher REF, then to whoever was added
 * first. Combatants who have not rolled yet go to the bottom.
 */
export function sortByInitiative<T extends { initiative: number | null; ref: number }>(
  combatants: readonly T[],
): T[] {
  const score = (c: T) => c.initiative ?? Number.NEGATIVE_INFINITY;
  return [...combatants].sort((a, b) => {
    if (score(a) !== score(b)) return score(b) > score(a) ? 1 : -1;
    return b.ref - a.ref;
  });
}

export interface TurnState {
  currentId: string | null;
  round: number;
}

/** Moves to the next combatant in order; wrapping past the end starts a new round. */
export function nextTurn(order: readonly string[], { currentId, round }: TurnState): TurnState {
  if (order.length === 0) return { currentId: null, round };
  const index = currentId === null ? -1 : order.indexOf(currentId);
  if (index === -1) return { currentId: order[0], round };
  if (index + 1 < order.length) return { currentId: order[index + 1], round };
  return { currentId: order[0], round: round + 1 };
}

/** Who holds the turn after `removedId` leaves the fight. `order` still includes them. */
export function turnAfterRemoval(order: readonly string[], state: TurnState, removedId: string): TurnState {
  if (state.currentId !== removedId) return state;
  if (order.length <= 1) return { currentId: null, round: state.round };
  return nextTurn(order, state);
}
