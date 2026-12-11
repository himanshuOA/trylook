import { PRODUCTS } from './data';

const KEY = 'runway-styling-bag-v3';
const VARIANTS = new Map();
for (const p of Object.values(PRODUCTS)) p.ids.forEach((id, i) => VARIANTS.set(id, { p, size: p.values[i] }));

function load() {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(a)
      ? a.filter((e) => Number.isSafeInteger(e?.id) && Number.isSafeInteger(e.quantity) && e.quantity >= 1 && e.quantity <= 20).slice(0, 50)
      : [];
  } catch { return []; }
}

let state = { items: load(), toast: '', toastOn: false };
let timer;
const subs = new Set();
const set = (p) => { state = { ...state, ...p }; subs.forEach((f) => f()); };

export const bag = {
  get: () => state,
  sub: (f) => (subs.add(f), () => subs.delete(f)),
  info: (id) => VARIANTS.get(id),
  add(list) {
    if (list.some((it) => !VARIANTS.has(it.id))) throw new Error('Please choose an available size.');
    const items = state.items.map((e) => ({ ...e }));
    for (const it of list) {
      const e = items.find((x) => x.id === it.id);
      if (e) e.quantity = Math.min(20, e.quantity + 1);
      else items.push({ id: it.id, quantity: 1 });
    }
    this.save(items.slice(0, 50));
    clearTimeout(timer);
    set({ toast: list.length > 1 ? 'Look saved to your styling bag' : 'Piece saved to your styling bag', toastOn: true });
    timer = setTimeout(() => set({ toastOn: false }), 2500);
  },
  remove(id) { this.save(state.items.filter((e) => e.id !== id)); },
  save(items) {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {}
    set({ items });
  },
};
