// Itaga Mo sa Bato ("carve it in stone"): a sword duel at night in front of a big old stone, one on one, in 2D.
// The phone is a pointer, and where it points is the tip of your sword. Sweep across your rival to cut. Each clean hit is chiselled into the stone, just as you cut it.
// To block, put your tip on the line of their cut. Whoever wins the round carves a mark that stays for the rest of the match. All swords are toys and equally strong.
(globalThis.MV ||= {}).taga = 1;
const Taga = K => {
  const { W, H, TAU, rnd, clamp, COL, label, rr, calm, say, burst, CAST, CAM, L, calib, corners, touch } = K, { ink, flat, line, dot, C } = L, hyp = Math.hypot, abs = Math.abs, INK = '#1d1a16', SUN = '#ffc917', lerp = (a, b, t) => a + (b - a) * t;
  const TIME = 45, LIFE = 3, WIND = .5, FAST = 1000, NEAR = 64, HALF = 104, TALL = 336, MARK = 5.5, WEPS = ['Rattan sticks', 'Wooden kampilan', 'Giant barbecue', 'Walis tambo', 'Parol sword'];
  // The stone: where it stands, and how much of it can be carved
  const ST = { x: 286, y: 296, w: 1028, h: 470 };
  // What each character likes to fight with, until somebody picks another one. They all hit alike
  const LIKE = { kutsinta: 1, pandesal: 2, kwek: 2, barako: 1, espasol: 4, marites: 3, sago: 4, mangga: 0, turon: 1, manang: 3, tablea: 0, pares: 2, kape: 0, latik: 1, bibingka: 3, polvoron: 4, halo: 0, pandan: 3 };
  // Computer players. T: how long you see a cut coming, gap: rest in between, read: how often they find your line, neat: how often at the last moment, late: how long they need to see it, wise: how often they cut where you are open
  const LV = [{ T: 1.35, gap: [1.7, 2.8], read: .25, neat: .06, late: .3, wise: .15 }, { T: 1.08, gap: [1.2, 2.1], read: .42, neat: .12, late: .24, wise: .4 }, { T: .88, gap: [.9, 1.6], read: .58, neat: .2, late: .18, wise: .7 }, { T: .72, gap: [.6, 1.2], read: .7, neat: .3, late: .13, wise: .9 }];
  // What a computer player carves, from -1 to 1
  const ART = { star: [[0, -1], [.59, .81], [-.95, -.31], [.95, -.31], [-.59, .81], [0, -1]], heart: [[0, .95], [-.9, .05], [-.95, -.5], [-.5, -.85], [0, -.4], [.5, -.85], [.95, -.5], [.9, .05], [0, .95]], crown: [[-.9, .7], [-1, -.6], [-.45, .05], [0, -.9], [.45, .05], [1, -.6], [.9, .7], [-.9, .7]], fish: [[1, -.6], [.5, 0], [-.1, -.55], [-.8, -.2], [-1, .05], [-.8, .3], [-.1, .6], [.5, 0], [1, .6], [1, -.6]], bolt: [[.3, -1], [-.5, .1], [.05, .1], [-.3, 1], [.55, -.2], [0, -.2], [.3, -1]] };
  const FLY = [['niyog', 'Full strength!'], ['tsinelas', 'Tsinelas back at you!'], ['palayok', 'Golden sword!']];
  const other = (s, p) => p === s.a ? s.b : s.a, active = (s, p) => p === s.a || p === s.b, snd = (s, k, r = 1) => say(s, k, r), tell = (p, t, col = '#fff', z = 1) => { p.msg = { t, col, z, l: 1 }; };
  const finger = p => !p.bot && (p.tp || p.pid === 'kb' && touch()), TR = new WeakMap(); // where each tip has just been
  const line3 = (x, y, a, l = 210) => [x - Math.cos(a) * l, y - Math.sin(a) * l, x + Math.cos(a) * l, y + Math.sin(a) * l];
  const gapTo = (x, y, [a, b, c, d]) => { const l = (c - a) ** 2 + (d - b) ** 2, u = l ? clamp(((x - a) * (c - a) + (y - b) * (d - b)) / l, 0, 1) : 0; return hyp(x - a - u * (c - a), y - b - u * (d - b)); };
  const mid = (s, p) => s.fl - TALL * .52, over = (s, p, x = p.px, y = p.py, m = 46) => abs(x - p.X) < HALF + m && y > s.fl - TALL - m && y < s.fl + m;

  /* ---------- rounds and who is next ---------- */
  const fresh = p => Object.assign(p, { st: 0, en: 1, atk: null, dg: 0, dc: 0, rest: 0, gold: 0, on: 0, gs: 0, an: 0, hurt: 0, mood: 0, msg: null, plan: null, next: 0, seen: null });
  const enter = (s, p) => Object.assign(fresh(p), { px: W / 2, py: 420, X: 0, side: 0, hp: LIFE, rw: 0, score: 0, hits: 0, took: 0, blocks: 0, neat: 0, held: 0, wep: p.wep ?? LIKE[CAST.on[p.ci]] ?? 0, i: p.i || 0 });
  function round(s) { s.rd++; s.ph = 'ready'; s.pt = 0; s.left = TIME; s.last = 0; s.won = null; s.why = ''; s.fly = []; s.hv = []; s.nf = rnd(5, 8); s.pen = null; [s.a, s.b].forEach((p, i) => { fresh(p); p.hp = LIFE; p.side = i; p.X = i ? 1120 : 480; p.next = s.t + rnd(2.6, 3.6); if (p.bot) { p.px = p.X + (i ? -150 : 150); p.py = mid(s, p); } }); }
  function bout(s) { s.a.rw = s.b.rw = 0; s.rd = 0; round(s); }
  function won(s, p, why = '') { const o = other(s, p); s.ph = 'won'; s.pt = 0; s.won = p; s.why = why; p.mood = 1; o.mood = 2; p.rw++; p.score = s.ps.length > 2 ? p.score + 1 : p.rw; p.atk = o.atk = null; snd(s, 'bell3'); snd(s, p.bot && !o.bot ? 'aww' : 'cheer'); }
  function next(s) {
    const w = s.won; if (w.score >= s.goal) { s.end = 1; return; }
    if (s.ps.length > 2) { const l = other(s, w); s.q.push(l); const n = s.q.shift(); if (s.a === w) s.b = n; else s.a = n; return bout(s); } round(s);
  }

  /* ---------- cutting, blocking and dodging ---------- */
  // L: the line of the cut, in screen units. T: how long until it lands
  function cut(s, p, Ln, T) {
    if (s.ph !== 'fight' || p.st > 0 || p.atk || s.t < p.rest || p.dg > 0) return 0; if (p.en < .14 && !p.hk) { p.rest = s.t + .35; if (!p.bot) tell(p, 'Too tired! Breathe', '#ffb0a8', .85); return 0; }
    p.atk = { l: Ln.map(Math.round), t0: s.t, at: s.t + T }; if (!p.hk) p.en = Math.max(0, p.en - .2); snd(s, p.bot ? 'tick' : 'swing', 1.05); return 1;
  }
  function dodge(s, p) { if (s.ph !== 'fight' || p.st > 0 || s.t < p.dc || p.dg > 0) return; if (p.en < .14 && !p.hk) return tell(p, 'Too tired! Breathe', '#ffb0a8', .85); if (p.atk && s.t - p.atk.t0 > .2) return; p.atk = null; if (!p.hk) p.en -= .22; p.dg = .5; p.dc = s.t + .95; snd(s, 'toss', .9); }
  function land(s, p) {
    const o = other(s, p), l = p.atk.l, x = o.X, u = clamp((x - l[0]) / (l[2] - l[0] || 1), .2, .8), y = clamp(lerp(l[1], l[3], abs(l[2] - l[0]) < 60 ? .5 : u), s.fl - TALL, s.fl - 20); p.atk = null; p.an = .36; p.rest = s.t + .25; if (p.bot) snd(s, 'swing');
    if (o.atk && o.atk.at - s.t < .1 && !p.hk && !o.hk) { o.atk = null; for (const q of [p, o]) { q.st = .4; tell(q, 'Clash!'); } s.shake = .2; snd(s, 'clack', .85); burst(s, W / 2, y, '#fff3b0', 16, 420); return; }
    if (o.hk && !p.hk || o.dg > .04) { p.st = .75; if (!o.bot) tell(o, 'Dodged! Cut now', '#7dff8a'); if (!p.bot) tell(p, 'Missed!', '#ffb0a8'); if (o.bot) o.next = s.t + .1; return; }
    if (!p.hk && o.st <= 0 && o.on && gapTo(o.px, o.py, l) < NEAR) {
      const neat = s.t - o.gs < .17; o.blocks++; burst(s, o.px, o.py, neat ? SUN : '#a9d8ff', neat ? 22 : 12, neat ? 520 : 340);
      if (neat) { o.neat++; o.en = Math.min(1, o.en + .3); p.st = 1.25; s.shake = .16; tell(o, 'Parry! Cut now', SUN, 1.1); if (!p.bot) tell(p, 'Parried!', '#ffb0a8'); snd(s, 'sweet'); if (o.bot) o.next = s.t + .12; return; }
      p.st = .32; snd(s, 'clack', 1.1); if (!o.hk) o.en -= s.t - o.gs > 1.6 ? .36 : .2; tell(o, 'Blocked!'); if (o.en <= 0) { o.en = 0; o.st = 1.05; tell(o, 'Your arms gave in!', '#ffb0a8'); snd(s, 'dizzy'); } else if (o.bot) o.next = Math.min(o.next, s.t + rnd(.3, .8)); return;
    }
    const n = p.gold > 0 && o.hp > 1 ? 2 : 1; p.gold = 0; o.hp = Math.max(0, o.hp - n); o.took++; p.hits++; o.hurt = .5; o.atk = null; o.dg = 0; p.mood = 1; s.shake = o.hp ? .28 : .45; burst(s, x, y, COL[p.ci][0], 18, 480); burst(s, x, y, '#cfc8dd', 14, 360);
    const q = clamp(abs(l[2] - l[0]) < 1 ? 0 : (x - l[0]) / (l[2] - l[0]), .3, .7); s.cuts.push([p.ci, n > 1 ? 2 : 1, ...inside(l, q)]); tell(p, n > 1 ? 'Golden hit!' : o.hp ? 'Hit!' : 'Last one!', SUN, 1.15); if (!o.bot) tell(o, o.took < 3 ? 'Put your tip on the line' : 'Ouch!', '#ffb0a8', .85); snd(s, o.hp ? 'whack' : 'megabonk'); snd(s, 'clack', .6);
    if (!o.hp || s.last) return won(s, p, !o.hp && p.hp === LIFE ? 'Perfect round!' : ''); s.ph = 'hit'; s.pt = 0; for (const z of [p, o]) { z.st = 0; z.atk = null; z.plan = null; z.next = s.t + 1.1 + rnd(...z.r.gap) * .7; }
  }
  const inside = l => { const o = []; for (let i = 0; i < 4; i += 2) o.push(Math.round(clamp(l[i], ST.x + 40, ST.x + ST.w - 40)), Math.round(clamp(l[i + 1], ST.y + 36, ST.y + ST.h - 40))); return o; };

  /* ---------- the tip of the sword ---------- */
  // The last moments of a tip. A finger that lands somewhere else has not cut its way there
  function follow(s, p) {
    let Q = TR.get(p); if (!Q) TR.set(p, Q = []); const f = finger(p); if (f && !p.h) { Q.length = 0; return Q; } if (f && p.h && !p.was) Q.length = 0; const l = Q[Q.length - 1]; if (l && hyp(l[0] - p.px, l[1] - p.py) < 1) { if (s.t - l[2] > .11) Q.splice(0, Q.length, [p.px, p.py, s.t]); } else Q.push([p.px, p.py, s.t]); while (Q.length > 1 && s.t - Q[0][2] > .24) Q.shift(); return Q; // news comes less often than the game steps, so standing still for a step means nothing
  }
  function swept(s, p, Q) { // did it just go across the rival, fast?
    if (Q.length < 2) return; const o = other(s, p), e = Q[Q.length - 1], b = [o.X - HALF, s.fl - TALL, o.X + HALF, s.fl + 6]; let len = 0, A = null, B = null, T0 = e[2], far = 0;
    for (let i = Q.length - 1; i > 0; i--) { const u = Q[i - 1], v = Q[i], d = hyp(v[0] - u[0], v[1] - u[1]), t = v[2] - u[2]; if (!t || d / t < FAST * .4) break; far += d; T0 = u[2]; const c = clip(u, v, b); if (c) { len += hyp(c[2] - c[0], c[3] - c[1]); A = [c[0], c[1]]; B ||= [c[2], c[3]]; } }
    if (!A || len < 132 || far / (e[2] - T0) < FAST * .8 || hyp(B[0] - A[0], B[1] - A[1]) < 110) return; if (!p.atk && s.t >= p.rest && p.st <= 0) { const a = Math.atan2(B[1] - A[1], B[0] - A[0]); cut(s, p, line3((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, a), WIND); p.rest = Math.max(p.rest, s.t + .2); Q.splice(0, Q.length, e); }
  }
  function clip([x0, y0], [x1, y1], [l, t, r, b]) { let a = 0, z = 1; const dx = x1 - x0, dy = y1 - y0; for (const [p, q] of [[-dx, x0 - l], [dx, r - x0], [-dy, y0 - t], [dy, b - y0]]) { if (!p) { if (q < 0) return null; continue; } const u = q / p; if (p < 0) a = Math.max(a, u); else z = Math.min(z, u); if (a > z) return null; } return [x0 + a * dx, y0 + a * dy, x0 + z * dx, y0 + z * dy]; }
  function slice(s, p, f) {
    f.gone = 1; const o = other(s, p), k = f.k; snd(s, 'splat'); snd(s, 'power'); s.hv.push({ k, x: f.x, y: f.y, vx: f.vx * .4 - 160, vy: -260, a: f.a, q: 0, l: 1 }, { k, x: f.x, y: f.y, vx: f.vx * .4 + 160, vy: -200, a: f.a, q: 1, l: 1 }); burst(s, f.x, f.y, ['#fff', '#ff7ab0', '#d98a4e'][k], 16, 420);
    if (k === 0) p.en = 1; else if (k === 1) { if (!o.hk) { o.st = Math.max(o.st, .95); o.atk = null; } tell(o, 'Tsinelas!', '#ffb0a8'); snd(s, 'dizzy'); } else p.gold = 9; tell(p, FLY[k][1], SUN);
  }
  function flying(s, dt) {
    if ((s.nf -= dt) <= 0 && s.fly.length < 1) { const d = Math.random() < .5 ? 1 : -1, T = 2.5, k = Math.random() * 3 | 0; s.fly.push({ k, x: d > 0 ? -60 : W + 60, y: rnd(430, 560), vx: d * (W + 120) / T, vy: -rnd(560, 680), a: 0, va: d * rnd(3, 6), gone: 0 }); s.nf = rnd(6, 9); snd(s, 'toss', .8); }
    for (const f of s.fly) { const x = f.x, y = f.y; f.vy += 460 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.va * dt; for (const p of [s.a, s.b]) if (!f.gone && !p.bot && p.st <= 0 && s.ph === 'fight') { const Q = TR.get(p), n = Q ? Q.length : 0; if (n < 2) continue; const u = Q[Math.max(0, n - 4)], v = Q[n - 1]; if (hyp(v[0] - u[0], v[1] - u[1]) / (v[2] - u[2] || 1) > 700 && gapTo(x, y, [...u.slice(0, 2), ...v.slice(0, 2)]) < 78) slice(s, p, f); } }
    s.fly = s.fly.filter(f => !f.gone && f.x > -90 && f.x < W + 90 && f.y < H + 90); for (const h of s.hv) { h.l -= dt; h.vy += 1300 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.a += dt * (h.q ? 5 : -5); } s.hv = s.hv.filter(h => h.l > 0);
  }

  /* ---------- carving the mark ---------- */
  function carve(s, p) {
    const u = s.pt, d = p.bot ? 0 : p.h; if (d) p.held = 1; let down = p.held ? d : u > .8, x = p.px, y = p.py; if (finger(p) && !d) down = 0;
    if (p.bot) { const A = ART[s.art], n = A.length - 1, k = clamp((u - .7) / 2, 0, 1) * n, i = Math.min(n - 1, k | 0), q = s.at; x = q[0] + lerp(A[i][0], A[i + 1][0], k - i) * 105; y = q[1] + lerp(A[i][1], A[i + 1][1], k - i) * 105; p.px = x; p.py = y; down = u > .7 && u < 2.8; }
    if (x < ST.x - 10 || x > ST.x + ST.w + 10 || y < ST.y - 10 || y > ST.y + ST.h + 10) down = 0; // beside the stone there is nothing to carve
    if (!down) { s.pen = null; return; } x = Math.round(clamp(x, ST.x + 24, ST.x + ST.w - 24)); y = Math.round(clamp(y, ST.y + 24, ST.y + ST.h - 30)); const P = s.pen, n = P ? P.length : 0;
    if (P && hyp(x - P[n - 2], y - P[n - 1]) < 9) return; if (P && n < 26) P.push(x, y); else { const N = [p.ci, 3]; if (P) N.push(P[n - 2], P[n - 1]); N.push(x, y); s.cuts.push(N); s.pen = N; } s.cut = (s.cut || 0) + 1; if (s.cut % 5 === 1) snd(s, 'tick', .7); if (s.cuts.length > 260) s.cuts.shift();
  }

  /* ---------- computer players ---------- */
  const go = (p, x, y, dt, k = 9) => { const u = 1 - Math.exp(-dt * k); p.px += (x - p.px) * u; p.py += (y - p.py) * u; };
  function think(s, p, dt) {
    const r = p.r, o = other(s, p), A = o.atk; if (p.st > 0) return go(p, p.X, s.fl - 60, dt, 3);
    if (A && p.seen !== A.at) { p.seen = A.at; const neat = Math.random() < r.neat, see = Math.random() < r.read; p.plan = see ? { k: Math.random() < .2 && p.en > .4 ? 'run' : 'guard', at: neat ? Math.max(s.t, A.at - .17) : s.t + r.late, l: A.l, end: A.at + .1 } : { k: 'miss', at: s.t + r.late, x: p.X + rnd(-70, 70), y: s.fl - rnd(40, TALL), end: A.at + .1 }; }
    const P = p.plan; if (P && s.t > P.end) p.plan = null; else if (P && s.t >= P.at) { if (P.k === 'run') { if (!P.did) { P.did = 1; dodge(s, p); } } else if (P.k === 'guard') { const l = P.l, u = clamp(((p.X - l[0]) * (l[2] - l[0]) + (mid(s, p) - l[1]) * (l[3] - l[1])) / ((l[2] - l[0]) ** 2 + (l[3] - l[1]) ** 2), 0, 1); go(p, lerp(l[0], l[2], u), lerp(l[1], l[3], u), dt, 26); return; } else return go(p, P.x, P.y, dt, 14); }
    const f = s.fly[0]; if (f && !p.atk && !A && f.x > 260 && f.x < W - 260) { if (f.who === undefined || !(f.who & 1 << p.side)) { f.who = (f.who || 0) | 1 << p.side; if (Math.random() < .16 + r.wise * .3) { p.plan = { k: 'fly', at: 0, end: s.t + .5, x: 0, y: 0 }; p.slash = s.t + rnd(.25, .45); } } } if (P?.k === 'fly' && f) { go(p, f.x, f.y, dt, 20); if (s.t > p.slash && hyp(p.px - f.x, p.py - f.y) < 90) { slice(s, p, f); p.plan = null; } return; }
    if (p.atk) { const l = p.atk.l, u = clamp((s.t - p.atk.t0) / (p.atk.at - p.atk.t0), 0, 1), e = u < .8 ? 0 : (u - .8) / .2; return go(p, lerp(l[0], l[2], e), lerp(l[1], l[3], e), dt, e ? 40 : 12); }
    const q = p.side ? -1 : 1, wob = Math.sin(s.t * 1.7 + p.side * 2); go(p, p.X + q * (A ? 40 : 170 + wob * 40), mid(s, p) + Math.cos(s.t * 1.3 + p.side) * 80, dt, 5);
    if (s.t > p.next && !p.dg && (p.en > .34 || o.st > .2)) {
      let best = null; const tries = Math.random() < r.wise ? 7 : 1; for (let i = 0; i < tries; i++) { const a = [0, .5, -.5, Math.PI / 2, .9, -.9][Math.random() * 6 | 0] + rnd(-.12, .12) + (Math.random() < .5 ? Math.PI : 0), l = line3(o.X + rnd(-18, 18), s.fl - TALL * rnd(.16, .88), a), g = gapTo(o.px, o.py, l); if (!best || g > best[1]) best = [l, g]; }
      const T = o.st > .35 ? Math.min(.42, r.T * .5) : r.T * rnd(.9, 1.1); if (cut(s, p, best[0], o.bot ? Math.max(T, .6) : T)) p.next = s.t + T + rnd(...r.gap);
    }
  }

  const T = {
    ...Games.itaga, WEPS, calib, tune: () => 'taga',
    init(s) { s.fl = corners().FLOOR[s.vn] || 800; Object.assign(s, { rd: 0, end: 0, cuts: [], pen: null, fly: [], hv: [], q: [], goal: s.ps.length < 4 ? 3 : 2, art: 'star', at: [W / 2, 500] }); s.ps.forEach((p, i) => { p.i = i; p.r = LV[clamp(s.cpu ?? 1, 0, 3)]; enter(s, p); }); const P = [...s.ps].sort((a, b) => (a.bot || 0) - (b.bot || 0)); s.a = P[0]; s.b = P[1]; s.q = P.slice(2); if (!s.b) { s.end = 1; return; } bout(s); },
    late(s, p) { p.i = s.ps.length; p.r = LV[clamp(s.cpu ?? 1, 0, 3)]; enter(s, p); s.q.push(p); },
    idle(s, M) { for (const [p, q] of M) if (q) T.spot(p, q.ax, q.ay); }, spot(p, x, y) { p.px = (clamp(x || 0, -1, 1) + 1) / 2 * W; p.py = (clamp(y || 0, -1, 1) + 1) / 2 * H; },
    step(s, dt) {
      if (!s.a || !s.b) { s.end = 1; return; } s.pt += dt; const F = [s.a, s.b];
      for (const p of F) {
        if (!p.bot) T.spot(p, p.ax, p.ay); if (p.cal) p.tap = p.h = 0; if (p.msg && (p.msg.l -= dt * .9) < 0) p.msg = null; for (const k of ['st', 'dg', 'an', 'hurt', 'gold']) p[k] = Math.max(0, p[k] - dt); if (p.hk) { p.en = 1; p.hp = LIFE; }
        const Q = p.bot ? null : follow(s, p), up = finger(p) && !p.h; if (s.ph === 'fight') { if (p.bot) think(s, p, dt); else if (!p.cal) { if (p.tap && !finger(p)) dodge(s, p); swept(s, p, Q); } }
        const near = other(s, p).atk, hold = !up && p.st <= 0 && over(s, p), at = hold && (!near || gapTo(p.px, p.py, near.l) < NEAR); if (at && !p.on) p.gs = s.t; p.on = at ? 1 : 0; // on: the sword guards. gs: since when
        p.en = clamp(p.en + dt * (p.atk ? .05 : hold ? -.05 : s.t > p.rest ? .3 : .12), 0, 1); p.was = p.h;
      }
      if (s.ph !== 'won') flying(s, dt);
      if (s.ph === 'ready' && s.pt > 1.5) { s.ph = 'fight'; s.pt = 0; snd(s, 'bell'); }
      else if (s.ph === 'hit' && s.pt > .9) { s.ph = 'fight'; s.pt = 1; for (const p of F) p.mood = 0; }
      else if (s.ph === 'fight') {
        for (const p of F.sort((a, b) => (a.atk ? a.atk.at : 9e9) - (b.atk ? b.atk.at : 9e9))) if (p.atk && s.t >= p.atk.at && s.ph === 'fight') land(s, p);
        if (s.ph === 'fight' && !s.last) { const c = Math.ceil(s.left); s.left -= dt; if (s.left < 10 && Math.ceil(s.left) < c) snd(s, 'tick'); if (s.left <= 0) { s.left = 0; if (s.a.hp === s.b.hp) { s.last = 1; s.pt = 0; snd(s, 'bell3'); } else won(s, s.a.hp > s.b.hp ? s.a : s.b, 'Time!'); } }
      } else if (s.ph === 'won' && s.pt > 1.5) { s.ph = 'carve'; s.pt = 0; s.pen = null; s.won.held = 0; for (const m of s.cuts) if (m[1] === 3) m[1] = 4; const K2 = Object.keys(ART); s.art = K2[Math.random() * K2.length | 0]; s.at = [rnd(470, W - 470), rnd(430, 590)]; snd(s, 'win'); }
      else if (s.ph === 'carve') { carve(s, s.won); if (s.pt > (s.won.bot ? 3.2 : MARK)) { s.pen = null; next(s); } }
    },
    act(s, p, k) { if (/^w[0-4]$/.test(k)) p.wep = +k[1]; else if (k === 'wn' || k === 'load') p.wep = (p.wep + 1) % 5; else if (k === 'dg' && active(s, p) && !p.bot) dodge(s, p); },
    done: s => s.end, rank: s => [...s.ps].sort((a, b) => b.score - a.score || b.hits - a.hits), champs(s) { const m = Math.max(...s.ps.map(p => p.score)), L2 = s.ps.filter(p => p.score === m); return L2.length === 1 ? L2 : []; }, place: (p, s) => 1 + s.ps.filter(q => q.score > p.score).length,
    title(s) { const c = T.champs(s); return c.length ? c[0].nm + ' wins!' : 'It’s a draw'; }, res: p => p.score + (p.score === 1 ? ' win, ' : ' wins, ') + p.hits + (p.hits === 1 ? ' hit, ' : ' hits, ') + p.neat + (p.neat === 1 ? ' parry' : ' parries'), hud: p => p.score, ready: () => 1,
    stat(p, s) { if (!s) return ''; if (!active(s, p)) { const n = s.q.indexOf(p) + 1; return n < 2 ? 'You are next!' : 'Number ' + n + ' in line'; } return s.ph === 'carve' ? s.won === p ? 'Carve your mark!' : s.won.nm + ' is carving' : s.ph === 'ready' ? 'Get ready!' : p.hp + (p.hp === 1 ? ' light left' : ' lights left'); },
    // For the phone: [-, -, sword, lights left, -, fighting now, hits, blocks and parries, strength 0 to 10, carving now, parries]
    own: (p, s) => [1, 1, p.wep, p.hp, 0, active(s, p) && s.ph !== 'carve' ? 1 : 0, p.hits, p.blocks, Math.round(p.en * 10), s.ph === 'carve' && s.won === p ? 1 : 0, p.neat], actOn: (o, i) => i || o[5], actName: (o, i) => Games.itaga.acts[i][1],
    bg, draw
  };

  /* ---------- drawing ---------- */
  const rock = c => { c.moveTo(ST.x + 30, ST.y + ST.h); for (const [x, y] of [[-6, .7], [-20, .36], [22, .14], [90, .03], [260, .035], [400, -.02], [600, .012], [770, -.025], [920, .02], [1004, .12], [1048, .4], [1036, .74], [998, 1]]) c.lineTo(ST.x + x, ST.y + ST.h * y); c.closePath(); };
  function bg(c, V, vn) { // the campus corner at night, and the old stone in front of it
    corners().draw(c, vn || 'espana', {}); c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#5a55a8'; c.fillRect(0, 0, W, H); c.restore(); CAM.glow(c, W / 2, 470, 820, '#ffb65c', '44'); const fl = corners().FLOOR[vn] || 800;
    c.save(); dot(c, W / 2 - 14, ST.y + ST.h + 6, 548, '#1d1a1666', 30); ink(c, '#8a82a6', () => rock(c), 12); c.save(); c.beginPath(); rock(c); c.clip(); flat(c, '#746c92', () => { c.moveTo(ST.x - 40, ST.y - 20); c.lineTo(ST.x + 70, ST.y - 20); c.lineTo(ST.x + 46, ST.y + ST.h); c.lineTo(ST.x - 40, ST.y + ST.h); }); flat(c, '#746c92', () => { c.moveTo(ST.x - 40, ST.y + ST.h); c.lineTo(ST.x - 40, ST.y + ST.h - 62); c.quadraticCurveTo(W / 2, ST.y + ST.h - 26, ST.x + ST.w + 40, ST.y + ST.h - 70); c.lineTo(ST.x + ST.w + 40, ST.y + ST.h); }); flat(c, '#9d95b8', () => { c.moveTo(ST.x + 90, ST.y + 12); c.quadraticCurveTo(W / 2, ST.y + 40, ST.x + ST.w - 60, ST.y + 20); c.lineTo(ST.x + ST.w, ST.y - 60); c.lineTo(ST.x, ST.y - 60); });
    const R = L.seed(9); for (let i = 0; i < 46; i++) dot(c, ST.x + R() * ST.w, ST.y + R() * ST.h, 2 + R() * 5, R() < .5 ? '#7d759b' : '#968eb2', 2 + R() * 3); for (const [x, y, w] of [[150, -4, 150], [790, -6, 190], [-10, 250, 60]]) { ink(c, '#4f9a63', () => { for (let i = 0; i < 6; i++) c.ellipse(ST.x + x + i * w / 6, ST.y + y + (i % 2) * 12, w / 7, 20, 0, 0, TAU); }, 4); } c.restore();
    for (const q of [-1, 1]) { const x = W / 2 + q * 665; line(c, INK, 20, () => { c.moveTo(x, fl + 4); c.lineTo(x, 250); }); line(c, '#8a5530', 11, () => { c.moveTo(x, fl + 4); c.lineTo(x, 250); }); CAM.parol(c, x, 236, 44, q < 0 ? '#ff7ab0' : SUN, C.cream); } c.restore();
  }
  // One chiselled line: dark inside, light along its lower edge. w 1 a cut, 2 a golden cut, 3 a fresh mark, 4 an older one
  function chisel(c, m, from = 0) {
    const w = m[1], k = [0, 15, 22, 13, 9][w], path = (dx, dy) => { c.beginPath(); c.moveTo(m[2 + from] + dx, m[3 + from] + dy); for (let i = 4 + from; i < m.length; i += 2) c.lineTo(m[i] + dx, m[i + 1] + dy); if (m.length < 6) c.lineTo(m[2] + dx + 1, m[3] + dy); }; c.lineCap = c.lineJoin = 'round';
    if (w < 3) { const [x0, y0, x1, y1] = m.slice(2), a = Math.atan2(y1 - y0, x1 - x0), n = [-Math.sin(a) * k * .5, Math.cos(a) * k * .5], X = (x0 + x1) / 2, Y = (y0 + y1) / 2, leaf = (o, q) => { c.beginPath(); c.moveTo(x0 + o, y0 + o); c.lineTo(X + n[0] * q + o, Y + n[1] * q + o); c.lineTo(x1 + o, y1 + o); c.lineTo(X - n[0] * q + o, Y - n[1] * q + o); c.closePath(); c.fill(); }; c.fillStyle = '#c9c2dc'; leaf(4, 1.15); c.fillStyle = w > 1 ? '#8a5a10' : '#3b3455'; leaf(0, 1); c.globalAlpha = .55; c.fillStyle = w > 1 ? SUN : COL[m[0]][0]; leaf(0, .35); c.globalAlpha = 1; return; }
    c.strokeStyle = '#c9c2dc'; c.lineWidth = k; path(3, 4); c.stroke(); c.strokeStyle = '#3b3455'; path(0, 0); c.stroke(); c.strokeStyle = COL[m[0]][0]; c.globalAlpha = w > 3 ? .35 : .9; c.lineWidth = k * .34; path(0, 0); c.stroke(); c.globalAlpha = 1;
  }
  const SL = new WeakMap(); // the stone with everything that is carved so far, kept as a picture so a full stone costs no more than an empty one
  function stone(c, s) {
    let q = SL.get(s); const M = s.cuts || []; if (!M.length) return; if (!q) { const v = document.createElement('canvas'); v.width = ST.w; v.height = ST.h; SL.set(s, q = { v, n: 0, old: '' }); } const last = M[M.length - 1], key = (M[0] ? M[0].join() : '') + M.filter(m => m[1] === 4).length; const g = q.v.getContext('2d');
    if (key !== q.old || q.n > M.length) { q.old = key; q.n = 0; g.clearRect(0, 0, ST.w, ST.h); } if (q.n < M.length || s.ph === 'carve' && last.length !== q.len) { g.save(); g.translate(-ST.x, -ST.y); for (let i = Math.max(0, q.n - 1); i < M.length; i++) chisel(g, M[i]); g.restore(); q.n = M.length; q.len = last.length; } c.drawImage(q.v, ST.x, ST.y);
  }
  // A sword along the x axis, held at 0
  const SW = [c => { B(c, -22, -7, 196, 14, 7, '#e0ac62'); for (let i = 0; i < 5; i++) flat(c, '#a8713a', () => c.rect(6 + i * 34, -7, 5, 14)); B(c, -20, -8, 40, 16, 8, '#e8303a'); },
    c => { ink(c, '#d9a25c', () => { c.moveTo(6, -10); c.lineTo(140, -20); c.lineTo(188, -27); c.lineTo(170, -6); c.lineTo(186, 12); c.lineTo(6, 10); c.closePath(); }, 7); line(c, '#b27a3a', 4, () => { c.moveTo(18, 0); c.lineTo(150, -5); }); B(c, -30, -8, 32, 16, 6, '#7c4726'); B(c, -2, -20, 10, 40, 5, SUN); },
    c => { B(c, -30, -4, 224, 8, 4, '#ecd3a4'); for (let i = 0; i < 5; i++) { ink(c, i % 2 ? '#a8452c' : '#c2562f', () => c.ellipse(32 + i * 31, (i % 2) * 4 - 2, 19, 19, 0, 0, TAU), 6); dot(c, 27 + i * 31, -8, 5, '#f08a4e', 4); } },
    c => { B(c, -30, -6, 120, 12, 6, '#e8303a'); ink(c, '#f0cf82', () => { c.moveTo(84, -13); c.quadraticCurveTo(130, -36, 186, -42); c.quadraticCurveTo(196, 0, 186, 42); c.quadraticCurveTo(130, 36, 84, 13); c.closePath(); }, 7); for (let i = -2; i < 3; i++) line(c, '#c99a44', 3, () => { c.moveTo(98, i * 4); c.lineTo(182, i * 15); }); B(c, 82, -15, 14, 30, 5, C.blue); },
    c => { B(c, -24, -8, 34, 16, 6, '#7a3fc0'); B(c, 8, -11, 128, 22, 11, '#ff8fc0'); flat(c, '#ffd9ea', () => c.roundRect(18, -7, 108, 6, 3)); ink(c, SUN, () => { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, q = i % 2 ? 15 : 34; c.lineTo(158 + Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); }, 6); }];
  const B = (c, x, y, w, h, r, f) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 12; c.stroke(); c.fillStyle = f; c.fill(); };
  const PO = { ready: [[-26, -52], [40, -84], [-30, 0], [26, 0], .04], lunge: [[-44, -62], [84, -88], [-48, 0], [44, 0], .24], back: [[-48, -60], [4, -104], [-34, 0], [20, 0], -.3], win: [[-38, -124], [40, -132], [-18, 0], [18, 0], 0], down: [[-34, -30], [34, -28], [-26, 0], [26, 0], .34], dizzy: [[-34, -42], [32, -40], [-22, 0], [22, 0], .05] };
  const Z = 1.95;
  function fighter(c, s, p) {
    const o = other(s, p), f = p.side ? -1 : 1, w = s.ph, lost = (w === 'won' || w === 'carve') && s.won !== p, win = w === 'won' && s.won === p, away = w === 'carve' ? clamp(s.pt * 2.4, 0, 1) : w === 'ready' && s.rd > 1 ? clamp(1 - s.pt * 2, 0, 1) : 0, q = calm ? 0 : 1, A = p.an > 0 ? Math.sin(p.an / .36 * Math.PI) : 0, D = p.dg > 0 ? Math.sin(p.dg / .5 * Math.PI) : 0;
    const x = p.X + f * (A * 250 - D * 96 - (p.hurt > 0 ? Math.sin(p.hurt / .5 * Math.PI) * 46 : 0)) - f * away * 292, y = s.fl + (p.side ? 2 : 0), sw = Math.sin(s.t * 3.2 + p.side * 2) * q, P0 = PO[win ? 'win' : lost ? 'down' : p.hurt > 0 || D > .3 ? 'back' : A > .25 ? 'lunge' : p.st > .3 ? 'dizzy' : 'ready'], P = P0.map(v => Array.isArray(v) ? [...v] : v); P[4] += p.st > .3 && !lost ? Math.sin(s.t * 9) * .07 * q : sw * .012;
    // the sword hand reaches for where the tip points
    let a = -.9; if (!win && !lost && p.st <= .3 && p.hurt <= 0) { const dx = (p.px - x) * f / Z, dy = (p.py - y) / Z + 78; a = Math.atan2(dy, dx); const k = clamp(hyp(dx, dy) / 90, .3, 1); P[1] = [12 + Math.cos(a) * 52 * k, -78 + Math.sin(a) * 40 * k]; if (A > .25) { const l = s.lastA; P[1] = [84, -88]; } } else if (win) a = -1.5; else a = lost ? .5 : 1.1;
    const e = Math.cos(P[4]), g = Math.sin(P[4]), hx = P[1][0] * e - P[1][1] * g, hy = P[1][0] * g + P[1][1] * e, sword = () => { c.save(); c.translate(x + f * hx * Z, y + hy * Z); c.scale(f, 1); c.rotate(a); if (p.gold > 0) { c.shadowColor = SUN; c.globalAlpha = 1; for (const [r, k] of [[46, '33'], [30, '55']]) { c.strokeStyle = SUN + k; c.lineWidth = r; c.lineCap = 'round'; c.beginPath(); c.moveTo(20, 0); c.lineTo(165, 0); c.stroke(); } } SW[p.wep](c); c.restore(); };
    if (p.wep === 0 && !lost) { c.save(); c.translate(x + f * P[0][0] * Z, y + P[0][1] * Z); c.scale(f, 1); c.rotate(-1.15); c.scale(.8, .8); SW[0](c); c.restore(); }
    CAM.person(c, x, y, Z, p.ci, { p: P, f, lx: .8, happy: win || p.mood === 1 && w !== 'carve', ko: lost || p.st > .5, blink: p.hurt > 0 || !lost && (s.t + p.side * 1.3) % 3.3 < .12 }); sword(); dot(c, x + f * hx * Z, y + hy * Z, 25, INK); dot(c, x + f * hx * Z, y + hy * Z, 19, CAST.skin(CAST.on[p.ci]));
    if (p.st > .5 && !lost) for (let i = 0; i < 3; i++) { const u = s.t * 4 + i * TAU / 3; L.star(c, x + Math.cos(u) * 92, y - TALL - 6 + Math.sin(u) * 20, 17, SUN, 0, 5); }
  }
  const TRAIL = new WeakMap();
  function tip(c, s, p, me) { // the glowing tip with its trail
    let Q = TRAIL.get(p); if (!Q) TRAIL.set(p, Q = []); const hid = finger(p) && !p.h && !p.bot, l = Q[Q.length - 1]; if (hid) Q.length = 0; else if (!l || l[0] !== p.px || l[1] !== p.py) { if (l && finger(p) && hyp(l[0] - p.px, l[1] - p.py) > 420) Q.length = 0; Q.push([p.px, p.py, s.t]); } while (Q.length && (s.t - Q[0][2] > .16 || s.t < Q[0][2])) Q.shift();
    const col = COL[p.ci][0]; if (Q.length > 1) for (const [w, f] of [[30, col + '55'], [17, col], [7, '#fff']]) { for (let i = 1; i < Q.length; i++) { const k = i / Q.length; c.strokeStyle = f; c.lineWidth = w * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(Q[i - 1][0], Q[i - 1][1]); c.lineTo(Q[i][0], Q[i][1]); c.stroke(); } }
    if (hid && s.ph !== 'ready') return; const x = p.px, y = p.py, g = p.on && s.ph === 'fight'; if (g) { c.strokeStyle = INK; c.lineWidth = 15; c.beginPath(); c.arc(x, y, 50, 0, TAU); c.stroke(); c.strokeStyle = '#8fe0ff'; c.lineWidth = 8; c.stroke(); } dot(c, x, y, me ? 23 : 19, INK); dot(c, x, y, me ? 17 : 14, p.gold > 0 ? SUN : col); dot(c, x, y, 7, '#fff'); if (me) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 30, 0, TAU); c.stroke(); }
  }
  const THING = [(c, h) => { ink(c, '#8a5530', () => c.arc(0, 0, 44, h === undefined ? 0 : h ? -Math.PI / 2 : Math.PI / 2, h === undefined ? TAU : h ? Math.PI / 2 : Math.PI * 1.5), 8); if (h === undefined) { for (const [x, y] of [[-13, -10], [13, -10], [0, 10]]) dot(c, x, y, 6, INK); } else flat(c, '#fff', () => c.ellipse(0, 0, 11, 34, 0, 0, TAU)); },
    (c, h) => { c.save(); if (h !== undefined) { c.beginPath(); c.rect(h ? 0 : -80, -60, 80, 120); c.clip(); } ink(c, '#ff5fa0', () => { c.moveTo(-56, 0); c.bezierCurveTo(-58, -34, -6, -22, 18, -28); c.bezierCurveTo(62, -36, 62, 36, 18, 28); c.bezierCurveTo(-6, 22, -58, 34, -56, 0); }, 8); line(c, '#fff6e0', 9, () => { c.moveTo(38, 0); c.lineTo(6, -20); c.moveTo(38, 0); c.lineTo(6, 20); }); c.restore(); },
    (c, h) => { c.save(); if (h !== undefined) { c.beginPath(); c.rect(h ? 0 : -80, -70, 80, 140); c.clip(); } ink(c, '#c8693c', () => { c.moveTo(-24, -38); c.bezierCurveTo(-70, -14, -48, 44, 0, 44); c.bezierCurveTo(48, 44, 70, -14, 24, -38); c.closePath(); }, 8); ink(c, '#e08a55', () => c.ellipse(0, -38, 30, 9, 0, 0, TAU), 7); L.star(c, 0, 4, 17, SUN, 0, 4); c.restore(); }];
  function aimLine(c, s, p, me) { // the line of a cut that is on its way
    const l = p.atk.l, u = clamp((s.t - p.atk.t0) / (p.atk.at - p.atk.t0), 0, 1), hot = u > .62, k = hot ? '#ff4a3d' : SUN, o = other(s, p), X = (l[0] + l[2]) / 2, Y = (l[1] + l[3]) / 2, e = .35 + Math.min(1, u * 3) * .65, q = [lerp(X, l[0], e), lerp(Y, l[1], e), lerp(X, l[2], e), lerp(Y, l[3], e)]; c.lineCap = 'round'; for (const [w, f] of [[NEAR * 1.5 * (1.5 - u * .5), k + '3c'], [26, INK], [14, k], [5, '#fff']]) { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.stroke(); }
    if (me && o.on && gapTo(o.px, o.py, l) < NEAR) dot(c, o.px, o.py, 60, '#8fe0ff55');
  }
  function draw(c, s) {
    const { a, b } = s; if (!a || !b) return; stone(c, s); const mine = p => s.me ? s.me === p : !p.bot && s.ps.filter(q => !q.bot).length === 1;
    const A = a.an > b.an ? a : b, U = A === a ? b : a; fighter(c, s, U); fighter(c, s, A); for (const f of s.fly) { c.save(); c.translate(f.x, f.y); c.rotate(f.a); THING[f.k](c); c.restore(); } for (const h of s.hv) { c.save(); c.globalAlpha = clamp(h.l * 3, 0, 1); c.translate(h.x, h.y); c.rotate(h.a); THING[h.k](c, h.q); c.restore(); }
    if (s.ph === 'fight') for (const p of [a, b]) if (p.atk) aimLine(c, s, p, mine(other(s, p))); if (s.ph === 'carve') tip(c, s, s.won, 1); else for (const p of [a, b]) tip(c, s, p, mine(p)); hud(c, s, mine);
  }
  function lantern(c, x, y, r, lit, gone) { c.save(); c.translate(x, y); if (gone && !calm) c.rotate(.3); if (lit) dot(c, 0, 0, r * 1.35, '#ffd34d55'); c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.moveTo(0, -r * 1.25); c.lineTo(0, -r * .8); c.stroke(); c.beginPath(); c.ellipse(0, 0, r * .8, r, 0, 0, TAU); c.stroke(); c.fillStyle = lit ? '#ff6a3d' : '#5a5168'; c.fill(); if (lit) dot(c, 0, 0, r * .4, '#ffd34d', r * .92); rr(c, -r * .45, -r * 1.05, r * .9, r * .26, 3, INK); rr(c, -r * .45, r * .8, r * .9, r * .26, 3, INK); c.restore(); }
  function hud(c, s, mine) {
    const { a, b } = s, big = (t, y = 400, z = 104, col = SUN) => label(c, t, W / 2, y, z, col); if (s.t === 0) return;
    [a, b].forEach((p, i) => { const q = i ? 1 : -1, x0 = W / 2 + q * 116; for (let j = 0; j < LIFE; j++) lantern(c, x0 + q * (28 + j * 68), 56, 29, j < p.hp, p.hurt > 0 && j === p.hp); const X = W / 2 + q * 372; dot(c, X, 56, 42, INK); dot(c, X, 56, 36, COL[p.ci][0]); CAST.buddy(c, X, 60, 21, p.ci); CAM.badge(c, CAM.on[p.ci], X + q * 30, 84, 14); c.textAlign = i ? 'left' : 'right'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.font = K.font(34); c.lineWidth = 8; c.strokeStyle = INK; const tx = X + q * 54; c.strokeText(p.nm, tx, 40, 220); c.fillStyle = '#fff'; c.fillText(p.nm, tx, 40, 220); for (let j = 0; j < s.goal; j++) L.star(c, tx + q * (14 + j * 34), 82, 14, j < p.score ? SUN : '#6b6488', 0, 5);
      const bw = 250, bx = i ? W / 2 + 130 : W / 2 - 130 - bw; rr(c, bx, 104, bw, 26, 13, INK); if (p.en > .04) rr(c, i ? bx + 5 : bx + 5 + (bw - 10) * (1 - p.en), 109, Math.max(16, (bw - 10) * p.en), 16, 8, p.gold > 0 ? '#fff3b0' : p.en < .3 ? '#ff7a5c' : '#6fe08a');
      if (p.msg && !(s.ph === 'carve')) { c.globalAlpha = clamp(p.msg.l * 3, 0, 1); label(c, p.msg.t, clamp(p.X, 300, W - 300), s.fl - TALL - 78 - Math.min(.2, 1 - p.msg.l) * 70, 46 * p.msg.z, p.msg.col); c.globalAlpha = 1; } });
    rr(c, W / 2 - 66, 10, 132, 88, 24, INK); rr(c, W / 2 - 60, 16, 120, 76, 19, s.last || s.left < 10 && s.ph === 'fight' && !calm && Math.floor(s.left * 2) % 2 ? '#ff7a2f' : '#7a3fc0'); label(c, s.last ? 'Last' : String(Math.ceil(s.left)), W / 2, 57, 50, '#fff'); if (s.q.length) { const n = s.q.length; label(c, 'Next', W / 2, 122, 24, '#ffe9a8'); s.q.forEach((p, j) => { const X = W / 2 + (j - (n - 1) / 2) * 56, r = j ? 19 : 24; dot(c, X, 164, r + 4, INK); dot(c, X, 164, r, COL[p.ci][0]); CAST.buddy(c, X, 166, r * .6, p.ci); }); }
    if (s.ph === 'ready') big(s.pt < .9 ? s.ps.length > 2 ? a.nm + ' vs ' + b.nm : s.ps.length < 3 && a.rw === 2 && b.rw === 2 ? 'Final round' : 'Round ' + s.rd : 'Ready…', 400, s.ps.length > 2 && s.pt < .9 ? 72 : 104); if (s.ph === 'fight' && s.pt < .7 && s.left > TIME - 1) big('Taga!', 400, 140); if (s.last && s.ph === 'fight' && s.pt < 1.4) big('Next hit wins!', 400, 92);
    if (s.ph === 'fight' && s.rd === 1 && s.left > TIME - 9 && s.pt > .7) { const p = [a, b].find(mine); if (p && p.hits + p.blocks < 2) { const A = other(s, p).atk; label(c, A ? 'Put your tip on the line to block' : 'Sweep fast across ' + other(s, p).nm + ' to cut', W / 2, H - 42, 40, A ? '#8fe0ff' : '#fff'); } }
    if (s.ph === 'won') { big(s.why || s.won.nm + ' wins the round!', 236, 80); if (s.won.score >= s.goal) label(c, s.won.nm + ' wins the duel!', W / 2, 312, 48); }
    if (s.ph === 'carve') { const w = s.won, me = mine(w) && !w.bot, u = clamp(1 - s.pt / (w.bot ? 3.2 : MARK), 0, 1); label(c, me ? 'Itaga mo sa bato!' : w.nm + ' carves it in stone', W / 2, 232, 62, SUN); if (!w.bot) label(c, finger(w) ? 'Draw with your finger' : w.pid === 'kb' ? 'Hold the mouse button and draw' : 'Hold the button and draw', W / 2, H - 70, 38); rr(c, W / 2 - 200, H - 36, 400, 20, 10, INK); rr(c, W / 2 - 196, H - 32, Math.max(12, 392 * u), 12, 6, SUN); }
  }
  return { itaga: T, _t: { cut, land, over, mid, LV, WIND } };
};
if (typeof module === 'object') module.exports = Taga;
