// Suntukan sa Kanto: a cartoon street fight, seen from the side, on four campus corners. Every fighter shares the same punches and kicks, and has one special and one super.
// The rules run without any drawing, so the computer players, the tests and the phones that only watch all use the same ones. The corners are drawn in corners.js.
(globalThis.MV ||= {}).fight = 1;
const Fight = ({ W, H, TAU, rnd, clamp, COL, label, font, burst, pop, say, calm, CAST, L, CAM, corners }) => {
  const { C, ink, flat, line, dot, star, poly } = L, abs = Math.abs, sin = Math.sin, cos = Math.cos, lerp = (a, b, t) => a + (b - a) * t;
  const SIZE = 1.65, Z = SIZE / 1.5, ROUND = 60, LEFT = 110, RIGHT = W - 110, GRAV = 2900, BODY = 112;
  // a to b: when it hits, e: when it is over, d: damage, r: reach, hs: how long the other one is stunned, kb: push. low: duck to block it, over: stand to block it
  const MOVE = {
    p1: { a: .06, b: .13, e: .24, d: 4, r: 150, hs: .27, kb: 130 }, p2: { a: .06, b: .13, e: .25, d: 4, r: 155, hs: .3, kb: 130 }, p3: { a: .1, b: .2, e: .44, d: 7, r: 160, hs: .4, kb: 620, big: 1 },
    k: { a: .13, b: .23, e: .44, d: 8, r: 196, hs: .34, kb: 420 }, cp: { a: .06, b: .13, e: .24, d: 4, r: 145, hs: .27, kb: 130, cr: 1 }, ck: { a: .14, b: .25, e: .52, d: 7, r: 192, low: 1, trip: 1, cr: 1 },
    jp: { a: .05, b: .34, e: .5, d: 6, r: 130, hs: .36, kb: 200, over: 1, air: 1 }, jk: { a: .07, b: .4, e: .6, d: 8, r: 150, hs: .4, kb: 320, over: 1, air: 1 }, up: { a: .05, b: .3, e: .8, d: 11, r: 128, lift: 1, big: 1, rise: 1 }
  };
  // The eight styles. cast: when the special leaves the hand, e: when the fighter can move again, cd: rest until the next one
  const STYLE = {
    manang: { sp: 'Flying tsinelas', su: 'Tsinelas storm', cast: .2, e: .48, cd: 1.8, far: 1 }, marites: { sp: 'Chismis shout', su: 'Breaking chismis', cast: .24, e: .56, cd: 1.9 },
    barako: { sp: 'Hot coffee splash', su: 'Coffee flood', cast: .24, e: .52, cd: 1.7, far: 1 }, turon: { sp: 'Caramel roll', su: 'Caramel cyclone', cast: .06, e: .7, cd: 1.2, body: 1 },
    bibingka: { sp: 'Flaming palayok', su: 'Raining palayok', cast: .26, e: .56, cd: 1.8, far: 1 }, halo: { sp: 'Ice storm', su: 'Halo\u2011halo blizzard', cast: .2, e: .46, cd: 1.5, far: 1 },
    kwek: { sp: 'Bouncing kwek', su: 'Kwek\u2011kwek party', cast: .22, e: .52, cd: 2.3, far: 1 }, pandesal: { sp: 'Hot bread headbutt', su: 'Fresh from the oven', cast: .12, e: .62, cd: 1.5, body: 1 }
  };
  // Everyone else borrows a style, until their own moves arrive
  const LIKE = { kape: 'pandesal', tablea: 'pandesal', mangga: 'pandesal', espasol: 'marites', sago: 'halo', pares: 'barako', latik: 'turon', polvoron: 'kwek', pandan: 'bibingka', kutsinta: 'kwek' }, styleOf = p => { const w = CAST.on[p.ci]; return STYLE[w] ? w : LIKE[w] || 'pandesal'; };
  const snd = (s, k, r = 1) => say(s, k, r), other = (s, p) => s.a === p ? s.b : s.a, up = p => p.py < p.fl - 2, active = (s, p) => p === s.a || p === s.b;

  /* ---------- who fights whom ---------- */
  function ready(s, p, side, hp) { Object.assign(p, { px: side ? 1090 : 510, py: s.fl, fl: s.fl, vx: 0, vy: 0, f: side ? -1 : 1, st: 'go', tt: 0, mv: '', hp, pw: p.pw || 0, gd: 100, gr: 0, cd: 0, cr: 0, bk: '', bt: 0, cmb: 0, jug: 0, inv: 0, ice: 0, chain: 0, ct: 0, hitN: p.hitN || 0, gm: 0, sup: 0, blk: 0, ai: null, step: 0 }); }
  const round = (s, hpA = 100, hpB = 100) => { s.rd++; s.ph = s.rd > 1 ? 'ready' : 'fight'; s.pt = 0; s.left = ROUND; s.sh = []; s.stop = 0; s.ban = null; ready(s, s.a, 0, hpA); ready(s, s.b, 1, hpB); };
  const bout = (s, hpA, hpB) => { s.a.rw = s.b.rw = 0; s.dr = 0; s.n = (s.n || 0) + 1; round(s, hpA, hpB); };
  function teams(s) { // Campus Battle: the two campuses with the most people, and everybody else helps the smaller side
    const P = s.ps.filter(p => !p.bot), n = {}; for (const p of P) { const k = CAM.on[p.ci]; n[k] = (n[k] || 0) + 1; } const K = Object.keys(n).sort((a, b) => n[b] - n[a]), A = K[0] || 'espana', B = K[1] || (s.vn && s.vn !== A ? s.vn : CAM.KEYS.find(k => k !== A));
    const T = [[], []], put = (p, i) => { p.side = i; p.k = i ? B : A; T[i].push(p); }, small = () => T[0].length <= T[1].length ? 0 : 1, rest = []; for (const p of P) { const k = CAM.on[p.ci]; k === A ? put(p, 0) : k === B ? put(p, 1) : rest.push(p); } for (const p of [...rest, ...s.ps.filter(p => p.bot)]) put(p, small());
    while (abs(T[0].length - T[1].length) > 1) { const i = T[0].length > T[1].length ? 0 : 1; put(T[i].pop(), 1 - i); } s.ta = T[0]; s.tb = T[1]; s.ka = A; s.kb = B;
  }
  const line1 = (s, p) => s.q.indexOf(p) + 1;

  /* ---------- hits ---------- */
  const mid = p => p.py - (p.cr && !up(p) ? 88 : 128) * Z, tell = (s, p, t, col = '#fff') => pop(s, t, p.px, p.py - 330, col);
  function strike(s, p, o, m, x, y) { // m: d, hs, kb, low, over, lift, trip, big, sp: a special, ice, stun
    if (o.inv > 0 || o.st === 'down' || o.st === 'up' || o.st === 'ko' || s.ph !== 'fight') return 0; const away = p === o ? 0 : Math.sign(o.px - (m.from ?? p.px)) || p.f;
    if (o.roll && m.sp && !m.body) return 0; const can = o.blk && !(m.low && !o.cr) && !(m.over && o.cr);
    if (can) { o.gd -= m.sp ? m.d * 1.2 : m.d * 2.1; o.gr = .9; o.st = 'block'; o.tt = 0; o.hs = .17 + (m.big ? .08 : 0); o.vx = away * (m.kb || 200) * .55; if (!m.shot) p.vx = -away * 190; if (m.sp && o.hp > 1) o.hp = Math.max(1, o.hp - m.d * .12); o.pw = Math.min(100, o.pw + 2); s.stop = .03; snd(s, 'clack', 1.1); s.fx.push({ x, y, vx: 0, vy: 0, t: .16, r: 20, c: '#a9d8ff' });
      if (o.gd <= 0) { o.gd = 100; o.st = 'stun'; o.tt = 0; o.hs = 1.25; o.blk = 0; tell(s, o, 'Guard broken!', '#ffb0a8'); snd(s, 'dizzy'); } return 2; }
    o.cmb = o.st === 'go' || o.st === 'block' || o.st === 'atk' ? 1 : o.cmb + 1; if (o.st === 'go') o.jug = 0; if (o.st === 'fall' && ++o.jug > 2) return 0; const armor = o.roll && !m.sp && o.sup; let d = m.d * Math.max(.35, .88 ** (o.cmb - 1)) * (p.bot && !o.bot ? [.55, .8, 1, 1.12][s.cpu] : 1); if (p.hk) d *= 3; if (o.hk) d = 0;
    o.hp = Math.max(0, o.hp - d); p.pw = Math.min(100, p.pw + (m.su ? 0 : d * 1.5)); o.pw = Math.min(100, o.pw + d * 1.15); o.hitN++; p.dealt = (p.dealt || 0) + d; s.stop = m.big || m.sp ? .085 : .05; s.shake = Math.max(s.shake, m.big ? .22 : .1);
    snd(s, m.snd || (m.big ? 'bonk' : m.sp ? 'bonk' : 'whack'), .9 + Math.random() * .25); burst(s, x, y, '#ffe04d', m.big ? 14 : 8, m.big ? 420 : 280); s.fx.push({ x, y, vx: 0, vy: 0, t: .2, r: m.big ? 52 : 34, c: '#fff' }); s.hit = { x, y, t: s.t, big: m.big ? 1 : 0, a: (s.hit?.a || 0) + 1.7 };
    if (o.cmb > 1) { o.cmbBy = p === s.a ? 0 : 1; s.cm = { n: o.cmb, t: s.t, side: o.cmbBy }; } if (armor && o.hp > 0) return 1; o.sup = 0; o.roll = 0; o.mv = ''; o.chain = 0;
    if (o.hp <= 0) return ko(s, p, o, away); o.tt = 0; if (m.ice) { o.st = 'stun'; o.hs = .75; o.ice = .75; o.vx = 0; if (up(o)) { o.st = 'fall'; } snd(s, 'freeze'); } else if (m.stun) { o.st = up(o) ? 'fall' : 'stun'; o.hs = m.stun; o.vx = away * 120; }
    else if (m.lift || m.trip || up(o) || o.st === 'fall') { o.st = 'fall'; o.vx = away * (m.trip ? 150 : 300); o.vy = m.lift ? -920 : m.trip ? -360 : -560; o.py = Math.min(o.py, o.fl - 4); } else { o.st = 'hit'; o.hs = m.hs || .3; o.vx = away * (m.kb || 200); } if (!m.shot && o.px <= LEFT + 30 | o.px >= RIGHT - 30) p.vx = -away * 260; return 1;
  }
  function ko(s, p, o, away) { s.ph = 'ko'; s.pt = 0; s.won = p; s.why = ''; o.st = 'ko'; o.tt = 0; o.vx = away * 520; o.vy = -820; o.py = Math.min(o.py, o.fl - 4); o.ice = 0; s.stop = .22; s.shake = .5; snd(s, 'megabonk'); snd(s, 'cheer'); burst(s, o.px, mid(o), '#ffc917', 22, 560); for (const q of s.sh) q.l = Math.min(q.l, .1); }

  /* ---------- specials: things in the air ---------- */
  const shot = (s, p, k, o) => s.sh.push({ k, own: p, x: p.px + p.f * 80, y: p.py - 150, vx: p.f * 700, vy: 0, g: 0, r: 34, d: 8, l: 3, n: 1, t: 0, a: 0, ...o });
  const SPEC = {
    manang(s, p, su, i = 0) { shot(s, p, 'slip', { vx: p.f * (su ? 900 : 860), vy: su ? [-60, 90, -190, 20, -120, 130, -250, 0][i % 8] : 0, g: su ? 220 : 0, d: su ? 4.8 : 5.5, n: su ? 1 : 2, back: su ? 0 : 1, y: p.py - (su ? 150 : 140) }); snd(s, 'whoosh', 1.2); },
    marites(s, p, su) { shot(s, p, 'talk', { vx: p.f * (su ? 620 : 560), r: su ? 130 : 74, grow: su ? 120 : 110, d: su ? 9 : 6, l: su ? 3 : .62, stun: su ? .8 : .85, y: p.py - 150, x: p.px + p.f * 90 }); snd(s, 'aww', 1.5); snd(s, 'zapbig', 1.3); },
    barako(s, p, su) { if (su) { shot(s, p, 'flood', { vx: p.f * 640, y: p.fl - 50, r: 58, d: 9, n: 3, gap: .22, l: 3, lift: 0, x: p.px + p.f * 60 }); snd(s, 'splash', .7); } else { shot(s, p, 'cup', { vx: p.f * 620, vy: -420, g: 1500, d: 10, r: 38, y: p.py - 170 }); snd(s, 'splash', 1.2); } },
    bibingka(s, p, su, i = 0) { const o = other(s, p); if (su) shot(s, p, 'pot', { x: clamp(o.px + [0, -190, 170, -60, 90, 0][i % 6], LEFT, RIGHT), y: -60, vx: 0, vy: 260, g: 1500, d: 8, r: 46 }); else { const d = clamp(abs(o.px - p.px), 260, 900), T = .74; shot(s, p, 'pot', { y: p.py - 210, vx: p.f * (d - 80) / T, vy: -(.5 * 2300 * T - 190 / T), g: 2300, d: 9, r: 44 }); } snd(s, 'toss', .8); },
    halo(s, p, su, i = 0) { if (su) { const o = other(s, p); shot(s, p, 'ice', { x: o.px - p.f * 420 + (i * 137) % 520 - 180, y: -40, vx: p.f * 300, vy: 820, d: 6.5, r: 36, ice: i % 4 === 3 ? 1 : 0 }); } else for (const q of [-1, 0, 1]) shot(s, p, 'ice', { vx: p.f * (640 + q * 70), vy: q * 90 - 30, r: 27, d: q ? 5 : 6, ice: q === 1 ? 1 : 0 }); snd(s, 'crunchice', 1.1); },
    kwek(s, p, su, i = 0) { shot(s, p, 'ball', { vx: p.f * (su ? 560 + i * 130 : 560), vy: -560 - i * 90, g: 2100, r: su ? 62 : 40, d: su ? 7 : 5.5, l: su ? 3.4 : 2.4, hop: su ? 900 : 820, wall: 1, n: su ? 2 : 1, gap: .4 }); snd(s, 'boing', su ? .8 : 1.1); }
  };
  function cast(s, p, su) { const S = STYLE[p.sty]; p.st = 'atk'; p.mv = su ? 'su' : 'sp'; p.tt = 0; p.shots = 0; p.blk = 0; p.cr = 0; p.vx = 0; p.seen = 0; p.roll = 0; p.sup = su ? 1 : 0; if (su) { p.pw = 0; p.inv = .9; s.ban = { t: 0, side: p === s.a ? 0 : 1, n: S.su, ci: p.ci }; snd(s, 'power'); snd(s, 'cheer'); for (const q of s.sh) if (q.own !== p) q.l = 0; } else { p.cd = p.hk ? .3 : S.cd; if (Math.random() < .6) tell(s, p, S.sp + '!', '#ffe9a8'); } }
  const WAVES = { manang: [8, .13], marites: [3, .34], barako: [1, 1], bibingka: [6, .24], halo: [12, .1], kwek: [3, .22] };
  function casting(s, p, o, dt) { // a special or super under way
    const S = STYLE[p.sty], su = p.mv === 'su', end = () => { p.st = 'go'; p.tt = 0; p.mv = ''; p.roll = 0; p.sup = 0; p.cr = 0; };
    if (!S.body) { const [n, gap] = su ? WAVES[p.sty] : [1, 1]; while (p.shots < n && p.tt >= S.cast + p.shots * gap) SPEC[p.sty](s, p, su, p.shots++); if (p.tt > S.e + (su ? (n - 1) * gap + .1 : 0)) end(); return; }
    const T = p.sty === 'turon' ? su ? 1.9 : .62 : su ? 1.5 : .42, leg = su && p.sty === 'pandesal' ? T / 3 : T, u = p.tt - S.cast; if (u < 0) return;
    if (u < T) { const k = Math.floor(u / leg), part = u - k * leg; if (k !== p.seen) { p.seen = k; p.f = Math.sign(o.px - p.px) || p.f; p.hitAt = -9; } p.roll = part < leg * (p.sty === 'turon' || !su ? 1 : .72) ? 1 : 0; p.vx = p.roll ? p.f * (p.sty === 'turon' ? su ? 980 : 800 : su ? 1020 : 960) : 0;
      if (p.sty === 'turon' && su && (p.px <= LEFT + 4 && p.f < 0 || p.px >= RIGHT - 4 && p.f > 0)) { p.f *= -1; snd(s, 'boing'); s.shake = .15; } if (!p.snd || s.t - p.snd > .16) { p.snd = s.t; snd(s, p.sty === 'turon' ? 'roll' : 'whoosh', 1.1); s.fx.push({ x: p.px - p.f * 40, y: p.fl - 20, vx: -p.f * 90, vy: -60, t: .3, r: 20, c: p.sty === 'turon' ? '#f2b04a' : '#fff3d6' }); }
      if (p.roll && abs(o.px - p.px) < 128 && abs(mid(o) - p.py + 110) < 130 && s.t - (p.hitAt ?? -9) > (su ? .34 : 9)) { const last = su ? k === 2 || u > T - .5 : 1; const r = strike(s, p, o, { d: p.sty === 'turon' ? 12 : su ? 9.5 : 10, hs: .42, kb: 380, lift: last && su ? 1 : 0, sp: 1, su, body: 1, big: 1 }, (p.px + o.px) / 2, mid(p)); if (r) { p.hitAt = s.t; if (!su) { p.tt = S.cast + T; p.vx = -p.f * 260; p.roll = 0; } } } }
    else { p.roll = 0; p.vx *= .8; if (u > T + (su ? .25 : .2)) end(); }
  }
  function shots(s, dt) {
    for (const q of s.sh) {
      q.t += dt; q.l -= dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += dt * 14 * Math.sign(q.vx || 1); if (q.grow) q.r += q.grow * dt; const p = q.own, o = other(s, p), fl = s.fl; if (!active(s, p)) { q.l = 0; continue; }
      if (q.back && !q.home && (q.t > .62 || q.x < 40 || q.x > W - 40)) { q.home = 1; q.hitAt = -9; } if (q.home) { const d = Math.sign(p.px - q.x); q.vx = clamp(q.vx + d * 3600 * dt, -900, 900); q.vy = (p.py - 150 - q.y) * 3; if (abs(p.px - q.x) < 50 && q.t > .8) q.l = 0; }
      if (q.wall && (q.x < 50 && q.vx < 0 || q.x > W - 50 && q.vx > 0)) { q.vx *= -1; snd(s, 'boing', 1.3); } if (q.hop && q.y > fl - q.r && q.vy > 0) { q.y = fl - q.r; q.vy = -q.hop; snd(s, 'boing', 1); }
      if (!q.hop && q.k !== 'fire' && q.k !== 'pud' && q.y > fl - 10 && q.vy > 0) { q.l = 0; if (q.k === 'pot') { snd(s, 'boom', 1.2); s.shake = Math.max(s.shake, .16); burst(s, q.x, fl - 20, '#ff8a2a', 16, 360); s.sh.push({ ...q, k: 'fire', y: fl - 40, vx: 0, vy: 0, g: 0, r: 56, d: 3, l: .9, n: 2, gap: .45, t: 0, hitAt: q.hitAt ?? -9 }); } else if (q.k === 'cup') { snd(s, 'splat', 1); s.sh.push({ ...q, k: 'pud', y: fl - 14, vx: 0, vy: 0, g: 0, r: 60, d: 2, l: 1.5, n: 2, gap: .6, t: 0, hitAt: q.hitAt ?? -9 }); } else if (q.k === 'ice') burst(s, q.x, fl - 10, '#bfeaff', 6, 200); }
      if (q.x < -160 || q.x > W + 160) { if (!q.back) q.l = 0; } if (q.l <= 0 || s.ph !== 'fight') continue;
      const flatq = q.k === 'pud' || q.k === 'flood' || q.k === 'fire', dy = flatq ? (o.py > s.fl - (q.k === 'flood' ? 96 : 50) ? 0 : 999) : Math.max(0, abs(q.y - (o.py - (o.cr ? 80 : 125))) - (o.cr ? 70 : 115));
      if (q.n > 0 && s.t - (q.hitAt ?? -9) > (q.gap || .3) && abs(q.x - o.px) < q.r + 46 && dy < q.r) { const r = strike(s, p, o, { d: q.d, hs: .34, kb: q.k === 'flood' ? 300 : 240, sp: 1, su: p.sup, shot: 1, ice: q.ice, stun: q.stun, from: q.x - Math.sign(q.vx || p.f) * 30, big: q.r > 50 && q.k !== 'pud' ? 1 : 0, snd: q.k === 'slip' ? 'smack' : q.k === 'ice' ? 'crunchice' : q.k === 'cup' ? 'splash' : 0 }, clamp(q.x, o.px - 40, o.px + 40), clamp(q.y, o.py - 200, o.py - 30)); if (r) { q.hitAt = s.t; q.n--; if (q.n <= 0 && !flatq && !q.back && q.k !== 'talk') { q.l = 0; if (q.k === 'pot') { burst(s, q.x, q.y, '#ff8a2a', 16, 360); snd(s, 'boom', 1.3); } } } }
      for (const z of s.sh) if (z !== q && z.own !== p && z.l > 0 && !flatq && !/fire|pud|flood|talk/.test(z.k) && q.k !== 'talk' && abs(z.x - q.x) < 50 && abs(z.y - q.y) < 60) { z.l = q.l = 0; burst(s, q.x, q.y, '#fff', 12, 300); snd(s, 'clang'); }
    }
    s.sh = s.sh.filter(q => q.l > 0);
  }

  /* ---------- the computer players ---------- */
  function think(s, p, o, dt) {
    const l = s.cpu, A = p.ai ||= { t: 0, x: 0, y: 0 }, d = abs(o.px - p.px), to = Math.sign(o.px - p.px) || 1, R = Math.random; A.t -= dt; if (A.t > 0) return A; A.t = [.42, .28, .17, .1][l] * rnd(.7, 1.4); A.x = A.y = 0; const S = STYLE[p.sty], smart = [.15, .4, .65, .85][l];
    const near = s.sh.find(q => q.own !== p && abs(q.x - p.px) < 330 && (q.vx * (p.px - q.x) > 0 || !q.vx)); if (near && R() < smart) { if (near.k === 'flood' || near.k === 'pud' || near.k === 'fire' || R() < .35) { A.y = -1; A.x = R() < .5 ? to : 0; } else A.x = -to; A.t = .3; return A; }
    if (o.st === 'atk' && d < 240 && R() < smart) { A.x = -to; A.y = MOVE[o.mv]?.low ? (R() < smart ? 1 : 0) : 0; A.t = .26; return A; }
    if (p.pw >= 100 && (o.st !== 'go' || d < 420) && R() < [.15, .35, .6, .8][l]) { press(s, p, 's'); return A; }
    if (d > 300) { const r = R(); if (r < [.1, .2, .26, .3][l] && !p.cd) press(s, p, 's'); else if (r < .4) { A.y = -1; A.x = to; } else if (r < .93 - l * .03) A.x = to; A.t += .08; return A; }
    if (d > 190) { const r = R(); if (r < .5) A.x = to; else if (r < .68) press(s, p, 'k'); else if (r < .78) { A.y = -1; A.x = to; } else if (r < .86 && !p.cd) press(s, p, 's'); else A.x = -to * (R() < .6 ? 1 : 0); return A; }
    const r = R(); if (o.py < o.fl - 90 && r < smart) { A.y = 1; press(s, p, 's'); return A; } if (r < .44 + l * .05) { press(s, p, 'p'); A.t *= .6; } else if (r < .6) press(s, p, 'k'); else if (r < .72) { A.y = 1; press(s, p, 'k'); } else if (r < .78 && !p.cd) press(s, p, 's'); else if (r < .92) A.x = -to; else A.x = 0; return A;
  }
  const press = (s, p, k) => { p.bk = k; p.bt = s.t; };

  /* ---------- a fighter ---------- */
  function begin(s, p, o, x, y) { // the button that was pressed a moment ago
    const k = p.bk; if (!k || s.t - p.bt > .18) { p.bk = ''; return; } const air = up(p), down = y > .45, go = m => { p.st = 'atk'; p.mv = m; p.tt = 0; p.done = 0; p.blk = 0; p.bk = ''; if (!air) p.vx = MOVE[m].cr ? 0 : p.f * (m === 'k' ? 170 : 130); p.cr = MOVE[m].cr ? 1 : 0; snd(s, 'swing', m === 'k' || m === 'ck' ? .85 : 1.15); };
    if (k === 's') { if (air) return; if (down) { if (p.cd > 0 && !p.hk) return; p.cd = 1.2; go('up'); return; } if (p.pw >= 100) { p.bk = ''; return cast(s, p, 1); } if (p.cd > 0) return; p.bk = ''; return cast(s, p, 0); }
    if (air) return go(k === 'k' ? 'jk' : 'jp'); if (down) return go(k === 'k' ? 'ck' : 'cp'); if (k === 'k') return go('k'); p.chain = s.t - p.ct < .5 ? p.chain % 3 + 1 : 1; p.ct = s.t; go('p' + p.chain);
  }
  function drive(s, p, o, dt) {
    let x = p.x || 0, y = p.y || 0; if (p.bot) { const A = think(s, p, o, dt); x = A.x; y = A.y; } else if (p.tap) press(s, p, 'p'); if (s.ph !== 'fight') { x = y = 0; p.bk = ''; }
    p.tt += dt; p.cd = Math.max(0, p.cd - dt); p.inv = Math.max(0, p.inv - dt); p.ice = Math.max(0, p.ice - dt); p.gr -= dt; if (p.gr <= 0) p.gd = Math.min(100, p.gd + 30 * dt); if (p.hk) p.pw = 100; const to = Math.sign(o.px - p.px) || p.f, air = up(p);
    if (p.st === 'go') {
      if (!air) p.f = to; p.jug = 0; p.cr = !air && y > .5 ? 1 : 0; p.blk = !air && (p.gm || x * to < -.35) ? 1 : 0; begin(s, p, o, x, y);
      if (p.st === 'go' && !air) { if (y < -.55) { p.vy = -1060; p.vx = abs(x) > .3 ? Math.sign(x) * 430 : 0; p.py -= 3; p.blk = 0; snd(s, 'toss', 1.3); } else { const v = p.cr || p.gm ? 0 : abs(x) < .25 ? 0 : x * to > 0 ? 390 * x : 290 * x; p.vx = lerp(p.vx, v, 1 - Math.exp(-18 * dt)); p.step += p.vx * dt * p.f / 58; } }
    } else if (p.st === 'atk') {
      if (p.mv === 'sp' || p.mv === 'su') casting(s, p, o, dt); else { const m = MOVE[p.mv]; if (m.rise && p.tt < .05 && !air && !p.done) { p.vy = -860; p.vx = p.f * 190; p.py -= 3; p.inv = .22; }
        if (!p.done && p.tt >= m.a && p.tt <= m.b && (o.px - p.px) * p.f > -50 && abs(o.px - p.px) < (m.r + 30) * Z) { const y0 = p.py - (p.mv === 'ck' ? 34 : p.mv === 'k' ? 124 : p.mv === 'jk' ? 40 : p.mv === 'jp' ? 90 : m.cr ? 96 : 150), top = o.py - (o.cr ? 150 : 262), fits = m.air ? y0 > top - 20 && y0 < o.py + 60 : m.rise ? 1 : y0 > top && y0 < o.py + 30; if (fits) { const r = strike(s, p, o, m, lerp(p.px, o.px, .62), clamp(y0, o.py - 230, o.py - 20)); if (r) { p.done = 1; p.hitOk = r === 1; } } }
        if (p.done && p.tt > m.b * .9 && p.bk && /^(p[12]|cp|k)$/.test(p.mv) && !(p.mv === 'k' && p.bk !== 's')) { p.st = 'go'; p.cr = y > .5 ? 1 : 0; begin(s, p, o, x, y); if (p.st === 'go') p.st = 'atk'; } else if (m.air ? !air : p.tt > m.e && !(m.rise && air)) { p.st = 'go'; p.tt = 0; p.mv = ''; p.cr = 0; } if (!air) p.vx *= Math.exp(-7 * dt); }
    } else if (p.st === 'hit' || p.st === 'block' || p.st === 'stun') { if (p.st === 'block') p.blk = p.gm || x * to < -.35 ? 1 : 0; else p.blk = 0; if (!air) p.vx *= Math.exp(-7 * dt); if (p.tt > p.hs) { p.st = 'go'; p.tt = 0; p.cmb = 0; if (p.was === 'stun') p.inv = .4; } }
    else if (p.st === 'down') { p.vx *= Math.exp(-9 * dt); if (p.tt > .42) { p.st = 'up'; p.tt = 0; } } else if (p.st === 'up') { p.inv = .3; p.vx = 0; if (p.tt > .26) { p.st = 'go'; p.tt = 0; p.cmb = 0; } } else if (p.st === 'win') p.vx = 0;
    if (p.py < p.fl) { p.vy += GRAV * dt; p.py += p.vy * dt; if (p.py >= p.fl) { p.py = p.fl; if (p.st === 'fall') { p.st = 'down'; p.tt = 0; p.vy = 0; snd(s, 'thud'); s.fx.push({ x: p.px, y: p.fl, vx: 0, vy: 0, t: .2, r: 34, c: '#fff8' }); } else if (p.st === 'ko' && p.vy > 260) { p.vy = -p.vy * .38; p.py -= 2; p.vx *= .6; snd(s, 'thud', .8); } else { p.vy = 0; if (p.st === 'ko') p.vx = 0; else if (p.st === 'go') { p.vx *= .4; } } } }
    p.px = clamp(p.px + p.vx * dt, LEFT, RIGHT);
  }

  /* ---------- the match ---------- */
  function over(s, w) { // w: who won this round, or null for a draw
    const l = w && other(s, w); if (w) { w.st = up(w) ? w.st : 'win'; w.tt = 0; w.mv = ''; w.roll = 0; w.sup = 0; } s.ph = 'out'; s.pt = 0; s.won = w;
    if (s.mode === 'war') { if (w) { l.out = 1; w.score++; } else s.a.out = s.b.out = 1; const A = s.ta.filter(p => !p.out), B = s.tb.filter(p => !p.out); s.say = w ? w.nm + ' wins!' : 'Both are out!'; if (!A.length || !B.length) { s.end = 1; s.side = A.length ? 0 : B.length ? 1 : -1; } return; }
    if (s.ps.length > 2) { if (w) { w.score++; s.say = w.nm + (w.score >= s.goal ? ' wins!' : ' stays!'); if (w.score >= s.goal) s.end = 1; } else s.say = 'Draw! Both step back'; return; }
    if (w) { w.rw++; w.score = w.rw; s.say = w.nm + (w.rw > 1 ? ' wins!' : ' takes the round!'); if (w.rw > 1) s.end = 1; } else { s.say = 'Draw!'; if (++s.dr > 1) s.end = 1; }
  }
  function next(s) {
    const w = s.won, l = w && other(s, w); if (s.mode === 'war') { const A = s.ta.find(p => !p.out), B = s.tb.find(p => !p.out), hp = q => q === w ? Math.min(100, q.hp + 25) : 100; s.a = A; s.b = B; s.rd = 0; return bout(s, hp(A), hp(B)), s.ph = 'ready'; }
    if (s.ps.length > 2) { if (w) { s.q.push(l); const n = s.q.shift(); if (s.a === w) s.b = n; else s.a = n; } else { s.q.push(s.a, s.b); s.a = s.q.shift(); s.b = s.q.shift(); } s.rd = 0; bout(s, s.a === w ? Math.min(100, w.hp + 40) : 100, s.b === w ? Math.min(100, w.hp + 40) : 100); s.ph = 'ready'; return; }
    round(s);
  }
  const POINTS = s => s.mode === 'war' ? '' : s.ps.length > 2 ? s.goal : 2;

  const suntukan = {
    ...Games.suntukan,
    init(s) { const E = s.ps; s.fl = corners().FLOOR[s.vn] || 800; for (const p of E) { p.score = 0; p.rw = 0; p.sty = styleOf(p); p.hitN = 0; p.pw = 0; p.out = 0; p.dealt = 0; p.k = CAM.on[p.ci]; p.hs = 0; } s.rd = 0; s.mode = s.mode === 'war' && E.length > 2 ? 'war' : 'one'; s.goal = E.length < 4 ? 3 : 2; s.q = []; s.sh = [];
      if (s.mode === 'war') { teams(s); s.a = s.ta[0]; s.b = s.tb[0]; } else { const P = [...E].sort((a, b) => (a.bot || 0) - (b.bot || 0)); s.a = P[0]; s.b = P[1]; s.q = P.slice(2); if (s.a && s.b && s.ps.length > 1) for (const p of E) ready(s, p, 0, 100); } for (const p of E) ready(s, p, 0, 100); bout(s, 100, 100); },
    late(s, p) { Object.assign(p, { score: 0, rw: 0, sty: styleOf(p), hitN: 0, pw: 0, out: 0, dealt: 0, k: CAM.on[p.ci], hs: 0 }); if (s.mode === 'war') { const i = s.ta.filter(q => !q.out).length <= s.tb.filter(q => !q.out).length ? 0 : 1; p.side = i; p.k = i ? s.kb : s.ka; (i ? s.tb : s.ta).push(p); } else s.q.push(p); ready(s, p, 0, 100); },
    step(s, dt) {
      const { a, b } = s; if (!a || !b) { s.end = 1; return; } s.pt += dt; if (s.ban) { s.ban.t += dt; if (s.ban.t < .55) return; if (s.ban.t > 1.5) s.ban = null; } if (s.stop > 0) { s.stop -= dt; for (const p of [a, b]) if (p.tap && !p.bot) press(s, p, 'p'); return; }
      const slow = s.ph === 'ko' && s.pt < .7 ? .45 : 1, d = dt * slow; for (const [p, o] of [[a, b], [b, a]]) drive(s, p, o, d); shots(s, d);
      if (a.st !== 'ko' && b.st !== 'ko' && abs(a.py - b.py) < 190 && !(a.roll && a.sup) && !(b.roll && b.sup) && a.st !== 'down' && b.st !== 'down') { const g = b.px - a.px, m = BODY - abs(g); if (m > 0) { const k = Math.sign(g) || (a.f > 0 ? 1 : -1), w = Math.min(m / 2, 900 * d); a.px = clamp(a.px - k * w, LEFT, RIGHT); b.px = clamp(b.px + k * w, LEFT, RIGHT); } }
      if (s.ph === 'ready') { if (s.pt > 1.25) { s.ph = 'fight'; s.pt = 0; snd(s, 'bell'); } } else if (s.ph === 'fight') { const w = Math.ceil(s.left); s.left -= d; if (s.left < 10 && Math.ceil(s.left) < w) snd(s, 'tick'); if (s.left <= 0) { s.left = 0; snd(s, 'bell3'); const A = Math.round(a.hp), B = Math.round(b.hp); s.why = 'Time!'; for (const p of [a, b]) { p.mv = ''; p.st = up(p) ? 'fall' : 'go'; p.roll = 0; p.sup = 0; } s.sh = []; over(s, A === B ? null : A > B ? a : b); } }
      else if (s.ph === 'ko') { if (s.pt > 1.5) { over(s, s.won); snd(s, s.won.bot && !other(s, s.won).bot ? 'aww' : 'cheer'); } } else if (s.ph === 'out' && !s.end && s.pt > 2.3) next(s);
    },
    act(s, p, k) { if (k === 'g1' || k === 'g0') { p.gm = k === 'g1' ? 1 : 0; return; } if (!active(s, p) || p.bot) return; if (k === 'kick') press(s, p, 'k'); else if (k === 'spec') press(s, p, 's'); else if (k === 'punch') press(s, p, 'p'); },
    done: s => s.end, rank: s => s.mode === 'war' ? [...s.ps].sort((a, b) => (b.side === s.side) - (a.side === s.side) || b.score - a.score || b.dealt - a.dealt) : [...s.ps].sort((a, b) => b.score - a.score || b.dealt - a.dealt),
    champs(s) { if (s.mode === 'war') return s.side < 0 ? [] : s.ps.filter(p => p.side === s.side); const m = Math.max(...s.ps.map(p => p.score)), T = s.ps.filter(p => p.score === m); return T.length === 1 ? T : []; }, place: (p, s) => s.mode === 'war' ? p.side === s.side ? 1 : 2 : 1 + s.ps.filter(q => q.score > p.score).length,
    title(s) { const c = suntukan.champs(s); return !c.length ? 'It\u2019s a draw' : (s.mode === 'war' ? CAM.LIST[c[0].k].n : c[0].nm) + ' wins!'; }, res: p => p.score + (p.score === 1 ? ' win' : ' wins'),
    hud: p => p.score, ready: p => p.st === 'go', own: (p, s) => [p.pw >= 100 ? 1 : 0, p.cd > 0 ? 0 : 1, active(s, p) ? 1 : 0, p.hitN, Math.ceil(p.hp)], actOn: (o, i) => o[2] && (!i || o[0] || o[1]), actName: (o, i) => i ? o[0] ? 'Super!' : 'Special' : 'Kick',
    stat(p, s) { if (!s) return ''; if (active(s, p)) return s.ph === 'ready' ? 'Get ready!' : 'Health ' + Math.ceil(p.hp) + (p.pw >= 100 ? '. Super is ready!' : ''); if (s.mode === 'war') { if (p.out) return 'You are out. Cheer for your campus!'; const T = (p.side ? s.tb : s.ta).filter(q => !q.out), i = T.indexOf(p); return i < 2 ? 'You are next!' : i + ' fighters before you'; } const n = line1(s, p); return n < 2 ? 'You are next!' : 'Number ' + n + ' in line'; },
    bg(c, V, vn) { corners().draw(c, vn || 'espana', {}); }, draw
  };

  /* ---------- drawing ---------- */
  // Hands and feet, seen from the side of somebody who looks right: [back hand, front hand, back foot, front foot, lean, head up or down]
  const P = {
    idle: [[6, -70], [36, -82], [-27, 0], [25, 0], .05], jump: [[-30, -96], [34, -100], [-24, -18], [22, -30], .05], win: [[-40, -128], [42, -132], [-18, 0], [18, 0], 0], duck: [[2, -68], [34, -78], [-36, -33], [34, -33], .1], block: [[26, -98], [38, -74], [-30, 0], [20, 0], -.1], dblock: [[26, -98], [38, -74], [-38, -33], [30, -33], -.06],
    wind: [[-30, -66], [-4, -74], [-30, 0], [24, 0], -.1], p1: [[-4, -66], [96, -84], [-36, 0], [32, 0], .17], p2: [[92, -80], [8, -76], [-36, 0], [34, 0], .2], p3: [[-22, -60], [70, -138], [-30, 0], [34, 0], .1], k: [[-26, -62], [-4, -92], [-10, 0], [100, -72], -.24], cp: [[2, -68], [92, -70], [-38, -33], [36, -33], .12], ck: [[-24, -60], [10, -84], [-34, -33], [104, -36], -.16],
    jp: [[-20, -90], [74, -42], [-26, -20], [14, -34], .24], jk: [[-34, -92], [4, -96], [-6, -34], [84, -8], -.1], up: [[-20, -52], [34, -160], [-22, -6], [26, -34], -.06], hit: [[-44, -58], [-6, -62], [-22, 0], [28, 0], -.3], fall: [[-46, -96], [40, -104], [-24, -18], [30, -26], -.2], stun: [[-32, -42], [30, -40], [-22, 0], [22, 0], .04], throw0: [[-52, -124], [22, -84], [-34, 0], [26, 0], -.16], throw1: [[88, -94], [-14, -62], [-36, 0], [36, 0], .2], shout: [[20, -104], [40, -100], [-34, 0], [32, 0], .16], dash: [[-46, -58], [-34, -50], [-46, -8], [-6, -4], .62], tuck: [[10, -50], [26, -56], [-10, -12], [16, -14], .1]
  };
  const held = new WeakMap(), mix = (a, b, t) => [0, 1, 2, 3].map(i => [lerp(a[i][0], b[i][0], t), lerp(a[i][1], b[i][1], t)]).concat([lerp(a[4], b[4], t), lerp(a[5] || 0, b[5] || 0, t)]);
  function pose(s, p) {
    const t = p.tt, bob = sin(s.t * 7 + p.ci) * 2.4, air = up(p); if (p.st === 'win') { const u = abs(sin(t * 6)) * 12; return [P.win[0], P.win[1], [-18, -u], [18, -u], 0, -u]; } if (p.st === 'ko' || p.st === 'fall' || p.st === 'down') return P.fall; if (p.st === 'up') return P.duck; if (p.st === 'hit') return P.hit; if (p.st === 'stun') { const w = sin(s.t * 9) * .09; return [...P.stun.slice(0, 4), p.ice ? 0 : w]; } if (p.st === 'block') return p.cr ? P.dblock : P.block;
    if (p.st === 'atk') { if (p.mv === 'sp' || p.mv === 'su') { const S = STYLE[p.sty]; if (S.body) return p.roll ? p.sty === 'turon' ? P.tuck : P.dash : P.wind; if (p.sty === 'marites') return t < S.cast * .6 ? P.wind : P.shout; const g = WAVES[p.sty][1], u = p.mv === 'su' && p.shots < WAVES[p.sty][0] && p.shots ? (t - S.cast) % g / g : t < S.cast ? .6 : 0; return u > .55 ? P.throw0 : P.throw1; } const m = MOVE[p.mv]; return t < m.a * .6 ? m.cr ? P.duck : m.air || m.rise ? P.jump : P.wind : t < m.b + .06 ? P[p.mv] : m.air || m.rise ? P.jump : m.cr ? P.duck : P.idle; }
    if (air) return P.jump; if (p.cr) return p.blk && !p.gm || p.gm ? P.dblock : P.duck; if (p.blk && (p.gm || abs(p.vx) < 60)) return P.block; if (abs(p.vx) > 50) { const u = p.step * Math.PI, a = sin(u) * 26, lift = q => Math.max(0, cos(u) * q) * -14; return [[6, -70 + bob], [36, -82 + bob], [-a - 2, lift(-1)], [a, lift(1)], p.vx * p.f > 0 ? .1 : -.03, abs(cos(u)) * -4]; } return [[6, -70 + bob], [36, -82 + bob], P.idle[2], P.idle[3], .05, bob * .5];
  }
  function fighter(c, s, p) {
    const now = s.t, T = pose(s, p); let h = held.get(p); if (!h || now < h.t || now - h.t > .5 || h.g !== s) held.set(p, h = { t: now, P: mix(T, T, 0), g: s }); else if (now > h.t) { h.P = mix(h.P, T, 1 - Math.exp(-(now - h.t) * (p.st === 'atk' || p.st === 'hit' ? 46 : 24))); h.t = now; } const Q = h.P, k = p.k || CAM.on[p.ci], z = SIZE, x = p.px + (p.st === 'hit' && s.stop > 0 || p.ice ? sin(now * 90 + s.stop * 900) * 4 : 0), fl = s.fl, hi = fl - p.py;
    dot(c, x - 8, fl + 5, 82 * Math.max(.5, 1 - hi / 700), '#1d1a1640', 14 * Math.max(.5, 1 - hi / 700)); if (p.inv > 0 && p.st === 'go' && ((now * 14) | 0) % 2) c.globalAlpha = .55; const o = { f: p.f, p: Q, k, noShade: 1, ko: p.st === 'ko' || p.st === 'down' || p.st === 'hit' || p.st === 'stun' || p.st === 'fall', happy: p.st === 'win' || p.mv === 'su', blink: 0 };
    c.save(); const squat = p.cr && !up(p) || p.st === 'up'; if (p.st === 'down' || (p.st === 'ko' || p.st === 'fall') && p.tt > 0) { const u = p.st === 'down' ? 1 : clamp(p.tt * 3.4, 0, 1), y = p.py - 46 * u; c.translate(x, y); c.rotate(-p.f * Math.PI / 2 * u * .96); c.translate(0, 62 * z * u); CAM.person(c, 0, 0, z, p.ci, o); }
    else if (p.roll && p.sty === 'turon') { c.translate(x, p.py - 86); c.scale(Z, Z); c.rotate(p.f * now * 21); ink(c, '#e59a35', () => c.arc(0, 0, 92, 0, TAU), 7); flat(c, '#b9681c', () => { c.arc(0, 0, 88, .2, 2.9); c.closePath(); }); for (let i = 0; i < 9; i++) { const a = i * .7; dot(c, cos(a) * 66, sin(a) * 66, 5, '#fff0cd'); } CAST.buddy(c, 0, 0, 52, p.ci, { lx: p.f, happy: 1 }); }
    else CAM.person(c, x, p.py + (squat ? 33 * z : 0), z, p.ci, o);
    c.restore(); c.globalAlpha = 1;
    if (p.ice) { c.save(); c.globalAlpha = .62; ink(c, '#bfeaff', () => c.roundRect(x - 86, p.py - 304, 172, 310, 20), 6); c.globalAlpha = .8; L.box(c, x - 64, p.py - 282, 20, 130, 8, '#fff'); c.restore(); } else if (p.st === 'stun') for (let i = 0; i < 3; i++) { const a = now * 6 + i * TAU / 3; star(c, x + cos(a) * 62, p.py - 272 + sin(a) * 15, 13, '#ffc917', a); }
    if (p.blk && (p.st === 'go' || p.st === 'block')) { const u = p.st === 'block' ? 1 : .45; c.save(); c.globalAlpha = u; c.strokeStyle = '#a9d8ff'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); const y = p.py - (p.cr ? 92 : 140); c.arc(x + p.f * 20, y, 86, p.f > 0 ? -.9 : Math.PI - .9, p.f > 0 ? .9 : Math.PI + .9); c.stroke(); c.restore(); }
    if (p.pw >= 100 && s.ph === 'fight') { c.save(); c.globalAlpha = .5 + .3 * sin(now * 8); for (let i = 0; i < 4; i++) { const u = (now * 1.4 + i / 4) % 1; star(c, x + sin(i * 2.4 + now) * 72, p.py - 30 - u * 250, 9 * (1 - u) + 3, '#ffc917', now * 3, 2); } c.restore(); }
  }
  function slipper(c, x, y, r, a) { L.at(c, x, y, r / 34, () => { ink(c, '#3f7fe0', () => { c.moveTo(-44, 0); c.quadraticCurveTo(-46, -20, -20, -17); c.quadraticCurveTo(6, -14, 28, -20); c.quadraticCurveTo(50, -20, 48, 0); c.quadraticCurveTo(50, 20, 28, 20); c.quadraticCurveTo(6, 14, -20, 17); c.quadraticCurveTo(-46, 20, -44, 0); c.closePath(); }, 6); flat(c, '#a9cbff', () => c.ellipse(0, 0, 36, 10, 0, 0, TAU)); line(c, C.ink, 11, () => { c.moveTo(30, 0); c.quadraticCurveTo(14, -16, -4, -15); c.moveTo(30, 0); c.quadraticCurveTo(14, 16, -4, 15); }); line(c, C.red, 6, () => { c.moveTo(30, 0); c.quadraticCurveTo(14, -16, -4, -15); c.moveTo(30, 0); c.quadraticCurveTo(14, 16, -4, 15); }); }, a); }
  const flame = (c, x, y, r, t, i) => { const w = sin(t * 13 + i * 2) * r * .14; for (const [k, f] of [[1, C.ink], [.88, '#ff6a2a'], [.6, '#ffc917'], [.3, '#fff3b0']]) { c.fillStyle = f; c.beginPath(); c.moveTo(x - r * .6 * k, y); c.quadraticCurveTo(x - r * .8 * k, y - r * .8 * k, x + w, y - r * 1.7 * k); c.quadraticCurveTo(x + r * .8 * k, y - r * .8 * k, x + r * .6 * k, y); c.closePath(); c.fill(); } };
  const DRAW = {
    slip: (c, q) => slipper(c, q.x, q.y, q.r * 1.25, q.a), cup(c, q) { for (let i = 3; i >= 0; i--) { const k = i * .045; dot(c, q.x - q.vx * k, q.y - (q.vy - q.g * k * .5) * k, q.r * (1 - i * .2) + 5, C.ink); } for (let i = 3; i >= 0; i--) { const k = i * .045; dot(c, q.x - q.vx * k, q.y - (q.vy - q.g * k * .5) * k, q.r * (1 - i * .2), i ? '#8a4b22' : '#6b3513'); } dot(c, q.x + 8, q.y - 10, 9, '#d9a06b'); },
    pud(c, q) { const u = Math.min(1, q.l * 3); dot(c, q.x, q.y + 12, 84 * u, C.ink, 18 * u); dot(c, q.x, q.y + 12, 78 * u, '#6b3513', 14 * u); dot(c, q.x + 20, q.y + 9, 24 * u, '#a8673a', 4 * u); for (let i = 0; i < 3; i++) { const a = (q.t + i * .33) % 1; c.globalAlpha = (1 - a) * .7; line(c, '#fff', 5, () => { const x = q.x - 40 + i * 40, y = q.y - 10 - a * 60; c.moveTo(x, y); c.quadraticCurveTo(x + 12, y - 12, x, y - 24); }); c.globalAlpha = 1; } },
    flood(c, q) { const f = Math.sign(q.vx), y = q.y + 50; c.save(); c.translate(q.x, y); c.scale(f, 1); const w = sin(q.t * 16) * 8; ink(c, '#6b3513', () => { c.moveTo(-260, 6); c.quadraticCurveTo(-150, -40, -70, -96 + w); c.quadraticCurveTo(0, -150, 62, -116 + w); c.quadraticCurveTo(96, -90, 64, -70); c.quadraticCurveTo(28, -76, 30, -44); c.quadraticCurveTo(36, -10, 84, 6); c.closePath(); }, 7); flat(c, '#a8673a', () => { c.moveTo(-180, 2); c.quadraticCurveTo(-90, -40, -40, -88 + w); c.quadraticCurveTo(10, -124, 50, -104 + w); c.quadraticCurveTo(-10, -96, -20, -50); c.quadraticCurveTo(-40, -10, -90, 2); c.closePath(); }); for (let i = 0; i < 4; i++) dot(c, 66 - i * 34, -118 + w - (i % 2) * 12, 9, '#f3dcc0'); c.restore(); },
    talk(c, q) { const f = Math.sign(q.vx), A = clamp(q.l * 4, 0, 1); c.save(); c.globalAlpha = A; for (let i = 0; i < 3; i++) { const r = q.r * (1 - i * .24), x = q.x - f * i * 34; for (const [w, k] of [[17, C.ink], [9, ['#ff86c6', '#ffc917', '#fff'][i]]]) line(c, k, w, () => c.arc(x - f * r * .7, q.y, r, f > 0 ? -.85 : Math.PI - .85, f > 0 ? .85 : Math.PI + .85)); } for (let i = 0; i < 2; i++) { const x = q.x + f * 6, y = q.y + (i ? 42 : -46) * q.r / 90, k = q.r / 90; ink(c, '#fff', () => c.roundRect(x - 34 * k, y - 21 * k, 68 * k, 42 * k, 18 * k), 5); for (const e of [-1, 0, 1]) dot(c, x + e * 17 * k, y, 5 * k, C.ink); } c.restore(); },
    pot(c, q, t) { for (let i = 0; i < 2; i++) flame(c, q.x + (i ? 15 : -13), q.y - q.r * .5, q.r * .66, t, i); L.at(c, q.x, q.y, q.r / 44, () => { ink(c, '#b9562c', () => { c.moveTo(-26, -32); c.quadraticCurveTo(-58, 2, -28, 34); c.lineTo(28, 34); c.quadraticCurveTo(58, 2, 26, -32); c.closePath(); }, 6); flat(c, '#8a3a1a', () => { c.moveTo(-24, -28); c.quadraticCurveTo(-54, 2, -26, 32); c.lineTo(-6, 32); c.quadraticCurveTo(-30, 2, -10, -28); c.closePath(); }); ink(c, '#d97a45', () => c.roundRect(-34, -42, 68, 14, 7), 5); }, sin(q.a * .4) * .3); },
    fire(c, q, t) { const u = Math.min(1, q.l * 3); for (const [i, x, r] of [[0, -48, 32], [1, 46, 34], [2, 0, 48]]) flame(c, q.x + x, q.y + 42, r * u, t, i); }, ice(c, q) { L.at(c, q.x, q.y, q.r / 30, () => { L.boxI(c, -26, -26, 52, 52, 10, q.ice ? '#ffb3e6' : '#bfeaff', 6); L.box(c, -18, -18, 15, 30, 6, '#fff'); }, q.a * .5); },
    ball(c, q) { ink(c, '#ff8a1f', () => c.arc(q.x, q.y, q.r, 0, TAU), 7); c.save(); c.beginPath(); c.arc(q.x, q.y, q.r - 2, 0, TAU); c.clip(); dot(c, q.x - q.r * .4, q.y + q.r * .6, q.r * .9, '#d9620a66'); for (let i = 0; i < 6; i++) { const a = q.a * .5 + i; dot(c, q.x + cos(a) * q.r * .6, q.y + sin(a * 1.3) * q.r * .6, q.r * .1, '#ffc07a'); } c.restore(); dot(c, q.x + q.r * .32, q.y - q.r * .42, q.r * .2, '#ffffffb0'); }
  };
  const side = (c, t, x, y, z, col, al) => { c.font = font(z); c.textAlign = al; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = z * .24; c.strokeStyle = C.ink; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
  // Health, rounds won and the super bar. People who wait in line stand under them
  function bars(c, s) {
    const k = self.THUMBS ? 1.12 : 1, w = 490, gone = s.ghost ||= {}; for (const i of [0, 1]) {
      const p = i ? s.b : s.a, f = i ? -1 : 1, X = i ? W - 104 : 104; gone[i] = gone.n !== s.n + '' + s.rd ? p.hp : gone[i] > p.hp ? Math.max(p.hp, gone[i] - .55) : p.hp; c.save(); c.translate(X, 0); c.scale(f, 1); const x0 = 104;
      c.fillStyle = '#1d1a1659'; c.beginPath(); c.roundRect(x0 - 30, 32, w + 30, 50, 16); c.fill(); ink(c, '#3a3140', () => c.roundRect(x0 - 30, 26, w + 30, 46, 14), 6); c.save(); c.beginPath(); c.roundRect(x0 - 30, 26, w + 30, 46, 14); c.clip(); c.fillStyle = '#ffe9a8'; c.fillRect(x0, 26, w * (gone[i] / 100), 46); const g = p.hp < 26 ? '#ff5b3a' : p.hp < 55 ? '#ffc917' : '#58c95a'; c.fillStyle = g; c.fillRect(x0, 26, w * (p.hp / 100), 46); c.fillStyle = '#ffffff55'; c.fillRect(x0, 31, w * (p.hp / 100), 9); c.restore();
      ink(c, '#3a3140', () => c.roundRect(x0 + 4, 84, 300, 20, 10), 5); if (p.pw > 1) { c.fillStyle = p.pw >= 100 ? ((s.t * 8 | 0) % 2 ? '#fff3b0' : '#ffc917') : '#5ab4ff'; c.beginPath(); c.roundRect(x0 + 6, 86, 296 * p.pw / 100, 16, 8); c.fill(); } const need = s.mode === 'war' ? 0 : POINTS(s), got = s.ps.length > 2 ? p.score : p.rw; for (let j = 0; j < need; j++) star(c, x0 + w - 24 - j * 36, 96, 15, j < got ? '#ffc917' : '#6d6375', -.3 * f, 4);
      ink(c, COL[p.ci][0], () => c.arc(52, 62, 50, 0, TAU), 6); c.restore(); CAST.buddy(c, X + f * 52, 68, 38, p.ci, { lx: f * .7, ko: p.st === 'ko', happy: p.st === 'win' }); CAM.badge(c, p.k, X + f * 94, 102, 19); const t = p.pw >= 100 ? 'Super ready!' : ''; side(c, p.nm, X + f * (x0 + 12), 50, 27 * k, '#fff', i ? 'right' : 'left'); if (t) side(c, t, X + f * (x0 + 320), 95, 24, '#ffc917', i ? 'right' : 'left');
    } gone.n = s.n + '' + s.rd;
    L.boxI(c, W / 2 - 52, 18, 104, 76, 20, C.cream, 6); label(c, Math.ceil(s.left) + '', W / 2, 58, 50, s.left < 10 ? '#ff5b3a' : '#fff');
    const head = (p, x, y, r, o) => { dot(c, x, y, r + 9, C.ink); dot(c, x, y, r + 5, p.out ? '#8d8792' : COL[p.ci][0]); CAST.buddy(c, x, y + 3, r, p.ci, o); CAM.badge(c, p.k, x + r * .9, y + r * .8, 12); };
    if (s.mode === 'war') for (const i of [0, 1]) { const T = (i ? s.tb : s.ta).filter(p => !active(s, p)); T.forEach((p, j) => head(p, i ? W - 166 - j * 74 : 166 + j * 74, 146, 24, { ko: p.out })); } else if (s.q.length) { label(c, 'Next', W / 2, 122, 22, '#ffe9a8'); const n = s.q.length; s.q.forEach((p, j) => head(p, W / 2 + (j - (n - 1) / 2) * 70, 162, j ? 20 : 25, {})); }
  }
  function draw(c, s) {
    const { a, b } = s; if (!a || !b) return; if (s.sh.length) for (const q of s.sh) if (q.k === 'pud') DRAW.pud(c, q, s.t); const top = a.st === 'atk' ? a : b.st === 'atk' ? b : a, un = top === a ? b : a; if (s.ban && s.ban.t < .55) { c.fillStyle = '#1d1a16a8'; c.fillRect(-W, -H, W * 3, H * 3); }
    fighter(c, s, un); fighter(c, s, top); for (const q of s.sh) if (q.k !== 'pud') DRAW[q.k](c, q, s.t);
    if (s.hit && s.t - s.hit.t < .14 || s.hit && s.stop > 0 && s.ph !== 'out') { const h = s.hit, r = h.big ? 92 : 62; c.save(); c.translate(h.x, h.y); c.rotate(h.a); for (const [R, f] of [[r, C.ink], [r * .86, '#ffc917'], [r * .55, '#fff']]) { c.fillStyle = f; c.beginPath(); for (let i = 0; i < 18; i++) { const u = i * TAU / 18, q = i % 2 ? R * .58 : R * (1 - (i % 4) * .08); c.lineTo(cos(u) * q, sin(u) * q); } c.closePath(); c.fill(); } c.restore(); }
    bars(c, s); if (s.cm && s.t - s.cm.t < 1 && s.cm.n > 1) { const x = s.cm.side ? W - 190 : 190, u = clamp(1 - (s.t - s.cm.t) * 6, 0, 1); label(c, s.cm.n + ' hits!', x, 250, 52 + u * 22, '#ffc917'); }
    if (s.ban && s.ban.t < 1.5) { const B = s.ban, u = clamp(B.t * 7, 0, 1) * clamp((1.5 - B.t) * 6, 0, 1), f = B.side ? -1 : 1, X = B.side ? W : 0; if (B.t < .75) { c.save(); c.translate(X - f * 700 * (1 - u), 0); c.scale(f, 1); ink(c, COL[B.ci][0], () => poly(c, [-40, 300], [760, 270], [690, 520], [-40, 540]), 8); flat(c, '#ffffff40', () => poly(c, [-40, 330], [750, 300], [742, 330], [-40, 362])); c.restore(); CAST.buddy(c, X + f * (190 - 700 * (1 - u)), 420, 112, B.ci, { lx: f, happy: 1 }); } c.globalAlpha = u; label(c, B.n + '!', B.t < .75 ? X + f * 500 : W / 2, B.t < .75 ? 410 : 240, B.t < .75 ? (B.n.length > 15 ? 38 : 48) : 62, '#ffc917'); c.globalAlpha = 1; }
    const big = (t, y = 400, z = 110, col = '#ffc917') => label(c, t, W / 2, y, z, col), pt = s.pt; if (s.ph === 'ready') { if (pt < .8) { if (s.ps.length > 2) { label(c, a.nm + ' vs ' + b.nm, W / 2, 400, 78, '#fff'); } else big(s.rd > 2 ? 'Last round' : 'Round ' + s.rd); } else big('Laban!'); } else if (s.ph === 'fight' && s.rd === 1 && s.n === 1 && pt < .8) { } else if (s.ph === 'ko') big('K.O.!', 400, 150 + Math.max(0, .3 - pt) * 300, '#ff5b3a'); else if (s.ph === 'out') { if (s.why) label(c, s.why, W / 2, 300, 60, '#fff'); big(s.say || '', 400, 88); }
  }
  return { suntukan };
};
if (typeof module === 'object') module.exports = Fight;
