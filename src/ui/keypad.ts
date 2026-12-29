import { button, h } from './dom';

const MAX_DIGITS = 3;

/** On-screen number entry, so applying damage never opens the phone keyboard. */
export function createKeypad(onChange: () => void) {
  let digits = '';
  const display = h('output', { class: 'keypad__display', 'aria-label': 'Amount' });

  const set = (next: string) => {
    digits = next;
    display.textContent = digits || '0';
    display.classList.toggle('is-empty', !digits);
    onChange();
  };
  const press = (digit: string) => () => set((digits === '0' ? digit : digits + digit).slice(0, MAX_DIGITS));

  const element = h(
    'div',
    { class: 'keypad' },
    ...['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => button(d, press(d))),
    button('C', () => set(''), { class: 'keypad__aux', 'aria-label': 'Clear' }),
    button('0', press('0')),
    button('⌫', () => set(digits.slice(0, -1)), { class: 'keypad__aux', 'aria-label': 'Delete digit' }),
  );
  display.textContent = '0';
  display.classList.add('is-empty');

  return {
    element,
    display,
    /** null until something has been typed. */
    value: (): number | null => (digits ? Number(digits) : null),
    clear: () => set(''),
  };
}
