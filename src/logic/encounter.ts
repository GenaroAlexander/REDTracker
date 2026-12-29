export type Side = 'PC' | 'NPC';

export interface Combatant {
  id: string;
  name: string;
  side: Side;
  ref: number;
  maxHp: number;
  hp: number;
  sp: number;
  notes: string;
  initiative: number | null;
}

export interface Encounter {
  name: string;
  round: number;
  currentId: string | null;
  /** Kept in the order they were added; turn order is derived from initiative. */
  combatants: Combatant[];
}

const FORMAT = 'flex-tracker';
const VERSION = 1;

export function newId(): string {
  // Not crypto.randomUUID: that is missing over plain http on a LAN dev server.
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export function emptyEncounter(): Encounter {
  return { name: 'New encounter', round: 1, currentId: null, combatants: [] };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function integer(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`${field} must be a number`);
  }
  return Math.trunc(value);
}

function parseCombatant(value: unknown, index: number): Combatant {
  const label = `Combatant ${index + 1}`;
  if (!isObject(value)) throw new Error(`${label} is not an object`);
  const name = typeof value.name === 'string' ? value.name.trim() : '';
  if (!name) throw new Error(`${label} has no name`);
  if (value.side !== 'PC' && value.side !== 'NPC') throw new Error(`${name}: side must be PC or NPC`);

  const maxHp = Math.max(1, integer(value.maxHp, `${name}: max HP`));
  return {
    id: typeof value.id === 'string' && value.id ? value.id : newId(),
    name,
    side: value.side,
    ref: integer(value.ref, `${name}: REF`),
    maxHp,
    hp: Math.min(maxHp, integer(value.hp, `${name}: HP`)),
    sp: Math.max(0, integer(value.sp, `${name}: SP`)),
    notes: typeof value.notes === 'string' ? value.notes : '',
    initiative: value.initiative == null ? null : integer(value.initiative, `${name}: initiative`),
  };
}

/** Validates untrusted data (imported files, old localStorage) into an Encounter. */
export function parseEncounter(value: unknown): Encounter {
  if (!isObject(value) || !Array.isArray(value.combatants)) {
    throw new Error('Not an encounter: no combatant list');
  }
  const combatants = value.combatants.map(parseCombatant);
  const seen = new Set<string>();
  for (const combatant of combatants) {
    if (seen.has(combatant.id)) combatant.id = newId();
    seen.add(combatant.id);
  }
  const currentId = typeof value.currentId === 'string' && seen.has(value.currentId) ? value.currentId : null;
  return {
    name: typeof value.name === 'string' && value.name.trim() ? value.name.trim() : 'Imported encounter',
    round: typeof value.round === 'number' && value.round >= 1 ? Math.trunc(value.round) : 1,
    currentId,
    combatants,
  };
}

export function exportEncounter(encounter: Encounter): string {
  return JSON.stringify({ format: FORMAT, version: VERSION, encounter }, null, 2);
}

export function importEncounter(json: string): Encounter {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('That file is not valid JSON');
  }
  if (!isObject(data) || data.format !== FORMAT) throw new Error('Not a Flex Tracker export');
  if (data.version !== VERSION) throw new Error(`Unsupported export version: ${String(data.version)}`);
  return parseEncounter(data.encounter);
}
