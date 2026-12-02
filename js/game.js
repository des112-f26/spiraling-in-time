// Three Turns v2 — turning (buttons or swipe), input, loop, tooltips, touch keys, frame gallery.
const cv = document.getElementById('cv'), ctx = cv.getContext('2d'), tip = document.getElementById('tip'), pad = document.getElementById('pad'), box = document.getElementById('type');
const MAP = { Q: 'A', Z: 'A', W: 'S', X: 'S', E: 'D', C: 'D', R: 'F', V: 'F', T: 'F', G: 'F', B: 'F' };
let S = Core.init(), last = 0, shake = 0; S.psi = Draw.PSI.up;
function fit(c) { const d = devicePixelRatio || 1; c.width = Math.round(c.clientWidth * d); c.height = Math.round(c.clientWidth * Draw.H / Draw.W * d); }
new ResizeObserver(() => fit(cv)).observe(cv); fit(cv);
function render(c, g, st, view) { const k = c.width / Draw.W; g.setTransform(k, 0, 0, k, 0, 0); Draw.draw(g, st, Object.assign({ small: c.clientWidth < 640 }, view)); }

/* turning the spiral: the rules switch at once, the shape rotates to the new angle */
const ORDER = ['up', 'side', 'down'];
function newStyle() { const o = Shape.STYLES.filter(x => x !== S.style); S.style = o[Math.floor(Math.random() * o.length)]; }
function turn(m) {
  if (!ORDER.includes(m)) return;
  if (m !== S.mode) newStyle();
  S.mode = m; S.combo = 0;
  document.querySelectorAll('#turns button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
  paintPad();
}
document.getElementById('turns').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { turn(b.dataset.m); cv.focus({ preventScroll: true }); } });

function key(ch) {
  if (S.phase === 'done') { const m = S.mode, p = S.psi, st = S.style; S = Core.init(); S.mode = m; S.psi = p; S.style = st; }
  const ev = Core.press(S, ch); if (!ev) return;
  if (!ev.ok) { shake = .12; navigator.vibrate?.(20); }
  paintPad();
}
addEventListener('keydown', e => {
  if (document.activeElement === box || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  const r = cv.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  if (e.key === '1' || e.key === '2' || e.key === '3') { turn(ORDER[+e.key - 1]); return; }
  if (S.mode === 'down') { if (e.key.length === 1 && /[a-z ]/i.test(e.key)) { e.preventDefault(); key(e.key); } return; }
  const k = e.key.toUpperCase(), m = MAP[k] || k;
  if (m.length === 1 && 'ASDF'.includes(m)) { e.preventDefault(); key(m); }
});
/* touch: A S D F keys for the funnel and the dial; the phone keyboard for the words */
pad.innerHTML = 'ASDF'.split('').map(k => `<button type="button" data-k="${k}" aria-label="Key ${k}">${k}</button>`).join('');
pad.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); key(b.dataset.k); } });
function paintPad() {
  pad.classList.toggle('show', S.mode !== 'down');
  const k = S.mode === 'up' ? S.hold.seq[0] : (() => { const i = Core.nextSlot(S); return i >= 0 ? S.hand.slots[i].k : ''; })();
  pad.querySelectorAll('button').forEach(b => b.classList.toggle('cur', S.phase !== 'done' && b.dataset.k === k));
}
/* swipe across the spiral to turn it yourself: it follows your finger, then settles on the nearest mode */
let drag = null;
const nearest = psi => ORDER.reduce((a, m) => Math.abs(Draw.PSI[m] - psi) < Math.abs(Draw.PSI[a] - psi) ? m : a, 'up');
cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, psi0: S.psi, moved: false }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
cv.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y, d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
  if (!drag.moved && Math.hypot(dx, dy) < 8) return;
  drag.moved = true; tip.style.opacity = 0;
  S.psi = Math.max(-170, Math.min(-10, drag.psi0 - d * 160 / Math.max(240, cv.clientWidth * .5)));
  const m = nearest(S.psi); if (m !== S.mode) turn(m);
});
function endDrag() {
  if (!drag) return; const moved = drag.moved; drag = null;
  if (!moved && S.mode === 'down' && matchMedia('(pointer:coarse)').matches) box.focus();
}
cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
box.addEventListener('input', () => { for (const ch of box.value) if (/[a-z ]/i.test(ch)) key(ch); box.value = ''; });

cv.addEventListener('pointermove', e => {
  if (drag && drag.moved) return;
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * Draw.W, y = (e.clientY - r.top) / r.height * Draw.H;
  const s = Draw.tipAt(S, x, y); tip.textContent = s; tip.style.opacity = s ? 1 : 0;
  tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px';
});
cv.addEventListener('pointerleave', () => tip.style.opacity = 0);

function loop(ts) {
  const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
  Core.step(S, dt);
  if (!drag || !drag.moved) { const goal = Draw.PSI[S.mode], d = goal - S.psi; S.psi += Math.sign(d) * Math.min(Math.abs(d), Math.max(30, Math.abs(d) * 4) * dt); }
  if (S.mode === 'side') paintPad();
  shake = Math.max(0, shake - dt); cv.style.transform = shake ? `translateX(${Math.sin(ts / 12) * 5}px)` : '';
  render(cv, ctx, S); requestAnimationFrame(loop);
}
paintPad(); requestAnimationFrame(loop);
