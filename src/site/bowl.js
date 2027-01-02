// Bowling sa Barangay: ten pins on a wooden lane in the middle of the street. In 2D, but every place on the lane is a real one, so the camera can run after the ball.
// The phone is your arm: hold the button, swing it forward, and the ball goes. Everybody bowls in turn, with the real scoring: a strike counts the next two balls too.
// x: across the lane, 0 in the middle. z: along the lane, 0 at the red line. y: up. One unit is about as long as half a real metre.
(globalThis.MV ||= {}).bowl = 2;
const Bowl = K => {
  const { W, H, TAU, rnd, clamp, COL, label, rr, calm, say, burst, CAST, CAM, L, corners, touch } = K, { ink, flat, line, dot, C } = L, hyp = Math.hypot, abs = Math.abs, sin = Math.sin, cos = Math.cos, INK = '#1d1a16', SUN = '#ffc917', lerp = (a, b, t) => a + (b - a) * t, r3 = v => Math.round(v * 1e3) / 1e3;
  const LEN = 12, HALF = 1.05, GUT = .32, BR = .22, PR = .12, PH = .78, GAP = .61, PIT = LEN + 2.3, STAND = .8, WAIT = 30, HOOK = 3.1, TURN = .085, SWAY = .07;
  // Computer players. off: how far beside its goal a ball ends up, on average
  const LV = [{ off: .36, pw: [.25, .6] }, { off: .22, pw: [.4, .7] }, { off: .13, pw: [.5, .8] }, { off: .075, pw: [.6, .85] }];
  const snd = (s, k, r = 1) => say(s, k, r), finger = p => p.tp || p.pid === 'kb' && (touch() || p.byMouse), own = p => p.pid === 'kb' || p.tp, TR = new WeakMap();

  /* ---------- the score, as in any bowling hall ---------- */
  const sum = a => a.reduce((x, y) => x + y, 0), isX = f => f[0] === 10, isS = f => f.length > 1 && f[0] < 10 && f[0] + f[1] === 10;
  // The running total after each frame, or null where a strike or a spare still waits for its next balls. The last one is everything so far
  function card(fr, NF) {
    const out = []; let t = 0, open = 0; for (let i = 0; i < NF; i++) { const f = fr[i] || [], n = []; for (let j = i + 1; j < NF && n.length < 2; j++) n.push(...(fr[j] || [])); const last = i === NF - 1, need = last ? 0 : isX(f) ? 2 : isS(f) ? 1 : 0; t += sum(f) + sum(n.slice(0, need)); if (n.length < need || !full(f, last)) open = 1; out.push(open ? null : t); } out.push(t); return out;
  }
  const full = (f, last) => last ? f.length > 2 || f.length === 2 && f[0] < 10 && f[0] + f[1] < 10 : isX(f) || f.length > 1;

  /* ---------- turns ---------- */
  const rack = s => { s.pins = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) s.pins.push({ x: (i - r / 2) * GAP + rnd(-.022, .022), z: LEN + r * GAP * .866 + rnd(-.022, .022), vx: 0, vz: 0, a: 0, w: 0, d: 0, y: 0, up: 1, out: 0, n: s.pins.length }); };
  const enter = (s, p) => Object.assign(p, { fr: [], score: 0, x0: 0, aim: 0, ch: 0, xs: 0, sp: 0, hit: 0, n: 0, pow: 0, up: 0, r: LV[clamp(s.cpu ?? 1, 0, 3)], sw: null, last: -1 });
  function turn(s) { s.p = s.ps[s.i]; if (!s.p.fr[s.f]) s.p.fr[s.f] = []; rack(s); ready(s); s.hi = 1.5; }
  function ready(s) { const p = s.p; s.ph = 'aim'; s.pt = 0; s.b = null; s.plan = null; p.sw = null; p.pow = p.up = 0; if (p.bot) plan(s, p); else if (own(p)) { p.x0 = 0; p.aim = 0; } TR.delete(p); }
  function next(s) {
    const p = s.p, f = p.fr[s.f], last = s.f === s.nf - 1; if (!full(f, last)) { const k = f.length, again = last && (isX(f) && (k === 1 || f[1] === 10) || isS(f)); if (again) rack(s); else s.pins = s.pins.filter(q => q.up); return ready(s); }
    if (++s.i >= s.ps.length) { s.i = 0; s.f++; } if (s.f >= s.nf) { s.end = 1; s.ph = 'over'; return; } turn(s);
  }
  // pw: 0 to 1, ang: to the side, spin: -1 curves left, 1 right
  function roll(s, x, ang, pw, spin) { const v = 8 + clamp(pw, 0, 1) * 9; s.ph = 'roll'; s.pt = 0; s.late = 0; s.first = 0; s.b = { x, z: .2, vx: sin(ang) * v, vz: cos(ang) * v, v, sp: clamp(spin, -1, 1), r: 0, y: 0, g: 0 }; s.was = s.pins.filter(q => q.up).length; s.x1 = x; s.p.n++; snd(s, 'thud', .8); snd(s, 'whoosh'); }
  const lay = z => clamp((z - LEN * .28) / (LEN * .6), 0, 1); // the boards are oiled at first, so a curve only bites later on
  const ends = (x, ang, pw, sp, zt) => { const v = 8 + pw * 9; let vx = sin(ang) * v, z = .2; const vz = cos(ang) * v; while (z < zt) { vx += sp * HOOK * lay(z) / 60; x += vx / 60; z += vz / 60; } return x; };
  const solve = (x, tx, pw, sp, zt) => { let a = 0; for (let i = 0; i < 4; i++) a += (tx - ends(x, a, pw, sp, zt)) / zt; return a; };
  function plan(s, p) {
    const r = p.r, up = s.pins.filter(q => q.up), pw = rnd(...r.pw), sp = rnd(-.5, .5); let tx, tz; if (up.length > 8) { tx = sp > 0 ? -.15 : .15; tz = LEN - .2; } else { const F = [...up].sort((a, b) => a.z - b.z)[0], m = up.reduce((q, o) => q + o.x, 0) / up.length; tx = F.x + clamp((F.x - m) * .7, -.16, .16); tz = F.z - .25; }
    const x = clamp(-sp * .5 + rnd(-.2, .2), -STAND, STAND), g = (rnd(-1, 1) + rnd(-1, 1) + rnd(-1, 1)) * r.off; s.plan = { x, a: solve(x, tx + g, pw, sp, tz), pw, sp, at: rnd(1.1, 1.9) };
  }

  /* ---------- the ball and the pins ---------- */
  function knock(s, q, sp) { if (!q.up) return; q.up = 0; q.d = Math.atan2(q.vx, q.vz) + rnd(-.25, .25); q.w = clamp(1.6 + sp * 1.1, 2.2, 9); s.fell = (s.fell || 0) + 1; }
  function bump(s, dt) {
    const b = s.b, P = s.pins;
    if (b && !b.g) for (const q of P) if (!q.out) { // the ball is more than four times as heavy as a pin
      const len = PH * sin(q.a), dx = sin(q.d), dz = cos(q.d), u = len > .05 ? clamp(((b.x - q.x) * dx + (b.z - q.z) * dz) / len, 0, 1) : 0, X = q.x + dx * len * u, Z = q.z + dz * len * u, ex = X - b.x, ez = Z - b.z, l = hyp(ex, ez) || .01, R = BR + PR; if (l >= R) continue;
      const n = [ex / l, ez / l], v = (b.vx - q.vx) * n[0] + (b.vz - q.vz) * n[1]; if (q.up && !s.first) { s.first = 1; snd(s, 'clack', .8); s.shake = clamp(b.v / 50, .1, .3); } if (v > 0) { const j = 1.5 * v; q.vx += n[0] * j * .84; q.vz += n[1] * j * .84; const k = q.up ? .17 : .06; b.vx -= n[0] * j * k; b.vz -= n[1] * j * k; if (q.up) { knock(s, q, j); if (s.fell % 2) snd(s, 'clack', rnd(.95, 1.5)); } } q.x += n[0] * (R - l); q.z += n[1] * (R - l);
    }
    for (const q of P) {
      if (q.out) continue; if (q.up) continue; // standing pins do not move by themselves
      q.w += 9 * sin(q.a) * dt; q.a += q.w * dt; if (q.a > Math.PI / 2) { q.a = Math.PI / 2; if (q.w > 1) q.w = 0; } const f = Math.exp(-dt * (q.a > 1.5 ? 2.1 : 1.1)); q.vx *= f; q.vz *= f; q.x += q.vx * dt; q.z += q.vz * dt;
      if (abs(q.x) > HALF + GUT) { q.x = clamp(q.x, -HALF - GUT, HALF + GUT); q.vx *= -.55; } if (q.z > PIT) { q.out = 1; continue; }
      const sp = hyp(q.vx, q.vz), len = PH * sin(q.a), dx = sin(q.d), dz = cos(q.d), tip = q.a < 1.55 ? q.w * PH * cos(q.a) : 0; if (sp < .1 && tip < .1) continue;
      for (const o of P) { if (o === q || !o.up) continue; const u = len > .05 ? clamp(((o.x - q.x) * dx + (o.z - q.z) * dz) / len, 0, 1) : 0, ex = o.x - q.x - dx * len * u, ez = o.z - q.z - dz * len * u, l = hyp(ex, ez) || .01; if (l >= PR * 2) continue; const n = [ex / l, ez / l], v = (q.vx + dx * tip * u) * n[0] + (q.vz + dz * tip * u) * n[1]; if (v < .25) continue; const j = v * .82; o.vx = n[0] * j; o.vz = n[1] * j; q.vx -= n[0] * j * .5; q.vz -= n[1] * j * .5; if (j > .5) { knock(s, o, j); if (s.fell % 2) snd(s, 'clack', rnd(1, 1.6)); } else o.vx = o.vz = 0; }
    }
    if (!b || b.out) return; if (!b.g) { b.vx += b.sp * HOOK * lay(b.z) * dt * (b.z < LEN ? 1 : 0); if (abs(b.x) > HALF && b.z < LEN + 1.9) { if (s.p.hk) { b.x = clamp(b.x, -HALF, HALF); b.vx *= -.6; } else { b.g = Math.sign(b.x); if (b.z < LEN - .1) snd(s, 'thud', .6); b.vx = 0; } } } else { b.x = lerp(b.x, b.g * (HALF + GUT / 2), Math.min(1, dt * 14)); b.y = lerp(b.y, -.16, Math.min(1, dt * 12)); }
    b.x += b.vx * dt; b.z += b.vz * dt; b.r += b.vz * dt / BR; if (b.z > PIT) { b.out = 1; snd(s, 'thud', .7); }
  }
  function count(s) {
    const p = s.p, n = s.was - s.pins.filter(q => q.up).length, f = p.fr[s.f], k = f.length, last = s.f === s.nf - 1, clean = s.was === 10; f.push(n); p.last = n; p.hit += n; const c = card(p.fr, s.nf); p.score = c[c.length - 1];
    const strike = clean && n === 10, spare = !clean && s.was === n; if (strike) { p.xs++; p.run = (p.run || 0) + 1; } else { if (spare) p.sp++; if (clean) p.run = 0; } s.ph = 'show'; s.pt = 0; s.kind = strike ? 2 : spare ? 1 : n ? 0 : -1;
    s.say = strike ? ['Strike!', 'Strike ulit!', 'Tatlong sunod!', 'Walang makapigil!'][Math.min(p.run - 1, 3)] : spare ? 'Spare!' : !n ? s.b.g ? 'Kanal!' : 'Wala!' : n === 9 ? 'Sayang, one left!' : n + (n === 1 ? ' pin' : ' pins'); p.mood = strike || spare ? 1 : n < 3 ? 2 : 0;
    if (strike) { snd(s, 'cheer'); snd(s, 'win'); for (let i = 0; i < 3; i++) burst(s, W / 2 + (i - 1) * 260, 330, [SUN, COL[p.ci][0], '#fff'][i], 22, 560); } else if (spare) { snd(s, 'cheer'); snd(s, 'gold'); burst(s, W / 2, 330, SUN, 22, 480); } else if (!n) snd(s, 'aww'); else snd(s, n > 6 ? 'ding' : 'click');
  }

  /* ---------- a finger or a mouse: flick the ball up the lane. The keyboard: hold space for power ---------- */
  function flick(s, p, dt) {
    const x = (clamp(p.ax || 0, -1, 1) + 1) / 2 * W, y = (clamp(p.ay || 0, -1, 1) + 1) / 2 * H; let q = TR.get(p);
    if (p.h && !q) { TR.set(p, q = { L: [[x, y, s.t]], x, y, sx: p.x0 }); return; } if (!q) return; const Q = q.L, l = Q[Q.length - 1]; if (p.h && (l[0] !== x || l[1] !== y)) { Q.push([x, y, s.t]); while (Q.length > 2 && s.t - Q[0][2] > .3) Q.shift(); }
    if (p.h && q.y - y < 46) { p.x0 = clamp(q.sx + (x - q.x) / 200, -STAND, STAND); if (y > q.y) q.y = y; } const e = Q[Q.length - 1]; if (p.h && q.y - y < 330) return; TR.delete(p); if (p.h) { q.L = []; }
    let i = Q.length - 1; while (i > 0 && e[2] - Q[i - 1][2] < .16) i--; const a = Q[i], t = Math.max(.03, e[2] - a[2]), up = a[1] - e[1], v = hyp(e[0] - a[0], up) / t; if (q.y - e[1] < 70 || up < 30 || v < 380 || s.t - e[2] > .2) return;
    const m = Q[i + (Q.length - 1 - i >> 1)], d = Math.atan2(e[0] - a[0], up), d1 = Math.atan2(m[0] - a[0], Math.max(8, a[1] - m[1])), d2 = Math.atan2(e[0] - m[0], Math.max(8, m[1] - e[1])), bend = m === a || m === e ? 0 : d2 - d1;
    throwIt(s, p, { pw: clamp((v - 380) / 2600, .05, 1), path: clamp(d / .6, -1.6, 1.6), spin: abs(bend) < .14 ? 0 : clamp(bend / .9, -1, 1) });
  }
  function keysOf(s, p, dt) { if (p.h) { p.up += dt; p.pow = 1 - abs(1 - (p.up / .9) % 2); p.curve = clamp((p.curve || 0) + (p.x || 0) * dt * 1.6, -1, 1); } else if (p.up > .06) { const pw = p.pow, c = p.curve || 0; p.up = p.pow = p.curve = 0; throwIt(s, p, { pw: .1 + pw * .9, path: 0, spin: c }); } else { p.up = p.curve = 0; p.x0 = clamp(p.x0 + (p.x || 0) * dt * .9, -STAND, STAND); p.aim = clamp(p.aim - (p.y || 0) * dt * .9, -1, 1); } }
  function throwIt(s, p, w) { const pw = w.pw; if (p.hk) { const sp = .2; return roll(s, p.x0, solve(p.x0, -.14, pw, sp, LEN - .2), pw, sp); } roll(s, p.x0, p.aim * TURN + w.path * SWAY, pw, w.spin); }

  const T = {
    ...Games.bowl, tune: () => 'bowl',
    init(s) { Object.assign(s, { nf: s.ps.length < 5 ? 5 : 3, f: 0, i: 0, end: 0, fell: 0, was: 10, kind: 0, say: '', b: null, plan: null }); for (const p of s.ps) enter(s, p); if (!s.ps.length) { s.end = 1; return; } turn(s); },
    late(s, p) { enter(s, p); for (let i = 0; i < s.f; i++) p.fr.push([0, 0]); },
    idle(s, M) { for (const [p, q] of M) if (q) T.link(p, q); }, link(p, q) { p.on = own(p) || q.rr ? 1 : 0; if (!own(p)) { p.x0 = clamp(p.ax || q.ax || 0, -1, 1) * STAND; p.aim = clamp(p.ay || q.ay || 0, -1, 1); } },
    step(s, dt) {
      if (s.end || !s.p) { s.end = 1; return; } s.pt += dt; if (s.hi > 0) s.hi -= dt; for (const p of s.ps) { if (p.ch > 0) p.ch -= dt; if (p !== s.p) p.sw = null; } const p = s.p;
      if (s.ph === 'aim') {
        if (p.bot) { if (!s.plan) plan(s, p); const q = s.plan; p.x0 += (q.x - p.x0) * Math.min(1, dt * 4); p.aim += (clamp(q.a / TURN, -1, 1) - p.aim) * Math.min(1, dt * 4); if (s.pt > q.at) roll(s, q.x, q.a, q.pw, q.sp); return; }
        if (s.pt < .25) { p.sw = null; return; } if (p.sw) { const w = p.sw; p.sw = null; return throwIt(s, p, { pw: w.pw, path: (w.path ?? w.aim ?? 0) * 1.6, spin: w.spin || 0 }); } if (own(p)) finger(p) ? flick(s, p, dt) : keysOf(s, p, dt); if (s.ph === 'aim' && s.pt > WAIT) throwIt(s, p, { pw: .5, path: rnd(-.5, .5), spin: 0 });
      } else if (s.ph === 'roll') {
        p.sw = null; for (let i = 0; i < 4; i++) bump(s, dt / 4); const b = s.b; if (p.hk && s.first) for (const q of s.pins) if (q.up && hyp(q.x - b.x, q.z - b.z) < 1.1 + s.late) { q.vx = (q.x - b.x) * 3; q.vz = 3; knock(s, q, 3); }
        if (b.z > LEN - .4) s.late += dt; const still = s.pins.every(q => q.up || q.out || q.a > 1.5 && hyp(q.vx, q.vz) < .5); if (b.out && (s.late > 3 || s.late > .9 && still)) count(s);
      } else if (s.ph === 'show' && s.pt > (s.kind > 1 ? 2.3 : 1.6)) next(s);
    },
    act(s, p, k) { if (k === 'ch' && !(p.ch > 0) && s.p !== p) { p.ch = 1.4; snd(s, 'cheer', rnd(.9, 1.3)); } },
    done: s => s.end, rank: s => [...s.ps].sort((a, b) => b.score - a.score || b.xs - a.xs || b.hit - a.hit), champs(s) { const m = Math.max(...s.ps.map(p => p.score)), q = s.ps.filter(p => p.score === m); return q.length === 1 ? q : []; }, place: (p, s) => 1 + s.ps.filter(q => q.score > p.score).length,
    title(s) { const c = T.champs(s); return c.length ? c[0].nm + ' wins with ' + c[0].score + '!' : 'It’s a draw'; }, res: p => p.score + ' points, ' + p.xs + (p.xs === 1 ? ' strike, ' : ' strikes, ') + p.sp + (p.sp === 1 ? ' spare' : ' spares'), hud: p => p.score, ready: () => 1,
    stat(p, s) { if (!s || !s.p) return ''; if (s.p === p) return s.ph === 'aim' ? 'Your turn! Frame ' + (s.f + 1) + ' of ' + s.nf : s.ph === 'show' ? s.say : 'There it goes…'; const n = (s.ps.indexOf(p) - s.i + s.ps.length) % s.ps.length; return n === 1 ? 'You are next!' : s.p.nm + ' is bowling'; },
    // For the phone: [1 your turn, 2 and you can throw now, balls thrown, pins of the last one, points, strikes, spares, which pins still stand (one bit each), what it was (2 strike, 1 spare, 0, -1 nothing), frame, on a cheer]
    own: (p, s) => [s.p === p ? s.ph === 'aim' ? 2 : 1 : 0, p.n, p.last, p.score, p.xs, p.sp, s.p === p ? s.pins.reduce((m, q) => m | (q.up ? 1 << q.n : 0), 0) : 0, s.p === p && s.ph === 'show' ? s.kind : 0, s.f + 1, s.nf], actOn: (o, i) => !o[0], actName: () => 'Cheer',
    calib(c, s, Q, big) { if (big) { c.fillStyle = '#1d1a1673'; c.fillRect(-W, -H, W * 3, H * 3); label(c, 'Arms ready?', W / 2, 180, 110, SUN); label(c, 'Finish the quick setup on your phone', W / 2, 270, 42); } const n = Q.length; Q.forEach((q, i) => { const k = Math.min(1, 3.6 / n), x = W / 2 + (i - (n - 1) / 2) * 420 * k, y = big ? 700 : 760; c.save(); c.translate(x, y); c.scale(k, k); rr(c, -190, -34, 380, 68, 34, INK); rr(c, -184, -28, 368, 56, 28, COL[q.p.ci][0]); label(c, q.p.nm + ' is getting ready', 0, 2, 28); c.restore(); }); },
    bg(c, v, vn) { const E = [V.z, V.y]; V.z = -5.2; V.y = 2.9; hall(c, vn); [V.z, V.y] = E; },
    // While the camera stands still, the street and the lane are the still picture from bg. When it follows the ball they are drawn anew each time
    sheet(s, b) { const E = look(s); E.rest = E.z === -5.2; return b; }, draw
  };

  /* ---------- drawing ---------- */
  const F = 1050, HOR = 300, V = { z: -5.2, y: 2.9 }, eye = new WeakMap(), near = () => V.z + .55, pr = (x, y, z) => { const k = F / Math.max(.3, z - V.z); return [W / 2 + x * k, HOR + (V.y - y) * k, k]; };
  const quad = (c, f, x0, x1, z0, z1, y = 0) => { z0 = Math.max(z0, near()); if (z1 <= z0) return; const a = pr(x0, y, z0), b = pr(x1, y, z0), d = pr(x1, y, z1), e = pr(x0, y, z1); c.fillStyle = f; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.fill(); };
  const seam = (c, f, w, x, z0, z1) => { z0 = Math.max(z0, near()); if (z1 <= z0) return; const a = pr(x, 0, z0), b = pr(x, 0, z1), A = a[2] * w / 2, B = b[2] * w / 2; c.fillStyle = f; c.beginPath(); c.moveTo(a[0] - A, a[1]); c.lineTo(a[0] + A, a[1]); c.lineTo(b[0] + B, b[1]); c.lineTo(b[0] - B, b[1]); c.fill(); };
  const BACK = {}; function street(c, vn) { // the campus corner far behind the lane. It comes closer as the camera follows the ball
    const k = corners().FLOOR[vn] ? vn : 'espana'; let v = BACK[k]; if (!v) { for (const q in BACK) delete BACK[q]; v = BACK[k] = document.createElement('canvas'); v.width = W; v.height = 700; corners().draw(v.getContext('2d'), k, {}); }
    const far = PIT + 3.5, y = pr(0, 0, far)[1], z = 1 + (1 - (far - V.z) / (far + 5.2)) * .9; c.drawImage(v, 0, 0, W, 664, W / 2 - W * z / 2, y - 664 * z, W * z, 664 * z); return y;
  }
  const CAMP = { espana: ['#5b4b86', '#4b3d74', '#3b2f63'], diliman: ['#8d8799', '#7b7589', '#6a6478'], katipunan: ['#4a5688', '#3f4a78', '#343e68'], taft: ['#77718a', '#686279', '#595369'] };
  // Where the camera is: behind the player, then after the ball. Once per moment, however often it's asked
  function look(s) {
    const E = eye.get(s) || { z: -5.2, y: 2.9, t: s.t }; eye.set(s, E); const dt = clamp(s.t - E.t, 0, .1), b = s.b, run = b && s.ph !== 'aim', tz = run ? clamp((b.out ? LEN : b.z) - 5.4, -5.2, LEN - 5.1) : -5.2, k = run ? 1 - Math.exp(-dt * 9) : 1 - Math.exp(-dt * 6);
    E.t = s.t; E.z += (tz - E.z) * k; if (abs(E.z - tz) < .004) E.z = tz; E.y = lerp(2.9, 2.25, clamp((E.z + 5.2) / 12, 0, 1)); V.z = E.z; V.y = E.y; return E;
  }
  function hall(c, vn) {
    const gy = street(c, vn), P = CAMP[vn] || CAMP.espana; c.fillStyle = P[0]; c.fillRect(0, gy - 1, W, H - gy + 1); for (let z = -6; z < PIT + 3; z += 2) quad(c, P[1], -30, 30, z, z + 1); c.fillStyle = INK; c.fillRect(0, gy - 4, W, 6);
    const X = HALF + GUT, z1 = PIT + .2; quad(c, '#1d1a1644', -X - .5, X + .5, -4, z1); quad(c, INK, -X - .16, X + .16, -4, z1); for (const q of [-1, 1]) { quad(c, CAM.LIST[vn]?.c || C.red, Math.min(q * X, q * (X + .11)), Math.max(q * X, q * (X + .11)), -4, z1); quad(c, '#4a3a52', Math.min(q * HALF, q * X), Math.max(q * HALF, q * X), 0, z1); quad(c, '#33283c', Math.min(q * (HALF + .1), q * (X - .07)), Math.max(q * (HALF + .1), q * (X - .07)), 0, z1); }
    quad(c, '#d99a55', -X, X, -4, 0); quad(c, '#efbd78', -HALF, HALF, 0, z1); for (let i = 0; i < 7; i += 2) quad(c, '#f6cb8c', -HALF + i * .3, -HALF + (i + 1) * .3, 0, z1); for (let i = 1; i < 7; i++) seam(c, '#b9803f', .012, -HALF + i * .3, 0, z1); quad(c, '#fff6e055', -.16, .12, 0, z1);
    quad(c, INK, -X, X, -.1, .06); quad(c, C.red, -X, X, -.07, .03); for (let i = -2; i < 3; i++) { const z = 3.6 - abs(i) * .5, a = pr(i * .36, 0, Math.max(near(), z)), b = pr(i * .36, 0, z + .7); if (z < near()) continue; c.fillStyle = '#a8452c'; c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(a[0] + a[2] * .07, a[1]); c.lineTo(a[0] - a[2] * .07, a[1]); c.fill(); }
    frameOf(c, vn);
  }
  function frameOf(c, vn) { // the house where the pins live
    const [x0, yb, k] = pr(-1.75, 0, PIT + .2), x1 = pr(1.75, 0, PIT + .2)[0], up = y => yb - y * k, w = x1 - x0, l = Math.max(3, k * .05), Q = CAM.LIST[vn] || CAM.LIST.espana; c.fillStyle = INK; c.fillRect(x0 - l, up(2.5) - l, w + 2 * l, k * 2.5 + l); c.fillStyle = '#3a2c48'; c.fillRect(x0 + k * .26, up(1.45), w - k * .52, k * 1.45); c.fillStyle = '#2a1f38'; c.fillRect(x0 + k * .26, up(1.45), w - k * .52, k * .3);
    c.fillStyle = Q.d; c.fillRect(x0, up(1.45), k * .26, k * 1.45); c.fillRect(x1 - k * .26, up(1.45), k * .26, k * 1.45); c.fillStyle = Q.c; c.fillRect(x0, up(2.5), w, k * 1.05); c.fillStyle = INK; c.fillRect(x0, up(1.47), w, l);
    c.font = K.font(k * .34); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = k * .09; c.strokeStyle = INK; c.strokeText('Bowling sa Barangay', W / 2, up(1.98), w * .94); c.fillStyle = '#fff'; c.fillText('Bowling sa Barangay', W / 2, up(1.98), w * .94);
  }
  function bulbs(c, s) { const [x0, yb, k] = pr(-1.75, 0, PIT + .2), w = pr(1.75, 0, PIT + .2)[0] - x0; for (let i = 0; i < 13; i++) { const x = x0 + w * (i + .5) / 13, on = calm || (Math.floor(s.t * 3) + i) % 2; for (const y of [2.42, 1.55]) dot(c, x, yb - y * k, k * .045, on ? '#fff3b0' : '#ffffff66'); } }
  // A pin from its foot to its head, also when it lies down. Its eyes follow what is coming
  const body = (c, o = 0) => { c.beginPath(); c.moveTo(-.055 - o, o); c.bezierCurveTo(-.15 - o, -.16, -.14 - o, -.33, -.055 - o, -.5); c.bezierCurveTo(-.035 - o, -.56, -.075 - o, -.6, -.072 - o, -.68); c.bezierCurveTo(-.06 - o, -.8 - o, .06 + o, -.8 - o, .072 + o, -.68); c.bezierCurveTo(.075 + o, -.6, .035 + o, -.56, .055 + o, -.5); c.bezierCurveTo(.14 + o, -.33, .15 + o, -.16, .055 + o, o); c.closePath(); };
  function pin(c, s, q, i) {
    if (q.out) return; const a = pr(q.x, .02, q.z), h = [q.x + sin(q.d) * sin(q.a) * PH, .1 * sin(q.a) + cos(q.a) * PH, q.z + cos(q.d) * sin(q.a) * PH], b = pr(...h), k = a[2], dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy), e = Math.max(.3, l / (k * PH)), sk = calm || s.ph !== 'roll' || !q.up || !s.b || s.b.g ? 0 : clamp(1 - (q.z - s.b.z) / 5, 0, 1); dot(c, a[0], a[1] + k * .01, k * .15, '#1d1a1633', k * .05);
    c.save(); c.translate(a[0] + (sk ? sin(s.t * 60 + i * 2) * k * .012 * sk : 0), a[1]); c.rotate(l > 2 ? Math.atan2(dx, -dy) : 0); c.scale(k, k * e); c.fillStyle = INK; body(c, .026); c.fill(); c.fillStyle = '#fff6e0'; body(c); c.fill(); c.save(); c.clip(); c.fillStyle = '#e6d5b8'; c.fillRect(-.2, -.8, .1, .9); c.fillStyle = C.red; c.fillRect(-.2, -.56, .4, .045); c.fillRect(-.2, -.48, .4, .045); c.restore();
    const ko = !q.up, B = s.b ? clamp((s.b.x - q.x) * .03, -.02, .02) : 0; if (e > .55) { c.strokeStyle = c.fillStyle = INK; c.lineWidth = .018; c.lineCap = 'round'; for (const g of [-1, 1]) { const x = g * .048 + B, y = -.3; c.beginPath(); if (ko) { c.moveTo(x - .022, y - .022); c.lineTo(x + .022, y + .022); c.moveTo(x + .022, y - .022); c.lineTo(x - .022, y + .022); c.stroke(); } else { c.ellipse(x, y, .02 + sk * .008, .028 + sk * .012, 0, 0, TAU); c.fill(); } } c.beginPath(); if (ko || sk > .2) { c.ellipse(B, -.215, .02, .02 + sk * .012, 0, 0, TAU); c.fill(); } else { c.arc(B, -.245, .03, .3, Math.PI - .3); c.stroke(); } }
    if (i === 0) { c.fillStyle = INK; c.beginPath(); c.ellipse(0, -.72, .19, .06, 0, 0, TAU); c.fill(); c.fillStyle = '#e0ac62'; c.beginPath(); c.ellipse(0, -.725, .165, .04, 0, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.moveTo(-.125, -.735); c.lineTo(0, -.9); c.lineTo(.125, -.735); c.fill(); c.fillStyle = '#efc98a'; c.beginPath(); c.moveTo(-.09, -.74); c.lineTo(0, -.865); c.lineTo(.09, -.74); c.fill(); } c.restore();
  }
  function ball(c, x, y, R, col, r, t = 0) { dot(c, x, y, R * 1.12, INK); dot(c, x, y, R, col); c.save(); c.beginPath(); c.arc(x, y, R, 0, TAU); c.clip(); dot(c, x - R * .25, y + R * .5, R * .95, '#1d1a1630'); dot(c, x + R * .05, y - R * .12, R * .92, col); const u = cos(r), v = sin(r); if (v > -.2) for (const [a, b] of [[-.2, -.1], [.2, -.1], [0, .2]]) dot(c, x + R * (a + t * .3), y - R * (u * .75 + b * v), R * .13, INK, R * .13 * Math.max(.3, v)); c.restore(); dot(c, x + R * .38, y - R * .45, R * .17, '#ffffffaa'); }
  const PO = { hold: [[-20, -58], [52, -46], [-16, 0], [18, 0], .03], back: [[16, -84], [-44, -34], [-26, 0], [26, 0], .18], go: [[-40, -70], [62, -42], [-50, 0], [34, 0], .3], end: [[-44, -66], [46, -120], [-46, 0], [30, 0], .12], cheer: [[-40, -128], [42, -130], [-18, 0], [18, 0], 0], sad: [[-26, -34], [26, -34], [-16, 0], [16, 0], .1], stand: [[-32, -46], [32, -46], [-16, 0], [16, 0], 0] };
  const mix = (a, b, t) => a.map((v, i) => Array.isArray(v) ? v.map((q, j) => lerp(q, b[i][j], t)) : lerp(v, b[i], t));
  function bowler(c, s) {
    const p = s.p, b = s.b, x = s.ph === 'aim' || !b ? p.x0 : s.x1 ?? p.x0, [X, Y, k] = pr(x - .68, 0, .1); if (V.z > -1.1) return; const z = k / 106, t = s.ph === 'roll' ? s.pt : -1, cu = p.up > 0 ? p.pow : 0, P = t < 0 ? mix(PO.hold, PO.back, s.ph === 'aim' ? cu : 0) : t < .1 ? mix(PO.back, PO.go, t / .1) : mix(PO.go, PO.end, clamp((t - .1) / .25, 0, 1)); if (t < 0) P[1][1] += calm ? 0 : sin(s.t * 3) * 2;
    CAM.person(c, X, Y, z, p.ci, { p: P, f: 1, lx: .9, ly: -.2, happy: t > .1, blink: (s.t % 3.1) < .1 }); if (t < 0) { const e = cos(P[4]), g = sin(P[4]); ball(c, X + (P[1][0] * e - P[1][1] * g + 6) * z, Y + (P[1][0] * g + P[1][1] * e + 14) * z, BR * k, COL[p.ci][0], 1.2); }
  }
  function others(c, s) { // whoever waits stands by the lane and cheers
    const n = s.ps.length, L2 = []; for (let i = 1; i < n && L2.length < (self.LITE ? 1 : 3); i++) L2.push(s.ps[(s.i + i) % n]); L2.forEach((p, i) => { const [X, Y, k] = pr(2.05 + i * .78, 0, .5 + i * .5); if (V.z > -.9) return; const up = p.ch > 0 || s.ph === 'show' && s.kind > 0; CAM.person(c, X, Y - (up && !calm ? abs(sin(s.t * 9 + i)) * 24 : 0), k / 112, p.ci, { p: up ? PO.cheer : PO.stand, f: -1, happy: up, blink: ((s.t + i) % 3.4) < .1 }); });
  }
  function guide(c, s) { // where the ball will start, and which way
    const p = s.p, a = p.aim * TURN, n = 9; for (let i = 0; i < n; i++) { const z = .5 + i * .55 + (calm ? 0 : (s.t * .9) % .55), x = p.x0 + Math.tan(a) * z, [X, Y, k] = pr(x, 0, z); if (z < near()) continue; c.globalAlpha = clamp(1.15 - i / n, 0, 1); dot(c, X, Y, k * .075, INK, k * .04); dot(c, X, Y, k * .055, i ? '#fff' : SUN, k * .028); } c.globalAlpha = 1;
  }
  const mark = (f, j, last) => { const v = f[j]; if (v === undefined) return ''; const fresh = j === 0 || last && (j === 1 ? f[0] === 10 : f[1] === 10 && f[0] === 10 || isS(f)); return v === 10 && fresh ? 'X' : !fresh && v + f[j - 1] === 10 ? '/' : v ? String(v) : '–'; };
  function sheet(c, s) { // the score sheet
    const n = s.ps.length, few = n < 5, h = few ? 62 : 46, fw = few ? 70 : 62, x = 18, w = 168 + s.nf * fw + 84, z = few ? 27 : 23; rr(c, x - 6, 12, w + 12, n * h + 12, 18, INK);
    s.ps.forEach((p, i) => { const y = 18 + i * h, on = p === s.p, T2 = card(p.fr, s.nf); rr(c, x, y, w, h - 4, 12, on ? '#fff6e0' : '#4a3d6e'); const cy = y + h / 2 - 2; dot(c, x + 28, cy, 19, INK); dot(c, x + 28, cy, 16, COL[p.ci][0]); CAST.buddy(c, x + 28, cy + 2, 10, p.ci); c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = K.font(z); c.fillStyle = on ? INK : '#fff'; c.fillText(p.nm, x + 54, cy + 1, 108);
      for (let f = 0; f < s.nf; f++) { const X = x + 168 + f * fw, R = p.fr[f] || [], last = f === s.nf - 1, now = on && f === s.f; rr(c, X, y + 4, fw - 5, h - 12, 8, now ? SUN : on ? '#ead9b6' : '#5f5088'); const m = last && R.length > 2 ? 3 : 2; c.textAlign = 'center'; for (let j = 0; j < m; j++) { const t = mark(R, j, last); if (!t) continue; c.font = K.font(few ? 25 : 27); c.fillStyle = t === 'X' || t === '/' ? on ? '#c0261c' : '#ffd34d' : on ? INK : '#fff'; c.fillText(t, X + (fw - 5) * (j + .5) / m, few && T2[f] !== null ? y + 18 : cy + 1); } if (few && T2[f] !== null) { c.font = K.font(22); c.fillStyle = on ? INK : '#fff'; c.fillText(String(T2[f]), X + (fw - 5) / 2, y + 42); } }
      c.textAlign = 'center'; c.font = K.font(few ? 36 : 30); c.fillStyle = on ? INK : '#fff'; c.fillText(String(p.score), x + w - 40, cy + 1); });
  }
  function draw(c, s) {
    if (!s.p) return; const E = look(s), b = s.b, run = b && s.ph !== 'aim';
    if (!E.rest) hall(c, s.vn); E.rest = 0; bulbs(c, s); const P = s.pins.map((q, i) => [q.z + (q.up ? 0 : .01), () => pin(c, s, q, q.n)]); if (run && !b.out && b.z > near() + .3) P.push([b.z, () => { const [X, Y, q] = pr(b.x, BR + b.y, b.z); dot(c, X, Y + BR * q, BR * q * 1.05, '#1d1a1640', BR * q * .3); ball(c, X, Y, BR * q, COL[s.p.ci][0], b.r, b.sp); }]); P.sort((a, d) => d[0] - a[0]).forEach(q => q[1]());
    if (s.ph === 'aim' && !s.p.bot) guide(c, s); others(c, s); bowler(c, s);
    if (s.ph === 'show') { const p = s.p, u = calm ? 1 : clamp(s.pt * 4, 0, 1), j = p.mood === 1 && !calm ? abs(sin(s.t * 8)) * 26 : 0; CAM.person(c, 250, H + 330 - u * 260 - j, 2.7, p.ci, { p: p.mood === 1 ? PO.cheer : p.mood === 2 ? PO.sad : PO.stand, f: 1, happy: p.mood === 1, ko: p.mood === 2, noShade: 1 }); label(c, s.say, W / 2 + 30, 500, s.kind > 0 ? 150 : 96, s.kind > 0 ? SUN : '#fff'); }
    sheet(c, s); const p = s.p, me = s.me ? s.me === p : !p.bot; if (s.ph === 'aim' && s.hi > 0 && s.t > 0) label(c, me && s.ps.filter(q => !q.bot).length < 2 || s.me === p ? 'Your turn!' : p.nm + '’s turn', W / 2, 560, 92, SUN);
    else if (s.ph === 'aim' && me) { const t = !own(p) ? p.n < 2 ? 'Hold the button, swing your phone forward' : '' : finger(p) ? 'Slide to move, then flick the ball up the lane' : p.up > 0 ? 'Let go to roll. Left and right curve it' : 'Arrows to move and aim, hold space for power'; if (t) label(c, t, W / 2 + 60, H - 34, 36); if (s.pt > WAIT - 8) label(c, String(Math.ceil(WAIT - s.pt)), W / 2 + 60, 430, 110, '#ffb0a8'); if (p.up > 0) { rr(c, W / 2 - 190, H - 104, 500, 34, 17, INK); rr(c, W / 2 - 184, H - 98, Math.max(22, 488 * p.pow), 22, 11, p.pow > .8 ? '#ff6a3d' : SUN); } }
  }
  return { bowl: T, _t: { card, full, roll, solve, ends, count, LV, LEN, turn, throwIt } };
};
if (typeof module === 'object') module.exports = Bowl;
