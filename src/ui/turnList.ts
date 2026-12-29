import { turnOrder } from '../logic/actions';
import { woundState, type WoundState } from '../logic/combat';
import type { Combatant, Encounter } from '../logic/encounter';
import { button, h } from './dom';

export interface TurnListHandlers {
  onSelect(id: string): void;
  onRollAll(): void;
  onAdd(): void;
  onMenu(): void;
  onToggleSplit(): void;
}

const BADGES: Record<WoundState, string | null> = {
  ok: null,
  seriously: 'Seriously Wounded',
  mortally: 'Mortally Wounded',
};

function row(c: Combatant, encounter: Encounter, selectedId: string | null, onSelect: (id: string) => void) {
  const wound = woundState(c.hp, c.maxHp);
  const isCurrent = c.id === encounter.currentId;
  const percent = Math.max(0, Math.min(100, (c.hp / c.maxHp) * 100));
  const badge = BADGES[wound];
  const classes = ['row', `row--${c.side.toLowerCase()}`, `row--${wound}`];
  if (isCurrent) classes.push('is-current');
  if (c.id === selectedId) classes.push('is-selected');

  const fill = h('span', { class: 'hpbar__fill' });
  fill.style.width = `${percent}%`;

  return h(
    'li',
    {},
    h(
      'button',
      {
        type: 'button',
        class: classes.join(' '),
        onClick: () => onSelect(c.id),
        'data-id': c.id,
        'aria-pressed': c.id === selectedId,
        'aria-current': isCurrent ? 'true' : undefined,
      },
      h('span', { class: 'row__init', title: 'Initiative' }, c.initiative ?? '–'),
      h(
        'span',
        { class: 'row__main' },
        h(
          'span',
          { class: 'row__title' },
          h('span', { class: 'row__name' }, c.name),
          h('span', { class: 'row__side' }, c.side),
          badge && h('span', { class: `badge badge--${wound}` }, badge),
        ),
        h('span', { class: 'hpbar' }, fill),
      ),
      h('span', { class: 'row__stats' }, h('span', {}, `HP ${c.hp}/${c.maxHp}`), h('span', {}, `SP ${c.sp}`)),
    ),
  );
}

export function createTurnList(handlers: TurnListHandlers) {
  const round = h('strong', { class: 'round__number' });
  const title = h('span', { class: 'round__encounter' });
  const splitButton = button('Split', handlers.onToggleSplit, { title: 'Force split layout' });
  const list = h('ol', { class: 'turn-list' });

  const element = h(
    'section',
    { class: 'pane pane--top', 'aria-label': 'Turn order' },
    h(
      'header',
      { class: 'topbar' },
      h('div', { class: 'round' }, h('span', { class: 'round__label' }, 'Round'), round, title),
      h(
        'div',
        { class: 'topbar__buttons' },
        button('Roll initiative', handlers.onRollAll, { class: 'primary' }),
        button('+ Add', handlers.onAdd),
        button('Encounter', handlers.onMenu),
        splitButton,
      ),
    ),
    list,
  );

  return {
    element,
    render(encounter: Encounter, selectedId: string | null, forceSplit: boolean) {
      round.textContent = String(encounter.round);
      title.textContent = encounter.name;
      splitButton.setAttribute('aria-pressed', String(forceSplit));

      const focused = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.id : undefined;
      const rows = turnOrder(encounter).map((c) => row(c, encounter, selectedId, handlers.onSelect));
      list.replaceChildren(
        ...(rows.length ? rows : [h('li', { class: 'empty' }, 'No combatants yet. Tap “+ Add” to start.')]),
      );
      if (focused) list.querySelector<HTMLElement>(`[data-id="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
    },
    /** Scrolls the list (never the page) so the current combatant is visible. */
    revealCurrent() {
      const current = list.querySelector<HTMLElement>('.is-current');
      if (!current || list.scrollHeight <= list.clientHeight) return;
      const listBox = list.getBoundingClientRect();
      const rowBox = current.getBoundingClientRect();
      if (rowBox.top < listBox.top) list.scrollTop -= listBox.top - rowBox.top;
      else if (rowBox.bottom > listBox.bottom) list.scrollTop += rowBox.bottom - listBox.bottom;
    },
  };
}
