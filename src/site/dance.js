// Stop Dance: copy the lead dancer while the music plays, freeze when it stops. Whoever moves in the freeze is out. Missing the moves empties the dance meter, and an empty meter is out too. The last one dancing wins.
// Following is a second number from 0 to 1: the camera looks at the arms (body.js), a phone or a finger must go the same way and about as fast (groove.js).
// How much somebody moves is one number from 0 to 1: from the camera of the big screen (body.js), from the phone in their hand, or from a finger or the keys (groove.js). The rules are the same for all.
(globalThis.MV ||= {}).dance = 3;
const Dance = K => {
  const { W, H, TAU, rnd, clamp, COL, label, rr, calm, say, burst, pop, CAST, CAM, L, corners, quiet } = K, { dot, C } = L, sin = Math.sin, cos = Math.cos, INK = '#1d1a16', SUN = '#ffc917', lerp = (a, b, t) => a + (b - a) * t;
  // NEED: moving less than this drains the meter. SETTLE: how long everybody gets to come to rest, AWAY: how long the camera may lose somebody in one round
  const WAYS = Games.dance.MOVES, HALF = .45, CATCH = 1.7, SONGS = { bituin: 128, budots: 140, neon: 116, ppop: 118, hatak: 98, disko: 122, kilig: 132, pista: 136 }, KEYS = Object.keys(SONGS), NS = KEYS.length, NM = WAYS.length, songOf = s => KEYS[s.sg % NS], NEED = .2, SETTLE = .85, AWAY = 6, LAST = 15, SLIP = [.4, .26, .16, .09];
  const live = s => s.ps.filter(p => !p.out), limit = s => Math.max(.2, .31 - s.r * .012), grace = p => SETTLE + (p.cm === 1 && !p.bot ? .25 + clamp((p.cg || .1) * 2, .05, .6) : 0), enter = p => Object.assign(p, { e: 0, dm: .7, out: 0, why: 0, at: 0, wb: 0, dp: rnd(0, 8), am: .5, de: 0, dt: 0, fe: 0, ft: 0, ls: 0, got: 0, cd: 0, aw: '', sl: 0, st: rnd(0, NM - 1) | 0, li: 1, cu: 0, sf: 0, score: 0, hot: 0, f: 1, fs: 0, mk: 0, mt: 0, wrong: 0 });
  // The next dance: none of the last five. A long one at first, shorter ones later
  function change(s) { s.mv = s.nx ?? Math.random() * NM | 0; s.old = [s.mv, ...(s.old || [])].slice(0, 5); do s.nx = Math.random() * NM | 0; while (s.old.includes(s.nx)); s.mb = s.bt; s.ml = s.r < 3 ? 16 : s.r < 8 ? 12 : 8; s.mt = 0; for (const p of s.ps) { p.f = Math.max(p.f, .6); p.wrong = p.bot && Math.random() < [.3, .18, .1, .05][s.cpu] ? 1 : 0; } }
  function music(s) { s.hz = SONGS[songOf(s)] / 120; change(s); s.ph = 'dance'; s.pt = 0; s.fake = 0; s.outs = 0; s.len = s.r ? rnd(Math.max(6, 13 - s.r * .6), Math.max(13, 24 - s.r * .9)) : 10; s.fk = s.r > 2 && Math.random() < .55 ? rnd(2.5, s.len - 1.5) : 0; for (const p of s.ps) { p.ls = 0; p.wb = 0; p.sf = 0; if (!p.out) p.dm = s.r < 2 ? .75 : Math.min(1, Math.max(.35, p.dm + .12)); p.lazy = p.bot && Math.random() < [.22, .1, .04, .01][s.cpu] ? rnd(.1, .3) : 0; } }
  function stop(s) { s.ph = 'freeze'; s.pt = 0; s.len = s.r ? Math.min(5.5, 2.9 + s.r * .28) : 3; say(s, 'scratch'); for (const p of s.ps) { p.wb = 0; p.sf = 0; p.sl = p.bot && Math.random() < SLIP[s.cpu] * (1 + s.r * .09) ? rnd(SETTLE + .1, s.len - .2) : 0; } }
  const fall = (s, p, why) => { if (p.out || p.hk || !s.r) return; if (p.li > 0) { p.li = 0; p.cu = s.r; p.sf = 1; p.wb = 0; p.ls = 0; p.dm = Math.max(p.dm, .6); s.shake = .08; say(s, 'alarm'); const [x, y, z] = spot(s, p); return pop(s, 'One more chance!', x, y - 215 * z, SUN); } p.out = 1; p.why = why; p.at = s.r * 100 + s.outs++; p.rd = s.r; p.score = s.r - 1; s.shake = .15; say(s, 'aww'); const [x, y, z] = spot(s, p); pop(s, ['', 'Gumalaw!', 'Hindi sumabay!', 'Left the picture'][why], x, y - 185 * z, '#ffb0a8'); };
  function show(s) { s.ph = 'show'; s.pt = 0; const A = live(s), now = s.ps.filter(p => p.out && p.rd === s.r);
    const near = s.ps.filter(p => !p.out && p.cu && p.cu === s.r);
    // Everybody at the same time: nobody is out, once more
    if (!A.length && s.ps.length > 1 && now.length > 1 && s.again < 3) { s.again++; for (const p of now) { p.out = 0; p.why = 0; p.dm = .7; } s.say = 'Lahat talo! Once more'; return; }
    const n = now.map(p => p.nm); s.say = !s.r ? 'Now for real!' : !n.length && near.length ? near.length === 1 ? 'Careful, ' + near[0].nm + '!' : 'Careful! ' + near.length + ' lost a chance' : !n.length ? ['Galing! Nobody moved', 'Statues, all of you!', 'Ang galing!'][s.r % 3] : n.length === 1 ? n[0] + ' is out' : n.length + ' are out'; if (!n.length && !near.length && s.r) say(s, 'cheer'); for (const p of A) p.score = s.r; }
  const over = s => { const n = live(s).length; return n === 0 || n === 1 && s.ps.length > 1 || s.r >= LAST; };
  function awards(s) { const P = s.ps.filter(p => p.dt > 2), by = f => [...P].sort(f)[0], a = by((a, b) => b.fs / b.dt - a.fs / a.dt), b = by((a, b) => a.fe / (a.ft || 1) - b.fe / (b.ft || 1)); if (a) a.aw = 'Best dancer'; if (b && P.length > 1) b.aw = b === a ? 'Best dancer and best statue' : 'Best statue'; for (const p of s.ps) p.aw ||= ['Last one dancing', 'Moved in the freeze', 'Missed the moves', 'Left the picture', 'Came late'][p.out ? p.why : 0]; }

  const T = { ...Games.dance,
    init(s) { Object.assign(s, { r: 0, sg: (Math.random() * 4 | 0) * 2, again: 0, bt: 0, say: '', end: 0, warm: 0, mv: 0, mt: 0, lead: CAST.LIST.find(w => !CAST.on.includes(w)) || CAST.LIST[0] }); { const F = CAST.LIST.filter(w => !CAST.on.includes(w)); if (F.length) s.lead = F[Math.random() * F.length | 0]; } for (const p of s.ps) enter(p); music(s); },
    late(s, p) { enter(p); p.out = 1; p.why = 4; p.at = -1; p.rd = -1; },
    // What plays now. Nothing in the freeze, and nothing for a moment when it only pretends to stop
    on: s => s.ph === 'dance' && !(s.fake > 0), tune: s => T.on(s) ? songOf(s) : null,
    step(s, dt) {
      if (s.end) return; s.pt += dt; if (s.fake > 0) s.fake -= dt; if (T.on(s)) s.bt += dt * SONGS[songOf(s)] / 60; const dance = s.ph === 'dance'; if (T.on(s)) { s.mt += dt; if (s.bt - s.mb >= s.ml && s.r) change(s); }
      for (const p of s.ps) {
        const cam = !p.bot && p.cm === 1, lost = cam && p.cv < 0; let e = p.bot ? T.bot(s, p, dt) : lost ? 0 : clamp(cam ? p.cv : p.x || 0, 0, 1); if (cam && p.tb) p.bp = p.bp ? p.bp.map((v, i) => Array.isArray(v) ? [lerp(v[0], p.tb[i][0], dt * 14), lerp(v[1], p.tb[i][1], dt * 14)] : lerp(v, p.tb[i], dt * 14)) : p.tb; p.e += (e - p.e) * (1 - Math.exp(-dt * 16)); if (e > .3) p.got = 1; if (p.cd > 0) p.cd -= dt; if (p.hot > 0) p.hot -= dt;
        // The character keeps the pose it was in when its player stopped moving
        const go = p.out ? 0 : clamp(p.e * 1.7, 0, 1); if (dance && p.e > .2) { const m = p.f > HALF ? s.mv : (s.mv + 1 + p.st) % NM; if (p.pm !== m) p.pm = m; } p.dp += dt * SONGS[songOf(s)] / 60 * go; p.am += (clamp(.35 + p.e, 0, 1.15) - p.am) * Math.min(1, dt * 5) * go;
        if (p.out) { if (p.tap && p.cd <= 0 && s.r) { p.cd = .7; const A = live(s), o = A[Math.random() * A.length | 0]; if (o) { const [x, y, z] = spot(s, o); burst(s, x + rnd(-60, 60), y - 190 * z, [SUN, COL[p.ci][0], '#fff'][Math.random() * 3 | 0], 16, 340); pop(s, ['Hoy!', 'Haha!', 'Galaw na!', 'Psst!'][Math.random() * 4 | 0], x + rnd(-50, 50), y - 215 * z, COL[p.ci][0]); say(s, 'pop', rnd(.8, 1.4)); } } continue; }
        if (lost && (p.ls += dt) < AWAY) continue;
        if (dance) { const g = p.bot ? p.wrong ? .1 : .95 : lost ? 0 : clamp(cam ? p.cf : p.y || 0, 0, 1); p.f += (g - p.f) * (1 - Math.exp(-dt * 5)); const moves = p.e > NEED, yes = moves && p.f > HALF; if (T.on(s)) { p.de += p.e * dt; p.dt += dt; if (yes) p.fs += dt; } if (yes) p.mk += dt; else p.mk = 0;
          // a new dance gives everybody time to see it and to change
          const drain = !moves ? -.15 : yes ? .05 + p.f * .13 : s.mt < CATCH ? 0 : -.11; if (s.r) { if (s.pt > .8 && T.on(s)) p.dm = clamp(p.dm + drain * dt, 0, 1); if (lost && p.ls > AWAY) fall(s, p, 3); else if (p.dm <= 0) fall(s, p, 2); else if (p.dm < .32 && p.hot <= 0) { p.hot = 2.2; say(s, 'alarm'); } } else p.dm = clamp(p.dm + (drain || 0) * dt, .2, 1); }
        else if (s.ph === 'freeze' && !p.sf && s.pt > grace(p)) { p.fe += p.e * dt; p.ft += dt; const m = limit(s); p.wb = p.e > m ? p.wb + dt * clamp(p.e / m, 1, 2.5) : Math.max(0, p.wb - dt * .6); if (lost) fall(s, p, 3); else if (p.wb > .26) fall(s, p, 1); }
      }
      if (dance) {
        if (s.fk && s.pt > s.fk) { s.fk = 0; s.fake = .55; say(s, 'scratch', 1.3); }
        // The practice round waits until everybody has moved once: some phones ask for leave first
        if (!s.r && s.pt < 22 && s.ps.some(p => !p.bot && !p.got)) return; if (s.r && over(s) && s.pt > 1) return show(s); if (s.pt > s.len && !(s.fake > 0)) stop(s);
      } else if (s.ph === 'freeze') { if (s.pt > s.len) show(s); }
      else if (s.pt > (s.r ? 1.9 : 1.6)) { if (s.r && over(s)) { s.end = 1; awards(s); return; } s.sg++; s.r++; music(s); }
    },
    // A phone that says nothing for a moment isn't dancing any more
    link(p, q) { if (q.mt && performance.now() - q.mt > 800) p.x = 0; },
    bot(s, p, dt) { if (p.out) return 0; if (s.ph === 'dance') return s.pt < .25 ? .1 : p.lazy || .55 + sin(s.bt * 1.7 + p.ci) * .2; if (s.ph === 'freeze') return s.pt < .2 + p.ci % 4 * .09 ? .5 : p.sl && s.pt > p.sl && s.pt < p.sl + .45 ? .7 : 0; return .15; },
    act(s, p, k) { if (k === 'cam' && s.cam) p.cq = (p.cq || 0) + 1; },
    done: s => s.end, rank: s => [...s.ps].sort((a, b) => a.out - b.out || b.at - a.at || b.de - a.de), champs: s => { const A = live(s); return A.length ? A : s.ps.length < 2 ? s.ps : []; }, place: (p, s) => 1 + s.ps.filter(q => q.out < p.out || q.out && p.out && q.at > p.at).length,
    title(s) { const A = live(s); return A.length > 1 ? 'Nobody can stop you!' : A.length ? s.ps.length > 1 ? A[0].nm + ' is the last one dancing!' : 'You danced them all!' : s.ps.length > 1 ? 'It’s a draw' : s.ps[0].score + (s.ps[0].score === 1 ? ' round' : ' rounds') + ' danced'; },
    res: p => p.aw + ', ' + p.score + (p.score === 1 ? ' round' : ' rounds') + (p.dt > 2 ? ', ' + Math.round(p.fs / p.dt * 100) + '% of the moves' : ''), hud: p => p.out ? 'Out' : p.score, ready: () => 1,
    stat: (p, s) => !s ? '' : p.out ? p.why === 4 ? 'You are in the next game' : 'You are out. Throw confetti!' : !s.r ? 'Practice round' : 'Round ' + s.r,
    // For the phone: [1 dance, 2 freeze, 3 in between; meter, out, practice, camera linked, camera there, round, still in, lost by the camera, why out]
    own: (p, s) => [s.ph === 'dance' ? 1 : s.ph === 'freeze' ? 2 : 3, Math.round(p.dm * 20) * 5, p.out, s.r ? 0 : 1, p.cm || 0, s.cam || 0, s.r, live(s).length, p.cm === 1 && p.cv < 0 ? 1 : 0, p.why, s.mv, p.f > HALF ? 1 : 0, Math.round(s.hz * 100), p.li],
    bg(c, V, vn) { back(c, vn, 1); }, lit: s => T.on(s) || s.ph === 'show',
    sheet(s, b) { if (!b.dark) { const v = b.dark = document.createElement('canvas'); v.width = b.width; v.height = b.height; const g = v.getContext('2d'); g.scale(b.width / W, b.width / W); back(g, s.vn, 0); } return T.lit(s) ? b : b.dark; }, draw
  };

  /* ---------- drawing ---------- */
  // Where somebody dances: [x, floor, size]. Everybody in one row, with the lead dancer behind them
  function spot(s, p) { const n = s.ps.length, i = s.ps.indexOf(p), z = n < 5 ? 1.5 : n < 7 ? 1.3 : 1.14, d = Math.min(345, 1310 / Math.max(1, n - 1)); return [W / 2 + (i - (n - 1) / 2) * d, 852, z]; }
  function back(g, vn, lit) { // the campus at night, and a stage in front of it. Drawn once as sharp as the screen (bg, sheet), and only copied after that
    const k = corners().FLOOR[vn] ? vn : 'espana'; corners().draw(g, k, {}); g.fillStyle = lit ? '#2a1350a6' : '#0d1c48d0'; g.fillRect(0, 0, W, H);
      g.fillStyle = INK; g.beginPath(); g.moveTo(150, 520); g.lineTo(W - 150, 520); g.lineTo(W + 60, H); g.lineTo(-60, H); g.fill(); for (let r = 0; r < 6; r++) for (let q = 0; q < 10; q++) { const a = r / 6, b = (r + 1) / 6, y0 = 526 + 380 * a ** 1.35, y1 = 526 + 380 * b ** 1.35, X = (u, y) => W / 2 + (u - 5) * (126 + (y - 526) / 380 * 42); g.fillStyle = (lit ? (r + q) % 2 ? ['#ff5fa2', '#ffb020', '#36c2b0', '#7a6cf0'][(r * 3 + q) % 4] : '#5a3a92' : (r + q) % 2 ? '#3f6fb8' : '#2c4a86'); g.beginPath(); g.moveTo(X(q, y0) + 2, y0 + 2); g.lineTo(X(q + 1, y0) - 2, y0 + 2); g.lineTo(X(q + 1, y1) - 2, y1 - 2); g.lineTo(X(q, y1) + 2, y1 - 2); g.fill(); }
      for (const x of [20, W - 190]) { rr(g, x, 250, 170, 300, 16, INK); rr(g, x + 8, 258, 154, 284, 12, lit ? '#4b3b7c' : '#33457e'); } }
  function speaker(c, x, k) { for (const [y, r] of [[318, 40], [450, 62]]) { dot(c, x, y, r + 6, INK); dot(c, x, y, r * k, '#efe6d2'); dot(c, x, y, r * .72 * k, '#3a2c5c'); dot(c, x, y, r * .3 * k, SUN); } }
  // The dances of games.js, t in beats, one round trip in two beats: [back hand, front hand, back foot, front foot, lean, head]
  const PI = Math.PI, MOVE = [
    (t, a) => { const u = sin(t * PI) * a; return [[-34 + 34 * u, -128 + 8 * abs(u)], [34 + 34 * u, -128 + 8 * abs(u)], [-20, 0], [20, 0], .12 * u, 2 * abs(u)]; },
    (t, a) => { const u = sin(t * PI) * a; return [[-56, -76 - 44 * u], [56, -76 - 44 * u], [-20, 0], [20, 0], 0, 4 - 4 * u]; },
    (t, a) => { const u = sin(t * PI) * a; return [[-36, -84 - 44 * u], [36, -84 + 44 * u], [-20, -Math.max(0, u) * 14], [20, -Math.max(0, -u) * 14], .07 * u, 3 * abs(u)]; },
    (t, a) => { const u = sin(t * PI) * a; return [[-22 + 36 * u, -42], [22 + 36 * u, -42], [-24, 0], [24, 0], -.17 * u, 3 * abs(u)]; },
    (t, a) => { const q = t * PI; return [[-16 + 15 * cos(q) * a, -72 + 15 * sin(q) * a], [16 + 15 * cos(q + PI) * a, -72 + 15 * sin(q + PI) * a], [-22, 0], [22, 0], .05 * sin(q) * a, 3 * abs(sin(q)) * a]; },
    (t, a) => { const u = sin(t * PI) * a; return [[-27, -42], [48 + 8 * u, -84 - 44 * u], [-22, 0], [24, 0], .07 * u, 2]; },
    (t, a) => { const u = sin(t * PI) * a; return [[-7 + 20 * u, -132], [7 + 20 * u, -132], [-20, 0], [20, 0], .14 * u, 2 * abs(u)]; },
    (t, a) => { const u = (1 - cos(t * PI)) / 2 * a; return [[-7 - 44 * u, -74 - 8 * u], [7 + 44 * u, -74 - 8 * u], [-22, 0], [22, 0], 0, 3 * (1 - u)]; },
    (t, a) => { const u = sin(t * PI) * a; return [[-24, -112 - 22 * u], [24, -112 - 22 * u], [-22, 0], [22, 0], 0, 4 - 4 * u]; },
    (t, a) => { const u = sin(t * PI) * a; return [[-56, -74 - 30 * u], [56, -74 + 30 * u], [-20, -Math.max(0, -u) * 10], [20, -Math.max(0, u) * 10], .16 * u, 2 * abs(u)]; },
    (t, a) => { const u = sin(t * PI) * a; return [[-27, -42], [14 + 34 * u, -84 - 40 * u], [-22, 0], [26, 0], .1 * u, 2]; },
    (t, a) => { const q = t * PI; return [[-27, -42], [12 + 28 * cos(q) * a, -124 + 12 * sin(q) * a], [-22, 0], [22, 0], .07 * cos(q) * a, 2 * abs(sin(q)) * a]; }
  ], abs = Math.abs;
  const pose = (s, p) => p.cm === 1 && p.bp && !p.out ? p.bp : MOVE[p.pm || 0](p.dp, clamp(p.am + .1, 0, 1));
  function dancer(c, s, p) {
    const [x, y, z] = spot(s, p), ice = s.ph === 'freeze', P = pose(s, p), sh = ice && !p.out && p.wb > .03 && !calm ? sin(s.t * 70) * 5 * z : 0, late = p.out && p.at < 0; c.save(); if (p.out) c.globalAlpha = .38; CAM.person(c, x + sh, y + (P[6] || 0) * z, z, p.ci, { p: P, f: 1, lx: .2, happy: !ice && !p.out && p.e > .3, ko: p.out && !late, blink: !ice && (s.t + p.ci) % 3.3 < .1 }); c.restore();
    label(c, p.nm, x, y + 28, z > 1.2 ? 31 : 26, p.out ? '#ffffff90' : '#fff'); if (p.out) return label(c, late ? 'Next game' : 'Out', x, y - 90 * z, 30 * Math.min(1.5, z), '#ffb0a8');
    const w = z > 1.4 ? 190 : z > 1.2 ? 160 : 140, Y = y - 194 * z; if (p.li && s.r && s.ph !== 'show') heart(c, x - w / 2 - 26, Y + 7, 13); if (p.cm === 1 && p.cv < 0) return label(c, 'Step back into the picture', x, Y, 27, SUN);
    if (ice) { if (p.wb > .03) { rr(c, x - w / 2 - 5, Y - 5, w + 10, 26, 13, INK); rr(c, x - w / 2, Y, Math.max(16, w * clamp(p.wb / .26, 0, 1)), 16, 8, '#ff5a4d'); } return; }
    if (s.ph !== 'dance') return; const low = s.r && p.dm < .32, off = s.r && p.e > NEED && p.f <= HALF && s.mt > CATCH; rr(c, x - w / 2 - 5, Y - 5, w + 10, 26, 13, low && !calm && s.t * 5 % 1 < .5 ? '#ff5a4d' : INK); rr(c, x - w / 2, Y, Math.max(16, w * p.dm), 16, 8, low ? '#ff5a4d' : p.dm < .55 ? SUN : '#4ccf7a');
    const t = low && p.e <= NEED ? 'Sayaw, ' + p.nm + '!' : off ? 'Wrong move!' : low ? 'Copy the moves!' : p.mk > 1.2 && p.mk < 2.4 ? ['Galing!', 'Sakto!', 'Ayos!'][(p.ci + s.mv) % 3] : ''; if (t) label(c, t, x, Y - 24, z > 1.4 ? 32 : 24, low || off ? '#ffb0a8' : '#9df0b8');
  }
  // The extra chance everybody starts with
  function heart(c, x, y, r) { for (const [k, f] of [[r + 5, INK], [r, '#ff5f7a']]) { c.fillStyle = f; c.beginPath(); c.moveTo(x, y + k); c.bezierCurveTo(x - k * 1.9, y - k * .3, x - k * .9, y - k * 1.5, x, y - k * .5); c.bezierCurveTo(x + k * .9, y - k * 1.5, x + k * 1.9, y - k * .3, x, y + k); c.fill(); } }
  // Who shows the dances, on a box in the middle
  function leader(c, s) {
    const x = W / 2, y = 482, ice = s.ph === 'freeze', on = T.on(s); rr(c, x - 150, y - 12, 300, 66, 16, INK); rr(c, x - 142, y - 6, 284, 52, 12, '#ffc917'); rr(c, x - 142, y + 20, 284, 26, 10, '#e09a00'); label(c, 'Lead dancer', x, y + 27, 27, '#fff'); CAM.person(c, x, y, 1.3, 0, { who: s.lead, k: 'barkada', p: MOVE[s.mv](s.bt, s.ph === 'show' ? .3 : 1), f: 1, lx: .2, happy: !ice, noShade: 1, blink: !ice && s.t % 3.1 < .1 });
    if (on && s.r && s.bt - s.mb > s.ml - 3) label(c, 'Next: ' + WAYS[s.nx][0], x + 300, y - 110, 40, '#9df0b8');
  }
  function draw(c, s) {
    const on = T.on(s), ice = s.ph === 'freeze', b = s.bt, k = on && !calm ? 1 + .09 * Math.max(0, cos(b * TAU)) : 1;
    if (on && !self.LITE) { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const x = 250 + i * 367, a = calm ? (i - 1.5) * .2 : sin(b * .5 + i * 1.7) * .5, f = ['#ff5fa2', '#ffc917', '#36c2b0', '#7a6cf0'][(i + (b / 4 | 0)) % 4]; c.fillStyle = f + '30'; c.beginPath(); c.moveTo(x, -10); c.lineTo(x + sin(a) * 900 - 130, 880); c.lineTo(x + sin(a) * 900 + 130, 880); c.fill(); } c.restore(); }
    speaker(c, 105, k); speaker(c, W - 105, k); leader(c, s); for (const p of s.ps) dancer(c, s, p);
    if (ice) { c.fillStyle = '#bfe6ff'; for (const [x, y, u, v] of [[0, 0, W, 12], [0, H - 12, W, 12], [0, 0, 12, H], [W - 12, 0, 12, H]]) c.fillRect(x, y, u, v); }
    const pu = calm ? 1 : 1 + .25 * Math.max(0, 1 - s.pt * 5), word = ice ? 'Freeze!' : s.ph === 'show' ? s.say : on ? WAYS[s.mv][0] + '!' : 'Freeze…?'; label(c, word, W / 2, 82, (s.ph === 'show' ? 72 : 100) * (on && s.mt < .3 && !calm ? 1.25 - s.mt * .8 : pu), ice ? '#bfe6ff' : SUN); if (on) label(c, WAYS[s.mv][1], W / 2, 160, 38, '#fff');
    label(c, !s.r ? s.ps.some(p => !p.bot && !p.got) ? 'Practice: everybody copy the lead dancer!' : ice ? 'Practice: now hold still' : 'Practice: nobody is out yet' : 'Round ' + s.r + ', ' + live(s).length + (live(s).length === 1 ? ' dancer' : ' dancers'), W / 2, on ? 206 : 150, 29, '#e6dcff'); if (s.live && quiet?.()) label(c, 'The music is off. Watch the words!', W / 2, H - 22, 28, '#ffb0a8');
  }
  return { dance: T, _t: { SONGS, spot, limit, MOVE, SETTLE, NEED, over } };
};
if (typeof module === 'object') module.exports = Dance;
