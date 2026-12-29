/** Every change to an encounter, as pure functions: old encounter in, new one out. */
import { CONFIG } from '../config';
import { applyDamage, applyHealing, type DamageResult } from './combat';
import type { Rng } from './dice';
import type { Combatant, Encounter } from './encounter';
import { nextTurn, rollInitiative, sortByInitiative, turnAfterRemoval } from './turns';

export function turnOrder(encounter: Encounter): Combatant[] {
  return sortByInitiative(encounter.combatants);
}

const orderIds = (encounter: Encounter) => turnOrder(encounter).map((c) => c.id);

export function updateCombatant(encounter: Encounter, id: string, patch: Partial<Combatant>): Encounter {
  return {
    ...encounter,
    combatants: encounter.combatants.map((c) => (c.id === id ? { ...c, ...patch, id } : c)),
  };
}

/** Adds the combatant, or replaces the one with the same id. */
export function saveCombatant(encounter: Encounter, combatant: Combatant): Encounter {
  return encounter.combatants.some((c) => c.id === combatant.id)
    ? updateCombatant(encounter, combatant.id, combatant)
    : { ...encounter, combatants: [...encounter.combatants, combatant] };
}

export function removeCombatant(encounter: Encounter, id: string): Encounter {
  const turn = turnAfterRemoval(orderIds(encounter), encounter, id);
  return { ...encounter, ...turn, combatants: encounter.combatants.filter((c) => c.id !== id) };
}

export function damageCombatant(
  encounter: Encounter,
  id: string,
  amount: number,
): { encounter: Encounter; result: DamageResult | null } {
  const target = encounter.combatants.find((c) => c.id === id);
  if (!target) return { encounter, result: null };
  const result = applyDamage(target, amount, CONFIG);
  return { encounter: updateCombatant(encounter, id, { hp: result.hp, sp: result.sp }), result };
}

export function healCombatant(encounter: Encounter, id: string, amount: number): Encounter {
  const target = encounter.combatants.find((c) => c.id === id);
  return target ? updateCombatant(encounter, id, { hp: applyHealing(target, amount) }) : encounter;
}

/** Rolls for everyone and starts the fight again at round 1. */
export function rollAllInitiative(encounter: Encounter, rng?: Rng): Encounter {
  const rolled = {
    ...encounter,
    combatants: encounter.combatants.map((c) => ({ ...c, initiative: rollInitiative(c.ref, rng) })),
  };
  return { ...rolled, round: 1, currentId: orderIds(rolled)[0] ?? null };
}

export function advanceTurn(encounter: Encounter): Encounter {
  return { ...encounter, ...nextTurn(orderIds(encounter), encounter) };
}
