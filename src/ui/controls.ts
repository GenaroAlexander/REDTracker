import type { Combatant } from '../logic/encounter';
import { createDicePanel } from './dicePanel';
import { button, h } from './dom';
import { createKeypad } from './keypad';

export interface ControlsHandlers {
  onDamage(amount: number): void;
  onHeal(amount: number): void;
  onSetInitiative(value: number): void;
  onRollOne(): void;
  onEdit(): void;
  onNextTurn(): void;
}

export function createControls(handlers: ControlsHandlers) {
  let selected: Combatant | null = null;

  const name = h('strong', { class: 'target__name' });
  const vitals = h('span', { class: 'target__vitals' });
  const notes = h('p', { class: 'target__notes' });
  const status = h('p', { class: 'status', role: 'status' });

  const update = () => {
    const amount = keypad.value();
    for (const b of [damage, heal, setInit]) b.disabled = !selected || amount === null;
    for (const b of [rollOne, edit]) b.disabled = !selected;
  };
  const keypad = createKeypad(() => update());

  const apply = (handler: (amount: number) => void) => () => {
    const amount = keypad.value();
    if (amount === null || !selected) return;
    keypad.clear();
    handler(amount);
  };

  const damage = button('Damage', apply(handlers.onDamage), { class: 'damage' });
  const heal = button('Heal', apply(handlers.onHeal), { class: 'heal' });
  const setInit = button('Set init', apply(handlers.onSetInitiative));
  const rollOne = button('Roll init', handlers.onRollOne, { title: 'Roll initiative for this combatant only' });
  const edit = button('Edit', handlers.onEdit);
  const next = button('Next turn ▶', handlers.onNextTurn, { class: 'next' });

  const element = h(
    'section',
    { class: 'pane pane--bottom', 'aria-label': 'Controls' },
    h(
      'div',
      { class: 'controls' },
      h(
        'div',
        { class: 'panel keypad-panel' },
        h('div', { class: 'target' }, name, vitals),
        keypad.display,
        keypad.element,
      ),
      h(
        'div',
        { class: 'panel action-panel' },
        h('div', { class: 'action-row' }, damage, heal),
        h('div', { class: 'action-row action-row--small' }, setInit, rollOne, edit),
        next,
        status,
        notes,
      ),
      createDicePanel().element,
    ),
  );

  return {
    element,
    render(combatant: Combatant | null) {
      selected = combatant;
      name.textContent = combatant ? combatant.name : 'No target';
      vitals.textContent = combatant ? `HP ${combatant.hp}/${combatant.maxHp} · SP ${combatant.sp}` : '';
      notes.textContent = combatant?.notes ?? '';
      update();
    },
    setStatus(message: string) {
      status.textContent = message;
    },
    clearAmount: () => keypad.clear(),
  };
}
