// Three Turns v2 — drawing. No dot for you: a green fill runs from the rim to where time has carried you.
// The letters you type always sit on the rim (the widest turn), from the first second to the last.
(function (G) {
const Sh = Shape, { W, H, CX, TAU, R, N, PSI, K, P3, TOTAL } = Sh;
const ANTON = "'Anton',Impact,sans-serif", EXT = "'Unbounded','Arial Black',sans-serif", BODONI = "'Bodoni Moda',Didot,serif", BODY = "'Nunito','Varela Round',system-ui,sans-serif";
const WORD = { up: 'HOLD ON', side: 'SECOND HAND', down: 'RUN-ON' };
let SMALL = 1, KS = 1;   // KS: letter circles and spiral words grow a little on small screens
   // on small screens the canvas shrinks, so body text is drawn larger to stay readable
function txt(ctx, s, x, y, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(o.sx || 1, o.sy || 1);
  const size = (o.size || 14) * ((!o.f || o.f === BODY) && !o.fixed ? SMALL : 1);
  ctx.font = `${o.it ? 'italic ' : ''}${o.w || 400} ${size}px ${o.f || BODY}`;
  ctx.fillStyle = o.c || K.ink; ctx.textAlign = o.a || 'left'; ctx.textBaseline = o.b || 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = o.ls || '0px';
  if (o.halo) { ctx.strokeStyle = K.bg; ctx.lineWidth = o.halo; ctx.lineJoin = 'round'; ctx.strokeText(s, 0, 0); }
  ctx.fillText(s, 0, 0); ctx.restore();
}
function key(ctx, p, k, cur, alpha) {         // next: bright fill, dark outline, dark letter. later: dark fill, light outline, light letter
  ctx.globalAlpha = alpha;
  ctx.fillStyle = cur ? K.yellow : K.ink; ctx.strokeStyle = cur ? K.ink : K.bg; ctx.lineWidth = cur ? 3.5 : 2.5;
  ctx.beginPath(); ctx.arc(p.x, p.y, (cur ? 22 : 17) * KS, 0, 7); ctx.fill(); ctx.stroke();
  txt(ctx, k, p.x, p.y + 1, { f: EXT, w: 900, size: (cur ? 18 : 14) * KS, c: cur ? K.ink : K.bg, a: 'center', b: 'middle' });
  ctx.globalAlpha = 1;
}
// a pill: periwinkle fill, charcoal outline; text in the "beside them" face (Unbounded black). measureOnly returns its width.
function pill(ctx, x, y, parts, measureOnly) {
  const padX = 22, gap = 12, h = Math.max(...parts.map(p => p[1])) + 26;
  const ws = parts.map(([s, size]) => { ctx.font = `900 ${size}px ${EXT}`; return ctx.measureText(s).width; });
  const w = ws.reduce((a, b) => a + b, 0) + gap * (parts.length - 1) + padX * 2;
  if (measureOnly) return w;
  ctx.fillStyle = K.peri; ctx.strokeStyle = K.ink; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill(); ctx.stroke();
  let cx = x + padX; parts.forEach(([s, size], i) => { txt(ctx, s, cx, y + h / 2 + 1, { f: EXT, w: 900, size, b: 'middle' }); cx += ws[i] + gap; });
  return w;
}
function draw(ctx, S, view = {}) {
  SMALL = view.small ? 1.6 : 1; KS = view.small ? 1.28 : 1;
  const psi = S.psi ?? PSI[S.mode], cam = Sh.camera(psi), w = Sh.weights(psi), A = Core.ages(S), f1 = v => v.toFixed(1);
  const tv = Math.min(1, S.combo / 16) * .8, quiet = S.phase === 'play' && S.idle > 1.6, tex = Sh.TEX[S.style || 'ribbon'];
  ctx.fillStyle = K.bg; ctx.fillRect(0, 0, W, H);
  // the poster word behind everything: the mode, set huge, condensed and stretched
  for (const m of ['up', 'side', 'down']) {
    if (!w[m]) continue;
    ctx.save(); ctx.globalAlpha = w[m]; ctx.font = `400 200px ${ANTON}`; if ('letterSpacing' in ctx) ctx.letterSpacing = '-6px';
    const mw = ctx.measureText(WORD[m]).width; ctx.restore();
    txt(ctx, WORD[m], W / 2, 560, { f: ANTON, size: 200, c: K.yellow, a: 'center', sx: 920 / mw, sy: 1.55, ls: '-6px' });
  }
  ctx.globalAlpha = 1;
  // project the spiral once
  const pts = P3.map(p => cam(p)), iMe = Math.max(1, Math.round(S.me * N));
  // base spiral, far side pale, near side periwinkle
  for (const near of [false, true]) {
    ctx.globalAlpha = near ? 1 : 1 - tv * .8;
    Sh.runs(pts, 0, N, near).forEach(r => tex(ctx, r, near ? K.peri : K.periFar, 12, S.t));
  }
  // progress: green fill from the rim to where you are, outlined in charcoal so it reads on any texture
  for (const near of [false, true]) {
    ctx.globalAlpha = near ? 1 : .6;
    Sh.runs(pts, 0, iMe, near).forEach(r => { tex(ctx, r, K.ink, 16, S.t); tex(ctx, r, K.green, 12, S.t); });
  }
  ctx.globalAlpha = 1;
  const apex = pts[N]; ctx.fillStyle = K.ink; ctx.beginPath(); ctx.arc(apex.x, apex.y, 8, 0, 7); ctx.fill();
  const head = pts[iMe], par = cam(Sh.onSpiral(S.par));
  // parents keep their dot
  if (Core.isBeside(S)) { ctx.strokeStyle = K.ink; ctx.lineWidth = 2; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(head.x, head.y); ctx.lineTo(par.x, par.y); ctx.stroke(); ctx.setLineDash([]); }
  if (S.alive || S.t - S.deadAt < 1) {
    ctx.globalAlpha = (1 - tv) * (S.alive ? 1 : 1 - (S.t - S.deadAt));
    ctx.fillStyle = K.bg; ctx.strokeStyle = K.ink; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(par.x, par.y, 10, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = K.ink; ctx.beginPath(); ctx.arc(par.x, par.y, 4, 0, 7); ctx.fill();
    txt(ctx, 'my parents', par.x + 16, par.y - 10, { w: 800, size: 13, halo: 4 }); ctx.globalAlpha = 1;
  }
  txt(ctx, 'you', head.x, head.y + 24, { w: 800, size: 13, a: 'center', halo: 4 });
  // ---- the rim lane: the letters you need, always on the widest turn ----
  const live = S.phase !== 'done';
  if (w.up > 0 && live) {                        // HOLD ON: a row of letters along the rim
    for (let k = S.hold.seq.length - 1; k >= 0; k--) {
      const p = cam(Sh.onSpiral(Sh.uOf(Sh.LANE_UP - k * 58 * KS)));
      key(ctx, p, S.hold.seq[k], k === 0, w.up * (k ? (quiet ? .4 : Math.max(.55, 1 - k * .07)) : 1));
    }
  }
  if (w.side > 0) {                              // SECOND HAND: eight letters around the rim, and the hand
    const ringR = R + 4;
    ctx.strokeStyle = K.ink; ctx.lineWidth = 1.5; ctx.globalAlpha = w.side * .35; ctx.beginPath();
    for (let i = 0; i <= 72; i++) { const p = cam(Sh.onRing(0, i / 72 * TAU, ringR)); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); } ctx.stroke(); ctx.globalAlpha = 1;
    if (live) {
      const nx = Core.nextSlot(S);
      S.hand.slots.forEach((sl, i) => {
        const p = cam(Sh.onRing(0, Core.slotAng(i), ringR));
        if (sl.st === 1) { const a = Math.max(0, 1 - (S.t - sl.at) * 2.5); if (a) { ctx.globalAlpha = a * .5 * w.side; ctx.fillStyle = K.green; ctx.beginPath(); ctx.arc(p.x, p.y, 17 + (1 - a) * 10, 0, 7); ctx.fill(); ctx.globalAlpha = 1; } return; }
        if (sl.st === 2) { ctx.strokeStyle = K.ink; ctx.globalAlpha = .5 * w.side; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; return; }
        key(ctx, p, sl.k, i === nx, w.side * (quiet && i !== nx ? .45 : 1));
      });
    }
    const c0 = cam([0, 0, Sh.zed(0)]), tip = cam(Sh.onRing(0, S.hand.ang, R + 46));
    ctx.globalAlpha = w.side; ctx.strokeStyle = K.ink; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(c0.x, c0.y); ctx.lineTo(tip.x, tip.y); ctx.stroke();
    ctx.fillStyle = K.ink; ctx.beginPath(); ctx.arc(c0.x, c0.y, 6, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }
  if (w.down > 0) {                              // RUN-ON: upright words that always read left to right.
    // on this side of the spiral, left is toward the rim and right is toward the center:
    // the words you typed trail off toward the rim on the left; the tasks still to come stream in from the center on the right.
    const STEP = 15 * KS, A0 = Sh.LANE, tx = S.run.text;
    const glyph = (s, ch, alpha, size) => {
      if (ch === ' ' || alpha <= .02 || s < 0 || s > TOTAL * .82) return;
      const p = cam(Sh.onSpiral(Sh.uOf(s))); ctx.globalAlpha = alpha * (p.near ? 1 : .35);
      txt(ctx, ch, p.x, p.y, { w: 800, size: (size || 18) * KS, a: 'center', b: 'middle', halo: 4, fixed: 1 }); ctx.globalAlpha = 1;
    };
    for (let k = 0; k * STEP < A0; k++) {         // typed text, newest right beside the yellow letter
      const i = tx.length - 1 - k; if (i < 0) break;
      glyph(A0 - (k + 1.6) * STEP, tx[i], w.down * Math.max(.2, 1 - k / 70) * (i < S.run.owned ? .5 : 1));
    }
    if (live) {
      const rest = (Core.target(S).slice(S.run.cur) + ' ' + S.run.queue.slice(1).join(' ')).replace(/  +/g, ' ');
      for (let j = 1; j < 90 && j < rest.length; j++) glyph(A0 + (j + .6) * STEP, rest[j], w.down * Math.max(.12, .75 - j / 110) * (j > 24 ? 1 - tv : 1), Math.max(11, 18 - j / 10));
      const p = cam(Sh.onSpiral(Sh.uOf(A0))); ctx.globalAlpha = w.down;
      ctx.fillStyle = S.run.err ? K.peri : K.yellow; ctx.strokeStyle = K.ink; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(p.x - 16 * KS, p.y - 18 * KS, 32 * KS, 36 * KS, 8); ctx.fill(); ctx.stroke();
      txt(ctx, rest[0] === ' ' ? '␣' : rest[0], p.x, p.y + 1, { f: EXT, w: 900, size: 19 * KS, a: 'center', b: 'middle' }); ctx.globalAlpha = 1;
    }
  }
  // ---- corners ----
  txt(ctx, 'one spiral, three turns', 36, 40, { w: 700, size: 14, c: K.mut });
  txt(ctx, 'Spiraling in Time', 34, 112, { f: ANTON, size: 62, sy: 1.25, ls: '-1px' });
  const [lab, val] = { up: ['pushed back', f1(S.hold.score)], side: ['kept up', String(S.hand.hits)], down: ['words', String(S.run.words)] }[S.mode];
  // the climbing number, in a periwinkle pill set in the same face as "beside them"
  const pw = pill(ctx, 34, 548, [[lab, 17], [val + ' ▲', 34]]);
  if (S.combo > 1) txt(ctx, `×${S.combo}`, 34 + pw + 14, 588, { f: BODONI, it: 1, w: 700, size: 32 });
  txt(ctx, 'me', 780, 40, { w: 800, size: 14, a: 'right', c: K.mut });
  txt(ctx, f1(A.me), 780, 86, { f: EXT, w: 900, size: 36, a: 'right', ls: '-2px' });
  txt(ctx, `${{ up: 'pull', side: 'tempo', down: 'drain' }[S.mode]} ×${Core.F(S).toFixed(1)}`, 780, 108, { w: 700, size: 13, a: 'right', c: K.mut });
  ctx.globalAlpha = S.alive ? 1 - tv : 1;
  txt(ctx, 'my parents', 924, 40, { w: 800, size: 14, a: 'right', c: K.mut });
  txt(ctx, S.alive ? f1(A.par) : '—', 924, 86, { f: EXT, w: 900, size: 36, a: 'right', ls: '-2px' });
  if (!S.alive) txt(ctx, f1(A.par), 924, 108, { w: 700, size: 13, a: 'right', c: K.mut });
  ctx.globalAlpha = 1;
  const hint = S.phase === 'ready' ? { up: 'type the yellow letter to begin', side: 'type the yellow letter to begin', down: 'type the first word to begin' }[S.mode]
    : S.phase === 'play' ? { up: 'type the yellow letter to push back', side: 'press each letter as the hand reaches it', down: 'type the words on the rim' }[S.mode] : '';
  if (hint && !view.noHint) txt(ctx, view.small ? hint : hint + '  ·  swipe to turn', 924, view.small ? 520 : 600, { w: 700, size: 14, a: 'right', c: K.mut });
  if (S.phase === 'done') {
    ctx.fillStyle = 'rgba(253,255,247,.94)'; ctx.fillRect(0, 0, W, H);
    ctx.font = `400 96px ${ANTON}`; const tw = ctx.measureText('THEY REACHED THE CENTER').width;
    txt(ctx, 'THEY REACHED THE CENTER', W / 2, 270, { f: ANTON, size: 96, sx: Math.min(1, 860 / tw), sy: 1.35, a: 'center', ls: '-2px' });
    const parts = [[['pushed back', 15], [f1(S.hold.score), 22]], [['kept up', 15], [String(S.hand.hits), 22]], [['words', 15], [String(S.run.words), 22]]];
    const widths = parts.map(p => pill(ctx, 0, 0, p, true)), gap = 14, total = widths.reduce((a, b) => a + b, 0) + gap * 2;
    let px = W / 2 - total / 2; parts.forEach((p, i) => { pill(ctx, px, 304, p); px += widths[i] + gap; });
    const mm = Math.floor(S.beside / 60), ss = String(Math.round(S.beside % 60)).padStart(2, '0'), bt = `beside them ${mm}:${ss}`;
    ctx.font = `900 22px ${EXT}`; const bw = ctx.measureText(bt).width + 40;
    ctx.fillStyle = K.green; ctx.strokeStyle = K.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(W / 2 - bw / 2, 360, bw, 50, 25); ctx.fill(); ctx.stroke();
    txt(ctx, bt, W / 2, 386, { f: EXT, w: 900, size: 22, a: 'center', b: 'middle' });
    if (!view.noHint) txt(ctx, 'type any letter to start again', W / 2, 460, { w: 700, size: 14, a: 'center', c: K.mut });
  }
}
function tipAt(S, x, y) {
  const cam = Sh.camera(S.psi ?? PSI[S.mode]), head = cam(Sh.onSpiral(S.me)), par = cam(Sh.onSpiral(S.par)), apex = cam(Sh.onSpiral(1));
  if (Math.hypot(x - head.x, y - head.y) < 20) return 'you: the green is how far time has carried you';
  if (S.alive && Math.hypot(x - par.x, y - par.y) < 18) return 'your parents. they don\'t push back.';
  if (Math.hypot(x - apex.x, y - apex.y) < 20) return 'the center. every path ends here.';
  if (x < 320 && y > 515) return 'goes up with every hit. your age still counts.';
  if (x > 660 && x < 790 && y < 115) return 'your age. the harder you push, the harder time pulls.';
  if (x > 800 && y < 115) return S.alive ? 'their age. their pace never changes.' : 'they reached the center.';
  return '';
}
G.Draw = { W, H, K, PSI, draw, tipAt };
})(typeof window !== 'undefined' ? window : globalThis);
