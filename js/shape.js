// Three Turns v2 — geometry and the four spiral textures.
(function (G) {
const W = 960, H = 640, CX = 480, CY = 340, TAU = Math.PI * 2, DEG = Math.PI / 180;
const R = 290, D = 350, TURNS = 6, N = 1500;
const PSI = { up: -10, side: -90, down: -170 };
const K = { bg: '#FDFFF7', ink: '#50514F', mut: '#6A6B68', peri: '#B4ADEA', periFar: '#DCD8F5', green: '#59FFA0', yellow: '#FFED65' };
const rad = u => R * Math.pow(1 - u, 1.1) + 4, zed = u => D / 2 - D * Math.pow(u, .8), th = u => u * TURNS * TAU - Math.PI * .25;
const onSpiral = u => { const r = rad(u), a = th(u); return [r * Math.sin(a), -r * Math.cos(a), zed(u)]; };
const onRing = (u, a, rr) => { const r = rr ?? rad(u); return [r * Math.sin(a), -r * Math.cos(a), zed(u)]; };
const P3 = []; for (let i = 0; i <= N; i++) P3.push(onSpiral(i / N));
const LEN = [0]; for (let i = 1; i <= N; i++) { const p = P3[i - 1], q = P3[i]; LEN.push(LEN[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])); }
const TOTAL = LEN[N];
const arcOf = u => { const f = Math.max(0, Math.min(1, u)) * N, i = Math.floor(f); return i >= N ? TOTAL : LEN[i] + (LEN[i + 1] - LEN[i]) * (f - i); };
function uOf(s) { if (s <= 0) return 0; if (s >= TOTAL) return 1; let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; LEN[m] < s ? lo = m : hi = m; } return (lo + (s - LEN[lo]) / ((LEN[hi] - LEN[lo]) || 1)) / N; }
const clamp01 = v => Math.max(0, Math.min(1, v));
function camera(psi) {
  const p = psi * DEG, c = Math.cos(p), s = Math.sin(p), ws = clamp01(1 - Math.abs(psi + 90) / 80), sc = 1 - .2 * ws, cy = CY + 24 * ws;
  return ([x, y, z]) => ({ x: CX + x * sc, y: cy - (y * s + z * c) * sc, near: y * c - z * s > 0 });
}
const weights = psi => ({ up: clamp01(1 - Math.abs(psi - PSI.up) / 55), side: clamp01(1 - Math.abs(psi - PSI.side) / 55), down: clamp01(1 - Math.abs(psi - PSI.down) / 55) });
const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

// runs of consecutive points on the near (or far) side
function runs(pts, i0, i1, near) {
  const out = []; let cur = null;
  for (let i = i0; i <= i1; i++) { const p = pts[i]; if (p.near === near) { if (!cur) { cur = []; out.push(cur); } cur.push({ ...p, i }); } else cur = null; }
  return out.filter(r => r.length > 1);
}
// one texture, drawn along a run of screen points
const TEX = {
  ribbon(ctx, pts, color, w) {           // a thin band that twists: its width swells and pinches
    ctx.strokeStyle = color; ctx.lineCap = 'round';
    for (let j = 1; j < pts.length; j++) { ctx.lineWidth = w * (.18 + .82 * Math.abs(Math.sin(pts[j].i * .045))); ctx.beginPath(); ctx.moveTo(pts[j - 1].x, pts[j - 1].y); ctx.lineTo(pts[j].x, pts[j].y); ctx.stroke(); }
  },
  pipe(ctx, pts, color, w) {             // a fuzzy pipe cleaner: a wire core with bristles
    ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, w * .3);
    ctx.beginPath(); pts.forEach((p, j) => j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.beginPath();
    for (let j = 0; j < pts.length; j += 1) { const p = pts[j], a = hash(p.i, 3) * TAU, l = w * (.55 + .5 * hash(p.i, 9)); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(a) * l, p.y + Math.sin(a) * l); }
    ctx.stroke();
  },
  electric(ctx, pts, color, w, t) {      // electricity: a jagged line that re-crackles every frame
    const seed = Math.floor(t * 18);
    ctx.lineJoin = 'miter'; ctx.lineCap = 'round';
    for (const pass of [0, 1]) {
      ctx.strokeStyle = color; ctx.lineWidth = pass ? Math.max(2, w * .28) : Math.max(1, w * .12); ctx.globalAlpha *= pass ? 1 : .6;
      ctx.beginPath();
      for (let j = 0; j < pts.length; j += 3) {
        const p = pts[j], q = pts[Math.min(pts.length - 1, j + 1)], nx = -(q.y - p.y), ny = q.x - p.x, nl = Math.hypot(nx, ny) || 1;
        const k = (hash(p.i + seed * 7, pass + 1) - .5) * w * (pass ? 1.1 : 2.2);
        const x = p.x + nx / nl * k, y = p.y + ny / nl * k; j ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke(); if (!pass) ctx.globalAlpha /= .6;
    }
  },
  stairs(ctx, pts, color, w) {           // stairs: the spiral broken into flat treads and risers
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(2.5, w * .42); ctx.lineJoin = 'miter'; ctx.lineCap = 'square';
    ctx.beginPath(); let q = pts[0]; ctx.moveTo(q.x, q.y);
    for (let j = 6; j < pts.length; j += 6) { const p = pts[j]; ctx.lineTo(p.x, q.y); ctx.lineTo(p.x, p.y); q = p; }
    const e = pts[pts.length - 1]; ctx.lineTo(e.x, q.y); ctx.lineTo(e.x, e.y); ctx.stroke();
  }
};
const STYLES = Object.keys(TEX);
// the Run-on typing lane: 40% of the way along the front arc of the outer turn when upside down,
// so typed words have room on the left and the next words on the right, all on the near side
const LANE = (() => { const cam = camera(PSI.down); let runs = [], cur = null;
  for (let a = 0; a < 2400; a += 5) { const n = cam(onSpiral(uOf(a))).near; if (n) { if (!cur) { cur = [a, a]; runs.push(cur); } cur[1] = a; } else cur = null; }
  const r = runs.sort((x, y) => (y[1] - y[0]) - (x[1] - x[0]))[0]; return Math.round(r[0] + (r[1] - r[0]) * .4); })();
// the Hold on letter row: the front of the outer turn when upright, clear of the title
const LANE_UP = (() => { const cam = camera(PSI.up); let runs = [], cur = null;
  for (let a = 0; a < 2400; a += 5) { const n = cam(onSpiral(uOf(a))).near; if (n) { if (!cur) { cur = [a, a]; runs.push(cur); } cur[1] = a; } else cur = null; }
  const r = runs.sort((x, y) => (y[1] - y[0]) - (x[1] - x[0]))[0]; return Math.round(r[0] + (r[1] - r[0]) * .8); })();
G.Shape = { LANE, LANE_UP, W, H, CX, CY, TAU, R, D, N, PSI, K, P3, TOTAL, rad, zed, th, onSpiral, onRing, arcOf, uOf, camera, weights, runs, TEX, STYLES, hash, clamp01 };
})(typeof window !== 'undefined' ? window : globalThis);
