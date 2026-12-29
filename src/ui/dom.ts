export type Child = Node | string | number | null | false | undefined;

/**
 * Small element builder. `on*` props become listeners, hyphenated props
 * (aria-, data-) become attributes, everything else is assigned as a property.
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, unknown> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined) continue;
    if (key.startsWith('on')) {
      element.addEventListener(key.slice(2).toLowerCase(), value as EventListener);
    } else if (key === 'class') {
      element.className = String(value);
    } else if (key.includes('-')) {
      element.setAttribute(key, String(value));
    } else {
      (element as unknown as Record<string, unknown>)[key] = value;
    }
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    element.append(typeof child === 'number' ? String(child) : child);
  }
  return element;
}

export function button(label: Child, onClick: () => void, props: Record<string, unknown> = {}): HTMLButtonElement {
  return h('button', { type: 'button', onClick, ...props }, label);
}
