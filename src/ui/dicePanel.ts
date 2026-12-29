import { DIE_SIZES, describeSkillCheck, rollDie, skillCheck } from '../logic/dice';
import { button, h } from './dom';

function stepper(label: string, initial: number) {
  let value = initial;
  const readout = h('output', { class: 'stepper__value' }, value);
  const step = (delta: number) => () => {
    value = Math.max(0, Math.min(20, value + delta));
    readout.textContent = String(value);
  };
  const element = h(
    'div',
    { class: 'stepper', role: 'group', 'aria-label': label },
    h('span', { class: 'stepper__label' }, label),
    button('−', step(-1), { 'aria-label': `Lower ${label}` }),
    readout,
    button('+', step(1), { 'aria-label': `Raise ${label}` }),
  );
  return { element, value: () => value };
}

export function createDicePanel() {
  const total = h('strong', { class: 'roll__total' }, '–');
  const detail = h('span', { class: 'roll__detail' }, 'Roll a die or a skill check');
  const result = h('div', { class: 'roll', role: 'status' }, total, detail);
  const stat = stepper('STAT', 6);
  const skill = stepper('SKILL', 4);

  const show = (value: number, text: string, critical: 'success' | 'failure' | null = null) => {
    total.textContent = String(value);
    detail.textContent = text;
    result.dataset.critical = critical ?? '';
  };

  const element = h(
    'div',
    { class: 'panel dice-panel' },
    h(
      'div',
      { class: 'dice' },
      ...DIE_SIZES.map((sides) => button(`d${sides}`, () => show(rollDie(sides), `d${sides}`))),
    ),
    h('div', { class: 'steppers' }, stat.element, skill.element),
    button(
      'Skill check',
      () => {
        const check = skillCheck(stat.value(), skill.value());
        const label = check.critical === 'success' ? 'CRIT! ' : check.critical === 'failure' ? 'FUMBLE! ' : '';
        show(check.total, label + describeSkillCheck(check), check.critical);
      },
      { class: 'primary' },
    ),
    result,
  );
  return { element };
}
