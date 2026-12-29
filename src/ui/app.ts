import {
  advanceTurn,
  damageCombatant,
  healCombatant,
  removeCombatant,
  rollAllInitiative,
  saveCombatant,
  turnOrder,
  updateCombatant,
} from '../logic/actions';
import { emptyEncounter, exportEncounter, importEncounter, type Encounter } from '../logic/encounter';
import { rollInitiative } from '../logic/turns';
import * as store from '../store';
import { createControls } from './controls';
import { combatantDialog, confirmDialog, encounterDialog } from './dialogs';
import { h } from './dom';
import { createTurnList } from './turnList';

function download(filename: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  h('a', { href: url, download: filename }).click();
  // Revoking immediately can cancel the download on Android.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function createApp(root: HTMLElement): void {
  const loaded = store.loadCurrent();
  let encounter = loaded.encounter;
  let selectedId: string | null = null;

  const param = new URLSearchParams(location.search).get('split');
  let forceSplit = param === null ? store.loadForceSplit() : param !== '0';

  const selected = () => {
    const found = encounter.combatants.find((c) => c.id === selectedId);
    if (found) return found;
    const order = turnOrder(encounter);
    return order.find((c) => c.id === encounter.currentId) ?? order[0] ?? null;
  };

  function render(): void {
    const target = selected();
    selectedId = target?.id ?? null;
    if (forceSplit) document.documentElement.dataset.split = 'force';
    else delete document.documentElement.dataset.split;
    turnList.render(encounter, selectedId, forceSplit);
    controls.render(target);
  }

  function commit(next: Encounter, message = ''): void {
    encounter = next;
    const stored = store.storeCurrent(encounter);
    controls.setStatus(stored ? message : 'Not saved: storage is full or blocked. Export a backup.');
    render();
  }

  /** Swaps in a whole other encounter, asking first if that would lose a fight. */
  async function replace(next: Encounter, verb: string): Promise<boolean> {
    if (
      encounter.combatants.length > 0 &&
      !(await confirmDialog(`${verb} replaces the current fight. Unsaved changes are lost.`, verb))
    ) {
      return false;
    }
    selectedId = null;
    controls.clearAmount();
    commit(next);
    return true;
  }

  const controls = createControls({
    onDamage(amount) {
      const target = selected();
      if (!target) return;
      const { encounter: next, result } = damageCombatant(encounter, target.id, amount);
      if (!result) return;
      const message = result.hpLost
        ? `${target.name}: −${result.hpLost} HP, SP ${target.sp} → ${result.sp}`
        : `${target.name}: armor stopped all ${amount}`;
      commit(next, message);
    },
    onHeal(amount) {
      const target = selected();
      if (!target) return;
      const next = healCombatant(encounter, target.id, amount);
      const healed = next.combatants.find((c) => c.id === target.id)!.hp - target.hp;
      commit(next, `${target.name}: +${healed} HP`);
    },
    onSetInitiative(value) {
      const target = selected();
      if (target) commit(updateCombatant(encounter, target.id, { initiative: value }), `${target.name}: initiative ${value}`);
    },
    onRollOne() {
      const target = selected();
      if (!target) return;
      const value = rollInitiative(target.ref);
      commit(
        updateCombatant(encounter, target.id, { initiative: value }),
        `${target.name}: REF ${target.ref} + d10 [${value - target.ref}] = ${value}`,
      );
    },
    onEdit() {
      const target = selected();
      if (target) editCombatant(target.id);
    },
    onNextTurn() {
      const next = advanceTurn(encounter);
      selectedId = next.currentId;
      controls.clearAmount();
      commit(next);
      turnList.revealCurrent();
    },
  });

  function editCombatant(id: string | null): void {
    combatantDialog(encounter.combatants.find((c) => c.id === id) ?? null, {
      onSave(combatant) {
        selectedId = combatant.id;
        commit(saveCombatant(encounter, combatant));
      },
      onRemove(removedId) {
        selectedId = null;
        commit(removeCombatant(encounter, removedId));
      },
    });
  }

  const turnList = createTurnList({
    onSelect(id) {
      selectedId = id;
      controls.setStatus('');
      render();
    },
    async onRollAll() {
      if (encounter.combatants.length === 0) return;
      if (
        encounter.currentId !== null &&
        !(await confirmDialog('Re-roll initiative for everyone and restart at round 1?', 'Re-roll'))
      ) {
        return;
      }
      const next = rollAllInitiative(encounter);
      selectedId = next.currentId;
      commit(next);
      turnList.revealCurrent();
    },
    onAdd: () => editCombatant(null),
    onMenu() {
      encounterDialog({
        encounter: () => encounter,
        saves: store.listSaves,
        onSave(name) {
          commit({ ...encounter, name });
          return store.saveNamed(encounter);
        },
        onLoad: (next) => replace(next, 'Load'),
        onDeleteSave: (id) => void store.deleteSave(id),
        onExport() {
          const slug = encounter.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          download(`flex-tracker-${slug || 'encounter'}.json`, exportEncounter(encounter));
        },
        onImport: async (file) => replace(importEncounter(await file.text()), 'Import'),
        onNew: () => replace(emptyEncounter(), 'New encounter'),
      });
    },
    onToggleSplit() {
      forceSplit = !forceSplit;
      store.storeForceSplit(forceSplit);
      render();
      turnList.revealCurrent();
    },
  });

  root.append(turnList.element, controls.element);
  render();
  if (loaded.warning) controls.setStatus(loaded.warning);
  turnList.revealCurrent();
}
