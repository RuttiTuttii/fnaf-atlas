// fnaf atlas viewer: pan/zoom map, dossier panel, library, sources
'use strict';
window.addEventListener('error', e => { document.body.dataset.err = (document.body.dataset.err || '') + e.message + ' @' + e.lineno + ';'; document.getElementById('intro')?.remove(); });
(() => {
const A = window.ATLAS;
const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const vp = $('#viewport'), world = $('#world'), svg = $('#edges');
const byId = new Map(A.nodes.map(n => [n.id, n]));
const threadById = new Map(A.threads.map(t => [t.id, t]));
const media = A.media || {};
const sources = A.sources || {};
const STATUS = {confirmed:'подтверждено', debunked:'опровергнуто', open:'открыто', mixed:'смешано', likely:'вероятно', abandoned:'брошено автором', canon:'канон', 'not-canon':'вне канона'};
const KIND = {character:'персонаж', event:'событие', source:'источник', theory:'теория', myth:'миф', note:'пометка', place:'место', object:'предмет', concept:'понятие', minigame:'мини-игра', hole:'дыра'};

// view state
let view = {x: 0, y: 0, s: 0.1};
let selected = null;
const hiddenThreads = new Set(JSON.parse(localStorage.getItem('atlas.hiddenThreads') || '[]'));

// world bounds
const bounds = (() => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const r of A.regions) { x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y - 200); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h); }
  for (const n of A.nodes) { x0 = Math.min(x0, n.x); y0 = Math.min(y0, n.y); x1 = Math.max(x1, n.x + n.w); y1 = Math.max(y1, n.y + (n.h || 300)); }
  return {x0, y0, x1, y1, w: x1 - x0, h: y1 - y0};
})();

// ---------- markdown (small subset) ----------
function inline(s) {
  s = esc(s);
  s = s.replace(/\[\[([a-z0-9\-]+)(?:\|([^\]]+))?\]\]/g, (m, id, label) => {
    const n = byId.get(id); return '<a class="nl" href="#n=' + id + '" data-node="' + id + '">' + esc(label || (n ? n.title : id)) + '</a>';
  });
  s = s.replace(/\{\{img:([a-z0-9\-_.]+)\}\}/g, (m, id) => {
    const md = media[id]; if (!md) return ''; return '<figure><img src="' + md.file + '" data-media="' + id + '" alt="' + esc(md.title) + '"><figcaption class="credit">' + credit(md) + '</figcaption></figure>';
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>');
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  return s;
}
function md(src) {
  const out = []; const lines = String(src || '').split('\n'); let list = null, table = null, para = [];
  const flush = () => { if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; } if (list) { out.push('</' + list + '>'); list = null; } if (table) { out.push('</table>'); table = null; } };
  for (const ln of lines) {
    let m;
    if (!ln.trim()) { flush(); continue; }
    if ((m = ln.match(/^(#{1,4})\s+(.*)/))) { flush(); const l = m[1].length; out.push('<h' + l + '>' + inline(m[2]) + '</h' + l + '>'); continue; }
    if ((m = ln.match(/^>\s?(.*)/))) { flush(); out.push('<blockquote>' + inline(m[1]) + '</blockquote>'); continue; }
    if ((m = ln.match(/^\s*([*-]|\d+\.)\s+(.*)/))) { if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; } const t = /\d/.test(m[1]) ? 'ol' : 'ul'; if (list !== t) { if (list) out.push('</' + list + '>'); out.push('<' + t + '>'); list = t; } out.push('<li>' + inline(m[2]) + '</li>'); continue; }
    if (/^\|/.test(ln)) { if (/^\|[\s:|-]+\|$/.test(ln)) continue; if (!table) { flush(); out.push('<table>'); table = 1; } const cells = ln.replace(/^\||\|$/g, '').split('|'); out.push('<tr>' + cells.map(c => '<td>' + inline(c.trim()) + '</td>').join('') + '</tr>'); continue; }
    if (list || table) flush();
    para.push(ln.trim());
  }
  flush(); return '<div class="md">' + out.join('') + '</div>';
}
function credit(md) {
  if (!md) return '';
  const who = md.author_url ? '<a href="' + esc(md.author_url) + '" target="_blank" rel="noopener">' + esc(md.author) + '</a>' : esc(md.author || '');
  const src = md.src_url ? ' · <a href="' + esc(md.src_url) + '" target="_blank" rel="noopener">источник</a>' : '';
  return esc(md.title || '') + (who ? ' · автор: ' + who : '') + src + (md.license ? ' · ' + esc(md.license) : '');
}

const MARK_CLS = {'твёрдо': 'm-firm', 'реконструкция': 'm-rec', 'спорно': 'm-disp'};
function marks(n) {
  return (n.sure ? '<span class="' + (MARK_CLS[n.sure] || '') + '">событие: ' + esc(n.sure) + '</span>' : '') +
    (n.when ? '<span class="' + (MARK_CLS[n.when] || '') + '">дата: ' + esc(n.when) + '</span>' : '');
}

// ---------- build map DOM ----------
const regionsEl = $('#regions'), nodesEl = $('#nodes');
for (const r of A.regions) {
  const d = el('div', 'region' + (r.lane ? ' lane' : '')); Object.assign(d.style, {left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px'});
  if (r.color) d.style.borderColor = r.color + '55';
  const h2 = el('h2', null, esc(r.title)); if (r.fs) h2.style.fontSize = r.fs + 'px'; d.append(h2);
  if (r.sub) { const p = el('p', null, esc(r.sub)); if (r.fs) p.style.fontSize = Math.max(22, Math.round(r.fs * 0.3)) + 'px'; d.append(p); }
  d.dataset.rid = r.id;
  regionsEl.append(d);
}
const tickEls = new Map();
for (const t of (A.ticks || [])) {
  const d = el('div', 'tick'); Object.assign(d.style, {left: t.x + 'px', top: t.y + 'px', height: t.h + 'px'});
  d.append(el('b', null, esc(t.label))); regionsEl.append(d);
  if (t.grid) tickEls.set(t.grid + '|' + t.col, d);
}
const nodeEls = new Map();
let camNo = 0;
const STAMP = {debunked: 'опровергнуто', confirmed: 'подтверждено', open: 'открыто', mixed: 'смешано', likely: 'вероятно', abandoned: 'брошено'};
for (const n of A.nodes) {
  const d = el('div', 'node ' + n.kind + (n.status ? ' ' + n.status : ''));
  d.dataset.id = n.id;
  Object.assign(d.style, {left: n.x + 'px', top: n.y + 'px', width: n.w + 'px'});
  if (n.h) d.style.minHeight = n.h + 'px';
  const thr = (n.threads || []).filter(t => threadById.has(t));
  if (thr.length) { const s = el('div', 'thr'); for (const t of thr) { const i = el('i'); i.style.background = threadById.get(t).color; s.append(i); } d.append(s); }
  const m = n.img && media[n.img];
  if (m) { const im = el('div', 'img' + (m.fit === 'contain' ? ' contain' : '')); im.dataset.src = m.small || m.thumb || m.file; if (m.small) im.dataset.full = m.thumb; if (m.ratio) im.style.aspectRatio = m.ratio; im.dataset.cam = 'CAM ' + String(++camNo).padStart(2, '0'); if (m.pixel) im.style.imageRendering = 'pixelated'; d.append(im); }
  if ((n.kind === 'myth' || n.kind === 'theory' || n.kind === 'hole') && n.status) d.append(el('div', 'stamp', esc(STAMP[n.status] || n.status)));
  const tx = el('div', 'tx');
  const k = el('div', 'k'); k.innerHTML = esc(KIND[n.kind] || n.kind) + (n.status ? ' <span class="badge st-' + n.status + '">' + esc(STATUS[n.status] || n.status) + '</span>' : '') + (n.year ? '<span class="yr">' + esc(n.year) + '</span>' : '');
  tx.append(k, el('div', 't', esc(n.title)));
  // event cards carry two marks: how firm the event is and how firm its date is
  if (n.sure || n.when) tx.append(el('div', 'lbl', marks(n)));
  if (n.sub) tx.append(el('div', 's', esc(n.sub)));
  if (n.short) tx.append(el('div', 'b', inline(n.short)));
  d.append(tx);
  nodesEl.append(d); nodeEls.set(n.id, d);
}

// dim film covers the whole world under the focused cards
const dimEl = el('div'); dimEl.id = 'dim'; world.append(dimEl);
function sizeDim() { Object.assign(dimEl.style, {left: (bounds.x0 - 4000) + 'px', top: (bounds.y0 - 4000) + 'px', width: (bounds.w + 8000) + 'px', height: (bounds.h + 8000) + 'px'}); }

// node heights after layout
function measure() {
  world.classList.remove('cv');
  for (const n of A.nodes) { const d = nodeEls.get(n.id); n._h = d.offsetHeight; d.style.containIntrinsicSize = n.w + 'px ' + n._h + 'px'; }
  // offscreen cards skip paint entirely; their box keeps the measured size
  world.classList.add('cv');
}

// ---------- edges ----------
const edgeEls = [];
function center(n) { return [n.x + n.w / 2, n.y + (n._h || 200) / 2]; }
function drawEdges() {
  svg.innerHTML = '';
  svg.setAttribute('width', bounds.x1 + 2000); svg.setAttribute('height', bounds.y1 + 2000);
  edgeEls.length = 0;
  for (const e of A.edges) {
    const a = byId.get(e.a), b = byId.get(e.b); if (!a || !b) continue;
    const [x1, y1] = center(a), [x2, y2] = center(b);
    const dx = Math.abs(x2 - x1) * 0.4 + 80;
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', 'M' + x1 + ',' + y1 + ' C' + (x1 + (x2 > x1 ? dx : -dx)) + ',' + y1 + ' ' + (x2 - (x2 > x1 ? dx : -dx)) + ',' + y2 + ' ' + x2 + ',' + y2);
    let color = '#888';
    if (e.thread && threadById.has(e.thread)) color = threadById.get(e.thread).color;
    if (e.kind === 'supports') color = '#5fb86a'; if (e.kind === 'contradicts') color = '#d4473f';
    p.setAttribute('stroke', color);
    if (e.kind === 'supports' || e.kind === 'contradicts') p.classList.add('ev');
    p._e = e; svg.append(p); edgeEls.push(p);
  }
  applyEdgeVis();
}
function applyEdgeVis() {
  for (const p of edgeEls) {
    const e = p._e;
    const evidence = e.kind === 'supports' || e.kind === 'contradicts';
    const touch = selected && (e.a === selected || e.b === selected);
    const hiddenT = e.thread && hiddenThreads.has(e.thread);
    // always visible: character threads only; plain links and evidence show for the selected card
    p.style.display = ((evidence || e.kind === 'see') && !touch) || hiddenT ? 'none' : '';
    p.classList.toggle('hl', !!touch);
    p.classList.toggle('dim', !!selected && !touch);
  }
}

// ---------- view transform ----------
let curLod = -1, curPct = -1, miniQueued = false, applyQueued = false, movingT = 0;
// one transform write per frame, however many pointer events arrive
function applySoon() { if (applyQueued) return; applyQueued = true; requestAnimationFrame(() => { applyQueued = false; apply(); }); }
// keep the world on its own layer for the whole gesture plus fling; toggling it per event re-rasters everything
// the world stays on its own gpu layer; after a zoom settles it is re-rastered once at the new scale
let rasterS = 0;
function moving() {
  clearTimeout(movingT);
  movingT = setTimeout(() => {
    movingT = 0;
    if (rasterS && Math.abs(view.s - rasterS) / rasterS < 0.04) return;
    rasterS = view.s; world.style.willChange = 'auto';
    requestAnimationFrame(() => requestAnimationFrame(() => { world.style.willChange = ''; }));
  }, 250);
}
function apply() {
  world.style.transform = 'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.s + ')';
  // touch classes and text only when they change: a class write restyles every card
  const lod = view.s < 0.12 ? 0 : view.s < 0.3 ? 1 : view.s < 0.7 ? 2 : 3;
  if (lod !== curLod) { vp.classList.remove('lod' + curLod); vp.classList.add('lod' + lod); curLod = lod; }
  const pct = Math.round(view.s * 100);
  if (pct !== curPct) { $('#zoomlvl').textContent = 'масштаб ' + pct + '% · 0 показывает всю карту'; curPct = pct; }
  scheduleLazy(); moving();
  if (!miniQueued) { miniQueued = true; requestAnimationFrame(() => { miniQueued = false; drawMini(); }); }
}
function fit(x0, y0, w, h, pad = 60) {
  const W = vp.clientWidth, H = vp.clientHeight;
  const s = Math.min((W - pad * 2) / w, (H - pad * 2) / h);
  view.s = Math.max(0.02, Math.min(s, 2.5));
  view.x = W / 2 - (x0 + w / 2) * view.s; view.y = H / 2 - (y0 + h / 2) * view.s;
}
function animateTo(target, ms = 450) {
  const from = {...view}, t0 = performance.now();
  const step = t => { let k = Math.min(1, (t - t0) / ms); k = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    // interpolate in log-scale for smooth zoom
    const ls = Math.log(from.s) + (Math.log(target.s) - Math.log(from.s)) * k; const s = Math.exp(ls);
    const W = vp.clientWidth / 2, H = vp.clientHeight / 2;
    const cx0 = (W - from.x) / from.s, cy0 = (H - from.y) / from.s, cx1 = (W - target.x) / target.s, cy1 = (H - target.y) / target.s;
    const cx = cx0 + (cx1 - cx0) * k, cy = cy0 + (cy1 - cy0) * k;
    view = {s, x: W - cx * s, y: H - cy * s}; apply();
    moving(); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function flyToNode(id, zoom = 0.9) {
  const n = byId.get(id); if (!n) return;
  const W = vp.clientWidth, H = vp.clientHeight, open = !$('#panel').hidden, sheet = open && mobile();
  const panelW = open && !sheet ? Math.min(560, W * .94) : 0, panelH = sheet ? $('#panel').getBoundingClientRect().height : 0;
  const top = sheet ? 96 : 0, availH = H - panelH - top;
  // on a phone fit the card into the strip above the sheet
  const s = sheet ? Math.min(zoom, (W - 24) / n.w, availH / ((n._h || 300) + 40)) : zoom;
  const cx = n.x + n.w / 2, cy = n.y + (n._h || 200) / 2;
  animateTo({s, x: (W - panelW) / 2 - cx * s, y: top + availH / 2 - cy * s});
}
function home(animated = true) { const save = {...view}; fit(bounds.x0, bounds.y0, bounds.w, bounds.h); const t = {...view}; if (animated) { view = save; animateTo(t); } else apply(); }

// ---------- input: pan, pinch, inertia, double tap, long press ----------
let drag = null, inertia = 0, pressT = 0, lastTap = null, lastPointer = 'mouse';
const pointers = new Map();
const isTouch = e => e.pointerType === 'touch' || e.pointerType === 'pen';
const clampS = s => Math.max(0.02, Math.min(3, s));
const mobile = () => matchMedia('(max-width: 760px)').matches;
// restart the gesture from the fingers still down, so lifting one finger never jumps the map
function rebase() {
  if (!drag) return;
  const pts = [...pointers.values()];
  drag.hist = [];
  if (pts.length >= 2) { const [p, q] = pts; drag.pinch = {d: Math.hypot(p.x - q.x, p.y - q.y) || 1, s: view.s, cx: (p.x + q.x) / 2, cy: (p.y + q.y) / 2, vx: view.x, vy: view.y}; }
  else if (pts.length === 1) { drag.pinch = null; drag.x = pts[0].x; drag.y = pts[0].y; drag.vx = view.x; drag.vy = view.y; }
}
function stopInertia() { if (inertia) cancelAnimationFrame(inertia); inertia = 0; }
vp.addEventListener('pointerdown', e => {
  if (e.target.closest('.unote')) return;
  stopInertia(); lastPointer = e.pointerType;
  vp.setPointerCapture(e.pointerId); pointers.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (!drag) drag = {x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: 0, target: e.target, alt: e.altKey, hist: []};
  rebase();
  if (pointers.size > 1) drag.moved = 99;
  clearTimeout(pressT);
  // long press on empty map drops a user note (touch replacement for alt + click)
  if (isTouch(e) && pointers.size === 1 && !e.target.closest('.node')) {
    const x = e.clientX, y = e.clientY;
    pressT = setTimeout(() => { if (drag && drag.moved <= 8 && pointers.size === 1) { drag.moved = 99; drag.longpress = true; if (navigator.vibrate) navigator.vibrate(15); addUserNote((x - view.x) / view.s, (y - view.y) / view.s); } }, 550);
  }
});
vp.addEventListener('pointermove', e => {
  if (!drag || !pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (drag.pinch && pointers.size >= 2) {
    const [p, q] = [...pointers.values()], P = drag.pinch;
    const d = Math.hypot(p.x - q.x, p.y - q.y), s = clampS(P.s * d / P.d);
    const cx = (p.x + q.x) / 2, cy = (p.y + q.y) / 2;
    const wx = (P.cx - P.vx) / P.s, wy = (P.cy - P.vy) / P.s;
    // zoom around the start midpoint and follow the midpoint, so two fingers can also pan
    view = {s, x: cx - wx * s, y: cy - wy * s}; drag.moved = 99; clearTimeout(pressT);
    moving(); applySoon(); return;
  }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
  if (drag.moved > (isTouch(e) ? 8 : 4)) {
    clearTimeout(pressT); if (!drag.panning) { drag.panning = true; vp.classList.add('drag'); }
    moving(); view.x = drag.vx + dx; view.y = drag.vy + dy; applySoon();
    drag.hist.push({t: performance.now(), x: e.clientX, y: e.clientY}); if (drag.hist.length > 6) drag.hist.shift();
  }
});
const endDrag = e => {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId); clearTimeout(pressT);
  if (!drag) return;
  if (pointers.size > 0) { rebase(); return; }
  vp.classList.remove('drag');
  const d = drag; drag = null;
  if (d.moved <= (isTouch(e) ? 8 : 4) && !d.longpress && e.type === 'pointerup') tap(d.target, e, d.alt);
  else if (!d.longpress) fling(d.hist);
};
vp.addEventListener('pointerup', endDrag); vp.addEventListener('pointercancel', endDrag);
// kinetic pan after a flick
function fling(h) {
  if (h.length < 2) return;
  const a = h[0], b = h[h.length - 1], dt = b.t - a.t;
  if (dt <= 0 || performance.now() - b.t > 90) return;
  let vx = (b.x - a.x) / dt * 16, vy = (b.y - a.y) / dt * 16;
  if (Math.hypot(vx, vy) < 2) return;
  const step = () => {
    vx *= 0.93; vy *= 0.93;
    if (Math.abs(vx) + Math.abs(vy) < 0.4) { inertia = 0; return; }
    moving(); view.x += vx; view.y += vy; apply(); inertia = requestAnimationFrame(step);
  };
  inertia = requestAnimationFrame(step);
}
function zoomAt(x, y, k) { const s = clampS(view.s * k); return {s, x: x - (x - view.x) * s / view.s, y: y - (y - view.y) * s / view.s}; }
function tap(target, e, alt) {
  const now = performance.now();
  // double tap zooms in around the finger; the first tap already selected or cleared
  if (isTouch(e) && lastTap && now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40) {
    lastTap = null; animateTo(zoomAt(e.clientX, e.clientY, 2.2), 260); return;
  }
  lastTap = isTouch(e) ? {t: now, x: e.clientX, y: e.clientY} : null;
  click(target, e, alt);
}
vp.addEventListener('wheel', e => {
  e.preventDefault(); stopInertia();
  const k = Math.exp(-(e.ctrlKey ? e.deltaY * 3 : e.deltaY) * 0.0015);
  const s = clampS(view.s * k), r = vp.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
  view.x = mx - (mx - view.x) * (s / view.s); view.y = my - (my - view.y) * (s / view.s); view.s = s; apply();
}, {passive: false});
// touch browsers may synthesize dblclick after a double tap: the tap handler already zoomed
vp.addEventListener('dblclick', e => { if (lastPointer !== 'mouse') return; const d = e.target.closest('.node'); if (d) flyToNode(d.dataset.id, 1.2); });

function click(target, e, alt) {
  const d = target.closest && target.closest('.node');
  if (d) { select(d.dataset.id, mobile()); return; }
  if (alt) { addUserNote((e.clientX - view.x) / view.s, (e.clientY - view.y) / view.s); return; }
  select(null);
}

// ---------- lazy images ----------
let lazyT = 0;
function scheduleLazy() { if (lazyT) return; lazyT = setTimeout(() => { lazyT = 0; lazy(); }, 120); }
// close up: visible cards get the 560 px picture; far away they fall back to the small one to free memory
const HI = 0.45, hiCards = new Set();
function lazy() {
  if (view.s < HI) {
    for (const d of hiCards) { const im = d.querySelector('.img'); im.style.backgroundImage = 'url("' + im.dataset.lo + '")'; }
    hiCards.clear();
  } else {
    const W = vp.clientWidth, H = vp.clientHeight, x0 = -view.x / view.s, y0 = -view.y / view.s, x1 = x0 + W / view.s, y1 = y0 + H / view.s, pad = 600;
    for (const n of A.nodes) {
      if (n.x > x1 + pad || n.x + n.w < x0 - pad || n.y > y1 + pad || n.y + (n._h || 300) < y0 - pad) continue;
      const d = nodeEls.get(n.id), im = d.querySelector('.img[data-full]');
      if (!im || hiCards.has(d) || !im.dataset.lo) continue;
      hiCards.add(d);
      // swap only after decode so the card never flashes empty
      const pic = new Image(); pic.src = im.dataset.full;
      (pic.decode ? pic.decode() : Promise.resolve()).catch(() => {}).then(() => { if (hiCards.has(d)) im.style.backgroundImage = 'url("' + im.dataset.full + '")'; });
    }
  }
  if (view.s < 0.06) return;
  const W = vp.clientWidth, H = vp.clientHeight, x0 = -view.x / view.s, y0 = -view.y / view.s, x1 = x0 + W / view.s, y1 = y0 + H / view.s;
  for (const n of A.nodes) {
    if (n.x > x1 || n.x + n.w < x0 || n.y > y1 || n.y + (n._h || 300) < y0) continue;
    const im = nodeEls.get(n.id).querySelector('.img[data-src]');
    if (im) { im.style.backgroundImage = 'url("' + im.dataset.src + '")'; im.dataset.lo = im.dataset.src; im.removeAttribute('data-src'); }
  }
}

// ---------- selection / dossier ----------
function neighbours(id) {
  const out = [];
  for (const e of A.edges) { if (e.a === id) out.push([e.b, e]); else if (e.b === id) out.push([e.a, e]); }
  return out;
}
function select(id, fly = false) {
  if (selected) nodeEls.get(selected)?.classList.remove('sel');
  selected = id && byId.has(id) ? id : null;
  const near = new Set(selected ? [selected, ...neighbours(selected).map(x => x[0])] : []);
  // one dim film over the map, the selected card and its neighbours sit above it
  world.classList.toggle('focus', !!selected);
  for (const [nid, d] of nodeEls) d.classList.toggle('near', near.has(nid));
  applyEdgeVis();
  if (!selected) { $('#panel').hidden = true; $('#panel').style.height = ''; setHash(''); return; }
  nodeEls.get(selected).classList.add('sel');
  setHash('n=' + selected);
  renderPanel(byId.get(selected));
  if (fly) flyToNode(selected);
}
function evHTML(ev, con) {
  const s = sources[ev.s] || {title: ev.s, grade: ev.g};
  const g = ev.g || s.grade || 'C';
  const link = ev.url || s.url;
  return '<div class="ev ' + g + (con ? ' con' : '') + '">' +
    '<div class="where"><span class="badge g-' + g + '" title="' + esc((A.grades[g] || {}).desc) + '">достоверность ' + g + ': ' + esc((A.grades[g] || {}).label) + '</span> ' +
    (link ? '<a href="' + esc(link) + '" target="_blank" rel="noopener">' + esc(s.title) + '</a>' : esc(s.title)) + (ev.loc ? ' · ' + esc(ev.loc) : '') + '</div>' +
    (ev.q ? '<q>' + esc(ev.q) + '</q>' : '') + (ev.note ? '<div>' + inline(ev.note) + '</div>' : '') + '</div>';
}
function renderPanel(n) {
  const b = $('#panel-body'); const m = n.img && media[n.img];
  let h = '<div class="meta">' + esc(KIND[n.kind] || n.kind) + (n.year ? ' · ' + esc(n.year) : '') + (n.status ? ' · <span class="st-' + n.status + '">' + esc(STATUS[n.status]) + '</span>' : '') + '</div>';
  h += '<h1>' + esc(n.title) + '</h1>' + (n.sub ? '<div class="credit">' + esc(n.sub) + '</div>' : '');
  if (n.sure || n.when) h += '<div class="lbl">' + marks(n) + '</div>';
  h += verNote(n.id);
  if (n.aliases && n.aliases.length) h += '<div class="credit">также: ' + esc(n.aliases.join(', ')) + '</div>';
  if (m) h += '<img class="hero" src="' + esc(m.file) + '" data-media="' + esc(n.img) + '" alt="' + esc(m.title) + '"><div class="credit">' + credit(m) + '</div>';
  if (n.threads && n.threads.length) h += '<div class="chips" style="margin-top:10px">' + n.threads.map(t => threadById.get(t)).filter(Boolean).map(t => '<span class="chip" style="border-color:' + t.color + '">' + esc(t.title) + '</span>').join('') + '</div>';
  if (n.verdict) h += '<h3>вердикт</h3>' + md(n.verdict);
  if (n.body) h += '<h3>' + (n.kind === 'theory' || n.kind === 'myth' ? 'суть' : 'досье') + '</h3>' + md(n.body);
  const pro = (n.ev || []).filter(e => !e.con), con = (n.ev || []).filter(e => e.con);
  if (pro.length) h += '<h3>' + (n.kind === 'theory' || n.kind === 'myth' ? 'за' : 'доказательства') + ' (' + pro.length + ')</h3>' + pro.map(e => evHTML(e)).join('');
  if (con.length) h += '<h3>против (' + con.length + ')</h3>' + con.map(e => evHTML(e, true)).join('');
  if (n.gallery && n.gallery.length) h += '<h3>картинки</h3><div class="gallery">' + n.gallery.filter(g => media[g]).map(g => '<img src="' + esc(media[g].thumb || media[g].file) + '" data-media="' + esc(g) + '" alt="' + esc(media[g].title) + '" loading="lazy">').join('') + '</div>';
  const nb = neighbours(n.id);
  if (nb.length) h += '<h3>связи</h3><div class="chips">' + nb.map(([id, e]) => { const o = byId.get(id); const lbl = e.label ? ' <small>(' + esc(e.label) + ')</small>' : ''; const c = e.kind === 'supports' ? ' style="border-color:#5fb86a"' : e.kind === 'contradicts' ? ' style="border-color:#d4473f"' : ''; return '<span class="chip" data-node="' + id + '"' + c + '>' + esc(o.title) + lbl + '</span>'; }).join('') + '</div>';
  if (n.article) h += '<h3>подробно</h3><button data-article="' + esc(n.article) + '">открыть в библиотеке</button>';
  b.innerHTML = h; $('#panel').hidden = false; $('#panel').scrollTop = 0;
}
document.addEventListener('click', e => {
  const nl = e.target.closest('[data-node]');
  if (nl) { e.preventDefault(); closeOverlays(); select(nl.dataset.node, true); return; }
  const mi = e.target.closest('[data-media]'); if (mi) { openLightbox(mi.dataset.media); return; }
  const ar = e.target.closest('[data-article]'); if (ar) { openLibrary(ar.dataset.article); return; }
  const cl = e.target.closest('[data-close]'); if (cl) { const w = cl.dataset.close; $('#' + w).hidden = true; if (w === 'panel') select(null); }
});

// ---------- search ----------
const idx = A.nodes.map(n => ({n, hay: [n.title, n.sub, (n.aliases || []).join(' '), n.short, n.body, (n.ev || []).map(e => e.q).join(' ')].join(' ').toLowerCase()}));
const q = $('#q'), res = $('#results'); let cur = 0, hits = [];
q.addEventListener('input', () => {
  const s = q.value.trim().toLowerCase(); if (!s) { res.hidden = true; return; }
  const words = s.split(/\s+/);
  hits = idx.map(x => { let sc = 0; for (const w of words) { const t = x.n.title.toLowerCase(); if (t.includes(w)) sc += t.startsWith(w) ? 6 : 4; else if (x.hay.includes(w)) sc += 1; else return null; } return [sc, x.n]; }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 30).map(x => x[1]);
  cur = 0; res.innerHTML = hits.map((n, i) => '<li class="' + (i ? '' : 'on') + '" data-i="' + i + '">' + esc(n.title) + '<small>' + esc(KIND[n.kind] || n.kind) + '</small></li>').join('') || '<li>ничего</li>';
  res.hidden = false;
});
q.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cur = (cur + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; [...res.children].forEach((li, i) => li.classList.toggle('on', i === cur)); }
  if (e.key === 'Enter' && hits[cur]) { pick(hits[cur].id); }
  if (e.key === 'Escape') { q.value = ''; res.hidden = true; q.blur(); }
});
res.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) pick(hits[+li.dataset.i].id); });
function pick(id) { res.hidden = true; q.blur(); select(id, true); }

// ---------- threads legend ----------
function renderThreads() {
  const d = $('#threads');
  d.innerHTML = '<b>нити сюжета</b>' + A.threads.map(t => '<label><input type="checkbox" data-t="' + t.id + '"' + (hiddenThreads.has(t.id) ? '' : ' checked') + '><i style="background:' + t.color + '"></i><span>' + esc(t.title) + '<small>' + esc(t.desc || '') + '</small></span></label>').join('');
  d.querySelectorAll('input').forEach(i => i.addEventListener('change', () => { i.checked ? hiddenThreads.delete(i.dataset.t) : hiddenThreads.add(i.dataset.t); localStorage.setItem('atlas.hiddenThreads', JSON.stringify([...hiddenThreads])); applyEdgeVis(); }));
}

// ---------- versions: pick a reading of a plot fork, the map lights matching cards, dims contradicted ones, time forks move cards ----------
const forks = A.forks || [], forkById = new Map(forks.map(f => [f.id, f]));
const GAP = A.gap || 46;
const baseYear = new Map(A.nodes.map(n => [n.id, n.year]));
let versions = new Map(), verCur = {on: new Map(), off: new Map()};
const vtagEls = new Map();
function parseVersions(s) {
  const m = new Map();
  for (const part of String(s || '').split(',')) { const [f, o] = part.split(':'); const fk = forkById.get(f); if (fk && fk.options.some(x => x.id === o)) m.set(f, o); }
  return m;
}
const picked = state => forks.filter(f => state.has(f.id)).map(f => [f, f.options.find(o => o.id === state.get(f.id))]);
const verString = () => picked(versions).map(([f, o]) => f.id + ':' + o.id).join(',');
// same masonry as tools/build.py _pack: shortest column first
function packCell(stack, width) {
  const cw = Math.max(...stack.map(n => n.w)) + GAP, ncol = Math.max(1, Math.floor((width + GAP) / cw)), colH = new Array(ncol).fill(0);
  for (const n of stack) { let c = 0; for (let i = 1; i < ncol; i++) if (colH[i] < colH[c]) c = i; n._p = [c * cw, colH[c]]; colH[c] += n.h + GAP; }
}
// pure layout of the timeline grids for a set of picks; the build reserved row height for every move
function layoutFor(state) {
  const picks = picked(state).map(x => x[1]);
  const pos = new Map(), order = new Map(), titles = new Map(), years = new Map(), stretch = [];
  for (const g of (A.grids || [])) {
    let cols = g.cols.map(c => c.id);
    for (const o of picks) for (const c of (o.cols || [])) { if (!cols.includes(c.col) || c.col === c.after) continue; cols = cols.filter(x => x !== c.col); cols.splice(cols.indexOf(c.after) + 1, 0, c.col); }
    order.set(g.id, cols);
    const colIx = new Map(cols.map((c, i) => [c, i])), rowIx = new Map(g.rows.map((r, i) => [r, i]));
    const cells = new Map();
    for (const n of A.nodes) {
      if (!colIx.has(n[g.col_key]) || !rowIx.has(n[g.row_key])) continue;
      let era = n[g.col_key], ord = n.order ?? 50;
      for (const o of picks) { const mv = o.move && o.move[n.id]; if (!mv) continue; era = typeof mv === 'string' ? mv : mv.era; if (mv.order != null) ord = mv.order; }
      const key = colIx.get(era) + '|' + rowIx.get(n[g.row_key]);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push({n, ord});
    }
    for (const [key, list] of cells) {
      const [ci, ri] = key.split('|').map(Number);
      list.sort((a, b) => a.ord - b.ord || (a.n.id < b.n.id ? -1 : a.n.id > b.n.id ? 1 : 0));
      const stack = list.map(x => x.n); packCell(stack, g.cw - g.pad * 2);
      for (const n of stack) pos.set(n.id, [g.ox + ci * g.cw + g.pad + n._p[0], g.row_y[ri] + 150 + n._p[1]]);
      // a stack taller than its row would run into the next lane
      const bottom = Math.max(...stack.map(n => n._p[1] + n.h)) + GAP;
      if (150 + bottom > g.row_h[ri] - 30) stretch.push(g.rows[ri] + '/' + cols[ci]);
    }
    for (const o of picks) for (const [c, t] of Object.entries(o.coltitle || {})) titles.set(c, t);
  }
  for (const o of picks) for (const [id, y] of Object.entries(o.relabel || {})) years.set(id, y);
  return {pos, order, titles, years, stretch};
}
function verMarks(state) {
  const on = new Map(), off = new Map();
  const add = (m, id, x) => { if (!m.has(id)) m.set(id, []); m.get(id).push(x); };
  for (const [f, o] of picked(state)) { for (const id of o.on || []) add(on, id, [f, o]); for (const id of o.off || []) add(off, id, [f, o]); }
  return {on, off};
}
let reflowT = 0;
function applyVersions(animate) {
  const L = layoutFor(versions);
  const smooth = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let moved = false;
  if (smooth) world.classList.add('reflow');
  for (const [id, [x, y]] of L.pos) {
    const n = byId.get(id); if (n.x === x && n.y === y) continue;
    n.x = x; n.y = y; moved = true;
    const d = nodeEls.get(id); d.style.left = x + 'px'; d.style.top = y + 'px';
  }
  // column ticks follow their column and may get a new caption
  for (const g of (A.grids || [])) L.order.get(g.id).forEach((c, i) => {
    const t = tickEls.get(g.id + '|' + c); if (!t) return;
    t.style.left = (g.ox + i * g.cw) + 'px';
    t.querySelector('b').textContent = L.titles.get(c) ?? g.cols.find(x => x.id === c).title;
  });
  // year captions on cards
  for (const n of A.nodes) {
    const y = L.years.get(n.id) ?? baseYear.get(n.id); if ((n.year ?? null) === (y ?? null)) continue;
    n.year = y; const k = nodeEls.get(n.id).querySelector('.k'); let s = k.querySelector('.yr');
    if (!y) { s?.remove(); continue; }
    if (!s) { s = el('span', 'yr'); k.append(s); }
    s.textContent = y;
  }
  // card marks: confirmed by the chosen reading, contradicted by it, or both at once by two readings
  const M = verMarks(versions), touched = new Set([...verCur.on.keys(), ...verCur.off.keys(), ...M.on.keys(), ...M.off.keys()]);
  verCur = M;
  for (const id of touched) {
    const d = nodeEls.get(id); if (!d) continue;
    const on = M.on.has(id), off = M.off.has(id), clash = on && off;
    d.classList.toggle('v-on', on && !off); d.classList.toggle('v-off', off && !on); d.classList.toggle('v-clash', clash);
    let t = vtagEls.get(id);
    if (on) {
      if (!t) { t = el('div', 'vtag'); nodesEl.append(t); vtagEls.set(id, t); }
      const n = byId.get(id); t.className = 'vtag' + (clash ? ' clash' : '');
      t.textContent = clash ? 'спорят две выбранные версии' : 'версия: ' + M.on.get(id).map(([, o]) => o.label).join(', ');
      Object.assign(t.style, {left: n.x + 'px', top: (n.y - 44) + 'px', maxWidth: n.w + 'px'});
    } else if (t) { t.remove(); vtagEls.delete(id); }
  }
  for (const [id, t] of vtagEls) { const n = byId.get(id); t.style.left = n.x + 'px'; t.style.top = (n.y - 44) + 'px'; }
  const done = () => { world.classList.remove('reflow'); svg.style.visibility = ''; drawEdges(); drawMiniBase(); drawMini(); lazy(); };
  clearTimeout(reflowT);
  if (moved && smooth) { svg.style.visibility = 'hidden'; reflowT = setTimeout(done, 650); }
  else { world.classList.remove('reflow'); if (moved) done(); }
  $('#btn-versions').classList.toggle('on', versions.size > 0);
  if (selected) renderPanel(byId.get(selected));
}
function verNote(id) {
  const on = verCur.on.get(id) || [], off = verCur.off.get(id) || [];
  const line = (cls, txt, list) => '<div class="vnote ' + cls + '">' + txt + ': ' + list.map(([f, o]) => esc(f.title) + ' → ' + esc(o.label)).join('; ') + '</div>';
  return (on.length ? line('on', 'подходит к выбранной версии', on) : '') + (off.length ? line('off', 'противоречит выбранной версии', off) : '');
}
// hash keeps the open card or article plus the picked versions, so a version can be sent as a link
function setHash(main) {
  const v = verString(), h = [main, v && 'v=' + v].filter(Boolean).join('&');
  history.replaceState(null, '', location.pathname + location.search + (h ? '#' + h : ''));
}
function hashMain() { const P = new URLSearchParams(location.hash.slice(1)); for (const k of ['n', 'a']) if (P.get(k)) return k + '=' + P.get(k); return ''; }
function renderVersions() {
  const d = $('#versions'), n = versions.size;
  const block = f => {
    const cur = versions.get(f.id) || '', o = f.options.find(x => x.id === cur);
    return '<div class="fork' + (cur ? ' set' : '') + '" data-f="' + f.id + '"><div class="fh"><b>' + esc(f.title) + '</b>' +
      (f.hole && byId.has(f.hole) ? '<a href="#n=' + f.hole + '" data-node="' + f.hole + '">доказательства</a>' : '') + '</div>' +
      '<div class="opts" role="radiogroup" aria-label="' + esc(f.title) + '">' + [{id: '', label: 'не выбрано'}, ...f.options].map(x =>
        '<button type="button" role="radio" aria-checked="' + (x.id === cur) + '" data-o="' + x.id + '">' + esc(x.label) + '</button>').join('') + '</div>' +
      (o ? '<p class="why">' + inline(o.why || '') + '</p>' : '') + '</div>';
  };
  const tf = forks.filter(f => f.kind === 'time'), gf = forks.filter(f => f.kind !== 'time');
  d.innerHTML = '<div class="vh"><b>версии сюжета</b><span>' + (n ? 'выбрано ' + n + ' из ' + forks.length : 'выбери трактовку: подходящие карточки загорятся, противоречащие погаснут') + '</span>' +
    '<div class="vb"><button type="button" data-vact="copy"' + (n ? '' : ' disabled') + '>ссылка на эту версию</button><button type="button" data-vact="reset"' + (n ? '' : ' disabled') + '>сбросить</button></div></div>' +
    (tf.length ? '<h4>двигают хронологию</h4>' + tf.map(block).join('') : '') +
    (gf.length ? '<h4>подсвечивают карточки</h4>' + gf.map(block).join('') : '');
}
function setVersions(m) { versions = m; applyVersions(true); renderVersions(); setHash(hashMain()); }
$('#versions').addEventListener('click', e => {
  const b = e.target.closest('button[data-o]');
  if (b) { const f = b.closest('.fork').dataset.f, m = new Map(versions); if (b.dataset.o) m.set(f, b.dataset.o); else m.delete(f); setVersions(m); return; }
  const a = e.target.closest('button[data-vact]'); if (!a) return;
  if (a.dataset.vact === 'reset') setVersions(new Map());
  else {
    const url = location.href, ok = () => { a.textContent = 'ссылка скопирована'; setTimeout(() => { a.textContent = 'ссылка на эту версию'; }, 1500); };
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(ok, () => window.prompt('ссылка на версию', url));
  }
});
function toggleDrop(id) { for (const x of ['threads', 'versions']) if (x !== id) $('#' + x).hidden = true; $('#' + id).hidden = !$('#' + id).hidden; }

// ---------- library ----------
function openLibrary(id) {
  const lib = $('#library'), toc = $('#lib-toc');
  const groups = {}; for (const a of A.articles) (groups[a.group] = groups[a.group] || []).push(a);
  toc.innerHTML = Object.entries(groups).map(([g, list]) => '<h4>' + esc(g) + '</h4>' + list.map(a => '<a href="#a=' + a.id + '" data-a="' + a.id + '">' + esc(a.title) + '</a>').join('')).join('');
  toc.querySelectorAll('a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); showArticle(a.dataset.a); lib.classList.remove('toc-open'); }));
  lib.hidden = false; showArticle(id || A.articles[0]?.id);
}
function showArticle(id) {
  const a = A.articles.find(x => x.id === id); if (!a) return;
  $('#lib-doc').innerHTML = '<h1>' + esc(a.title) + '</h1>' + md(a.md); $('#lib-doc').scrollTop = 0;
  $('#lib-toc').querySelectorAll('a').forEach(x => x.classList.toggle('on', x.dataset.a === id));
  setHash('a=' + id);
}

// ---------- sources ----------
function openSources() {
  const rows = Object.entries(sources).sort((a, b) => (a[1].grade + a[1].title).localeCompare(b[1].grade + b[1].title));
  const uses = {}; for (const n of A.nodes) for (const e of (n.ev || [])) uses[e.s] = (uses[e.s] || 0) + 1;
  $('#src-doc').innerHTML = '<h1 style="font:800 36px var(--serif)">источники и достоверность</h1>' + md(A.sourcesIntro || '') +
    '<table><tr><th>оценка</th><th>источник</th><th>тип</th><th>год</th><th>ссылок</th><th>комментарий</th></tr>' +
    rows.map(([id, s]) => '<tr><td><span class="badge g-' + s.grade + '">' + s.grade + '</span></td><td>' + (s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + '</a>' : esc(s.title)) + '</td><td>' + esc(s.type || '') + '</td><td>' + esc(s.year || '') + '</td><td>' + (uses[id] || 0) + '</td><td>' + inline(s.note || '') + '</td></tr>').join('') + '</table>';
  $('#sources').hidden = false;
}

// ---------- lightbox ----------
let lb = {s: 1, x: 0, y: 0};
function openLightbox(id) {
  const m = media[id]; if (!m) return;
  const img = $('#lb-img'), st = $('#lb-stage');
  $('#lightbox').hidden = false; $('#lb-cap').innerHTML = credit(m);
  img.onload = () => lbFit();
  img.src = m.file;
  img.style.imageRendering = m.pixel ? 'pixelated' : 'auto';
}
// fit the picture into the stage and remember that scale for gestures
function lbFit() { const img = $('#lb-img'), st = $('#lb-stage'); if (!img.naturalWidth) return; const W = st.clientWidth, H = st.clientHeight; const s = Math.min(W / img.naturalWidth, H / img.naturalHeight, 4); lb = {s, fit: s, x: (W - img.naturalWidth * s) / 2, y: (H - img.naturalHeight * s) / 2}; lbApply(); }
function lbApply() { $('#lb-img').style.transform = 'translate(' + lb.x + 'px,' + lb.y + 'px) scale(' + lb.s + ')'; }
(() => {
  // lightbox gestures: drag, wheel, pinch, double tap toggles zoom, swipe down at fit size closes
  const st = $('#lb-stage'), pts = new Map(); let g = null, lastT = 0;
  const clampL = s => Math.max(.05, Math.min(20, s));
  const base = () => {
    const p = [...pts.values()];
    if (p.length >= 2) { const [a, b] = p; g = {pinch: {d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: lb.s, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, x: lb.x, y: lb.y}}; }
    else if (p.length === 1) g = {ox: p[0].x - lb.x, oy: p[0].y - lb.y, sx: p[0].x, sy: p[0].y, s0: lb.s, moved: 0, pinched: g && (g.pinch || g.pinched)};
    else g = null;
  };
  st.addEventListener('wheel', e => { e.preventDefault(); const k = Math.exp(-e.deltaY * 0.0015), s = clampL(lb.s * k), r = st.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; lb.x = mx - (mx - lb.x) * (s / lb.s); lb.y = my - (my - lb.y) * (s / lb.s); lb.s = s; lbApply(); }, {passive: false});
  st.addEventListener('pointerdown', e => { st.setPointerCapture(e.pointerId); pts.set(e.pointerId, {x: e.clientX, y: e.clientY}); base(); });
  st.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || !g) return; pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
    const r = st.getBoundingClientRect();
    if (g.pinch && pts.size >= 2) { const [a, b] = [...pts.values()], P = g.pinch; const s = clampL(P.s * Math.hypot(a.x - b.x, a.y - b.y) / P.d);
      const wx = (P.cx - r.left - P.x) / P.s, wy = (P.cy - r.top - P.y) / P.s, cx = (a.x + b.x) / 2 - r.left, cy = (a.y + b.y) / 2 - r.top;
      lb = {...lb, s, x: cx - wx * s, y: cy - wy * s}; lbApply(); return; }
    if (g.pinch) return;
    lb.x = e.clientX - g.ox; lb.y = e.clientY - g.oy; g.moved = Math.max(g.moved, Math.hypot(e.clientX - g.sx, e.clientY - g.sy)); lbApply();
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
    const was = g; base(); if (pts.size || !was || was.pinch || was.pinched) return;
    const dy = e.clientY - was.sy, dx = e.clientX - was.sx;
    if (e.pointerType !== 'mouse' && was.s0 <= lb.fit * 1.05 && dy > 110 && Math.abs(dx) < 90) { $('#lightbox').hidden = true; return; }
    if (was.moved < 8) {
      const now = performance.now();
      if (e.pointerType !== 'mouse' && now - lastT < 320) { lastT = 0;
        if (lb.s > lb.fit * 1.3) lbFit(); else { const r = st.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, k = 2.5; lb.x = mx - (mx - lb.x) * k; lb.y = my - (my - lb.y) * k; lb.s *= k; lbApply(); }
      } else lastT = now;
    }
  };
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
})();

// ---------- bottom sheet (phones): drag the strip or pull down from the top of the dossier ----------
(() => {
  const panel = $('#panel'); let sh = null;
  panel.addEventListener('touchstart', e => {
    if (!mobile() || e.touches.length !== 1) return;
    const grab = !!e.target.closest('.grab'); if (!grab && panel.scrollTop > 0) return;
    sh = {y: e.touches[0].clientY, h: panel.getBoundingClientRect().height, grab, active: false};
  }, {passive: true});
  panel.addEventListener('touchmove', e => {
    if (!sh) return; const dy = e.touches[0].clientY - sh.y;
    if (!sh.active) { if (Math.abs(dy) < 6) return; if (!sh.grab && dy < 0) { sh = null; return; } sh.active = true; panel.style.transition = 'none'; }
    e.preventDefault();
    panel.style.height = Math.max(90, Math.min(innerHeight * .94, sh.h - dy)) + 'px';
  }, {passive: false});
  const end = () => {
    if (!sh) return; const s = sh; sh = null; if (!s.active) return;
    panel.style.transition = ''; const h = panel.getBoundingClientRect().height, H = innerHeight;
    // three stops: closed, half, almost full screen
    if (h < H * .3) select(null); else if (h > H * .72 || (h > s.h + 40 && h > H * .5)) panel.style.height = Math.round(H * .94) + 'px'; else panel.style.height = '';
  };
  panel.addEventListener('touchend', end); panel.addEventListener('touchcancel', end);
})();

// ---------- library drawer (phones): button or horizontal swipe ----------
(() => {
  const lib = $('#library'); let sw = null;
  $('#lib-menu').addEventListener('click', () => lib.classList.toggle('toc-open'));
  lib.addEventListener('touchstart', e => { if (!mobile() || e.touches.length !== 1) return; sw = {x: e.touches[0].clientX, y: e.touches[0].clientY}; }, {passive: true});
  // a horizontal swipe belongs to the drawer, not to browser history navigation
  lib.addEventListener('touchmove', e => {
    if (!sw || e.touches.length !== 1) return; const dx = e.touches[0].clientX - sw.x, dy = e.touches[0].clientY - sw.y;
    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) e.preventDefault();
  }, {passive: false});
  lib.addEventListener('touchend', e => {
    if (!sw) return; const t = e.changedTouches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y; sw = null;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    lib.classList.toggle('toc-open', dx > 0);
  });
})();

// ---------- user notes (localStorage) ----------
const UN_KEY = 'atlas.userNotes';
let unotes = JSON.parse(localStorage.getItem(UN_KEY) || '[]');
function saveNotes() { localStorage.setItem(UN_KEY, JSON.stringify(unotes)); }
function renderUserNotes() {
  const box = $('#usernotes'); box.innerHTML = '';
  unotes.forEach((u, i) => {
    const d = el('div', 'unote'); d.style.left = u.x + 'px'; d.style.top = u.y + 'px'; d.style.fontSize = (u.fs || 15) + 'px';
    const ta = el('textarea'); ta.value = u.text; ta.addEventListener('input', () => { u.text = ta.value; saveNotes(); });
    const x = el('button', 'x', '×'); x.title = 'удалить пометку'; x.addEventListener('click', () => { unotes.splice(i, 1); saveNotes(); renderUserNotes(); });
    d.append(x, ta); box.append(d);
  });
}
function addUserNote(x, y) { unotes.push({x, y, text: '', fs: Math.round(15 / Math.max(view.s, 0.05))}); saveNotes(); renderUserNotes(); const t = $('#usernotes').lastChild.querySelector('textarea'); t.focus(); }

// ---------- minimap ----------
const mini = $('#minimap'), mctx = mini.getContext('2d');
let miniBase = null;
function drawMiniBase() {
  const c = document.createElement('canvas'); c.width = mini.width; c.height = mini.height; const g = c.getContext('2d');
  const k = Math.min(mini.width / bounds.w, mini.height / bounds.h); miniBase = {c, k};
  g.strokeStyle = '#d8d8d8'; g.lineWidth = 1;
  for (const r of A.regions) { if (r.lane || r.cluster) continue; g.strokeRect((r.x - bounds.x0) * k + .5, (r.y - bounds.y0) * k + .5, r.w * k, r.h * k); }
  for (const n of A.nodes) { g.fillStyle = n.kind === 'myth' ? '#f09ab8' : n.kind === 'note' ? '#e8d98a' : n.kind === 'theory' ? '#8f8899' : '#5a5560'; g.fillRect((n.x - bounds.x0) * k, (n.y - bounds.y0) * k, Math.max(1.5, n.w * k), Math.max(1.5, (n._h || 200) * k)); }
}
function drawMini() {
  if (!miniBase) return; const {c, k} = miniBase;
  mctx.clearRect(0, 0, mini.width, mini.height); mctx.drawImage(c, 0, 0);
  const x0 = -view.x / view.s, y0 = -view.y / view.s, w = vp.clientWidth / view.s, h = vp.clientHeight / view.s;
  mctx.strokeStyle = '#f1d54a'; mctx.lineWidth = 2; mctx.strokeRect((x0 - bounds.x0) * k, (y0 - bounds.y0) * k, w * k, h * k);
}
mini.addEventListener('click', e => { const r = mini.getBoundingClientRect(), k = miniBase.k; const wx = (e.clientX - r.left) / k + bounds.x0, wy = (e.clientY - r.top) / k + bounds.y0; animateTo({s: view.s, x: vp.clientWidth / 2 - wx * view.s, y: vp.clientHeight / 2 - wy * view.s}, 300); });

// ---------- keys, buttons ----------
function closeOverlays() { for (const id of ['library', 'sources', 'help', 'lightbox', 'threads', 'versions']) $('#' + id).hidden = true; }
// full-screen overlays hide the map: no paint/composite under them, DOM and layout stay cached
const coverIds = ['library', 'sources', 'lightbox'];
const syncCover = () => document.body.classList.toggle('covered', coverIds.some(id => !$('#' + id).hidden));
const coverObs = new MutationObserver(syncCover);
for (const id of coverIds) coverObs.observe($('#' + id), {attributes: true, attributeFilter: ['hidden']});
document.addEventListener('keydown', e => {
  if (e.target.matches('input, textarea')) return;
  if (e.key === '/') { e.preventDefault(); q.focus(); }
  else if (e.key === 'Escape') { if (!$('#lightbox').hidden) $('#lightbox').hidden = true; else if (!$('#library').hidden || !$('#sources').hidden || !$('#help').hidden || !$('#threads').hidden || !$('#versions').hidden) closeOverlays(); else select(null); }
  else if (e.key === '0') home();
  else if (e.key === 't') toggleDrop('threads');
  else if (e.key === 'v') toggleDrop('versions');
  else if (e.key === 'l') openLibrary();
  else if (e.key === 's') openSources();
  else if (e.key === 'p') openLibrary('a-full-story');
  else if (e.key === '?') $('#help').hidden = false;
  else if (e.key === '+' || e.key === '=') animateTo(zoomed(1.5), 200);
  else if (e.key === '-') animateTo(zoomed(1 / 1.5), 200);
});
function zoomed(k) { const s = clampS(view.s * k), W = vp.clientWidth / 2, H = vp.clientHeight / 2; return {s, x: W - (W - view.x) * s / view.s, y: H - (H - view.y) * s / view.s}; }
// logo: full reset, every filter, selection, versions and search, then the whole map
function resetAll() {
  closeOverlays(); select(null);
  q.value = ''; res.hidden = true;
  if (hiddenThreads.size) { hiddenThreads.clear(); localStorage.setItem('atlas.hiddenThreads', '[]'); renderThreads(); applyEdgeVis(); }
  if (versions.size) setVersions(new Map());
  setHash('');
  home();
}
$('#btn-home').onclick = resetAll;
$('#btn-threads').onclick = () => toggleDrop('threads');
$('#btn-versions').onclick = () => toggleDrop('versions');
$('#btn-library').onclick = () => openLibrary();
$('#btn-sources').onclick = () => openSources();
$('#btn-story').onclick = () => openLibrary('a-full-story');
$('#btn-help').onclick = () => { $('#help').hidden = false; };
$('#grades').innerHTML = Object.entries(A.grades).map(([g, d]) => '<p><span class="badge g-' + g + '">' + g + '</span> <b>' + esc(d.label) + '.</b> ' + esc(d.desc) + '</p>').join('');
window.addEventListener('resize', () => apply());

// ---------- intro: a security monitor boots while every card picture loads ----------
const wait = ms => new Promise(r => setTimeout(r, ms));
function startIntro() {
  const box = $('#intro'), log = $('#intro-log'), bar = $('#intro-bar'), pct = $('#intro-pct');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fast = localStorage.getItem('atlas.introSeen') === '1';
  // tv noise: a tiny canvas scaled up, redrawn a few times per second
  const cv = $('#intro-noise'), g = cv.getContext('2d'), img = g.createImageData(cv.width, cv.height);
  let alive = true, noiseT = 0;
  const noise = () => { const d = img.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255 | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } g.putImageData(img, 0, 0); };
  const tick = () => { if (!alive) return; noise(); noiseT = setTimeout(tick, 70); };
  if (reduced) noise(); else tick();
  // camera clock in the corner
  const clock = () => { const t = new Date(); $('#intro-clock').textContent = t.toLocaleDateString('ru-RU') + ' ' + t.toLocaleTimeString('ru-RU'); };
  clock(); const clockT = setInterval(clock, 1000);
  let skip = false, onSkip; const skipped = new Promise(r => onSkip = r);
  const doSkip = () => { if (skip) return; skip = true; onSkip(); };
  box.addEventListener('pointerdown', doSkip); document.addEventListener('keydown', doSkip, {once: true});
  const line = async (text, cls) => {
    const d = el('div', cls || null); log.append(d);
    if (reduced || fast || skip) { d.textContent = text; await wait(fast ? 40 : 0); return; }
    for (let i = 1; i <= text.length; i++) { d.textContent = text.slice(0, i) + (i < text.length ? '_' : ''); await wait(12); }
  };
  const evN = A.nodes.reduce((s, n) => s + (n.ev || []).length, 0);
  const script = (async () => {
    await line('архив фазбера', 'hd');
    await line('> система просмотра записей ......... ok');
    await line('> досье на карте: ' + A.nodes.length + ' · улик: ' + evN);
    await line('> кассет на полке: ' + Object.keys(sources).length);
    await line('> загрузка записей');
  })();
  return {
    skipped,
    progress(done, total) { const p = total ? Math.round(done / total * 100) : 100; bar.style.width = p + '%'; pct.textContent = p + '% · ' + done + '/' + total; },
    async finish() {
      await Promise.race([script, skipped]);
      if (!skip && !reduced) { await line('> cam 01 · сигнал есть', 'ok'); await wait(fast ? 120 : 420); }
      localStorage.setItem('atlas.introSeen', '1');
      box.classList.add('out'); vp.classList.add('crt-on');
      await wait(reduced ? 300 : 560);
      alive = false; clearTimeout(noiseT); clearInterval(clockT); document.removeEventListener('keydown', doSkip);
      box.remove(); setTimeout(() => vp.classList.remove('crt-on'), 700);
    },
  };
}

// ---------- preload: every card picture is fetched and decoded before the map shows ----------
function preload(onProgress) {
  const urls = [...new Set(A.nodes.map(n => n.img && media[n.img] && (media[n.img].small || media[n.img].thumb || media[n.img].file)).filter(Boolean))];
  let done = 0, next = 0;
  if (onProgress) onProgress(0, urls.length);
  const one = u => new Promise(res => {
    const im = new Image(); im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(res); im.onerror = res; im.src = u;
  }).then(() => { done++; if (onProgress) onProgress(done, urls.length); });
  const worker = async () => { while (next < urls.length) await one(urls[next++]); };
  return Promise.all(Array.from({length: 6}, worker)).then(() => {
    for (const d of nodeEls.values()) { const im = d.querySelector('.img[data-src]'); if (im) { im.style.backgroundImage = 'url("' + im.dataset.src + '")'; im.dataset.lo = im.dataset.src; im.removeAttribute('data-src'); } }
    lazy();
  });
}

// ---------- boot ----------
renderThreads(); renderUserNotes(); renderVersions();
function route() {
  const P = new URLSearchParams(location.hash.slice(1));
  versions = parseVersions(P.get('v'));
  if (versions.size) { applyVersions(false); renderVersions(); }
  home(false);
  if (P.get('n') && byId.has(P.get('n'))) select(P.get('n'), true);
  else if (P.get('a')) openLibrary(P.get('a'));
}
(async () => {
  const SELFTEST = location.hash === '#selftest';
  if (SELFTEST) $('#intro').remove();
  // offline cache first: the worker claims the page, so the preload below already fills it
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  const intro = SELFTEST ? null : startIntro();
  // card heights depend on the final fonts, so measure after they load
  if (document.fonts) await document.fonts.ready;
  measure(); drawEdges(); drawMiniBase(); sizeDim();
  if (!SELFTEST) route(); else home(false);
  // layout does not wait for pictures: card image boxes have a fixed aspect ratio
  if (SELFTEST) { window.atlas = {fitRect: (x, y, w, h) => { fit(x, y, w, h, 20); apply(); }, select, openLibrary, openSources, setVersions: s => setVersions(parseVersions(s)), get view() { return view; }}; selftest(); }
  const loading = preload(intro ? intro.progress : null);
  if (intro) { await Promise.race([loading, intro.skipped]); await intro.finish(); } else await loading;
  window.__atlasReady = true;
  // warm the offline cache with the close-up pictures in the background, one at a time
  if (!(navigator.connection && navigator.connection.saveData)) {
    const full = [...new Set(A.nodes.map(n => n.img && media[n.img] && media[n.img].small && media[n.img].thumb).filter(Boolean))];
    (async () => { for (const u of full) { await fetch(u, {priority: 'low'}).catch(() => {}); await wait(30); } })();
  }
  // test hook: headless checks drive the view without the closure
  window.atlas = {fitRect: (x, y, w, h) => { fit(x, y, w, h, 20); apply(); }, select, openLibrary, openSources, setVersions: s => setVersions(parseVersions(s)), get view() { return view; }};
})();
function selftest() {
    const r = A.nodes.map(n => ({id: n.id, x: n.x, y: n.y, w: n.w, h: nodeEls.get(n.id).offsetHeight}));
    const over = [];
    for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const a = r[i], b = r[j]; if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) over.push(a.id + '~' + b.id); }
    const under = A.nodes.filter(n => nodeEls.get(n.id).offsetHeight > n.h + 4).map(n => n.id + ':' + n.h + '<' + nodeEls.get(n.id).offsetHeight);
    // region titles: overflow of own region, overlap with other titles and with cards
    const titles = [...regionsEl.querySelectorAll('.region')].map(d => { const h = d.querySelector('h2'); const r0 = A.regions.find(x => x.id === d.dataset.rid); const top = d.classList.contains('lane') ? r0.y + h.offsetTop : r0.y - h.offsetHeight; return {id: r0.id, x: r0.x + h.offsetLeft, y: top, w: h.scrollWidth, h: h.offsetHeight, rw: r0.w}; });
    const tOver = [], tSpill = [], tHit = [];
    for (const t of titles) { if (t.w > t.rw - 60) tSpill.push(t.id + ':' + t.w + '>' + t.rw); }
    const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    for (let i = 0; i < titles.length; i++) { for (let j = i + 1; j < titles.length; j++) if (hit(titles[i], titles[j])) tOver.push(titles[i].id + '~' + titles[j].id); for (const n of r) if (hit(titles[i], n)) tHit.push(titles[i].id + '~' + n.id); }
    const textSpill = A.nodes.filter(n => { const d = nodeEls.get(n.id); return [...d.querySelectorAll('.t,.s,.k')].some(e => e.scrollWidth > e.clientWidth + 1); }).map(n => n.id);
    const barEls = [...document.querySelectorAll('#bar button, #q')]; const barH = new Set(barEls.map(e => Math.round(e.getBoundingClientRect().height))); const barF = new Set(barEls.map(e => getComputedStyle(e).fontSize)); const barMismatch = barH.size > 1 || barF.size > 1 ? {h: [...barH], f: [...barF]} : null;
    // versions: the empty pick must reproduce the build layout; every combination of time forks must fit its rows
    const base = layoutFor(new Map()), verBaseDiff = [...base.pos].filter(([id, [x, y]]) => byId.get(id).x !== x || byId.get(id).y !== y).map(([id]) => id);
    const tf = forks.filter(f => f.kind === 'time'); let combos = [new Map()];
    for (const f of tf) combos = combos.flatMap(m => [m, ...f.options.filter(o => o.id !== f.default).map(o => new Map([...m, [f.id, o.id]]))]);
    const verStretch = new Set(), verOverlap = new Set();
    for (const m of combos.slice(0, 4000)) {
      const L = layoutFor(m); L.stretch.forEach(s => verStretch.add(s));
      const pts = [...L.pos].map(([id, [x, y]]) => ({id, x, y, w: byId.get(id).w, h: byId.get(id).h}));
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (hit(pts[i], pts[j])) verOverlap.add(pts[i].id + '~' + pts[j].id);
    }
    const barText = barEls.filter(e => e.tagName === 'BUTTON' && e.scrollWidth > e.clientWidth + 1).map(e => e.id);
    document.body.dataset.selftest = JSON.stringify({nodes: A.nodes.length, barMismatch, barText, forks: forks.length, verCombos: combos.length, verBaseDiff: verBaseDiff.slice(0, 20), verStretch: [...verStretch].slice(0, 20), verOverlap: [...verOverlap].slice(0, 20), overlapN: over.length, overlaps: over.slice(0, 20), underN: under.length, titleSpill: tSpill, titleOverlap: tOver, titleOnCard: tHit.slice(0, 20), titleOnCardN: tHit.length, textSpill: textSpill.slice(0, 20)});
}
})();
