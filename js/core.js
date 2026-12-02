// Three Turns v2 — shared rules. Position u: 0 = the rim, 1 = the center (where everything ends).
// Three modes act on the same run: 'up' (Hold on), 'side' (Second hand), 'down' (Run-on).
(function (G) {
const TAU = Math.PI * 2;
const C = {
  ME_U0: .03, PAR_U0: .42, PAR_END: 100, GAP: .02, BESIDE: .06, TAIL: 3,
  PULL: .011, GROW: 200,                  // time's pull = PULL * F, where F = 1 + resistance / GROW
  HOLD_PUSH: .0055, HOLD_MISS: .012,      // Hold on: type the letter sequence
  SLOTS: 8, WIN: .24, REV: 1 / 6, HAND_PUSH: .009, HAND_SLIP: .006,   // Second hand: press letters as the hand reaches them
  RUN_PUSH: .0024,                        // Run-on: every correct character
  ME_AGE0: 22, PAR_AGE0: 58, AGE_RATE: .3
};
const AS = 'ASDF', rk = p => { let k; do k = AS[Math.floor(Math.random() * 4)]; while (k === p && Math.random() < .7); return k; };
const TASKS = ['email', 'rent', 'shift', 'essay', 'laundry', 'deadline', 'invoice', 'meeting', 'reply', 'study', 'loans', 'overtime', 'review', 'apply', 'commute', 'budget', 'report', 'groceries', 'inbox', 'interview', 'forms', 'notes'];
const OLD = 'recess crayons summer swing bedtime story picnic road trip kite birthday puddles cartoons sandbox tag ';
function init() {
  const seq = []; for (let i = 0; i < 7; i++) seq.push(rk(seq[i - 1]));
  const old = OLD.repeat(6).slice(0, 520);
  return {
    phase: 'ready', mode: 'up', t: 0, me: C.ME_U0, par: C.PAR_U0, alive: true, deadAt: 0,
    res: 0, combo: 0, best: 0, idle: 0, beside: 0, presses: 0,
    hold: { seq, score: 0 },
    hand: { ang: -.9, hits: 0, slots: Array.from({ length: C.SLOTS }, () => ({ k: rk(), st: 0, at: 0 })) },
    run: { text: old, owned: old.length, queue: [], cur: 0, words: 0, err: 0 },
    fx: [], style: 'ribbon'
  };
}
const F = s => 1 + s.res / C.GROW;
const pull = s => C.PULL * F(s);
const ages = s => ({ me: C.ME_AGE0 + s.t * C.AGE_RATE, par: C.PAR_AGE0 + (s.alive ? s.t : s.deadAt) * C.AGE_RATE });
const isBeside = s => s.alive && s.par - s.me < C.BESIDE;
function clampMe(s) { s.me = Math.max(0, s.alive ? Math.min(s.me, s.par - C.GAP) : Math.min(s.me, 1)); }
function win(s, gain, res) { s.combo++; s.best = Math.max(s.best, s.combo); s.res += res; s.me -= gain; clampMe(s); }
function lose(s, slip) { s.combo = 0; s.me += slip; clampMe(s); }
// Second hand helpers
const slotAng = i => i / C.SLOTS * TAU;
const rel = (s, i) => ((s.hand.ang - slotAng(i)) % TAU + TAU) % TAU;
const active = s => s.hand.slots.findIndex((sl, i) => sl.st === 0 && (rel(s, i) < C.WIN || rel(s, i) > TAU - C.WIN));
function nextSlot(s) { let b = -1, bd = 9; s.hand.slots.forEach((sl, i) => { if (sl.st) return; const d = (TAU - rel(s, i) + C.WIN) % TAU; if (d < bd) { bd = d; b = i; } }); return b; }
// Run-on helpers
function target(s) { const r = s.run; while (r.queue.join(' ').length < 40) r.queue.push(TASKS[Math.floor(Math.random() * TASKS.length)]); return r.queue[0] + ' '; }

function press(s, ch) {
  if (s.phase === 'ready') s.phase = 'play';
  if (s.phase !== 'play') return null;
  s.presses++; s.idle = 0;
  if (s.mode === 'up') {
    const k = ch.toUpperCase();
    if (k === s.hold.seq[0]) { s.hold.seq.shift(); s.hold.seq.push(rk(s.hold.seq[s.hold.seq.length - 1])); const g = +(0.1 * (1 + Math.min(s.combo, 30) * .1)).toFixed(2); s.hold.score += g; win(s, C.HOLD_PUSH, 1); return { ok: 1, g }; }
    lose(s, C.HOLD_MISS); return { ok: 0 };
  }
  if (s.mode === 'side') {
    const i = active(s), k = ch.toUpperCase();
    if (i >= 0 && s.hand.slots[i].k === k) { const sl = s.hand.slots[i]; sl.st = 1; sl.at = s.t; s.hand.hits++; win(s, C.HAND_PUSH, 1); return { ok: 1 }; }
    if (i >= 0) { s.hand.slots[i].st = 2; s.hand.slots[i].at = s.t; }
    lose(s, C.HAND_SLIP); return { ok: 0 };
  }
  const w = target(s), r = s.run, c = ch.toLowerCase();
  if (c === w[r.cur]) {
    r.text += c; r.cur++; s.res += .5; s.me -= C.RUN_PUSH; clampMe(s);
    if (r.cur >= w.length) { r.queue.shift(); r.cur = 0; r.words++; s.combo++; s.best = Math.max(s.best, s.combo); }
    return { ok: 1 };
  }
  r.err = .25; s.combo = 0; return { ok: 0 };
}
function step(s, dt) {
  if (s.phase !== 'play') return;
  s.t += dt; s.idle += dt; if (s.idle > (s.mode === 'down' ? 2.5 : 1.2)) s.combo = 0;
  s.run.err = Math.max(0, s.run.err - dt);
  if (s.mode === 'side') {                      // the hand only sweeps while the spiral faces you
    s.hand.ang += TAU * C.REV * F(s) * dt;
    s.hand.slots.forEach((sl, i) => {
      const r = rel(s, i);
      if (sl.st === 0 && r > C.WIN && r < Math.PI) { sl.st = 2; sl.at = s.t; lose(s, C.HAND_SLIP); }
      else if (sl.st !== 0 && r > Math.PI && r < TAU - C.WIN - .3) { sl.st = 0; sl.k = rk(); }
    });
  }
  if (s.alive) { s.par = Math.min(1, s.par + (1 - C.PAR_U0) / C.PAR_END * dt); if (s.par >= 1) { s.alive = false; s.deadAt = s.t; } }
  s.me += pull(s) * dt; clampMe(s);
  if (isBeside(s)) s.beside += dt;
  if (!s.alive && s.t - s.deadAt > C.TAIL) s.phase = 'done';
}
G.Core = { C, TAU, init, press, step, F, pull, ages, isBeside, active, nextSlot, slotAng, target };
})(typeof window !== 'undefined' ? window : globalThis);
