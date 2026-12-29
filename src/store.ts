/** localStorage persistence: the live encounter, named saves and settings. */
import { emptyEncounter, newId, parseEncounter, type Encounter } from './logic/encounter';

const CURRENT_KEY = 'flex-tracker:current';
const SAVES_KEY = 'flex-tracker:saves';
const SPLIT_KEY = 'flex-tracker:force-split';

export interface SavedEncounter {
  id: string;
  savedAt: number;
  encounter: Encounter;
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Returns false when storage is full or blocked, so the UI can say so. */
function write(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** Keep unreadable data aside instead of letting the next write destroy it. */
function quarantine(key: string, raw: string): void {
  write(`${key}:corrupt:${Date.now()}`, raw);
}

export function loadCurrent(): { encounter: Encounter; warning: string | null } {
  const raw = read(CURRENT_KEY);
  if (raw === null) return { encounter: emptyEncounter(), warning: null };
  try {
    return { encounter: parseEncounter(JSON.parse(raw)), warning: null };
  } catch {
    quarantine(CURRENT_KEY, raw);
    return { encounter: emptyEncounter(), warning: 'Stored encounter was unreadable. A copy was kept.' };
  }
}

export function storeCurrent(encounter: Encounter): boolean {
  return write(CURRENT_KEY, JSON.stringify(encounter));
}

export function listSaves(): SavedEncounter[] {
  const raw = read(SAVES_KEY);
  if (raw === null) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) throw new Error('not a list');
    return data.map((entry: SavedEncounter) => ({
      id: String(entry.id),
      savedAt: Number(entry.savedAt),
      encounter: parseEncounter(entry.encounter),
    }));
  } catch {
    quarantine(SAVES_KEY, raw);
    write(SAVES_KEY, '[]');
    return [];
  }
}

/** Saves under the encounter's name, replacing an earlier save with that name. */
export function saveNamed(encounter: Encounter): boolean {
  const saves = listSaves();
  const existing = saves.find((s) => s.encounter.name === encounter.name);
  const entry: SavedEncounter = { id: existing?.id ?? newId(), savedAt: Date.now(), encounter };
  return write(SAVES_KEY, JSON.stringify([entry, ...saves.filter((s) => s !== existing)]));
}

export function deleteSave(id: string): boolean {
  return write(SAVES_KEY, JSON.stringify(listSaves().filter((s) => s.id !== id)));
}

export function loadForceSplit(): boolean {
  return read(SPLIT_KEY) === '1';
}

export function storeForceSplit(on: boolean): void {
  write(SPLIT_KEY, on ? '1' : '0');
}
