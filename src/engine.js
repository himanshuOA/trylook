// Imperative stage engine: ring (desktop) / classic line (phone), springs, drag, wheel, cursor, feet detection.
const K = 95, C = 2 * Math.sqrt(K), N = 12, STEP = (2 * Math.PI) / N;
const CL = { ax: 0.3, ay: 22, sx: 0.32, sy: 22, sr: 0.76, ex: 0.55, d: 4 };
const mod = (a, m) => ((a % m) + m) % m;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createEngine(sec, cb) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sticky = sec.querySelector('.rw__sticky');
  const stage = sec.querySelector('[data-rw-stage]');
  const heroes = [...stage.querySelectorAll('[data-rw-hero]')];
  const start = reduce ? 0 : 1.15;
  const bodies = [...stage.querySelectorAll('[data-rw-model]')].map((el, a) =>
    ({ el, a, w: 0, x: a + start, g: a + start, v: 0, goal: a, from: 0, trip: false, blur: -1 }));
  const S = { index: 0, target: 0, cur: -start, vel: 0, W: 0, H: 0, unit: 120, mobile: innerWidth < 750,
    fs: 1, still: false, visible: false, dragging: false, raf: 0, t0: 0, p: null, acc: 0, wlock: 0, supp: 0, vh: 0, vw: 0 };
  const off = [];
  const on = (t, ev, f, o) => { t.addEventListener(ev, f, o); off.push(() => t.removeEventListener(ev, f, o)); };

  function measure() {
    const vw = innerWidth, mobile = vw < 750;
    if (mobile !== S.mobile) {
      S.mobile = mobile; cb.onMobile(mobile);
      S.cur = S.target; S.vel = 0;
      bodies.forEach((b) => { b.goal = mod(b.a - S.target, N); b.x = b.g = b.goal; b.v = 0; b.trip = false; });
    }
    let fh;
    if (mobile) {
      if (!S.vh || vw !== S.vw || Math.abs(innerHeight - S.vh) >= 160) S.vh = innerHeight;
      fh = S.vh * 1.09;
    } else {
      let hh = 0;
      document.querySelectorAll('.shopify-section-group-header-group,#shopify-section-header,#shopify-section-announcement-bar')
        .forEach((e) => { if (!e.contains(sec) && e.offsetParent !== null) hh += e.getBoundingClientRect().height; });
      fh = Math.max(380, innerHeight - hh);
    }
    S.vw = vw;
    sec.style.setProperty('--rw-frame-h', fh + 'px');
    const r = stage.getBoundingClientRect();
    S.W = r.width; S.H = r.height;
    const ring = !mobile;
    S.fs = ring ? 1.08 : 1;
    const mh = ring ? Math.max(200, Math.round((S.H - 34 - 18) / 1.08)) : Math.max(200, Math.round(S.H - 24 - 18));
    const hx = ring ? 0.5 * S.W : CL.ax * S.W, hy = ring ? 34 : CL.ay;
    stage.style.setProperty('--rw-model-h', mh + 'px');
    stage.style.setProperty('--rw-fs', S.fs);
    stage.style.setProperty('--rw-hx', hx + 'px');
    stage.style.setProperty('--rw-hy', hy + 'px');
    sec.style.setProperty('--rw-ax', ((hx / S.W) * 100).toFixed(2) + '%');
    S.unit = ring ? Math.max(120, 0.3 * S.W) : Math.max(90, S.W * 0.32 * 1.6);
    bodies.forEach((b) => (b.w = b.el.offsetWidth));
    render(); updateA11y(); kick();
  }

  function put(b, x, bottom, sc, op, blur, z) {
    const hw = (b.w * sc) / 2;
    if (x + hw < -4 || x - hw > S.W + 4) op = 0;
    const s = b.el.style;
    s.transform = `translate3d(${x.toFixed(2)}px,${(-bottom).toFixed(2)}px,0) translateX(-50%) scale(${sc.toFixed(4)})`;
    s.opacity = op.toFixed(3);
    s.zIndex = z;
    s.visibility = op < 0.01 ? 'hidden' : '';
    s.pointerEvents = op < 0.5 ? 'none' : '';
    const bl = Math.round(blur * 10) / 10;
    if (bl !== b.blur) { b.blur = bl; s.filter = bl > 0.05 ? `blur(${bl}px)` : ''; }
  }

  function renderRing() {
    const { W, H, cur, fs } = S, cx = 0.5 * W, R = 0.62 * W, P = 1.65 * W, floor = H - 34, hor = 0.36 * H;
    for (const b of bodies) {
      let p = mod((b.a - cur) * STEP, 2 * Math.PI);
      if (p > Math.PI) p -= 2 * Math.PI;
      const ps = P / (P + R * (1 - Math.cos(p))), sl = Math.abs(p) / STEP;
      const sc = ps * (1 + (fs - 1) * clamp(1 - sl, 0, 1));
      const blur = sl <= 1 ? 1.8 * sl : Math.min(1.8 + (sl - 1) * 2, 6.5);
      let op = clamp((Math.cos(p) + 0.55) / 0.3, 0, 1);
      if (S.still && sl < 0.02) op = 0; // hero takes the front place
      put(b, cx + R * Math.sin(p) * ps, H - (hor + (floor - hor) * ps), sc, op, blur, Math.round(sc * 1000));
    }
  }

  function renderClassic() {
    const W = S.W;
    for (const b of bodies) {
      let k = b.x, e = -1;
      if (b.trip) {
        const u = clamp(Math.abs(b.x - b.from) / Math.max(1e-6, Math.abs(b.goal - b.from)), 0, 1);
        if (b.goal > b.from) { if (u < 0.5) e = 2 * u * 1.4; else k = b.goal + 2 * (1 - u); }
        else if (u < 0.5) k = b.from + 2 * u; else e = 2 * (1 - u) * 1.4;
      } else if (k < 0) e = Math.min(-k, 1.4);
      if (e >= 0) put(b, W * (CL.ax - CL.ex * e), CL.ay - 22 * e, 1 + 0.14 * e, Math.max(0, 1 - 1.05 * e), 4 * Math.min(e, 1), 1100);
      else {
        let op = k <= CL.d - 1 ? 1 - 0.13 * k : Math.max(0, 0.61 * (CL.d - k));
        if (S.still && Math.abs(k) < 0.02) op = 0;
        put(b, W * (CL.ax + CL.sx * k), CL.ay + CL.sy * k, Math.pow(CL.sr, k), op, Math.min(0.9 * k, 3.2), 1000 - Math.round(10 * k));
      }
    }
  }
  const render = () => (S.mobile ? renderClassic() : renderRing());

  function stepRing(dt) {
    const h = dt / 3;
    for (let i = 0; i < 3; i++) { S.vel += (-K * (S.cur - S.target) - C * S.vel) * h; S.cur += S.vel * h; }
    if (Math.abs(S.cur - S.target) <= 0.0005 && Math.abs(S.vel) <= 0.0005) { S.cur = S.target; S.vel = 0; return false; }
    return true;
  }

  function stepClassic(dt) {
    let moving = false;
    for (const b of bodies) {
      const goal = mod(b.a - S.target, N);
      if (Math.abs(goal - b.goal) > N / 2) { b.trip = true; b.from = b.x; b.g = b.x; }
      b.goal = goal;
      const tau = S.dragging ? 0.016 : b.trip ? 0.1 : 0.03 + 0.04 * Math.min(goal, 4);
      b.g += (goal - b.g) * (1 - Math.exp(-dt / tau));
      const h = dt / 3;
      for (let i = 0; i < 3; i++) { b.v += (-K * (b.x - b.g) - C * b.v) * h; b.x += b.v * h; }
      if (b.trip && Math.abs(b.x - goal) < 0.02) b.trip = false;
      if (Math.abs(b.x - goal) <= 0.0006 && Math.abs(b.v) <= 0.0006 && Math.abs(b.g - goal) <= 0.0006) { b.x = b.g = goal; b.v = 0; }
      else moving = true;
    }
    S.cur = S.target;
    return moving;
  }

  function snap() {
    S.cur = S.target; S.vel = 0;
    bodies.forEach((b) => { b.goal = mod(b.a - S.target, N); b.x = b.g = b.goal; b.v = 0; b.trip = false; });
    return false;
  }

  function setStill(v) { if (S.still !== v) { S.still = v; sticky.classList.toggle('rw--still', v); } }

  function frame(t) {
    S.raf = 0;
    const dt = S.t0 ? Math.min(0.034, (t - S.t0) / 1000) : 1 / 60;
    S.t0 = t;
    const moving = reduce ? snap() : S.mobile ? stepClassic(dt) : stepRing(dt);
    if (moving || S.dragging) { setStill(false); render(); S.raf = requestAnimationFrame(frame); }
    else { S.t0 = 0; setStill(true); render(); }
  }
  function kick() { if (!S.raf && S.visible && !document.hidden) { S.t0 = 0; S.raf = requestAnimationFrame(frame); } }

  const rank = (a) => {
    let k = mod(a - Math.round(S.target), N);
    if (!S.mobile && k > N / 2) k -= N;
    return k;
  };
  function updateA11y() {
    for (const b of bodies) {
      const k = rank(b.a), live = k !== 0 && Math.abs(k) <= (S.mobile ? 3 : 2);
      b.el.querySelector('.rw__hit').tabIndex = live ? 0 : -1;
      if (live) b.el.removeAttribute('aria-hidden'); else b.el.setAttribute('aria-hidden', 'true');
    }
  }

  function moveTo(T) {
    S.target = T; S.index = mod(T, 6);
    setStill(false); cb.onIndex(S.index); updateA11y(); kick();
  }
  const next = () => moveTo(Math.round(S.target) + 1);
  const prev = () => moveTo(Math.round(S.target) - 1);
  const go = (i) => { let d = mod(i - S.index, 6); if (d > 3) d -= 6; moveTo(Math.round(S.target) + d); };

  // Drag / swipe
  on(stage, 'pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    S.p = { x0: e.clientX, y0: e.clientY, t: S.target, id: e.pointerId, drag: false, s: [{ x: e.clientX, t: performance.now() }] };
  });
  on(stage, 'pointermove', (e) => {
    const p = S.p;
    if (!p || e.pointerId !== p.id) return;
    if (e.pointerType === 'mouse' && !(e.buttons & 1)) return end(e);
    const dx = e.clientX - p.x0, dy = e.clientY - p.y0;
    if (!p.drag) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > 1.2 * Math.abs(dy)) {
        p.drag = S.dragging = true;
        sticky.classList.add('is-dragging');
        try { stage.setPointerCapture(e.pointerId); } catch {}
      } else { if (Math.abs(dy) > 10) S.p = null; return; }
    }
    p.s.push({ x: e.clientX, t: performance.now() });
    if (p.s.length > 6) p.s.shift();
    S.target = p.t - dx / S.unit;
    setStill(false); kick();
  });
  function end(e) {
    const p = S.p; S.p = null;
    if (!p || !p.drag) return;
    S.dragging = false; sticky.classList.remove('is-dragging');
    const f = p.s[0], l = p.s[p.s.length - 1];
    const vx = (l.x - f.x) / Math.max(1, l.t - f.t), dx = l.x - p.x0, from = Math.round(p.t);
    if (S.mobile) moveTo(Math.abs(dx) > 30 || Math.abs(vx) > 0.3 ? from - (dx > 0 ? 1 : -1) : from);
    else {
      let i = Math.round(S.target - (vx * 160) / S.unit);
      if (i === from && Math.abs(vx) > 0.3) i = from + (vx > 0 ? -1 : 1);
      moveTo(clamp(i, from - 2, from + 2));
    }
    S.supp = performance.now();
  }
  on(stage, 'pointerup', end);
  on(stage, 'pointercancel', end);
  on(stage, 'click', (e) => { if (performance.now() - S.supp < 60) { e.stopPropagation(); e.preventDefault(); } }, true);

  // Trackpad horizontal swipe
  on(stage, 'wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (performance.now() < S.wlock) return;
    S.acc += e.deltaX;
    if (Math.abs(S.acc) > 45) { S.acc > 0 ? next() : prev(); S.acc = 0; S.wlock = performance.now() + 520; }
  }, { passive: false });

  on(stage, 'keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  });

  // Custom cursor with inertia
  const cur = stage.querySelector('[data-rw-cursor]');
  const c = { x: 0, y: 0, tx: 0, ty: 0, on: false, raf: 0 };
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    sticky.classList.add('rw--cursor');
    const loop = () => {
      const f = reduce ? 1 : 0.18;
      c.x += (c.tx - c.x) * f; c.y += (c.ty - c.y) * f;
      cur.style.transform = `translate3d(${c.x}px,${c.y}px,0)`;
      c.raf = Math.hypot(c.tx - c.x, c.ty - c.y) > 0.2 ? requestAnimationFrame(loop) : 0;
    };
    on(stage, 'pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = stage.getBoundingClientRect();
      c.tx = e.clientX - r.left; c.ty = e.clientY - r.top;
      if (!c.on) { c.on = true; c.x = c.tx; c.y = c.ty; cur.classList.add('is-on'); }
      cur.classList.toggle('is-view', !!e.target.closest('.rw__zoom') && !S.dragging);
      cur.classList.toggle('is-link', !!e.target.closest('.rw__pin,.rw__hit') && !S.dragging);
      if (!c.raf) c.raf = requestAnimationFrame(loop);
    });
    on(stage, 'pointerleave', () => { c.on = false; cur.classList.remove('is-on', 'is-link', 'is-view'); });
  } else cur.style.display = 'none';

  // Feet detection: shift art so soles touch the floor line
  heroes.forEach((hero, i) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = 48, h = Math.round((48 * img.naturalHeight) / img.naturalWidth);
        const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);
        const d = ctx.getImageData(0, 0, w, h).data;
        let last = -1;
        for (let y = h - 1; y >= 0 && last < 0; y--) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { last = y; break; }
        if (last < 0) return;
        const f = clamp((h - 1 - last) / h, 0, 0.4);
        [hero, ...bodies.filter((b) => b.a % 6 === i).map((b) => b.el)].forEach((el) => el.style.setProperty('--rw-foot', f));
      } catch {}
    };
    img.src = hero.dataset.probe;
  });

  // Lifecycle
  let rt;
  on(window, 'resize', () => { clearTimeout(rt); rt = setTimeout(measure, 120); });
  on(document, 'visibilitychange', kick);
  const ro = new ResizeObserver(() => measure());
  const io = new IntersectionObserver((es) => { S.visible = es.some((x) => x.isIntersecting); kick(); }, { threshold: 0 });
  ro.observe(stage); io.observe(sec);
  measure();

  return {
    S, moveTo, next, prev, go, rank,
    destroy() {
      cancelAnimationFrame(S.raf); cancelAnimationFrame(c.raf); clearTimeout(rt);
      ro.disconnect(); io.disconnect(); off.forEach((f) => f());
    },
  };
}
