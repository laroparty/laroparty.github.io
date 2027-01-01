// Paintball Campus: first-person paintball for 2 to 8. Every phone draws its own player's view (mirror.js), the big screen shows the match from outside.
// The rules run without any 3D. x and z lie on the ground, a is where somebody looks (0 along +x, growing to the right), pit is up and down. A person is about 4.4 high.
(globalThis.MV ||= {}).splat = 1;
// The edge of a blob of paint: soft lobes, no spikes
const PAINT = a => .84 + .17 * Math.sin(a * 5 + 1) + .09 * Math.sin(a * 7 + 2) + .07 * Math.cos(a * 2);
const Splat = K => {
  const { W, H, TAU, rnd, clamp, label, rr, font, calm, lerp, seeded, sound, load, ready3, render, bar, spot, INK, SUN, CAM } = K, hyp = Math.hypot, abs = Math.abs, PI = Math.PI;
  const HX = 58, HZ = 34, R = 1.15, TALL = 4.4, LOW = 2.9, EYE = 3.7, DUCK = 2.15, SPEED = 13.5, BV = 92, BG = 7, MAG = 12, HP = 3, GAP = .21, LOADING = 1.25, LIMIT = { elim: 80, flag: 180, univ: 150 }, GOAL = { elim: 3, flag: 3 }, BACK = 5;
  const RED = { n: 'Red team', c: '#f0443a', d: '#a92420' }, BLUE = { n: 'Blue team', c: '#2f7bff', d: '#1745ad' }, adiff = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
  // What stands on the field: [kind, x, z, size along x, size along z, height]. can: round. Half of it is listed, the other half is the same turned round
  const wall = 2.8, FIELD = {
    espana: { mid: [['post', 0, -8.2, 8, 8, 18], ['post', 0, 8.2, 8, 8, 18]], half: [['box', -43, 0, 2.4, 13, wall], ['jeep', -24, -14, 15, 6, 7], ['can', -30, 10, 5, 5, 6], ['box', -14, 4, 3, 8, wall], ['cart', -12, 22, 7, 4, 5], ['box', -38, 24, 8, 2.6, 6], ['can', -40, -24, 4.4, 4.4, wall], ['box', -6, -24, 2.6, 10, 6]] },
    diliman: { mid: [['tower', 0, 0, 10.4, 10.4, 30]], half: [['box', -44, 0, 2.4, 13, wall], ['box', -26, 0, 3, 10, 6], ['can', -15, -13, 5.4, 5.4, wall], ['jeep', -22, 21, 15, 6, 7], ['can', -35, -18, 5, 5, 6], ['box', -11, 15, 9, 2.6, wall], ['box', -20, -26, 2.6, 9, 6], ['can', -40, 16, 4, 4, wall]] },
    katipunan: { mid: [['box', 0, 0, 3, 18, wall], ['box', 0, -24, 4, 7, 6], ['box', 0, 24, 4, 7, 6]], half: [['box', -43, 0, 2.4, 13, wall], ['can', -14, 0, 5.4, 5.4, 6], ['cart', -15, -17, 4, 7, 5], ['box', -25, 11, 9, 2.6, wall], ['jeep', -30, -21, 15, 6, 7], ['can', -13, 20, 5, 5, wall], ['box', -30, 25, 2.6, 8, 6], ['can', -31, -5, 4, 4, wall]] },
    taft: { mid: [['can', 0, 0, 4.4, 4.4, 16], ['can', 0, -22, 4.4, 4.4, 16], ['can', 0, 22, 4.4, 4.4, 16]], half: [['box', -44, 0, 2.4, 13, wall], ['box', -10, -11, 3, 9, wall], ['cart', -12, 12, 4, 7, 5], ['jeep', -25, 2, 15, 6, 7], ['box', -24, -20, 10, 2.6, 6], ['can', -24, 20, 5, 5, 6], ['can', -37, 14, 4, 4, wall], ['box', -38, -16, 2.6, 8, wall]] }
  }, KEEP = {};
  // One field, ready for use: its covers, and a map in squares of two by two to find ways on
  const CS = 2, CW = HX * 2 / CS, CH = HZ * 2 / CS;
  function field(k) {
    if (KEEP[k]) return KEEP[k]; const F = FIELD[k] || FIELD.espana, C = [], add = ([t, x, z, w, d, h], back) => C.push({ t, x, z, w, d, h, r: t === 'can' ? w / 2 : 0, back });
    F.mid.forEach(q => add(q, 0)); F.half.forEach(q => { add(q, 0); add([q[0], -q[1], -q[2], ...q.slice(3)], 1); });
    const grid = new Uint8Array(CW * CH); for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const x = (i + .5) * CS - HX, z = (j + .5) * CS - HZ; if (C.some(c => gap(c, x, z) < R + .35) || abs(x) > HX - 1.2 || abs(z) > HZ - 1.2) grid[j * CW + i] = 1; } return KEEP[k] = { C, grid, k };
  }
  // How far a place on the ground is from a cover (below 0: inside it)
  const gap = (c, x, z) => c.r ? hyp(x - c.x, z - c.z) - c.r : (() => { const u = abs(x - c.x) - c.w / 2, v = abs(z - c.z) - c.d / 2; return u > 0 && v > 0 ? hyp(u, v) : Math.max(u, v); })();
  // The first cover on the way from a to b: how far along (0 to 1) and which way its side faces. Without one: null
  function wayOf(F, x0, y0, z0, x1, y1, z1) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0; let t = 2, nx = 0, ny = 0, nz = 0;
    for (const c of F.C) {
      const rx = c.r || c.w / 2, rz = c.r || c.d / 2; if (Math.min(x0, x1) > c.x + rx || Math.max(x0, x1) < c.x - rx || Math.min(z0, z1) > c.z + rz || Math.max(z0, z1) < c.z - rz || Math.min(y0, y1) > c.h) continue;
      let a = 0, b = 1, ax = 0, az = 0, ay = 0;
      if (c.r) { const ox = x0 - c.x, oz = z0 - c.z, A = dx * dx + dz * dz, B = ox * dx + oz * dz, q = ox * ox + oz * oz - c.r * c.r, D = B * B - A * q; if (A < 1e-9 ? q > 0 : D < 0) continue; if (A > 1e-9) { const s = Math.sqrt(D), e = (-B - s) / A; if (e > a) { a = e; ax = (ox + dx * e) / c.r; az = (oz + dz * e) / c.r; } b = Math.min(b, (-B + s) / A); } }
      else { let out = 0; for (const [o, d, h, w] of [[x0 - c.x, dx, rx, 0], [z0 - c.z, dz, rz, 1]]) { if (abs(d) < 1e-9) { if (abs(o) > h) out = 1; continue; } let e = (-h - o) / d, f = (h - o) / d; if (e > f) [e, f] = [f, e]; if (e > a) { a = e; ax = w ? 0 : -Math.sign(d); az = w ? -Math.sign(d) : 0; } b = Math.min(b, f); } if (out) continue; }
      if (abs(dy) > 1e-9) { const e = (c.h - y0) / dy; if (dy < 0) { if (e > a) { a = e; ax = az = 0; ay = 1; } } else b = Math.min(b, e); } else if (y0 > c.h) continue;
      if (a <= b && a < t && (ax || az || ay || a === 0)) { t = a; nx = ax; ny = ay; nz = az; }
    }
    return t <= 1 ? [t, nx, ny, nz] : null;
  }
  const cell = (x, z) => clamp(Math.floor((z + HZ) / CS), 0, CH - 1) * CW + clamp(Math.floor((x + HX) / CS), 0, CW - 1), midX = i => (i % CW + .5) * CS - HX, midZ = i => (Math.floor(i / CW) + .5) * CS - HZ;
  const free = (F, i) => { if (!F.grid[i]) return i; for (let r = 1; r < 8; r++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) { const x = i % CW + k, y = Math.floor(i / CW) + j; if (x >= 0 && y >= 0 && x < CW && y < CH && !F.grid[y * CW + x]) return y * CW + x; } return i; };
  // The shortest way on the map, as a list of squares
  const from = new Int32Array(CW * CH), cost = new Float32Array(CW * CH);
  function route(F, x0, z0, x1, z1) {
    const a = free(F, cell(x0, z0)), b = free(F, cell(x1, z1)); if (a === b) return [b]; cost.fill(1e9); cost[b] = 0; from[b] = b; let now = [b]; // from the goal outwards, ring by ring
    for (let g = 0; now.length && g < 400; g++) { const next = []; for (const i of now) { if (i === a) continue; const x = i % CW, y = Math.floor(i / CW); for (let k = 0; k < 8; k++) { const u = [1, -1, 0, 0, 1, 1, -1, -1][k], v = [0, 0, 1, -1, 1, -1, 1, -1][k], X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= CW || Y >= CH) continue; const j = Y * CW + X; if (F.grid[j] || k > 3 && (F.grid[y * CW + X] || F.grid[Y * CW + x])) continue; const c = cost[i] + (k > 3 ? 1.41 : 1); if (c < cost[j] - .01) { cost[j] = c; from[j] = i; next.push(j); } } } now = next; }
    if (cost[a] > 1e8) return []; const L = []; for (let i = a, n = 0; i !== b && n++ < 300;) L.push(i = from[i]); return L;
  }
  const clearWay = (F, x0, z0, x1, z1) => { const n = Math.ceil(hyp(x1 - x0, z1 - z0) / 1); for (let i = 1; i <= n; i++) if (F.grid[cell(lerp(x0, x1, i / n), lerp(z0, z1, i / n))]) return false; return true; };
  const fd = s => field(s.vn);
  class Mind {} // what a computer player thinks. Not a plain object, so it stays on this device

  const eyeY = p => p.cr ? DUCK : EYE, top = p => p.cr ? LOW : TALL, up = (s, p) => !p.out, foes = (s, p) => s.ps.filter(q => q.tm !== p.tm && !q.out), teamOf = (s, p) => s.tms[p.tm], dirOf = (a, t) => [Math.cos(a) * Math.cos(t), Math.sin(t), Math.sin(a) * Math.cos(t)];
  const ev = (s, o) => { o.n = ++s.en; s.ev.push(o); if (s.ev.length > 36) s.ev.shift(); }, tell = (s, t, c = '#ffffff', d = 2.2) => { s.say = t; s.sayC = c; s.sayT = s.t + d; };
  const feed = (s, a, b, k) => { s.fd.push({ a: a ? s.ps.indexOf(a) : -1, b: s.ps.indexOf(b), k, t: s.t }); if (s.fd.length > 4) s.fd.shift(); };
  // Where a team starts
  const HOME = [[-50, 0], [50, 0], [0, -30], [0, 30], [50, 28]], CORNER = [[-50, -25], [50, 25], [50, -25], [-50, 25], [0, 30]], homeOf = (s, t) => (s.mode === 'univ' && s.tms.length > 2 ? CORNER : HOME)[t];
  function place(s, p, first) {
    const [x, z] = homeOf(s, p.tm), mates = s.ps.filter(q => q.tm === p.tm), i = mates.indexOf(p), o = (i - (mates.length - 1) / 2) * 5; let X = x, Z = clamp(z + o, -HZ + 3, HZ - 3); if (abs(x) < 20) { X = o; Z = z; }
    if (!first && s.mode === 'univ') { const E = s.ps.filter(q => q.tm !== p.tm && !q.out); let best = -1; for (const [a, b] of [...CORNER.slice(0, 4), HOME[0], HOME[1]]) { const d = Math.min(99, ...E.map(q => hyp(q.X - a, q.Z - b))); if (d > best) { best = d; X = a; Z = b + rnd(-3, 3); } } Z = clamp(Z, -HZ + 3, HZ - 3); }
    const c = free(fd(s), cell(X, Z)); if (fd(s).grid[cell(X, Z)]) { X = midX(c); Z = midZ(c); } const a = Math.atan2(-Z * .4, -X || (X > 0 ? -1 : 1));
    Object.assign(p, { X, Z, a, pit: 0, fa: a, fn: (p.fn || 0) + 1, mv: 0, cr: 0, ln: 0, hp: HP, am: MAG, rt: 0, ct: 0, out: 0, bt: 0, iv: s.t + (first ? 0 : 1.6), bal: 1, hc: '', fw: s.t + 1.5 }); p.ai = new Mind();
  }
  function round(s) { s.ph = 'go'; s.pt = s.t + (s.rd ? 2 : 1.2); s.balls.length = 0; s.end0 = 0; for (const p of s.ps) place(s, p, 1); s.rd++; s.from = s.t; if (s.mode === 'elim') tell(s, 'Round ' + s.rd, SUN, 1.8); }

  const T = {
    ...Games.splat,
    init(s) {
      const H0 = s.ps.filter(p => !p.bot), B = s.ps.filter(p => p.bot); s.mode = LIMIT[s.mode] ? s.mode : 'elim'; if (!FIELD[s.vn]) s.vn = 'espana';
      if (s.mode === 'univ') { const ks = []; for (const p of H0) { const k = CAM.on[p.ci] || 'barkada'; if (!ks.includes(k) && ks.length < 5) ks.push(k); } for (const k of [...B.map(p => CAM.on[p.ci]), 'espana', 'diliman', 'katipunan', 'taft']) if (ks.length < (s.ps.length > 5 ? 3 : 2) && k && !ks.includes(k)) ks.push(k); s.tms = ks.map(k => ({ k, n: CAM.LIST[k].n, c: CAM.LIST[k].c, d: CAM.LIST[k].d })); }
      else s.tms = [{ ...RED }, { ...BLUE }];
      const n = s.tms.map(() => 0), join = (p, t) => { p.tm = t; n[t]++; }; H0.forEach((p, i) => join(p, s.mode === 'univ' ? Math.max(0, s.tms.findIndex(t => t.k === (CAM.on[p.ci] || 'barkada'))) : i % 2)); for (const p of B) join(p, n.indexOf(Math.min(...n)));
      if (n.filter(v => v).length < 2) s.ps.forEach((p, i) => { p.tm = i % 2; }); // all from one campus and no computer players: two halves
      Object.assign(s, { one: 1, ev: [], en: 0, fd: [], snd: {}, balls: [], sc: s.tms.map(() => 0), rd: 0, end: 0, say: '', sayT: 0, sayC: '#ffffff', bid: 0, sp: [[0, -28.5], [0, 28.5]].map(([x, z]) => { const c = free(fd(s), cell(x, z)); return { x: midX(c), z: midZ(c), t: 0 }; }), fl: s.mode === 'flag' ? [0, 1].map(t => ({ tm: t, x: HOME[t][0] * .97, z: 0, by: -1, home: 1, t: 0 })) : [] });
      s.ps.forEach((p, i) => Object.assign(p, { i, score: 0, tags: 0, caps: 0, n: 0, hn: 0, tn: 0, skill: rnd(.9, 1.1) })); round(s); s.pt = 0;
    },
    late(s, p) { p.i = s.ps.indexOf(p); const n = s.tms.map((_, t) => s.ps.filter(q => q !== p && q.tm === t).length), mine = s.tms.findIndex(t => t.k && t.k === CAM.on[p.ci]); p.tm = mine >= 0 ? mine : n.indexOf(Math.min(...n)); Object.assign(p, { score: 0, tags: 0, caps: 0, n: 0, hn: 0, tn: 0, skill: 1 }); place(s, p); if (s.mode === 'elim' && s.ph === 'play') { p.out = s.t; p.bt = 0; } },
    idle(s, M) { for (const [p, q] of M) if (q && !p.bot) look(s, p, q.ax || 0, q.ay || 0); },
    link(p, q) { p.mo = q.mo ? 1 : 0; },
    act(s, p, k) {
      if (k === 'rl') { if (!p.out && !p.rt && p.am < MAG) reload(s, p); } else if (k === 'cr') { if (!p.out) p.cr = p.cr ? 0 : 1; } else if (k === 'l0' || k === 'l1' || k === 'l2') p.ln = k === 'l1' ? -1 : k === 'l2' ? 1 : 0;
      else if (k === 'bal' && p.bal > 0 && !p.out && s.ph === 'play') { if (!p.hk) p.bal--; shoot(s, p, 1); }
    },
    step(s, dt) {
      const F = fd(s); if (s.ph === 'go') { if (s.t >= s.pt) { s.ph = 'play'; s.from = s.t; if (s.t > 1) sound(s, 'go', .3, 880, .3, 'square', .07); } }
      for (const p of s.ps) {
        if (p.out) { if (p.bt && s.t >= p.bt) place(s, p); else continue; } if (p.bot) think(s, p, dt); else look(s, p, p.ax || 0, p.ay || 0); if (s.ph === 'go') { p.mv = 0; continue; }
        // walking: y forward, x to the side
        const x = clamp(p.x || 0, -1, 1), y = -clamp(p.y || 0, -1, 1), m = Math.min(1, hyp(x, y)), v = SPEED * (p.cr ? .48 : 1) * (p.hk ? 1.35 : 1), cs = Math.cos(p.a), sn = Math.sin(p.a); p.mv = m < .08 ? 0 : Math.round(m * 10) / 10;
        if (m > .08) { const k = m / (hyp(x, y) || 1) * v * dt; p.X += (cs * y - sn * x) * k; p.Z += (sn * y + cs * x) * k; push(F, p); }
        if (p.rt && s.t >= p.rt) { p.rt = 0; p.am = MAG; } if (!p.rt && p.am < 1) reload(s, p); if (p.h && !p.rt && p.am > 0 && s.t >= p.ct && s.ph === 'play') shoot(s, p, 0);
        for (const c of s.sp) if (c.t <= s.t && hyp(c.x - p.X, c.z - p.Z) < 2.6) { c.t = s.t + 15; p.bal = Math.min(3, p.bal + 1); p.am = MAG; p.rt = 0; if (s.mode !== 'elim') p.hp = HP; p.hc = p.hp < HP ? p.hc : ''; ev(s, { k: 'up', x: c.x, y: 2, z: c.z }); sound(s, 'up', .1, 620, .25, 'sine', .08, 1240); }
      }
      balls(s, dt); if (s.fl.length && s.ph === 'play') flags(s);
      if (s.ph === 'play') { const left = LIMIT[s.mode] - (s.t - s.from);
        if (s.mode === 'elim') { const on = s.tms.map((_, t) => s.ps.filter(p => p.tm === t && !p.out)), a = on.filter(L => L.length); if (a.length < 2 || left <= 0) { const life = on.map(L => L.reduce((q, p) => q + 10 + p.hp, 0)), m = Math.max(...life), w = life.filter(v => v === m).length > 1 ? -1 : life.indexOf(m); if (w >= 0) { s.sc[w]++; tell(s, s.tms[w].n + ' wins the round', s.tms[w].c, 2.6); } else tell(s, 'Nobody wins this round', '#ffffff', 2.6); s.ph = 'end'; s.pt = s.t + 2.8; sound(s, 'win', .5, 520, .5, 'triangle', .1, 1040); } }
        else if (left <= 0 || GOAL[s.mode] && Math.max(...s.sc) >= GOAL[s.mode]) { s.ph = 'end'; s.pt = s.t + 1.6; tell(s, left <= 0 ? 'Time!' : 'That’s the match!', SUN, 2); }
      } else if (s.ph === 'end' && s.t >= s.pt && !s.end) { if (s.mode === 'elim' && Math.max(...s.sc) < GOAL.elim && s.rd < 7) round(s); else s.end = 1; }
    },
    done: s => s.end, champs(s) { const m = Math.max(...s.sc), w = s.sc.filter(v => v === m).length; return w > 1 ? [] : s.ps.filter(p => p.tm === s.sc.indexOf(m)).sort((a, b) => b.score - a.score); }, rank: s => [...s.ps].sort((a, b) => s.sc[b.tm] - s.sc[a.tm] || b.score - a.score || a.hn - b.hn), place: (p, s) => 1 + s.sc.filter(v => v > s.sc[p.tm]).length,
    title(s) { const m = Math.max(...s.sc), L = s.tms.filter((_, t) => s.sc[t] === m); return L.length > 1 ? 'It’s a draw' : L[0].n + ' wins, ' + s.sc.slice().sort((a, b) => b - a).join(' to '); }, res: p => p.tags + (p.tags === 1 ? ' tag' : ' tags') + (p.caps ? ', ' + p.caps + (p.caps === 1 ? ' flag' : ' flags') : ''), hud: (p, s) => s.sc[p.tm], ready: () => 1,
    stat: (p, s) => p.out ? 'You’re covered in paint' : teamOf(s, p).n, own: (p, s) => [p.am, p.rt ? 1 : 0, p.hp, p.bal, p.cr, p.n, p.hn, p.tn, p.out ? 1 : 0, p.fn, Math.round(p.fa * 1e3), s.ph === 'play' ? 1 : 0], draw, map, _t: { field, gap, route, wayOf, clearWay, free, cell, midX, midZ, FIELD, HX, HZ, HOME, CORNER, MAG, HP, BACK }
  };
  // Where a person looks comes from their own device: ax is a turn, ay up and down. After a new start the device first has to have turned to where the player now faces
  function look(s, p, ax, ay) { const a = ax * PI, t = ay * 1.3; if (p.fw) { if (!ax && !ay || abs(adiff(a, p.fa)) > .7 && s.t < p.fw) return; p.fw = 0; } p.a = a; p.pit = clamp(t, -1.2, 1.2); }
  function push(F, p) { for (let k = 0; k < 2; k++) for (const c of F.C) { const g = gap(c, p.X, p.Z); if (g >= R) continue; if (c.r) { const d = hyp(p.X - c.x, p.Z - c.z) || 1; p.X = c.x + (p.X - c.x) / d * (c.r + R); p.Z = c.z + (p.Z - c.z) / d * (c.r + R); } else { const u = abs(p.X - c.x) - c.w / 2, v = abs(p.Z - c.z) - c.d / 2, sx = Math.sign(p.X - c.x) || 1, sz = Math.sign(p.Z - c.z) || 1; if (u > 0 && v > 0) { const d = hyp(u, v) || 1; p.X += sx * u / d * (R - d); p.Z += sz * v / d * (R - d); } else if (u > v) p.X = c.x + sx * (c.w / 2 + R); else p.Z = c.z + sz * (c.d / 2 + R); } } p.X = clamp(p.X, -HX + R, HX - R); p.Z = clamp(p.Z, -HZ + R, HZ - R); }
  function reload(s, p) { if (p.hk) { p.am = MAG; return; } p.rt = s.t + LOADING; sound(s, 'rl' + p.i, .2, 300, .14, 'triangle', .05, 200); }
  const side = (s, p) => { if (!p.ln) return 0; for (let k = 1.5; k > .2; k -= .4) { const x = p.X - Math.sin(p.a) * k * p.ln, z = p.Z + Math.cos(p.a) * k * p.ln; if (!fd(s).C.some(c => c.h > eyeY(p) - .6 && gap(c, x, z) < .55)) return k * p.ln; } return 0; };
  const eye = (s, p) => { const l = side(s, p); return [p.X - Math.sin(p.a) * l, eyeY(p) - (l ? .15 : 0), p.Z + Math.cos(p.a) * l]; };
  const sees = (s, p, q) => { const [x, y, z] = eye(s, p); return !wayOf(fd(s), x, y, z, q.X, top(q) * .82, q.Z) || !wayOf(fd(s), x, y, z, q.X, top(q) * .45, q.Z); };
  // Where to aim so that the ball and a walking rival meet
  const lead = (s, p, q, v = BV) => { const d = hyp(q.X - p.X, q.Z - p.Z), t = d / v, x = q.X + (q.ai?.u || 0) * t, z = q.Z + (q.ai?.v || 0) * t, y = top(q) * .62, [ex, ey, ez] = eye(s, p); return [Math.atan2(z - ez, x - ex), Math.atan2(y - ey + BG * t * t / 2, hyp(x - ex, z - ez)), d]; };
  function shoot(s, p, big) {
    let a = p.a, t = p.pit; const [ex, ey, ez] = eye(s, p); if (!big) { p.am -= p.hk ? 0 : 1; p.ct = s.t + GAP * (p.hk ? .6 : 1); }
    // A little help: a shot that would just miss goes where it was meant to. Less for a mouse, which is steadier than a moving phone
    if (!p.bot && !big) { let best = p.mo ? .03 : .062, to = null; for (const q of foes(s, p)) { const [qa, qt, d] = lead(s, p, q), now = Math.atan2(q.Z - ez, q.X - ex), da = Math.min(abs(adiff(a, qa)), abs(adiff(a, now))), dt = abs(t - qt), e = hyp(da, dt * .8); if (e < best + Math.min(.05, 1.2 / d) && sees(s, p, q)) { best = e; to = [qa, qt]; } } if (to) { a += adiff(to[0], a) * .85; t += (to[1] - t) * .85; } a += rnd(-.006, .006); }
    const v = big ? 40 : BV, [dx, dy, dz] = dirOf(a, big ? t + .2 : t), sx = -Math.sin(a), sz = Math.cos(a), o = big ? 0 : .35; s.balls.push({ id: ++s.bid, x: ex + sx * o + dx * .9, y: ey - .3 + dy * .9, z: ez + sz * o + dz * .9, dx: dx * v - sx * o * v / 45, dy: dy * v + .3 * v / 45, dz: dz * v - sz * o * v / 45, g: big ? 26 : BG, t0: s.t, c: p.tm, by: p.i, b: big ? 1 : 0 }); p.n++; p.lt = s.t;
    if (big) sound(s, 'bal', .1, 260, .3, 'sine', .09, 520); else sound(s, 'sh' + p.i, .05, rnd(360, 430), .09, 'square', .045, 150);
  }
  const at = (b, t) => { const u = t - b.t0; return [b.x + b.dx * u, b.y + b.dy * u - b.g * u * u / 2, b.z + b.dz * u]; };
  function balls(s, dt) {
    for (let i = s.balls.length - 1; i >= 0; i--) {
      const b = s.balls[i], t0 = Math.max(b.t0, s.t - dt), [x0, y0, z0] = at(b, t0), [x1, y1, z1] = at(b, s.t), o = s.ps[b.by]; let t = 2, n = null, who = null; const w = wayOf(fd(s), x0, y0, z0, x1, y1, z1); if (w) { t = w[0]; n = w.slice(1); }
      if (y1 <= .05 && y0 > y1) { const e = (y0 - .05) / (y0 - y1); if (e < t) { t = e; n = [0, 1, 0]; } }
      for (const q of s.ps) { if (q.tm === b.c || q.out) continue; const dx = x1 - x0, dz = z1 - z0, A = dx * dx + dz * dz, ox = x0 - q.X, oz = z0 - q.Z, B = ox * dx + oz * dz, e = clamp(A ? -B / A : 0, 0, 1), y = y0 + (y1 - y0) * e; if (e < t && hyp(ox + dx * e, oz + dz * e) < R + (b.b ? .5 : .18) && y > 0 && y < top(q) + .25) { t = e; who = q; n = null; } }
      const far = abs(x1) > HX + 14 || abs(z1) > HZ + 14; if (t > 1 && !far) continue; s.balls.splice(i, 1); if (t > 1) continue; const x = lerp(x0, x1, t), y = lerp(y0, y1, t), z = lerp(z0, z1, t);
      if (b.b) { ev(s, { k: 'big', x, y, z, c: b.c }); sound(s, 'bb', .05, 170, .35, 'sawtooth', .1, 60); for (const q of s.ps) { if (q.tm === b.c || q.out) continue; const d = hyp(q.X - x, q.Z - z, (top(q) / 2 - y) * .6); if (d < 7.5 && (who === q || !wayOf(fd(s), x - (b.dx * .012), y + .3, z - (b.dz * .012), q.X, top(q) * .6, q.Z))) hit(s, q, o, b, d < 4 ? 2 : 1); } }
      else if (who) { ev(s, { k: 'hit', x, y, z, c: b.c, q: who.i }); hit(s, who, o, b, 1); } else ev(s, { k: 'sp', x: x + n[0] * .04, y: y + n[1] * .04, z: z + n[2] * .04, u: n[0], v: n[1], w: n[2], c: b.c });
    }
    if (dt > 0) for (const p of s.ps) { const A = p.ai; if (A.x !== undefined) { const k = 1 - Math.exp(-dt * 12); A.u = (A.u || 0) + ((p.X - A.x) / dt - (A.u || 0)) * k; A.v = (A.v || 0) + ((p.Z - A.z) / dt - (A.v || 0)) * k; } A.x = p.X; A.z = p.Z; }
  }
  function hit(s, q, o, b, k) {
    if (q.hk || s.t < q.iv || s.ph !== 'play') return; q.hp -= k; q.hc = s.tms[b.c].c; q.hn++; q.ht = s.t; q.ha = Math.atan2(o.Z - q.Z, o.X - q.X); if (q.bot && q.ai) q.ai.hurt = o.i; sound(s, 'h' + q.i, .08, 240, .14, 'sawtooth', .07, 110); if (q.hp > 0) return;
    q.hp = 0; q.out = s.t; q.bt = s.mode === 'elim' ? 0 : s.t + BACK; q.by = o.i; q.mv = 0; q.cr = 0; o.tags++; o.score++; o.tn++; feed(s, o, q, 'tag'); ev(s, { k: 'out', x: q.X, y: 2, z: q.Z, c: b.c }); if (s.mode === 'univ') s.sc[o.tm]++;
    for (const f of s.fl) if (f.by === q.i) { f.by = -1; f.x = q.X; f.z = q.Z; f.t = s.t + 14; tell(s, s.tms[f.tm].n + '’s flag is down', s.tms[f.tm].c); } sound(s, 'out', .08, 480, .4, 'triangle', .1, 120);
  }
  function flags(s) {
    for (const f of s.fl) { const hx = HOME[f.tm][0] * .97; if (f.by >= 0) { const p = s.ps[f.by]; f.x = p.X; f.z = p.Z; const mine = s.fl[p.tm], gx = HOME[p.tm][0] * .97; if (mine.home && hyp(p.X - gx, p.Z) < 3.6) { s.sc[p.tm]++; p.caps++; p.score += 3; feed(s, p, p, 'cap'); tell(s, p.nm + ' brings home a flag!', s.tms[p.tm].c, 2.6); ev(s, { k: 'cap', x: gx, y: 4, z: 0, c: p.tm }); sound(s, 'cap', .3, 523, .5, 'square', .08, 1046); Object.assign(f, { by: -1, home: 1, x: hx, z: 0 }); } continue; }
      if (!f.home && s.t > f.t) { Object.assign(f, { home: 1, x: hx, z: 0 }); tell(s, s.tms[f.tm].n + '’s flag is back', s.tms[f.tm].c); }
      for (const p of s.ps) { if (p.out || hyp(p.X - f.x, p.Z - f.z) > 2.7) continue; if (p.tm === f.tm) { if (!f.home) { Object.assign(f, { home: 1, x: hx, z: 0 }); tell(s, p.nm + ' saved the flag', s.tms[f.tm].c); sound(s, 'sv', .3, 440, .3, 'sine', .08, 880); } } else { f.by = p.i; f.home = 0; p.hp = HP; p.iv = s.t + 1.2; /* a fresh shirt for who takes it */ tell(s, p.nm + ' has ' + s.tms[f.tm].n.replace(' team', '').toLowerCase() + '’s flag!', s.tms[p.tm].c); sound(s, 'fl', .3, 700, .3, 'square', .07, 350); break; } } }
  }

  /* ---------- computer players ---------- */
  const WIT = [{ turn: 2.6, off: .1, wait: 1, see: 42 }, { turn: 3.6, off: .06, wait: .6, see: 54 }, { turn: 4.8, off: .036, wait: .36, see: 66 }, { turn: 6.4, off: .02, wait: .2, see: 80 }];
  function think(s, p, dt) {
    const A = p.ai, Q0 = WIT[s.cpu] || WIT[1], F = fd(s), Q = s.mode === 'flag' ? { ...Q0, off: Q0.off * 1.7, wait: Q0.wait * 1.6, see: Q0.see * .7 } : Q0 /* with flags everybody has more on their mind */; A.t = (A.t ?? rnd(0, .2)) - dt; A.w = (A.w || rnd(0, 9)) + dt; p.h = 0; p.x = p.y = 0;
    if (A.t <= 0) { A.t = .16; let best = Q.see, tg = -1; for (const q of foes(s, p)) { const d = hyp(q.X - p.X, q.Z - p.Z), b = abs(adiff(Math.atan2(q.Z - p.Z, q.X - p.X), p.a)); if (d < best && (b < 1.15 || d < 7 || A.hurt === q.i) && sees(s, p, q)) { best = d; tg = q.i; } } if (tg !== A.tg) { A.tg = tg; A.seen = s.t; A.off = rnd(-1, 1); A.off2 = rnd(-1, 1); } if (tg >= 0) { A.hurt = -1; A.lx = s.ps[tg].X; A.lz = s.ps[tg].Z; A.lt = s.t; } }
    const q = A.tg >= 0 && !s.ps[A.tg].out ? s.ps[A.tg] : null; let want = null, pit = 0;
    if (q) { const [a, t, d] = lead(s, p, q), e = Q.off * (1 + d / 60), wob = Math.sin(A.w * 1.7) * .6; want = a + (A.off * .6 + wob) * e; pit = t + (A.off2 * .5 + Math.cos(A.w * 2.1) * .4) * e * .7; if (s.t - A.seen > Q.wait && abs(adiff(want, p.a)) < .05 + Q.off * .5 && s.ph === 'play' && !p.rt) { p.h = Math.sin(A.w * 2.3 + p.i) > -.55 ? 1 : 0; if (p.bal > 0 && d > 12 && d < 30 && Math.random() < dt * .25) T.act(s, p, 'bal'); } }
    else if (A.hurt >= 0 && s.ps[A.hurt] && s.t - (p.ht || -9) < 2) want = Math.atan2(s.ps[A.hurt].Z - p.Z, s.ps[A.hurt].X - p.X);
    if (!q && p.am < 6 && !p.rt) reload(s, p); if (s.ph !== 'play') { if (want !== null) p.a += clamp(adiff(want, p.a), -Q.turn * dt, Q.turn * dt); return; }
    // where to go
    if (!A.go || s.t > A.gt || hyp(A.go[0] - p.X, A.go[1] - p.Z) < 3) { A.go = goal(s, p, A); A.gt = s.t + rnd(2.5, 5); A.way = null; }
    if (!A.way || s.t > A.wt) { A.way = route(F, p.X, p.Z, A.go[0], A.go[1]); A.wt = s.t + 1.1; A.k = 0; }
    let mx = 0, mz = 0; const carry = s.fl.some(f => f.by === p.i); const W0 = A.way; while (A.k < W0.length - 1 && hyp(midX(W0[A.k]) - p.X, midZ(W0[A.k]) - p.Z) < 1.5) A.k++; let j = Math.min(W0.length - 1, A.k + 5); while (j > A.k && !clearWay(F, p.X, p.Z, midX(W0[j]), midZ(W0[j]))) j--; if (W0.length) { mx = midX(W0[j]) - p.X; mz = midZ(W0[j]) - p.Z; const m = hyp(mx, mz) || 1; mx /= m; mz /= m; }
    if (q && !carry) { const d = hyp(q.X - p.X, q.Z - p.Z), sd = Math.sin(A.w * 1.3 + p.i * 2) > 0 ? 1 : -1, ax = (q.X - p.X) / d, az = (q.Z - p.Z) / d, k = d > 30 ? .5 : d < 11 ? -.6 : 0, his = s.fl[1 - p.tm], hunt = s.mode === 'flag' && his.by < 0 && hyp(his.x - p.X, his.z - p.Z) < 46 && A.go && hyp(A.go[0] - his.x, A.go[1] - his.z) < 2; if (!hunt) { mx = -az * sd * .8 + ax * k; mz = ax * sd * .8 + az * k; } if (s.cpu > 0 && d > 22 && Math.sin(A.w * .7 + p.i) > .55) { p.cr = 1; mx *= .4; mz *= .4; } else p.cr = 0; } else p.cr = 0;
    if (want === null) want = mx || mz ? Math.atan2(mz, mx) + Math.sin(A.w * 1.1) * .35 : p.a; p.a += clamp(adiff(want, p.a), -Q.turn * dt, Q.turn * dt); if (abs(p.a) > PI) p.a = adiff(p.a, 0); p.pit += clamp(pit - p.pit, -3 * dt, 3 * dt);
    const cs = Math.cos(p.a), sn = Math.sin(p.a), sp = [.72, .84, .95, 1][s.cpu] ?? .84; p.y = -(mx * cs + mz * sn) * sp; p.x = (-mx * sn + mz * cs) * sp;
    // stuck behind something: choose another way
    if (s.t > (A.st || 0)) { if (A.sx !== undefined && hyp(p.X - A.sx, p.Z - A.sz) < .6 && !q) A.go = null; A.sx = p.X; A.sz = p.Z; A.st = s.t + 1.2; }
  }
  function goal(s, p, A) {
    const near = (x, z, r) => { const c = free(fd(s), cell(clamp(x + rnd(-r, r), -HX + 2, HX - 2), clamp(z + rnd(-r, r), -HZ + 2, HZ - 2))); return [midX(c), midZ(c)]; };
    if (s.mode === 'flag') { const mine = s.fl[p.tm], his = s.fl[1 - p.tm]; if (his.by === p.i) return [HOME[p.tm][0] * .97, 0]; if (!mine.home && (mine.by >= 0 || p.i % 2 || his.by >= 0)) return mine.by >= 0 ? near(mine.x, mine.z, 2) : [mine.x, mine.z]; const mates = s.ps.filter(q => q.tm === p.tm && q.bot), guard = mates.length > 1 && mates[0] === p && s.sc[p.tm] >= s.sc[1 - p.tm]; if (guard) return near(HOME[p.tm][0] * .78, 0, 12); return his.by >= 0 ? near(s.ps[his.by].X, s.ps[his.by].Z, 9) : [his.x, his.z]; }
    if (p.hp < 3 && s.mode !== 'elim') { const c = s.sp.find(c => c.t <= s.t && hyp(c.x - p.X, c.z - p.Z) < 34); if (c) return [c.x, c.z]; } if (A.lt && s.t - A.lt < 5) return near(A.lx, A.lz, 7);
    const E = foes(s, p); if (!E.length) return near(0, 0, 20); let q = E[Math.floor(Math.random() * E.length)]; for (const e of E) if (hyp(e.X - p.X, e.Z - p.Z) < hyp(q.X - p.X, q.Z - p.Z) && Math.random() < .6) q = e; return near(q.X, q.Z, s.t - s.from > 35 ? 5 : 15);
  }

  /* ---------- pictures ---------- */
  const small = () => self.THUMBS3 ? 1 : 0;
  // Who the picture belongs to: the one whose device this is. Without one, the match is seen from outside
  const viewer = s => s.me || s.ps.find(p => p.pid === 'kb' && !p.bot) || null, watched = (s, p) => { if (!p || !p.out || s.mode !== 'elim') return p; return s.ps.find(q => q.tm === p.tm && !q.out && !q.bot) || s.ps.find(q => q.tm === p.tm && !q.out) || p; };
  const covers = (c, F, k, f, g) => { for (const q of F.C) { c.fillStyle = q.h > 4 ? f : g; if (q.r) { c.beginPath(); c.arc(q.x * k, q.z * k, q.r * k, 0, TAU); c.fill(); } else c.fillRect((q.x - q.w / 2) * k, (q.z - q.d / 2) * k, q.w * k, q.d * k); } };
  // The field from above: where there is no 3D, and small for who watches
  function map(c, s, x, y, w, all) { const k = w / (HX * 2), h = HZ * 2 * k; rr(c, x - 6, y - 6, w + 12, h + 12, 14, INK); rr(c, x, y, w, h, 9, '#5d9a63'); c.save(); c.translate(x + w / 2, y + h / 2); covers(c, fd(s), k, '#fff6e0', '#e3d3ac'); for (const f of s.fl) { c.fillStyle = INK; c.fillRect(f.x * k - 2, f.z * k - 16, 4, 18); c.fillStyle = s.tms[f.tm].c; c.fillRect(f.x * k + 1, f.z * k - 16, 14, 10); } for (const p of s.ps) { if (p.out) continue; const u = Math.max(7, 1.6 * k); c.save(); c.translate(p.X * k, p.Z * k); c.rotate(p.a); c.fillStyle = INK; c.beginPath(); c.arc(0, 0, u + 3, 0, TAU); c.fill(); c.fillStyle = s.tms[p.tm].c; c.beginPath(); c.arc(0, 0, u, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(u + 5, 0); c.lineTo(u * .2, -u * .7); c.lineTo(u * .2, u * .7); c.fill(); c.restore(); } if (all) for (const b of s.balls) { const [X, , Z] = at(b, s.t); c.fillStyle = s.tms[b.c].c; c.beginPath(); c.arc(X * k, Z * k, 4, 0, TAU); c.fill(); } c.restore(); }
  const clock = v => Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0'), leftOf = s => Math.max(0, Math.ceil(LIMIT[s.mode] - (s.ph === 'play' ? s.t - s.from : s.ph === 'end' ? LIMIT[s.mode] : 0)));
  // The score on top: a board for each team, the clock between or beside them
  function board(c, s, v, y) { const n = s.tms.length, few = n > 3 && v, w = few ? 132 : n > 2 ? 268 : 236, h = 62, two = n === 2, g = two ? 150 : 12, full = n * w + (two ? g : (n - 1) * g + 150); let x = W / 2 - full / 2; const clk = X => { rr(c, X, y, 138, h, 16, INK); label(c, s.ph === 'end' && s.mode === 'elim' ? '·' : clock(leftOf(s)), X + 69, y + h / 2 + 2, 40, s.ph === 'play' && leftOf(s) < 11 ? '#ff8a7a' : '#fff'); }; s.tms.forEach((t, i) => { rr(c, x, y, w, h, 16, INK); rr(c, x + 5, y + 5, w - 10, h - 10, 12, t.c); if (v && v.tm === i) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.roundRect(x + 5, y + 5, w - 10, h - 10, 12); c.stroke(); } if (t.k) CAM.badge(c, t.k, x + 32, y + h / 2, 20); const nm = t.n.replace(' team', ''); if (!few) label(c, nm, x + (t.k ? 58 + (w - 116) / 2 : 22 + (w - 78) / 2), y + h / 2 + 2, Math.min(32, 250 / nm.length), '#fff'); label(c, s.sc[i], x + w - 34, y + h / 2 + 2, 42, '#fff'); x += w; if (two && !i) clk(x + 6); x += two ? g : g; }); if (!two) clk(x); }
  function blob(c, x, y, r, f, k) { const q = seeded(Math.round(k * 999) + 3); const o = q() * TAU; c.fillStyle = f; c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, e = r * PAINT(a + o); c.lineTo(x + Math.cos(a) * e, y + Math.sin(a) * e); } c.fill(); for (let i = 0; i < 4; i++) { const a = q() * TAU, d = r * (1.3 + q() * .6); c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (.08 + q() * .12), 0, TAU); c.fill(); } }
  function radar(c, s, v, x, y, r) { const k = r / 46, a = (self.EYE?.on && v.pid === 'kb' ? self.EYE.a : v.a); c.save(); c.beginPath(); c.arc(x, y, r + 6, 0, TAU); c.fillStyle = INK; c.fill(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#3f7a55'; c.fill(); c.clip(); c.translate(x, y); c.rotate(-a - PI / 2); c.translate(-v.X * k, -v.Z * k); c.fillStyle = '#64a870'; c.fillRect(-HX * k, -HZ * k, HX * 2 * k, HZ * 2 * k); covers(c, fd(s), k, '#fff6e0', '#d9c79a'); const pin = (p, f, u) => { c.beginPath(); c.arc(p.X * k, p.Z * k, u + 2.5, 0, TAU); c.fillStyle = INK; c.fill(); c.beginPath(); c.arc(p.X * k, p.Z * k, u, 0, TAU); c.fillStyle = f; c.fill(); }; for (const p of s.ps) if (p !== v && !p.out && (p.tm === v.tm || p.lt && s.t - p.lt < 1.6)) pin(p, s.tms[p.tm].c, 8); for (const q of s.sp) if (q.t <= s.t) { c.fillStyle = SUN; c.fillRect(q.x * k - 6, q.z * k - 6, 12, 12); } for (const f of s.fl) { const u = hyp(f.x - v.X, f.z - v.Z), e = Math.min(1, 42 / (u || 1)), X = (v.X + (f.x - v.X) * e) * k, Z = (v.Z + (f.z - v.Z) * e) * k; c.save(); c.translate(X, Z); c.rotate(a + PI / 2); c.fillStyle = INK; c.fillRect(-3, -17, 5, 22); c.fillRect(-1, -19, 20, 16); c.fillStyle = s.tms[f.tm].c; c.fillRect(1, -16, 15, 10); c.restore(); } c.restore(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, y - 13); c.lineTo(x + 10, y + 9); c.lineTo(x, y + 4); c.lineTo(x - 10, y + 9); c.fill(); }
  function draw(c, s) {
    const me = viewer(s), v = watched(s, me), V = s.live && render(c, s, build), ex = s.me && self.WIDE || 0, ey = s.me && self.TALL || 0, mob = small(); if (!V) { rr(c, -ex, -ey, W + 2 * ex, H + 2 * ey, 0, '#3f7a55'); map(c, s, 130, 110, W - 260, 1); }
    const L = -ex, TP = -ey, RT = W + ex, BT = H + ey, o = V && V[0], tag = (p, big) => { const q = o && spot(o, p.X, (p.cr ? LOW : TALL) + 1.3, p.Z); if (!q) return; const t = s.tms[p.tm], y = q[1]; font(c, big); const w = c.measureText(p.nm).width + big * .9; c.globalAlpha = .92; rr(c, q[0] - w / 2, y - big * .72, w, big * 1.34, big * .5, INK); rr(c, q[0] - w / 2 + 3, y - big * .72 + 3, w - 6, big * 1.34 - 6, big * .4, t.c); c.globalAlpha = 1; label(c, p.nm, q[0], y + 1, big, '#fff'); };
    if (!me) { // the big screen, seen from outside
      if (V) { for (const p of s.ps) if (!p.out) tag(p, 27); map(c, s, 24, H - 24 - HZ * 2 * 330 / (HX * 2), 330); } board(c, s, null, 18); feeds(c, s, RT - 24, 110, 30); said(c, s, 210, 72); if (s.t < 9 && s.ps.some(p => p.pid)) label(c, 'Look at your phone. That’s what you see', W / 2, H - 50, 40, SUN); return;
    }
    const E = self.EYE?.on && v === me ? self.EYE : null, cx = W / 2, cy = H / 2, fs = mob ? 1.35 : 1;
    if (V) for (const p of s.ps) if (p !== v && !p.out && p.tm === v.tm) tag(p, mob ? 30 : 24);
    if (V) for (const f of s.fl) if (f.by !== v.i) { const q = spot(o, f.x, 8.2, f.z); if (q) { label(c, f.by >= 0 ? s.ps[f.by].nm : f.tm === v.tm ? 'Ours' : 'Take it', clamp(q[0], L + 90, RT - 90), clamp(q[1], TP + 110, BT - 130), mob ? 32 : 26, s.tms[f.tm].c === '#9c1f3a' ? '#ffb0bd' : s.tms[f.tm].c); } }
    // paint on the mask
    const hk = s.t - (v.ht ?? -99); if (hk < 3.2 && v.hc) { const q = seeded(v.hn * 7 + 1); c.globalAlpha = clamp((3.2 - hk) / 1.6, 0, .9); for (let i = 0; i < 3 + (HP - v.hp) * 2; i++) { const a = q() * TAU, d = .78 + q() * .3; blob(c, cx + Math.cos(a) * (cx + ex) * d, cy + Math.sin(a) * (cy + ey) * d, 60 + q() * 90, v.hc, q()); } c.globalAlpha = 1; if (hk < 1.1 && v.ha !== undefined) { const a = adiff(v.ha, E ? E.a : v.a) - PI / 2; c.save(); c.translate(cx, cy); c.rotate(a); c.globalAlpha = 1 - hk / 1.1; c.fillStyle = v.hc; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(178, 0); c.lineTo(140, -34); c.quadraticCurveTo(152, 0, 140, 34); c.closePath(); c.stroke(); c.fill(); c.restore(); c.globalAlpha = 1; } }
    if (v.out && v === me) { rr(c, L, TP, RT - L, BT - TP, 0, '#1d1a1680'); label(c, 'Covered in paint!', cx, cy - 60, 92 * fs, v.hc || SUN); if (v.by >= 0 && s.ps[v.by]) label(c, s.ps[v.by].nm + ' got you', cx, cy + 20, 44 * fs); label(c, v.bt ? 'Back in ' + Math.max(1, Math.ceil(v.bt - s.t)) : 'Wait for the next round', cx, cy + 86, 44 * fs, SUN); }
    else {
      if (v !== me) { const t = 'Watching ' + v.nm; label(c, t, cx, BT - 60, 40 * fs, SUN); } else {
        // the cross in the middle, opening with every shot
        const k = clamp(1 - (s.t - (v.lt ?? -9)) / .16, 0, 1), g = 15 + k * 10; c.lineCap = 'round'; for (const [col, w] of [[INK, 11], ['#ffffff', 5]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(cx + x * g, cy + y * g); c.lineTo(cx + x * (g + 15), cy + y * (g + 15)); } c.stroke(); } c.fillStyle = s.tms[v.tm].c; c.beginPath(); c.arc(cx, cy, 5, 0, TAU); c.fill();
        // how much paint is left, and how clean you still are
        const u = mob ? 1.3 : 1, aw = MAG * 21 * u, ax = cx - aw / 2, ay = BT - 46 * u; if (v.rt) { bar(c, cx - 130 * u, ay - 12 * u, 260 * u, 26 * u, clamp(1 - (v.rt - s.t) / LOADING, 0, 1), SUN); label(c, 'Reloading', cx, ay - 36 * u, 30 * u); } else for (let i = 0; i < MAG; i++) { c.fillStyle = INK; c.beginPath(); c.arc(ax + (i + .5) * 21 * u, ay, 10 * u, 0, TAU); c.fill(); c.fillStyle = i < v.am ? s.tms[v.tm].c : '#ffffff40'; c.beginPath(); c.arc(ax + (i + .5) * 21 * u, ay, 7 * u, 0, TAU); c.fill(); }
        for (let i = 0; i < HP; i++) shield(c, cx + (i - 1) * 46 * u, ay - 48 * u - (v.rt ? 26 * u : 0), 17 * u, i < v.hp); if (!v.rt && v.am < 4) label(c, 'Reload', cx, ay - 100 * u, 32 * u, '#ff8a7a');
      }
      radar(c, s, v, L + 132 * (mob ? 1.1 : 1), TP + 138 * (mob ? 1.1 : 1), mob ? 128 : 112);
    }
    board(c, s, me, TP + 16); feeds(c, s, RT - 24, TP + (mob ? 130 : 104), mob ? 32 : 26); said(c, s, TP + 170, 64);
    if (s.ph === 'go' && s.t < 6) { const t = s.mode === 'flag' ? 'Take their flag and bring it home' : s.mode === 'univ' ? 'Tag every other campus' : 'Tag the whole other team'; label(c, t, cx, cy + 150, 42 * fs, '#fff'); label(c, 'You’re on ' + teamOf(s, me).n, cx, cy - 130, 58 * fs, teamOf(s, me).c === '#9c1f3a' ? '#ff8ea2' : teamOf(s, me).c); }
  }
  const shield = (c, x, y, r, on) => { const p = () => { c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x + r * 1.1, y - r * .9, x + r, y - r * .4); c.quadraticCurveTo(x + r, y + r * .6, x, y + r * 1.1); c.quadraticCurveTo(x - r, y + r * .6, x - r, y - r * .4); c.quadraticCurveTo(x - r * 1.1, y - r * .9, x, y - r); c.closePath(); }; p(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); c.fillStyle = on ? '#7fe0a0' : '#4a443b'; c.fill(); };
  const said = (c, s, y, k) => { if (s.say && s.t < s.sayT) label(c, s.say, W / 2, y, k, s.sayC === '#9c1f3a' ? '#ff8ea2' : s.sayC); };
  function feeds(c, s, x, y, k) { let j = 0; for (const f of s.fd) { if (s.t - f.t > 5 || !s.ps[f.b]) continue; const a = s.ps[f.a], b = s.ps[f.b], t = f.k === 'cap' ? b.nm + ' scored a flag' : a.nm + ' tagged ' + b.nm; font(c, k); const w = c.measureText(t).width + k * 1.2, Y = y + j++ * k * 1.7; c.globalAlpha = .9; rr(c, x - w, Y, w, k * 1.45, k * .5, INK); c.globalAlpha = 1; rr(c, x - w + 4, Y + 4, 10, k * 1.45 - 8, 4, s.tms[(a || b).tm].c); label(c, t, x - w / 2 + 4, Y + k * .75, k, '#fff'); } }
  const build = s => SplatScene(K.kit(), s, { field: field(s.vn), at, viewer, side, HP, watched, HX, HZ, EYE, DUCK, TALL, BACK, teamOf, CAM, HOME, wayOf });
  Object.assign(T, { load, wait: () => { load(); return !ready3(); }, bg: c => rr(c, 0, 0, W, H, 0, '#7cc06a') });
  return { splat: T };
};
// The 3D side: the field with its inflated walls, the campus around it, toy players, and the view through somebody's eyes
const SplatScene = (kit, s, X) => {
  const { T, puffy, ball, tube, cone, toy, join, inked, soft, smile, cloudy, many, drift, drawn, dot, lie, cover, sky, puffs, pool, TAU, SUN, LINE, lerp, seeded, rnd, clamp, calm } = kit, { HX, HZ, field: F, teamOf, CAM } = X, PI = Math.PI, two = [1, -1], LITE = self.LITE, hyp = Math.hypot;
  const L3 = kit.P3, K3 = L3.C, Sc = new T.Scene(), plain = (parts, o) => new T.Mesh(join(parts), toy({ shininess: 26, ...o })), put = (m, x, y, z, ry = 0, k = 1) => { m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(k); Sc.add(m); return m; }, r = seeded(51), vn = s.vn && s.vn !== 'espana' ? s.vn : '', [HC, HD] = L3.TINT[s.vn] || L3.TINT.espana;
  const AIR = { diliman: ['#4fb0ea', '#fff1d0', '#8fd07f', '#e9f3dc'], katipunan: ['#3f78d8', '#ffe6bd', '#7fc493', '#cfdcf2'], taft: ['#63c0f0', '#fff6dc', '#b5c3b2', '#e6eef0'] }[vn] || ['#55b4f0', '#ffeccb', '#a4d184', '#f6ecd6'];
  Sc.fog = new T.Fog(AIR[3], 170, 640); Sc.add(new T.HemisphereLight('#ffffff', '#c3dcb8', 2.3)); const sun = new T.DirectionalLight('#fff3d8', 2); sun.position.set(70, 110, 40); Sc.add(sun); Sc.add(sky(AIR[0], AIR[1], '#fff3b8'));

  /* ---------- the ground ---------- */
  { const g = new T.CircleGeometry(700, 48); g.rotateX(-PI / 2); const lawn = new T.Mesh(lie(g, 26), new T.MeshLambertMaterial({ color: AIR[2], map: cover(0, 1) })); lawn.position.y = -.35; Sc.add(lawn); }
  { const px = LITE ? 8 : 14, w = Math.round(HX * 2 * px), h = Math.round(HZ * 2 * px), map = drawn(w, h, g => { const u = v => v * px, f = seeded(8); g.fillStyle = '#7cc06a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) if (i % 2) { g.fillStyle = '#72b661'; g.fillRect(i * w / 12, 0, w / 12, h); } for (let i = 0; i < 900; i++) dot(g, f() * w, f() * h, 1 + f() * 3, 1 + f() * 2, i % 2 ? '#ffffff1e' : '#2b6b3a1c');
      g.translate(w / 2, h / 2); g.strokeStyle = '#ffffffcc'; g.lineWidth = u(.5); g.strokeRect(-w / 2 + u(1.1), -h / 2 + u(1.1), w - u(2.2), h - u(2.2)); g.beginPath(); g.moveTo(0, -h / 2); g.lineTo(0, h / 2); g.stroke(); g.beginPath(); g.arc(0, 0, u(13), 0, TAU); g.stroke(); g.globalAlpha = .75; CAM.mark(g, s.vn, 0, -u(20), u(4.4), '#ffffff'); CAM.mark(g, s.vn, 0, u(20), u(4.4), '#ffffff'); g.globalAlpha = 1;
      if (s.tms.length === 2) X.HOME.slice(0, 2).forEach(([x], i) => { g.fillStyle = s.tms[i].c + '66'; g.fillRect(i ? u(HX - 12) : -u(HX), -h / 2, u(12), h); g.fillStyle = s.tms[i].c; g.beginPath(); g.arc(u(x * .97), 0, u(3.6), 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = u(.45); g.stroke(); }); });
    map.anisotropy = 8; const g = new T.PlaneGeometry(HX * 2, HZ * 2); g.rotateX(-PI / 2); Sc.add(new T.Mesh(g, new T.MeshLambertMaterial({ map }))); }

  /* ---------- what to hide behind ---------- */
  { const A = [], TWO = [HC, '#fff6e0'], COLS = [HC, '#ff8a3d', '#2fb3a8', '#f2619b', '#7a5be0', '#ffc917'], dark = c => '#' + new T.Color(c).multiplyScalar(.72).getHexString(), turn = (L, x, z, a, k) => A.push(...L3.put(L, x, 0, z, a, k)); let n = 0;
    F.C.forEach((c, i) => { const col = COLS[Math.floor(i / 2) % COLS.length], a = c.back ? PI : 0;
      if (c.t === 'box') { const L = Math.max(c.w, c.d), along = c.w > c.d, m = Math.max(2, Math.round(L / 3.4)); for (let j = 0; j < m; j++) { const o = (j + .5) / m * L - L / 2; A.push([puffy(along ? L / m + .12 : c.w, c.h, along ? c.d : L / m + .12, .3, 12, 10), j % 2 ? '#fff6e0' : col, [c.x + (along ? o : 0), c.h / 2, c.z + (along ? 0 : o)]]); } A.push([puffy(along ? L + .2 : c.w + .3, .5, along ? c.d + .3 : L + .2, .25, 12, 6), dark(col), [c.x, .25, c.z]]); }
      else if (c.t === 'can') { if (c.h > 12) { if (!vn || vn !== 'taft') A.push([tube(c.r, c.r, c.h, 18), '#dcd7cf', [c.x, c.h / 2, c.z]]); else A.push([tube(c.r * .92, c.r, c.h, 18), '#dcd7cf', [c.x, c.h / 2, c.z]], [tube(c.r + .15, c.r + .15, 1.6, 18), SUN, [c.x, 1.4, c.z]], [tube(c.r + .17, c.r + .17, .5, 18), LINE, [c.x, 1.4, c.z]], [new T.BoxGeometry(9, 2, 6), '#cfc9c0', [c.x, c.h - .8, c.z]]); return; }
        const m = Math.max(2, Math.round(c.h / 1.5)), h = c.h / m; for (let j = 0; j < m; j++) A.push([puffy(c.r * 2, h + .16, c.r * 2, .5, 20, 8), j % 2 ? '#fff6e0' : col, [c.x, (j + .5) * h, c.z], [0, 0, 0], [1, 1, 1]], [tube(c.r * .98, c.r * .98, h * .5, 20), j % 2 ? '#fff6e0' : col, [c.x, (j + .5) * h, c.z]]); if (c.h > 4) turn(smile(c.r, c.r * .99, 3.9, 1.5), c.x, c.z, n++ % 2 ? 0 : PI, 1); }
      else if (c.t === 'jeep') turn(L3.jeep(i % 4 < 2 ? { a: HC, b: '#fff6e0' } : { a: '#1f6fe0', b: '#e8303a' }), c.x, c.z, a, 1); else if (c.t === 'cart') turn(L3.cart({ a: col, b: '#fff6e0' }), c.x, c.z, (c.w > c.d ? PI / 2 : 0) + a, 1.06);
      else if (c.t === 'tower') turn(L3.tower(), c.x, c.z, 0, .8); });
    if (F.C[0].t === 'post') turn(L3.arch(), 0, 0, 0, 1); put(plain(A), 0, 0, 0); if (vn === 'taft') put(plain(L3.train({ n: 6, y: 17 }), { shininess: 10 }), 0, 0, 0);
    const sh = []; for (const c of F.C) { const g = new T.PlaneGeometry(c.w + 1.6, c.d + 1.6); g.rotateX(-PI / 2); sh.push([g, '#1d3a26', [c.x - .7, .03, c.z + .7]]); } const m = new T.Mesh(join(sh), new T.MeshBasicMaterial({ color: '#16331f', transparent: true, opacity: .26, depthWrite: false })); Sc.add(m); }

  /* ---------- around the field ---------- */
  { const A = [], n = 20; for (const q of two) { for (let i = 0; i < n; i++) A.push([puffy(HX * 2 / n + .1, 2.4, 1.3, .25, 8, 6), i % 2 ? '#fff6e0' : HC, [(i + .5) * HX * 2 / n - HX, 1.2, q * (HZ + .7)]]); for (let i = 0; i < 12; i++) A.push([puffy(1.3, 2.4, HZ * 2 / 12 + .1, .25, 8, 6), i % 2 ? '#fff6e0' : HD, [q * (HX + .7), 1.2, (i + .5) * HZ * 2 / 12 - HZ]]); for (let i = 0; i <= 6; i++) A.push([tube(.24, .3, 15, 8), '#f4f1ea', [(i / 6 - .5) * (HX * 2 + 2), 7.5, q * (HZ + 1.8)]], [ball(.5, 8, 6), SUN, [(i / 6 - .5) * (HX * 2 + 2), 15.2, q * (HZ + 1.8)]]); }
    const F2 = [HC, '#ffc917', '#f2619b', '#2fb3a8', '#fff6e0']; for (const q of two) for (let i = 0; i < 48; i++) { const u = (i + .5) / 48, x = (u - .5) * (HX * 2 + 2), y = 14.8 - Math.sin((u * 6 % 1) * PI) * 1.7; A.push([cone(.62, 1.5, 3), F2[i % 5], [x, y - .7, q * (HZ + 1.8)], [PI, 0, 0], [1, 1, .25]]); } put(plain(A), 0, 0, 0);
    const mesh = drawn(64, 64, (g, w) => { g.clearRect(0, 0, w, w); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.strokeRect(0, 0, w, w); }); mesh.repeat.set(70, 8); for (const q of two) { const m = new T.Mesh(new T.PlaneGeometry(HX * 2, 12.4), new T.MeshBasicMaterial({ map: mesh, transparent: true, opacity: .2, side: T.DoubleSide, depthWrite: false })); m.position.set(0, 8.4, q * (HZ + 1.8)); Sc.add(m); } }
  const stand = []; for (const q of two) for (let i = 0; i < 3; i++) stand.push([puffy(104, 1.6 + i * 2, 4.4, .08, 8, 6), i % 2 ? '#f3f8fd' : '#ffffff', [0, .8 + i, q * (HZ + 7 + i * 4.2)]]); put(plain(stand), 0, 0, 0);
  const crowd = kit.FAN.map((f, k) => many(Sc, f(1, HC), LITE ? 16 : 34, i => { const q = i % 2 ? 1 : -1, row = Math.floor(r() * 3); return [(Math.floor(r() * 24) - 11.5) * 4.2 + (k - 1.5) * 1.02, 1.6 + row * 2, q * (HZ + 6.6 + row * 4.2), q > 0 ? PI / 2 : -PI / 2, 1, q]; }, { shininess: 20, fine: .05 }));
  for (const [L, x, z, k] of [[L3.hall(s.vn), 0, -96, .95], [L3.hall(s.vn), 0, 112, .95], [L3.landmark(s.vn), 108, 24, 1], [L3.landmark(s.vn), -108, -24, 1]]) { if (vn === 'taft' && x) continue; put(plain(L, { shininess: 6 }), x, -.3, z, Math.atan2(z, -x), k); }
  for (const [a, d] of [['#3fae62', '#2b8a4c'], ['#8fc04a', '#6b9a34']]) many(Sc, L3.acacia({ a, d }), LITE ? 16 : 30, () => { const q = r() * TAU, e = 78 + r() * 74, x = Math.cos(q) * e, z = Math.sin(q) * e; return Math.abs(x) < 62 && Math.abs(z) < 130 || Math.hypot(Math.abs(x) - 108, Math.abs(z) - 24) < 20 ? null : [x, -.3, z, r() * 6, 1 + r() * .7]; }, {}, 4);
  many(Sc, L3.cart({}), 6, i => [(i - 2.5) * 19, -.3, i % 2 ? HZ + 25 : -HZ - 25, i % 2 ? PI / 2 : -PI / 2, 1.1], {}, 4);
  const hills = []; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, d = 420 + r() * 90, h = 46 + r() * 90; hills.push([new T.BoxGeometry(44, h, 40), ['#cfc8de', '#dcd5e6', '#c0bad4'][i % 3], [Math.cos(a) * d, h / 2 - 6, Math.sin(a) * d], [0, -a, 0]]); } put(plain(hills, { shininess: 4 }), 0, 0, 0);
  for (let i = 0; i < (LITE ? 4 : 9); i++) { const a = i / 9 * TAU + r() * .4, d = 250 + r() * 130, m = plain(cloudy(16 + r() * 12, i % 2), { emissive: '#8a94a8' }); put(m, Math.cos(a) * d, 70 + r() * 70, Math.sin(a) * d, PI - a); }

  /* ---------- the players ---------- */
  const KS = .6, spin = (L, n = 24) => new T.LatheGeometry(L.map(([x, y]) => new T.Vector2(x, y)), n), limb = (a, b, l) => spin([[0, 0], [a * .7, .02], [a, .14], [b, l - .1], [0, l]], 12);
  // The blaster: a fat toy with a round tank of paint on top, pointing along +x
  const blaster = c => [[puffy(2.6, .74, .7, .35, 14, 10), '#3d4657', [.6, 0, 0]], [tube(.2, .22, 1.9, 12), '#6b7488', [2.6, .1, 0], [0, 0, -PI / 2]], [tube(.34, .34, .3, 12), c, [3.5, .1, 0], [0, 0, -PI / 2]], [ball(.66, 16, 12), c, [.5, .92, 0]], [tube(.26, .3, .3, 10), '#3d4657', [.5, .42, 0]], [puffy(.5, 1.1, .46, .5, 10, 8), '#3d4657', [-.2, -.72, 0], [0, 0, -.25]], [puffy(1.5, .3, .74, .4, 10, 6), '#fff6e0', [.7, .02, 0]], [puffy(.9, .9, .5, .4, 10, 8), '#3d4657', [-1, -.16, 0]]];
  const patch = new T.MeshLambertMaterial({ color: '#fff' });
  function player(p) {
    const who = kit.CAST.on[p.ci] || 'turon', t = teamOf(s, p), tee = soft(t.c, .06), skin = ToyHead.skin(who), g = new T.Group(), top = new T.Group(), arms = new T.Group(), W1 = .07, pants = '#4a5688';
    const bell = spin([[0, 0], [.9, 0], [1.14, .1], [1.22, .35], [1.16, .9], [1.02, 1.6], [.84, 2.2], [.6, 2.6], [.3, 2.76], [0, 2.8]]), hips = spin([[0, -.62], [.6, -.6], [1, -.42], [1.16, -.05], [1.17, .3], [0, .3]]);
    top.add(inked([[bell, tee, [0, 1.35, 0], [0, 0, 0], [.92, 1, 1.12]], [hips, pants, [0, 1.12, 0], [0, 0, 0], [.92, 1, 1.12]], [puffy(.5, 1.5, 1.5, .5, 12, 8), t.d, [.84, 2.5, 0]], [puffy(.6, 1.7, 1.7, .5, 12, 8), t.d, [-.84, 2.5, 0]], [new T.TorusGeometry(.98, .14, 6, 20), '#fff6e0', [0, 1.75, 0], [PI / 2, 0, 0], [1.1, 1.3, 1]]], W1));
    const hd = new T.Group(); hd.add(inked(ToyHead.parts(kit, who, 1), .075)); hd.position.set(.05, 5.6, 0); top.add(hd);
    arms.position.set(.1, 3.35, 0); const reach = (x0, y0, z0, x1, y1, z1, q) => { const d = new T.Vector3(x1 - x0, y1 - y0, z1 - z0), l = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); return [[limb(.36, .27, l), tee, [x0, y0, z0], [e.x, e.y, e.z]], [ball(.42, 14, 10), skin, [x1, y1, z1]]]; };
    arms.add(inked([...blaster(t.c).map(([G, c, a, b, k]) => [G, c, [a[0] + 1.9, a[1] - .2, a[2] + .35], b, k]), ...reach(0, 0, .95, 1.7, -.75, .55), ...reach(0, 0, -.95, 2.9, -.35, .05)], W1)); top.add(arms); g.add(top);
    const legs = two.map(q => { const L = new T.Group(); L.add(inked([[limb(.42, .5, 1.75), pants, [0, -1.6, 0]], [puffy(1.35, .62, .92, .85), '#ffffff', [.2, -1.72, 0]], [puffy(1.36, .18, .94, .8), t.c, [.2, -1.95, 0]]], W1)); L.position.set(0, .95, q * .58); g.add(L); return L; });
    // spots of paint on somebody who was hit
    const spots = [[1.05, 2.7, .35, .5], [-1, 2.3, -.3, .55], [.5, 1.9, -1, .45], [1.5, 5.9, .6, .6], [.2, 2.9, 1.02, .5], [1.4, 5.1, -.8, .5]].map(([x, y, z, k]) => { const m = new T.Mesh(ball(k, 10, 8), patch.clone()); m.scale.set(.6, 1, 1); m.position.set(x, y, z); m.visible = false; top.add(m); return m; });
    const sh = new T.Mesh(new T.CircleGeometry(1.35, 24), new T.MeshBasicMaterial({ color: '#16331f', transparent: true, opacity: .3, depthWrite: false })); sh.rotation.x = -PI / 2; Sc.add(sh); g.scale.setScalar(KS); Sc.add(g); return { p, key: p.ci + who + p.tm, g, top, arms, hd, legs, spots, sh, cr: 0, sit: 0, w: p.i, ln: 0 };
  }
  let hero = s.ps.map(player); const pf = puffs(Sc, LITE ? 140 : 300, 1), conf = ['#ff9fb5', '#ffd76b', '#8fc7ff', '#9fe39a', '#ffffff'];
  // paint in the air, and paint on everything it hit
  const M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), Z = new T.Vector3(), N = new T.Vector3(), UP = new T.Vector3(0, 0, 1), col = new T.Color();
  const inst = (g, m, n) => { const i = new T.InstancedMesh(g, m, n); i.frustumCulled = false; i.count = 0; i.setColorAt(0, col.set('#fff')); Sc.add(i); return i; }, air = inst(ball(1, 10, 8), new T.MeshLambertMaterial({ emissive: '#44404a' }), 110), BIG = LITE ? 110 : 240;
  const flat = (() => { const sp = new T.Shape(), m = LITE ? 40 : 72; for (let i = 0; i <= m; i++) { const a = i / m * TAU, e = PAINT(a); i ? sp.lineTo(Math.cos(a) * e, Math.sin(a) * e) : sp.moveTo(e, 0); } return new T.ShapeGeometry(sp, 2); })(), decal = inst(flat, new T.MeshBasicMaterial({ side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), BIG); let dn = 0, seen = -1;
  const splat = (x, y, z, u, v, w, c, k) => { const i = dn++ % BIG; Q.setFromUnitVectors(UP, N.set(u, v, w)); M.compose(P.set(x + u * .03 * (1 + i % 3), y + v * .03 * (1 + i % 3), z + w * .03 * (1 + i % 3)), Q, Z.setScalar(k)); const a = (i * 2.4) % TAU; M.multiply(new T.Matrix4().makeRotationZ(a)); decal.setMatrixAt(i, M); decal.setColorAt(i, col.set(c)); decal.count = Math.min(BIG, dn); decal.instanceMatrix.needsUpdate = decal.instanceColor.needsUpdate = true; };
  // flags, and boxes with a balloon and fresh paint
  const flags = s.fl.map(f => { const t = s.tms[f.tm], G = new T.Group(), cloth = plain([[puffy(3.6, 2.3, .16, .25, 12, 6), t.c, [1.9, 0, 0]], [ball(.55, 10, 8), '#fff6e0', [1.9, 0, .06], [0, 0, 0], [1, 1, .3]], [ball(.55, 10, 8), '#fff6e0', [1.9, 0, -.06], [0, 0, 0], [1, 1, .3]]]); G.add(plain([[tube(.16, .18, 7.4, 8), '#fff6e0', [0, 3.7, 0]], [ball(.34, 8, 6), SUN, [0, 7.5, 0]]]), cloth); cloth.position.y = 6.2; Sc.add(G); return { G, cloth }; });
  const crates = s.sp.map(() => { const m = inked([[puffy(2.3, 2, 2.3, .2, 10, 8), SUN, [0, 0, 0]], [puffy(2.4, .44, 2.4, .25, 10, 6), '#fff6e0', [0, 0, 0]], [ball(.85, 14, 10), '#f2619b', [0, 1.7, 0], [0, 0, 0], [1, 1.15, 1]], [cone(.2, .3, 8), '#f2619b', [0, .72, 0]]], .06); Sc.add(m); return m; });
  // one's own blaster, always in front of everything
  const mine = new T.Group(); let mineC = ''; const arm = c => { mine.clear(); mineC = c; const G = inked([...blaster(c), [limb(.34, .46, 2.4), soft(c, .06), [-.6, -1.1, .15], [0, 0, 1.9]], [ball(.44, 14, 10), '#f2c8a2', [-.35, -.85, .1]]], .05); G.traverse(o => { if (o.material) { o.material.transparent = true; o.renderOrder = 50; o.frustumCulled = false; } }); G.children[1].renderOrder = 49; G.children[1].onBeforeRender = R => R.clearDepth(); mine.add(G); mine.scale.setScalar(.3); }; arm(teamOf(s, s.me || s.ps[0]).c); Sc.add(mine);
  let tm = 0, fans = 0, kick = 0, shots = -1, eyeH = X.EYE, lean = 0, bob = 0, sh0 = { k: -1, t: 0, h: null }, hide = null; const dir = new T.Vector3(), rt = new T.Vector3(), at3 = new T.Vector3(), goal = new T.Vector3(), eyeNow = new T.Vector3(0, 60, 60), lookNow = new T.Vector3(), eyeAt = new T.Vector3();
  function news() {
    const first = seen < 0; for (const e of s.ev) { if (e.n <= seen) continue; seen = e.n; const c = e.c !== undefined ? s.tms[e.c].c : '#fff'; if (e.k === 'sp') { splat(e.x, e.y, e.z, e.u, e.v, e.w, c, .55 + (e.n % 5) * .09); if (!first) pf.burst(e.x + e.u * .3, e.y + e.v * .3, e.z + e.w * .3, [c], 4, 5, .16, .35); } if (first) continue;
      if (e.k === 'hit') pf.burst(e.x, e.y, e.z, [c, c, '#ffffff'], 12, 8, .24, .5); if (e.k === 'out') { pf.burst(e.x, e.y + 1, e.z, [c, ...conf], 30, 12, .36, .9); fans = 1.6; } if (e.k === 'big') { pf.burst(e.x, e.y + .4, e.z, [c, c, '#ffffff'], 46, 17, .5, .8); for (let i = 0; i < 9; i++) { const a = i * 2.4, d = Math.sqrt(i) * 1.5; splat(e.x + Math.cos(a) * d, .03, e.z + Math.sin(a) * d, 0, 1, 0, c, 1.5 - i * .1); } } if (e.k === 'cap') { pf.burst(e.x, e.y, e.z, conf, 60, 18, .4, 1.4); fans = 4; } if (e.k === 'up') pf.burst(e.x, e.y, e.z, [SUN, '#ffffff'], 16, 7, .24, .6); }
    if (seen < 0) seen = s.en || 0;
  }
  return { scene: Sc, sync(dt) {
    tm += dt; fans = Math.max(0, fans - dt); news(); crowd.forEach((f, i) => f.hop(tm + i * .3, fans > 0 ? 1.1 : .1));
    s.ps.forEach((p, i) => { let h = hero[i]; if (!h || h.p !== p || h.key !== p.ci + (kit.CAST.on[p.ci] || 'turon') + p.tm) { if (h) { Sc.remove(h.g, h.sh); } h = hero[i] = player(p); } const gone = p.out ? s.t - p.out : 0, k = 1 - Math.exp(-dt * 12); h.cr = lerp(h.cr, p.cr ? 1 : 0, k); h.sit = lerp(h.sit, p.out ? 1 : 0, k); h.ln = lerp(h.ln, p.ln || 0, k); const v = p.mv || 0; h.w += dt * v * 11; const low = Math.max(h.cr * 1.5, h.sit * 1.7), up = h !== hide && !(gone > 3);
      h.g.visible = h.sh.visible = up; h.g.position.set(p.X, 1.12 * KS + Math.abs(Math.sin(h.w)) * .14 * v - low * .28, p.Z); h.g.rotation.y = -p.a; h.sh.position.set(p.X, .05, p.Z); h.top.position.set(-h.sit * .2, -low * .7, h.ln * .8); h.top.rotation.set(h.ln * .32, 0, -h.cr * .12 + h.sit * .12); h.arms.rotation.z = h.sit > .5 ? 1.5 + (calm ? 0 : Math.sin(tm * 8) * .15) : p.pit * .9 + h.cr * .12; h.hd.rotation.z = p.pit * .5; h.hd.rotation.x = h.sit > .3 && !calm ? Math.sin(tm * 5) * .16 : 0;
      h.legs.forEach((L, j) => { const q = j ? -1 : 1; L.rotation.z = h.sit > .1 ? 1.45 * h.sit : Math.sin(h.w) * .75 * v * q; L.scale.y = 1 - h.cr * .45; L.position.y = .95 + (h.sit ? -.9 * h.sit : 0); }); const n = p.out ? 6 : Math.max(0, X.HP - p.hp); h.spots.forEach((m, j) => { m.visible = up && j < n; if (m.visible && m.c !== p.hc) { m.c = p.hc; m.material.color.set(p.hc || '#fff'); } }); });
    let n = 0; for (const b of s.balls) { if (n >= 110) break; const [x, y, z] = X.at(b, Math.max(b.t0, s.t)); if (hide && hyp(x - eyeAt.x, y - eyeAt.y, z - eyeAt.z) < 3.4) continue; M.makeScale(b.b ? .85 : .3, b.b ? .85 : .3, b.b ? .85 : .3); M.setPosition(x, Math.max(.2, y), z); air.setMatrixAt(n, M); air.setColorAt(n++, col.set(b.b ? '#f2619b' : s.tms[b.c].c)); } air.count = n; air.instanceMatrix.needsUpdate = air.instanceColor.needsUpdate = true;
    s.fl.forEach((f, i) => { const G = flags[i]; if (!G) return; const p = f.by >= 0 ? s.ps[f.by] : null, me = p && hero[f.by] === hide; G.G.visible = !me; G.G.position.set(p ? p.X - Math.cos(p.a) * .9 : f.x, p ? 1 : 0, p ? p.Z - Math.sin(p.a) * .9 : f.z); G.G.rotation.set(0, calm ? 0 : Math.sin(tm * 1.3 + i) * .25 + (p ? -p.a + PI : 0), p || f.home ? 0 : .5); G.cloth.rotation.y = calm ? 0 : Math.sin(tm * 5 + i) * .22; });
    s.sp.forEach((c, i) => { const m = crates[i]; m.visible = c.t <= s.t; m.position.set(c.x, 1.4 + (calm ? 0 : Math.sin(tm * 2 + i) * .2), c.z); m.rotation.y = tm * .8; }); pf.tick(dt);
  }, look(cam, p, dt) {
    const me = X.viewer(s), v = X.watched(s, me), E = me && v === me && self.EYE?.on ? self.EYE : null, k = 1 - Math.exp(-dt * 13); hide = null; mine.visible = false; let fov = 62;
    if (v && !(v.out && v === me)) {
      const a = E ? E.a : v.a, t = E ? E.pit : v.pit; hide = hero[v.i]; eyeH = lerp(eyeH, v.cr ? X.DUCK : X.EYE, dt > .5 ? 1 : k); lean = lerp(lean, X.side(s, v), dt > .5 ? 1 : k); bob += dt * (v.mv || 0) * 11; const by = calm ? 0 : Math.abs(Math.sin(bob)) * .11 * (v.mv || 0); rt.set(-Math.sin(a), 0, Math.cos(a)); dir.set(Math.cos(a) * Math.cos(t), Math.sin(t), Math.sin(a) * Math.cos(t));
      cam.position.set(v.X + rt.x * lean, eyeH + by, v.Z + rt.z * lean); cam.up.set(0, 1, 0); cam.lookAt(at3.copy(cam.position).add(dir)); cam.rotateZ(-lean * .07); if (shots !== v.n) { if (shots >= 0 && v.n > shots) kick = 1; shots = v.n; } kick = Math.max(0, kick - dt * 8); const z = E?.zoom ? 1 : 0; mine.z = lerp(mine.z || 0, z, dt > .5 ? 1 : k); fov = lerp(62, 30, mine.z);
      const c = teamOf(s, v).c; if (c !== mineC) arm(c); const wob = calm ? 0 : Math.sin(bob) * .03 * (v.mv || 0), down = v.rt ? Math.sin(clamp(1 - (v.rt - s.t) / 1.25, 0, 1) * PI) : 0; mine.visible = mine.z < .6; mine.quaternion.copy(cam.quaternion); mine.position.set(.7 + wob, -.68 - down * .5 - mine.z * .4, -1.35 + kick * .14).applyQuaternion(cam.quaternion).add(cam.position); mine.rotateY(PI / 2 + .07); mine.rotateZ(.05 + kick * .1 - down * .5);
    } else if (v) { const u = s.t - v.out, a = v.a + PI + u * .25; cam.position.set(v.X + Math.cos(a) * 9, 7 + Math.min(4, u * 2), v.Z + Math.sin(a) * 9); cam.up.set(0, 1, 0); cam.lookAt(at3.set(v.X, 2, v.Z)); cam.position.x = clamp(cam.position.x, -HX - 8, HX + 8); cam.position.z = clamp(cam.position.z, -HZ - 5, HZ + 5); shots = v.n; }
    else { // the big screen: from above, then behind somebody, then along the side
      if (tm > sh0.t || sh0.h && sh0.h.out) { const on = s.ps.filter(q => !q.out), men = on.filter(q => !q.bot && q.pid), L = (men.length && sh0.k % 2 ? men : on).sort((a, b) => (b.lt || 0) - (a.lt || 0)); sh0 = { k: calm ? 0 : (sh0.k + 1) % 4, t: tm + 7.5, h: L[0] || null, cut: 1 }; } const h = sh0.h, e = sh0.cut ? 1 : 1 - Math.exp(-dt * 3.2);
      if (!h || sh0.k % 2 === 0) { const a = PI / 2 + (calm ? 0 : Math.sin(tm * .09) * .7) + (sh0.k ? PI : 0); eyeNow.set(Math.cos(a) * 46, 50, Math.sin(a) * 58); lookNow.set(0, 0, Math.sin(a) * 6); fov = 52; } else if (sh0.k === 1) { goal.set(h.X - Math.cos(h.a) * 13, 9.5, h.Z - Math.sin(h.a) * 13); { const w = X.wayOf(F, h.X, 4.6, h.Z, goal.x, goal.y, goal.z); if (w) goal.set(lerp(h.X, goal.x, w[0] * .85), lerp(4.6, goal.y, w[0] * .85) + 1.6, lerp(h.Z, goal.z, w[0] * .85)); } eyeNow.lerp(goal, e); lookNow.lerp(goal.set(h.X + Math.cos(h.a) * 11, 2, h.Z + Math.sin(h.a) * 11), e); fov = 58; } else { eyeNow.lerp(goal.set(h.X * .75, 15, HZ + 9), e); lookNow.lerp(goal.set(h.X, 2, h.Z), e); fov = 50; } sh0.cut = 0; cam.position.copy(eyeNow); cam.up.set(0, 1, 0); cam.lookAt(lookNow); }
    mine.updateMatrixWorld(true); eyeAt.copy(cam.position); cam.fov = fov; cam.near = .3; for (const h of hero) if (h === hide) h.g.visible = h.sh.visible = false; else if (h.g.visible === false && !(h.p.out && s.t - h.p.out > 3)) h.g.visible = h.sh.visible = true;
  } };
};
if (typeof module === 'object') module.exports = Splat;
