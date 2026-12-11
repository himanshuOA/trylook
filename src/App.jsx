import { useRef, useSyncExternalStore } from 'react';
import Runway from './Runway.jsx';
import { bag } from './bag';
import { ASSET, money } from './data';

export default function App() {
  const st = useSyncExternalStore(bag.sub, bag.get);
  const dlg = useRef(null);
  const count = st.items.reduce((s, e) => s + e.quantity, 0);
  const rows = st.items.map((e) => ({ ...e, ...bag.info(e.id) })).filter((r) => r.p);
  const total = rows.reduce((s, r) => s + r.p.price * r.quantity, 0);

  const exportBag = () => {
    const parts = ['RUNWAY — STYLING SHORTLIST', 'Reference prices; no order or payment has been placed.', '',
      ...rows.map((r) => `${r.p.name} · Size ${r.size} · Quantity ${r.quantity}\n${r.p.url}`)];
    const url = URL.createObjectURL(new Blob([parts.join('\n\n')], { type: 'text/plain;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'runway-outfit-shortlist.txt' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const backdrop = (e) => {
    const r = dlg.current.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.current.close();
  };

  return (
    <>
      <header className="site-header shopify-section-group-header-group">
        <a href="./" className="brand" aria-label="Runway home">
          <img src={ASSET + 'nike-logo.svg'} width="68" height="24" alt="Nike" />
        </a>
        <nav aria-label="Main navigation">
          <a href="./">Home</a>
          <a href="https://nike-makknzjs.myshopify.com/pages/nike-orbit" target="_blank" rel="noopener noreferrer">Nike Orbit</a>
          <a href="https://nike-makknzjs.myshopify.com/pages/scene-rail" target="_blank" rel="noopener noreferrer">Hand Rail Pro</a>
          <a href="./" aria-current="page">Runway</a>
        </nav>
        <button id="open-bag" aria-label="Open styling bag" onClick={() => dlg.current.showModal()}>
          <svg width="22" height="24" viewBox="0 0 24 26" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
            <path d="M4 8h16l1 16H3L4 8zM8 8V6a4 4 0 0 1 8 0v2" />
          </svg>
          <span data-cart-count>{count}</span>
        </button>
      </header>

      <main><Runway /></main>

      <dialog id="bag-dialog" ref={dlg} onClick={backdrop}>
        <div className="bag-heading">
          <h2>Your styling bag</h2>
          <button id="close-bag" aria-label="Close styling bag" onClick={() => dlg.current.close()}>×</button>
        </div>
        <p className="bag-note">A local outfit shortlist. No payment or order is collected here. Open a piece on the original demo to continue.</p>
        <div id="bag-items">
          {rows.length === 0 && <p className="bag-note">Your styling bag is empty. Choose a size beside a piece to save it.</p>}
          {rows.map((r) => (
            <div className="bag-row" key={r.id}>
              <img src={r.p.img} alt={r.p.name} />
              <div>
                <h3>{r.p.name}</h3>
                <p>Size {r.size} · Quantity {r.quantity} · {money(r.p.price)}</p>
                <a href={r.p.url} target="_blank" rel="noopener noreferrer">View original piece ↗</a>
              </div>
              <button aria-label={`Remove ${r.p.name}`} onClick={() => bag.remove(r.id)}>×</button>
            </div>
          ))}
        </div>
        <p id="bag-total">{rows.length ? `Reference subtotal ${money(total)}` : ''}</p>
        <button id="export-bag" disabled={!rows.length} onClick={exportBag}>Download outfit shortlist</button>
      </dialog>

      <div id="bag-status" role="status" aria-live="polite" className={st.toastOn ? 'is-on' : ''}>{st.toast}</div>
    </>
  );
}
