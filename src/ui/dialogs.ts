/** Modal dialogs. They sit at the top of the screen so the keyboard never covers them. */
import { newId, type Combatant, type Encounter, type Side } from '../logic/encounter';
import type { SavedEncounter } from '../store';
import { button, h } from './dom';

function openDialog(className: string) {
  const dialog = h('dialog', { class: className });
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  return dialog;
}

export function confirmDialog(message: string, confirmLabel: string): Promise<boolean> {
  return new Promise((resolve) => {
    const dialog = openDialog('confirm');
    let answer = false;
    dialog.append(
      h('p', {}, message),
      h(
        'div',
        { class: 'dialog__buttons' },
        button('Cancel', () => dialog.close()),
        button(
          confirmLabel,
          () => {
            answer = true;
            dialog.close();
          },
          { class: 'damage' },
        ),
      ),
    );
    dialog.addEventListener('close', () => resolve(answer));
    dialog.showModal();
  });
}

/** A heading that takes initial focus, so opening a dialog does not pop the keyboard. */
function quietHeading(text: string, takeFocus = true) {
  return h('h2', takeFocus ? { tabIndex: -1, autofocus: true } : {}, text);
}

function numberField(label: string, value: number | '', props: Record<string, unknown> = {}) {
  const input = h('input', { type: 'number', step: '1', value: String(value), ...props });
  return { input, element: h('label', {}, label, input) };
}

export function combatantDialog(
  existing: Combatant | null,
  handlers: { onSave(combatant: Combatant): void; onRemove(id: string): void },
): void {
  const dialog = openDialog('combatant-form');
  const nameInput = h('input', {
    type: 'text',
    required: true,
    value: existing?.name ?? '',
    autocomplete: 'off',
    autofocus: existing === null,
  });
  const sideInputs = (['PC', 'NPC'] as const).map((side) =>
    h('input', { type: 'radio', name: 'side', value: side, checked: (existing?.side ?? 'NPC') === side }),
  );
  const ref = numberField('REF', existing?.ref ?? 6, { required: true });
  const maxHp = numberField('Max HP', existing?.maxHp ?? 30, { required: true, min: '1' });
  const hp = numberField('Current HP', existing?.hp ?? '', { placeholder: 'max' });
  const sp = numberField('Armor SP', existing?.sp ?? 11, { required: true, min: '0' });
  const notes = h('textarea', { rows: 2, value: existing?.notes ?? '' });

  const submit = (event: Event) => {
    event.preventDefault();
    const name = nameInput.value.trim();
    if (!name) {
      nameInput.value = '';
      nameInput.reportValidity();
      return;
    }
    const max = Math.trunc(maxHp.input.valueAsNumber);
    const current = hp.input.value === '' ? max : Math.trunc(hp.input.valueAsNumber);
    handlers.onSave({
      id: existing?.id ?? newId(),
      initiative: existing?.initiative ?? null,
      name,
      side: (sideInputs.find((i) => i.checked)?.value ?? 'NPC') as Side,
      ref: Math.trunc(ref.input.valueAsNumber),
      maxHp: max,
      hp: Math.min(max, current),
      sp: Math.trunc(sp.input.valueAsNumber),
      notes: notes.value.trim(),
    });
    dialog.close();
  };

  dialog.append(
    h(
      'form',
      { onSubmit: submit },
      // A new combatant starts in the name field; an edit is usually a number tweak.
      quietHeading(existing ? 'Edit combatant' : 'Add combatant', existing !== null),
      h('label', { class: 'wide' }, 'Name', nameInput),
      h(
        'fieldset',
        { class: 'wide segmented' },
        h('legend', {}, 'Side'),
        ...sideInputs.map((input) => h('label', {}, input, h('span', {}, input.value))),
      ),
      ref.element,
      maxHp.element,
      hp.element,
      sp.element,
      h('label', { class: 'wide' }, 'Notes', notes),
      h(
        'div',
        { class: 'wide dialog__buttons' },
        existing &&
          button(
            'Remove',
            async () => {
              if (!(await confirmDialog(`Remove ${existing.name} from the fight?`, 'Remove'))) return;
              handlers.onRemove(existing.id);
              dialog.close();
            },
            { class: 'damage dialog__remove' },
          ),
        button('Cancel', () => dialog.close()),
        h('button', { type: 'submit', class: 'primary' }, 'Save'),
      ),
    ),
  );
  dialog.showModal();
}

export interface EncounterMenuHandlers {
  encounter(): Encounter;
  saves(): SavedEncounter[];
  onSave(name: string): boolean;
  onLoad(encounter: Encounter): Promise<boolean>;
  onDeleteSave(id: string): void;
  onExport(): void;
  onImport(file: File): Promise<boolean>;
  onNew(): Promise<boolean>;
}

export function encounterDialog(handlers: EncounterMenuHandlers): void {
  const dialog = openDialog('encounter-menu');
  const message = h('p', { class: 'status', role: 'status' });
  const nameInput = h('input', { type: 'text', value: handlers.encounter().name, autocomplete: 'off' });
  const list = h('ul', { class: 'saves' });
  const closeIf = (done: boolean) => done && dialog.close();

  const renderSaves = () => {
    const rows = handlers.saves().map(({ id, savedAt, encounter }) =>
      h(
        'li',
        {},
        h(
          'span',
          { class: 'saves__name' },
          encounter.name,
          h('small', {}, `${encounter.combatants.length} combatants · ${new Date(savedAt).toLocaleString()}`),
        ),
        button('Load', async () => closeIf(await handlers.onLoad(encounter))),
        button(
          'Delete',
          async () => {
            if (!(await confirmDialog(`Delete the save “${encounter.name}”?`, 'Delete'))) return;
            handlers.onDeleteSave(id);
            renderSaves();
          },
          { class: 'damage' },
        ),
      ),
    );
    list.replaceChildren(...(rows.length ? rows : [h('li', { class: 'empty' }, 'Nothing saved yet.')]));
  };

  const save = (event: Event) => {
    event.preventDefault();
    const name = nameInput.value.trim();
    if (!name) return;
    nameInput.blur();
    message.textContent = handlers.onSave(name) ? `Saved “${name}”.` : 'Could not save: storage is full or blocked.';
    renderSaves();
  };

  const file = h('input', {
    type: 'file',
    accept: '.json,application/json',
    hidden: true,
    onChange: async () => {
      const picked = file.files?.[0];
      file.value = '';
      if (!picked) return;
      try {
        closeIf(await handlers.onImport(picked));
      } catch (error) {
        message.textContent = `Import failed: ${error instanceof Error ? error.message : String(error)}`;
      }
    },
  });

  dialog.append(
    quietHeading('Encounter'),
    h('form', { class: 'save-form', onSubmit: save }, h('label', {}, 'Name', nameInput), h('button', { type: 'submit', class: 'primary' }, 'Save')),
    message,
    list,
    h(
      'div',
      { class: 'dialog__buttons' },
      button('Export JSON', handlers.onExport),
      button('Import JSON', () => file.click()),
      button('New', async () => closeIf(await handlers.onNew())),
      button('Close', () => dialog.close()),
    ),
    file,
  );
  renderSaves();
  dialog.showModal();
}
