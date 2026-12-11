import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LOOKS, PRODUCTS, modelSrc, money } from './data';
import { bag } from './bag';
import { createEngine } from './engine';

const SID = 'template--28035983671601__the_runway_wdM8BG';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SIZES = '(min-width: 1800px) 540px, (min-width: 750px) 420px, 320px';
const DEF = { sel: 0, touched: false, open: false, loading: false, added: false };
const cls = (...a) => a.filter(Boolean).join(' ');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pid = (li, n) => `Picker-${SID}-look_${LOOKS[li].key}-${n}`;
const prod = (li, n) => PRODUCTS[LOOKS[li].items[n - 1].id];

const Icon = ({ d, w = 20, h = 20, vb = '0 0 24 24', sw = 1.3, c }) => (
  <svg className={c} width={w} height={h} viewBox={vb} fill="none" stroke="currentColor" strokeWidth={sw}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const SPIN = 'M12 3a9 9 0 1 1-9 9';
const CLOSE = 'M5 5l14 14M19 5L5 19';

function decode(img) {
  if (!img || img.dataset.d) return;
  img.dataset.d = 1;
  const done = () => img.classList.add('is-decoded');
  img.decode().then(done, () => (img.naturalWidth ? done() : img.addEventListener('load', done, { once: true })));
}

function Figure({ look, lazy, sizes = SIZES, figRef, children }) {
  const [a, b] = modelSrc(look);
  return (
    <div className="rw__figure" ref={figRef} style={{ '--rw-ar': 0.5625 }}>
      <div className="rw__art">
        <img ref={decode} src={a} srcSet={`${a} 640w, ${b} 1080w`} sizes={sizes} alt={look.name} width="1100" height="1956"
          loading={lazy ? 'lazy' : 'eager'} decoding="async" draggable="false" data-model-image="" />
        {children}
      </div>
    </div>
  );
}

export default function Runway() {
  const sec = useRef(null), stage = useRef(null), lbStage = useRef(null), lbModel = useRef(null), lbClose = useRef(null);
  const heroFig = useRef([]), eng = useRef(null), lbT = useRef(0);
  const [index, setIndex] = useState(0);
  const idx = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [run, setRun] = useState(0);
  const [mobile, setMobile] = useState(() => innerWidth < 750);
  const [revealed, setRevealed] = useState(reduce);
  const [hot, setHot] = useState(0);
  const [rows, setRows] = useState({});
  const rowsRef = useRef(rows);
  const [msgs, setMsgs] = useState({});
  const [ctaLoad, setCtaLoad] = useState(-1);
  const [lb, setLb] = useState({ open: false, look: null, h: 0, foot: 0 });
  const lbRef = useRef(lb);
  lbRef.current = lb;
  const [live, setLive] = useState('');
  const F = useRef({ engaged: false, hover: false });
  const cb = useRef({});

  const row = (li, n) => rowsRef.current[li + '-' + n] || DEF;
  const update = (fn) => setRows((r) => (rowsRef.current = fn({ ...r })));
  const patch = (keys, p) => update((o) => (keys.forEach((k) => (o[k] = { ...(o[k] || DEF), ...p })), o));
  const closeAll = (o) => { for (const k in o) if (o[k].open) o[k] = { ...o[k], open: false }; return o; };
  const engage = () => { F.current.engaged = true; setPlaying(false); };

  // ---- popup (View look) ----
  const flipAt = () => {
    const m = lbModel.current, f = heroFig.current[lbRef.current.look];
    if (!m || !f) return '';
    const a = f.getBoundingClientRect(), b = m.querySelector('.rw__figure').getBoundingClientRect();
    return `translate3d(${a.left - b.left}px,${a.bottom - b.bottom}px,0) scale(${a.height / b.height})`;
  };
  const openLb = () => {
    if (lbRef.current.open) return;
    engage(); setHot(0); clearTimeout(lbT.current);
    const r = lbStage.current.getBoundingClientRect(), i = idx.current;
    const foot = heroFig.current[i]?.closest('.rw__hero').style.getPropertyValue('--rw-foot') || 0;
    setLb({ open: true, look: i, h: Math.max(160, Math.min(r.height, r.width / 0.5625)), foot });
  };
  const closeLb = () => {
    if (!lbRef.current.open) return;
    lbRef.current = { ...lbRef.current, open: false };
    if (!reduce && lbModel.current) lbModel.current.style.transform = flipAt();
    if (sec.current.querySelector('.rw__lb').contains(document.activeElement)) stage.current.focus({ preventScroll: true });
    setLb((s) => ({ ...s, open: false }));
    lbT.current = setTimeout(() => setLb((s) => (s.open ? s : { ...s, look: null })), 950);
  };
  useLayoutEffect(() => {
    if (!lb.open) return;
    const m = lbModel.current;
    if (m && !reduce) {
      m.style.transition = 'none'; m.style.transform = '';
      m.style.transform = flipAt();
      void m.offsetWidth;
      m.style.transition = ''; m.style.transform = '';
    }
    lbClose.current?.focus({ preventScroll: true });
  }, [lb.open]);

  // ---- hot linking pin <-> row ----
  const hotRow = (n, scroll) => {
    setHot(n);
    if (!scroll) return;
    const card = sec.current.querySelector(`[data-rw-panel="${idx.current}"] [data-rw-card="${n}"]`);
    if (!card) return;
    const list = card.parentElement, behavior = reduce ? 'auto' : 'smooth';
    if (list.scrollWidth > list.clientWidth + 1)
      list.scrollTo({ left: list.scrollLeft + card.getBoundingClientRect().left - list.getBoundingClientRect().left - 20, behavior });
    else if (list.scrollHeight > list.clientHeight + 1) list.scrollTo({ top: card.offsetTop - list.offsetTop - 12, behavior });
    else {
      const r = card.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight - 140) window.scrollBy({ top: r.top - 0.3 * innerHeight, behavior });
    }
  };

  // ---- engine + lifecycle ----
  cb.current.onIndex = (i) => {
    if (i === idx.current) return;
    idx.current = i;
    setIndex(i); setHot(0); closeLb();
    if (innerWidth < 750) update(closeAll);
    setLive(`Look ${i + 1}: ${LOOKS[i].name}`);
    sec.current.style.setProperty('--rw-progress', ((i + 1) / 6).toFixed(3));
    if (!reduce) { const s = stage.current; s.classList.remove('is-sweep'); void s.offsetWidth; s.classList.add('is-sweep'); }
  };
  useEffect(() => {
    const e = createEngine(sec.current, { onIndex: (i) => cb.current.onIndex(i), onMobile: setMobile });
    eng.current = e;
    sec.current.style.setProperty('--rw-progress', (1 / 6).toFixed(3));
    if (!reduce) setPlaying(true);
    let io;
    if (!reduce) {
      io = new IntersectionObserver((es) => {
        if (es.some((x) => x.isIntersecting)) { io.disconnect(); requestAnimationFrame(() => requestAnimationFrame(() => setRevealed(true))); }
      }, { rootMargin: '0px 0px -22% 0px' });
      io.observe(sec.current);
    }
    return () => { e.destroy(); io?.disconnect(); clearTimeout(lbT.current); };
  }, []);
  useEffect(() => { if (!mobile) update(closeAll); }, [mobile]);

  // ---- autoplay ----
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      const s = eng.current.S, f = F.current;
      if (s.visible && !s.dragging && !document.hidden && !f.hover && !lbRef.current.open && !f.engaged) eng.current.next();
      else setRun((r) => r + 1);
    }, 5000);
    return () => clearTimeout(t);
  }, [playing, index, run]);
  const toggleAuto = () => { if (!playing) F.current.engaged = false; setPlaying(!playing); };

  // ---- panel actions ----
  const toggle = (li, n) => {
    const k = li + '-' + n, st = row(li, n);
    if (st.added || st.loading) return;
    if (st.open) return patch([k], { open: false });
    update((o) => { if (mobile) closeAll(o); o[k] = { ...(o[k] || DEF), open: true }; return o; });
    setTimeout(() => {
      const p = document.getElementById(pid(li, n));
      p?.querySelector('input:checked')?.focus({ preventScroll: true });
      if (!mobile) p?.closest('.rw__item')?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    });
  };
  async function addPieces(li, ns) {
    const keys = ns.map((n) => li + '-' + n);
    patch(keys, { loading: true });
    try {
      await wait(reduce ? 0 : 300);
      bag.add(ns.map((n) => ({ id: prod(li, n).ids[row(li, n).sel], quantity: 1 })));
      patch(keys, { loading: false, added: true, open: false });
      if (innerWidth < 750 && !reduce) navigator.vibrate?.(12);
    } catch (err) {
      patch(keys, { loading: false });
      setMsgs((m) => ({ ...m, [li]: err.message || 'Couldn’t add to bag. Please try again.' }));
    }
  }
  const confirm = (li, n) => { patch([li + '-' + n], { touched: true }); addPieces(li, [n]); };
  async function addAll(li) {
    const ns = [1, 2, 3];
    if (ns.every((n) => row(li, n).added) || ctaLoad === li) return;
    setMsgs((m) => ({ ...m, [li]: '' }));
    const left = ns.filter((n) => !row(li, n).added && !row(li, n).loading);
    const ready = left.filter((n) => row(li, n).touched), pend = left.filter((n) => !row(li, n).touched);
    if (ready.length) { setCtaLoad(li); await addPieces(li, ready); setCtaLoad(-1); }
    if (!pend.length) return;
    update((o) => { if (mobile) closeAll(o); (mobile ? pend.slice(0, 1) : pend).forEach((n) => (o[li + '-' + n] = { ...(o[li + '-' + n] || DEF), open: true })); return o; });
    setMsgs((m) => ({ ...m, [li]: 'Pick a size for: [items]'.replace('[items]', pend.map((n) => prod(li, n).name).join(', ')) }));
    if (!mobile) setTimeout(() => sec.current.querySelector(`[data-rw-panel="${li}"] [data-rw-card="${pend[0]}"]`)
      ?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }));
  }
  const onKey = (e) => {
    if (e.key !== 'Escape') return;
    const open = Object.keys(rowsRef.current).find((k) => rowsRef.current[k].open);
    if (mobile && open) {
      patch([open], { open: false });
      const [li, n] = open.split('-').map(Number);
      document.querySelector(`[aria-controls="${pid(li, n)}"]`)?.focus();
    } else closeLb();
  };
  const bodyClick = (a) => {
    const e = eng.current, k = e.rank(a);
    if (k !== 0 && Math.abs(k) < 6) e.moveTo(Math.round(e.S.target) + k);
    else openLb();
  };

  const sheetOpen = mobile && Object.values(rows).some((r) => r.open);

  function picker({ li, n, p, st }) {
    const close = () => patch([li + '-' + n], { open: false });
    const el = (
      <div className="rw__picker" id={pid(li, n)} data-rw-picker="" hidden={!st.open}>
        <div className="rw__picker-head">
          <img src={p.img} width="160" height={p.mh} alt="" />
          <div><span className="rw__picker-title">{p.name}</span><span className="rw__picker-price">{money(p.price)}</span></div>
          <button className="rw__pick-close" data-rw-pick-close="" aria-label="Close" onClick={close}><Icon d={CLOSE} w={16} h={16} sw={1.5} /></button>
        </div>
        <fieldset className="rw__opt">
          <legend className="rw__opt-name">{p.legend}</legend>
          <div className="rw__values">
            {p.values.map((v, vi) => (
              <label className="rw__pill" key={v}>
                <input type="radio" name={`Opt-${SID}-look_${LOOKS[li].key}-${n}-1`} value={v} data-rw-option="0"
                  checked={st.sel === vi} onChange={() => patch([li + '-' + n], { sel: vi, touched: true })} />
                <span className="rw__pill-label">{v}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <button className="rw__confirm" data-rw-confirm="" onClick={() => confirm(li, n)}>
          <span>Add to bag</span><span className="rw__sr"> — {p.name}</span>
        </button>
      </div>
    );
    if (!(mobile && st.open)) return el;
    return createPortal(
      <div className="rw-sheet-host">
        <button className="rw__pick-scrim" data-rw-pick-close="" tabIndex={-1} aria-hidden="true" onClick={close} />
        {el}
      </div>, document.body);
  }

  const lbLook = lb.look !== null ? LOOKS[lb.look] : null;

  return (
    <div ref={sec} id={`Runway-${SID}`} onKeyDown={onKey}
      className={cls('rw rw--add-icon rw--popup rw--list has-dividers has-border rw--js', revealed && 'is-revealed', lb.open && 'rw--zoom', sheetOpen && 'rw--picking')}>
      <div className="rw__sticky">
        <div className="rw__grid">
          <div className="rw__left">
            <div className="rw__head">
              <div className="rw__intro">
                <h2 className="rw__title">Try the Look.</h2>
                <p className="rw__sub">Six looks, styled head to toe. Tap a pin to see the piece.</p>
              </div>
              <span className="rw__sr" aria-live="polite" aria-atomic="true">{live}</span>
            </div>

            <div className="rw__stage" ref={stage} data-rw-stage="" tabIndex={0} role="region" aria-roledescription="carousel"
              aria-label="Try the Look. — use arrow keys or swipe to change look">
              <div className="rw__actors">
                {Array.from({ length: 12 }, (_, a) => {
                  const li = a % 6, L = LOOKS[li];
                  return (
                    <div key={a} className="rw__model" data-rw-model="" data-index={a} aria-hidden="true">
                      <span className="rw__shadow" />
                      <Figure look={L} lazy={a > 5}>
                        <button className="rw__hit" data-rw-go={li} aria-label={`Look ${li + 1}: ${L.name}`} tabIndex={-1} onClick={() => bodyClick(a)} />
                      </Figure>
                    </div>
                  );
                })}
              </div>
              <div className="rw__heroes">
                {LOOKS.map((L, i) => (
                  <div key={i} className={cls('rw__hero', i === index && 'is-on')} data-rw-hero="" data-index={i}
                    data-probe={modelSrc(L)[0]} aria-hidden={i !== index}>
                    <div className="rw__morph">
                      <span className="rw__shadow" />
                      <Figure look={L} figRef={(el) => (heroFig.current[i] = el)}>
                        <button className="rw__zoom" data-rw-zoom="" aria-label={`View look: ${L.name}`} tabIndex={i === index ? 0 : -1} onClick={openLb} />
                      </Figure>
                    </div>
                  </div>
                ))}
              </div>
              <span className="rw__sweep" />
              <span className="rw__cursor" data-rw-cursor="">
                <span className="rw__cursor-in">
                  <span className="rw__cursor-label rw__cursor-drag">Drag</span>
                  <span className="rw__cursor-label rw__cursor-view">View</span>
                </span>
              </span>
              <span className="rw__walk"><span className="rw__walk-line" /></span>
            </div>

            <div className="rw__controls">
              <button className="rw__icon" data-rw-prev="" aria-label="Previous look" onClick={() => eng.current.prev()}>
                <Icon d="M25 7H1M7 1L1 7l6 6" w={26} h={14} vb="0 0 26 14" />
              </button>
              <div className="rw__ticks">
                {LOOKS.map((L, i) => (
                  <button key={i} className={cls('rw__tick', i < index && 'is-past', i === index && playing && 'is-run')}
                    aria-current={i === index} aria-label={`Look ${i + 1}: ${L.name}`} onClick={() => eng.current.go(i)}>
                    <span className="rw__tick-bar" key={i === index ? `${index}-${run}` : 'b'} />
                    <span className="rw__tick-label">0{i + 1}<span className="rw__tick-name">{'  ' + L.name}</span></span>
                  </button>
                ))}
              </div>
              <button className={cls('rw__icon rw__auto', playing && 'is-playing')} aria-pressed={playing} aria-label="Autoplay" onClick={toggleAuto}>
                <svg className="rw__play" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" /></svg>
                <svg className="rw__pause" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 4.5h3.5v15H6.5zM14 4.5h3.5v15H14z" /></svg>
              </button>
              <button className="rw__icon" data-rw-next="" aria-label="Next look" onClick={() => eng.current.next()}>
                <Icon d="M1 7h24M19 1l6 6-6 6" w={26} h={14} vb="0 0 26 14" />
              </button>
            </div>

            <div className="rw__lb" role="region" aria-label="View look" aria-hidden={!lb.open}
              onClick={(e) => (e.target === e.currentTarget || e.target === lbStage.current) && closeLb()}>
              <div className="rw__lb-stage" ref={lbStage}>
                {lbLook && (
                  <div className="rw__lb-model" ref={lbModel} style={{ '--rw-model-h': lb.h + 'px', '--rw-foot': lb.foot }}>
                    <span className="rw__shadow" />
                    <Figure look={lbLook} sizes={Math.round(lb.h * 0.5625) + 'px'}>
                      <div className="rw__pins">
                        {lbLook.items.map((it, j) => (
                          <button key={j} className={cls('rw__pin', hot === j + 1 && 'is-hot')} data-tip={PRODUCTS[it.id].name}
                            style={{ left: it.x + '%', top: it.y + '%', '--pi': j + 1 }} aria-label={`${j + 1}: ${PRODUCTS[it.id].name}`}
                            onClick={() => { engage(); hotRow(j + 1, true); }}>
                            <span className="rw__pin-dot">{j + 1}</span>
                          </button>
                        ))}
                      </div>
                    </Figure>
                  </div>
                )}
              </div>
              <div className="rw__lb-top">
                <p className="rw__lb-cap">
                  <span className="rw__lb-kicker">{lbLook ? `Look 0${lb.look + 1}` : ''}</span>
                  <span className="rw__lb-name">{lbLook?.name}</span>
                </p>
                <button className="rw__lb-close" ref={lbClose} aria-label="Close" onClick={closeLb}><Icon d={CLOSE} w={16} h={16} sw={1.5} /></button>
              </div>
              <p className="rw__lb-hint">Tap a dot to shop the piece</p>
            </div>
          </div>

          <div className="rw__panel has-rule"
            onClickCapture={(e) => e.target.closest('button,a,input,select,label') && engage()}
            onChange={engage}
            onPointerEnter={(e) => e.pointerType === 'mouse' && (F.current.hover = true)}
            onPointerLeave={(e) => { if (e.pointerType === 'mouse') { F.current.hover = false; setRun((r) => r + 1); } }}>
            <div className="rw__panel-inner">
              <div className="rw__panel-head">
                <h3 className="rw__panel-title">In this look</h3>
                <span className="rw__label is-swap" key={index}>3 pieces</span>
              </div>
              {LOOKS.map((L, li) => {
                const complete = [1, 2, 3].every((n) => row(li, n).added);
                return (
                  <div key={li} className={cls('rw__look-panel', li === index && 'is-in', complete && 'is-complete')} data-rw-panel={li} hidden={li !== index}>
                    <div className="rw__mhead"><span className="rw__mhead-title">{L.name}</span><span className="rw__label">3 pieces</span></div>
                    <ul className="rw__items" role="list">
                      {L.items.map((it, j) => {
                        const n = j + 1, p = PRODUCTS[it.id], st = rows[li + '-' + n] || DEF;
                        return (
                          <li key={n} className={cls('rw__item', li === index && hot === n && 'is-hot', st.open && 'is-picking', st.loading && 'is-loading', st.added && 'is-added')}
                            data-rw-card={n} data-title={p.name} style={{ '--i': n }}
                            onPointerEnter={(e) => e.pointerType === 'mouse' && setHot(n)}
                            onPointerLeave={(e) => e.pointerType === 'mouse' && setHot(0)}>
                            {it.tag && <span className="rw__tag"><span className="rw__tag-text">{it.tag}</span></span>}
                            <a className="rw__media" href={p.url} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">
                              <img src={p.img} loading="lazy" decoding="async" alt="" width="400" height={p.h} />
                              <span className="rw__num">{n}</span>
                            </a>
                            <div className="rw__info">
                              <span className="rw__type">{p.vendor}</span>
                              <a className="rw__name" href={p.url} target="_blank" rel="noopener noreferrer">{p.name}</a>
                              <span className="rw__price"><span>{money(p.price)}</span></span>
                            </div>
                            <button className="rw__add" data-rw-add="" aria-expanded={st.added ? undefined : st.open} aria-controls={pid(li, n)}
                              aria-label={`${st.added ? 'Added to bag' : 'Add to bag'}: ${p.name}`} onClick={() => toggle(li, n)}>
                              <Icon c="i-plus" d="M12 4v16M4 12h16" />
                              <Icon c="i-check" d="M4.5 12.5l5 5L19.5 7" sw={1.5} />
                              <Icon c="i-spin" d={SPIN} w={18} h={18} sw={1.5} />
                            </button>
                            {picker({ li, n, p, st })}
                          </li>
                        );
                      })}
                    </ul>
                    <div className="rw__bundle has-rule">
                      <p className="rw__msg" role="status" aria-live="polite" hidden={!msgs[li]} key={msgs[li]}>{msgs[li]}</p>
                      <div className="rw__bundle-row">
                        <div className="rw__bundle-copy">
                          <span className="rw__bundle-title">Complete the look</span>
                          <span className="rw__bundle-note">Bundle all 3 and save 10%</span>
                        </div>
                        <div className="rw__bundle-price"><s>$547.00</s><strong>$492.30</strong></div>
                      </div>
                      <button className={cls('rw__cta', ctaLoad === li && 'is-loading')} data-rw-all="" onClick={() => addAll(li)}>
                        <span className="rw__cta-add">Add full look to bag</span>
                        <span className="rw__cta-m">Add full look — $492.30</span>
                        <span className="rw__cta-done">Full look in your bag</span>
                        <Icon c="i-arrow" d="M1 7h24M19 1l6 6-6 6" w={22} h={12} vb="0 0 26 14" sw={1.4} />
                        <Icon c="i-spin" d={SPIN} w={16} h={16} sw={1.8} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
