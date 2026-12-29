import type { Piece } from './model.ts';

export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const button = (id: string) => el<HTMLButtonElement>(id);
export function toggle(id: string, change: (value: boolean) => void) {
  const b = button(id);
  b.hidden = false;
  b.onclick = () => {
    const active = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(active));
    change(active);
  };
}
export function tooltip(event?: Pick<PointerEvent, 'clientX' | 'clientY'>, part?: Piece) {
  const box = el('tip');
  box.hidden = !part || !event;
  if (!part || !event) return;
  box.textContent = part.name;
  box.style.left = Math.max(0, Math.min(innerWidth - box.offsetWidth - 8, event.clientX + 14)) + 'px';
  box.style.top =
    (event.clientY > box.offsetHeight + 20 ? event.clientY - box.offsetHeight - 12 : event.clientY + 18) +
    'px';
}
export function status(message = '') {
  el('status').hidden = !message;
  el('status').textContent = message;
}
