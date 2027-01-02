// Playing with your body in front of the BIG screen: its camera sees you duck, lean, step aside and raise your hands. Phones never use their camera.
// The picture stays on this device: mp/work.js turns it into a few points, and only stick figures are ever drawn.
(globalThis.MV ||= {}).body = 2;
const Body = ({ act, people, color, say, calm }) => {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, num = Number.isFinite;
  let st = 'off', why = '', worker = null, video = null, stream = null, busy = 0, L = [], folk = [], asked = null, full = 1, spare = null, many = 0, loose = [], plan = '', planT = 0, ids = 0, twins = null, trying = null, last = 0, seenAt = 0, size = [640, 480], ms = 60, sent = 0;
  // Every person the camera follows: pid, where they are, and how they stand when they stand still
  const mid = (l, a, b) => [(l[a][0] + l[b][0]) / 2, (l[a][1] + l[b][1]) / 2], ok = q => q && q[2] > .45;
  // What one body does. Everything is measured in the width of the shoulders, so it doesn't matter how far away somebody stands. Left and right are the person's own
  function measure(l, asp) {
    const S = mid(l, 11, 12), w3 = Math.hypot((l[11][0] - l[12][0]) * asp, l[11][1] - l[12][1]), hips = ok(l[23]) && ok(l[24]), Hp = hips ? mid(l, 23, 24) : null, long = Hp ? Math.hypot((S[0] - Hp[0]) * asp, S[1] - Hp[1]) : 0, w = Math.max(w3, long * .55, .04);
    // leaning: shoulders beside the hips; without hips in the picture, a slanted shoulder line. In the camera's picture a person's right is on the left
    const tilt = Hp ? Math.atan2((Hp[0] - S[0]) * asp, Math.max(.01, Hp[1] - S[1])) : Math.atan2(l[12][1] - l[11][1], Math.abs(l[11][0] - l[12][0]) * asp) * .8, up = [15, 16].filter(i => ok(l[i]) && l[i][1] < l[0][1] - w * .1).length;
    return { x: (Hp ? Hp[0] : S[0]) * asp, sx: S[0] * asp, y: S[1], w, tilt, up, hips: hips ? 1 : 0 };
  }
  const fresh = (pid, m) => ({ pid, x: m.x, sx: m.sx, y0: m.y, x0: m.x, w0: m.w, t0: m.tilt, cr: 0, ln: 0, um: 0, n: 0, lost: 0, stepT: -9, vx: 0, now: null, k: 0, q: ++ids, c: null, cs: null, cn: 0 });
  // Shirts (work.js): 0 is the same colour, 1 has nothing in common. Not known yet: no opinion
  const differ = (a, b) => { if (!a || !b) return null; let s = 0; for (let i = 0; i < a.length; i++) s += Math.sqrt(a[i] * b[i]); return clamp(1 - s, 0, 1); }, blend = (a, b, k) => a ? a.map((v, i) => v + (b[i] - v) * k) : [...b];
  const SAME = .24, AWAY = 6, BODY = ['x', 'sx', 'y0', 'x0', 'w0', 't0', 'cr', 'ln', 'um', 'n', 'lost', 's', 'l', 'now', 'k', 'q', 'up', 'stepT', 'vx'], take = o => Object.fromEntries(BODY.map(k => [k, o[k]])), rest = f => { if (f.cr) act(f.pid, 'd0'); if (f.ln) act(f.pid, 'l0'); if (f.um) act(f.pid, 'u0'); f.cr = f.ln = f.um = 0; };
  // Who has which body, by the shirts: after two people crossed, or when somebody comes back. It must look the same for a third of a second
  function sort(t) {
    const F = folk.filter(f => f.c), V = [...folk.filter(f => f.c && !f.lost && f.k > 2), ...loose.filter(q => !q.lost && q.k > 2)]; if (!F.length || !V.length) return;
    const D = F.map(f => V.map(v => differ(f.c, v.now))), none = f => f.lost > AWAY ? .15 : f.lost ? SAME : .45; let best = null;
    const go = (i, sum, used, pick) => { if (best && sum >= best.sum) return; if (i === F.length) { best = { sum, pick: [...pick] }; return; } const f = F[i]; V.map((v, j) => [D[i][j] - (v === f ? .25 : 0), j]).sort((a, b) => a[0] - b[0]).forEach(([c, j]) => { if (used & 1 << j) return; pick.push(j); go(i + 1, sum + c, used | 1 << j, pick); pick.pop(); }); pick.push(-1); go(i + 1, sum + none(f), used, pick); pick.pop(); };
    go(0, 0, 0, []); const P = best.pick, own = F.map(f => V.indexOf(f));
    // nobody else wants it: everyone keeps their body, whatever the light does
    F.forEach((f, i) => { if (P[i] < 0 && own[i] >= 0 && !P.includes(own[i])) P[i] = own[i]; });
    // two shirts that are alike: no guessing who of them came back
    F.forEach((f, i) => { if (P[i] >= 0 && P[i] !== own[i] && own[i] < 0 && F.some((g, h) => h !== i && P[h] < 0 && D[h][P[i]] < D[i][P[i]] + .12)) P[i] = -1; });
    const key = F.map((f, i) => P[i] === own[i] ? '' : f.pid + '>' + (P[i] < 0 ? '' : V[P[i]].q)).filter(Boolean).join(); if (key !== plan) { plan = key; planT = t; } if (!key || t - planT < .3) return;
    const B = V.map(take); F.forEach((f, i) => { if (P[i] === own[i]) return; const was = [f.cr, f.ln, f.um]; if (P[i] < 0) { rest(f); Object.assign(f, { lost: AWAY * .2, l: null, s: null, now: null, k: 0, q: ++ids }); return; } Object.assign(f, B[P[i]]); [['d', f.cr, was[0]], ['l', f.ln === 1 ? 2 : f.ln ? 1 : 0, was[1] === 1 ? 2 : was[1] ? 1 : 0], ['u', f.um, was[2]]].forEach(([k, a, b]) => { if (a !== b) act(f.pid, k + a); }); });
    loose = loose.filter(q => !P.some(j => j >= 0 && V[j] === q)); V.forEach((v, j) => { if (folk.includes(v) && !P.includes(j)) loose.push({ ...fresh('', { x: 0, sx: 0, y: 0, w: 1, tilt: 0 }), ...B[j], cr: 0, ln: 0, um: 0 }); }); plan = '';
  }
  // Somebody's own colour: the first looks after both hands were up, and later a little of every clear look, because the light changes
  function learn(f, c, clear, gap = .07) { if (!c) return; f.now = blend(f.now, c, clamp(gap * 4, .3, .85)); f.k++; if (!f.pid) return; if (!f.c) { f.cs = f.cs ? f.cs.map((v, i) => v + c[i]) : [...c]; const t = performance.now() / 1e3; f.ct ||= t; if (++f.cn > 8 || f.cn > 2 && t - f.ct > 1.2) { f.c = f.cs.map(v => v / f.cn); const o = folk.find(g => g !== f && g.c && differ(g.c, f.c) < .3); if (o) twins = { a: f.pid, b: o.pid, t }; } } else if (clear && differ(f.c, f.now) < SAME) f.c = blend(f.c, c, clamp(gap * .06, .003, .04)); }

  // From one look to the next: what changed, as the game's own commands
  function read(f, m, t, dt, go) {
    const k = f.n < 6 ? .5 : 0; f.n++; f.x = m.x; f.sx = m.sx; f.lost = 0; f.up = m.up; if (k) { f.y0 += (m.y - f.y0) * k; f.x0 += (m.x - f.x0) * k; f.w0 += (m.w - f.w0) * k; f.t0 += (m.tilt - f.t0) * k; return; }
    const w = f.w0, down = (m.y - f.y0) / w, lean = m.tilt - f.t0, off = (m.x - f.x0) / w;
    const cr = down > (f.cr ? .3 : .5) ? 1 : 0; if (cr !== f.cr) { f.cr = cr; go(f.pid, 'd' + cr); }
    const ln = lean > (f.ln > 0 ? .13 : .24) ? 1 : lean < (f.ln < 0 ? -.13 : -.24) ? -1 : 0; if (ln !== f.ln) { f.ln = ln; go(f.pid, ln > 0 ? 'l2' : ln < 0 ? 'l1' : 'l0'); }
    const um = m.up > (f.um ? 0 : 1) ? 1 : 0; if (um !== f.um) { f.um = um; go(f.pid, 'u' + um); }
    // a step: the hips move to the side quickly. Afterwards the new place is the middle
    if (!ln && Math.abs(off) > .75 && t - f.stepT > .55) { f.stepT = t; go(f.pid, off < 0 ? 's2' : 's1'); f.x0 = m.x; }
    const s = 1 - Math.exp(-dt / 1.1), q = 1 - Math.exp(-dt / 6); f.x0 += (m.x - f.x0) * s; if (!cr && !um) { f.w0 += (m.w - f.w0) * q; f.y0 += (m.y - f.y0) * (m.y < f.y0 ? q * 4 : q * .6); } if (!ln) f.t0 += (m.tilt - f.t0) * q;
  }
  function found(list, cols = []) {
    const t = performance.now() / 1e3, gap = clamp(t - last, .01, 2), dt = Math.min(gap, .4), asp = size[0] / size[1]; last = t; const seen = list.map((l, i) => [l, cols[i] || null]).filter(([l]) => l.length > 24 && ok(l[11]) && ok(l[12]) && ok(l[0])), C = seen.map(q => q[1]); L = seen.map(q => q[0]); if (L.length) seenAt = t; const M = L.map(l => measure(l, asp)), left = new Set(M.keys()), P = people(); folk = folk.filter(f => P.some(p => p.pid === f.pid));
    // everybody keeps their own body: the nearest one to where they were going, and with the same shirt. Somebody who was away is found by the shirt alone (sort)
    const pairs = [], all = [...folk, ...loose], own = new Map(); all.forEach((f, i) => { if (f.lost < AWAY) M.forEach((m, j) => { const d = Math.abs(m.sx - f.sx - f.vx * Math.min(.7, f.lost + gap)) / f.w0, c = differ(f.c && f.lost ? f.c : f.now, C[j]) || 0; if (d < 2.2 + Math.min(2, Math.max(0, gap - .15) * 4) + (f.pid ? Math.min(3, f.lost * 2) : 0) && !(f.c && f.lost > .3 && c > .5)) pairs.push([d + Math.max(0, c - .15) * 5 + (f.pid ? 0 : .3), i, j]); }); }); pairs.sort((a, b) => a[0] - b[0]); const had = new Set(); for (const [, i, j] of pairs) { if (had.has(i) || !left.has(j)) continue; had.add(i); left.delete(j); const f = all[i], K = f.s; own.set(j, f); f.vx += (clamp((M[j].sx - f.sx) / (f.lost + gap), -2, 2) - f.vx) * clamp(gap * 5, .35, .8); if (K) for (const k in M[j]) { const u = M[j][k]; if (k === 'up' || k === 'hips') continue; const far = Math.abs(u - K[k]) / (k === 'tilt' ? .25 : f.w0 * .5); M[j][k] = K[k] + (u - K[k]) * clamp(.35 + far, 0, 1); } f.s = M[j]; f.l = L[j]; if (f.pid) read(f, M[j], t, dt, trying ? (p, k) => { act(p, k); trying(k); } : act); else if (trying) read(f, M[j], t, dt, (p, k) => trying(k)); else Object.assign(f, { x: M[j].x, sx: M[j].sx, x0: M[j].x, y0: M[j].y, w0: M[j].w, t0: M[j].tilt, up: M[j].up, lost: 0, n: f.n + 2 }); learn(f, C[j], !M.some((m, q) => q !== j && Math.abs(m.sx - M[j].sx) < M[j].w * 2), gap); }
    folk.forEach((f, i) => { if (had.has(i)) return; f.lost += dt; f.l = null; if (f.lost > .5) rest(f); }); loose.forEach((q, i) => { if (!had.has(i + folk.length)) { q.lost += dt; q.l = null; } }); loose = loose.filter(q => q.lost < .8); folk = folk.filter(f => f.lost < AWAY || f.c && P.length > 1 && f.lost < 900);
    for (const j of left) { const q = fresh('', M[j]); q.s = M[j]; q.l = L[j]; q.up = M[j].up; learn(q, C[j]); loose.push(q); own.set(j, q); } sort(t);
    // whose is a new body? Alone: clear. Otherwise whoever asked last raises both hands
    const free = P.filter(p => !folk.some(f => f.pid === p.pid && f.lost < AWAY)); if (asked && !free.some(p => p.pid === asked)) asked = null; const who = P.length === 1 && free.length ? free[0].pid : asked; if (!who || !loose.length) return;
    const N = loose.filter(q => !q.lost && (P.length === 1 || q.up === 2)).sort((a, b) => b.s.w - a.s.w)[0]; if (N) { const f = fresh(who, N.s); f.l = N.l; f.s = N.s; f.now = N.now; f.k = N.k; f.q = N.q; if (N.up === 2) f.um = 1; loose = loose.filter(q => q !== N); folk = folk.filter(g => g.pid !== who); folk.push(f); asked = null; say?.(who); }
  }
  function off(r = '') { st = r ? 'bad' : 'off'; why = r; folk.forEach(rest); folk = []; loose = []; twins = null; L = []; worker?.terminate(); spare?.terminate(); worker = spare = null; stream?.getTracks().forEach(t => t.stop()); stream = null; if (video) video.srcObject = null; busy = 0; }
  const can = () => !!(navigator.mediaDevices?.getUserMedia && self.Worker && self.WebAssembly && self.createImageBitmap && self.isSecureContext);
  async function on() {
    if (st === 'on' || st === 'wait') return; if (!can()) return off('This screen has no camera to use'); st = 'wait'; why = '';
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user' } }); } catch (e) { return off(e?.name === 'NotAllowedError' ? 'The camera wasn’t allowed' : e?.name === 'NotFoundError' ? 'No camera on this screen' : 'The camera is busy'); }
    if (st !== 'wait') return stream.getTracks().forEach(t => t.stop()); stream.getVideoTracks()[0]?.addEventListener('ended', () => { if (st !== 'off') off('The camera stopped'); });
    video ||= Object.assign(document.createElement('video'), { muted: true, playsInline: true }); video.setAttribute('playsinline', ''); video.srcObject = stream; try { await video.play(); } catch {} if (st !== 'wait') return;
    // Too slow for the careful model: the quick one gets ready in a worker of its own, so the camera never looks away
    const quick = () => { if (spare) return; const q = spare = new Worker('mp/work.js?v=2'); q.onerror = () => { if (q === spare) { spare = null; q.terminate(); } }; q.onmessage = e => { if (q !== spare) return; if (!e.data.ready) { spare = null; return q.terminate(); } worker?.terminate(); worker = q; spare = null; busy = 0; ms = 30; many = 0; listen(q); }; q.postMessage({ start: clamp(people().length, 1, 4), quick: 1 }); };
    const listen = w => { w.onerror = () => { if (w === worker) off('This screen is too old for it'); }; w.onmessage = e => { if (w !== worker) return; const d = e.data; if (d.slow) return quick(); if (d.ready) { st = 'on'; seenAt = performance.now() / 1e3; } else if (d.bad) off('This screen is too old for it'); else if (d.L === null) busy = 0; else if (d.L) { busy = 0; full = d.full; ms += (d.ms - ms) * .1; found(d.L, d.C); } }; };
    const w = worker = new Worker('mp/work.js?v=2'); listen(w); w.postMessage({ start: clamp(people().length, 1, 4) });
  }
  async function look(t) { // as often as this device manages, at most 20 times a second
    if (st !== 'on' || busy || t - sent < Math.max(50, ms * 1.6) || !video || video.readyState < 2) return; sent = t; busy = 1; const n = clamp(people().length, 1, 4); if (n !== many) { many = n; worker.postMessage({ many: n }); }
    try { size = [video.videoWidth || 640, video.videoHeight || 480]; const pic = await createImageBitmap(video); if (!worker) return pic.close(); worker.postMessage({ pic, t }, [pic]); } catch { busy = 0; }
  }
  // The little window on the big screen: who is seen, as stick figures in their team's colour, the right way round like a mirror
  const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
  function draw(c, x, y, w, h, kit) {
    const { rr, label, INK, SUN } = kit; rr(c, x - 6, y - 6, w + 12, h + 46, 16, INK); label(c, 'Big screen camera', x + w / 2, y + h + 20, 25, SUN); figures(c, x, y, w, h, kit);
    const t = hint(); if (t) { const P = t.split('\n'); P.forEach((s, i) => label(c, s, x + w / 2, y + h / 2 + (i - (P.length - 1) / 2) * 32, 27, '#fff')); }
  }
  function figures(c, x, y, w, h, { rr, label, INK }) {
    rr(c, x, y, w, h, 11, '#33443c'); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    const asp = size[0] / size[1], sc = Math.min(w / asp, h) , ox = x + (w - sc * asp) / 2, X = q => ox + (1 - q[0]) * sc * asp, Y = q => y + (h - sc) / 2 + q[1] * sc; c.lineCap = 'round';
    for (const l of L) { const f = folk.find(f => f.l === l), col = f ? color(f.pid) : '#ffffff90'; for (const [u, k] of [[INK, 15], [col, 8]]) { c.strokeStyle = u; c.lineWidth = k; c.beginPath(); for (const [a, b] of BONES) if (ok(l[a]) && ok(l[b])) { c.moveTo(X(l[a]), Y(l[a])); c.lineTo(X(l[b]), Y(l[b])); } c.stroke(); } const r = Math.max(11, Math.hypot(X(l[11]) - X(l[12]), Y(l[11]) - Y(l[12])) * .34); c.fillStyle = INK; c.beginPath(); c.arc(X(l[0]), Y(l[0]), r + 4, 0, 7); c.fill(); c.fillStyle = f ? col : '#d8d4c8'; c.beginPath(); c.arc(X(l[0]), Y(l[0]), r, 0, 7); c.fill(); if (f) { const p = people().find(p => p.pid === f.pid); if (p) label(c, p.nm, clamp(X(l[0]), x + 50, x + w - 50), Math.max(y + 18, Y(l[0]) - r - 18), 24, '#fff'); } }
    c.restore();
  }
  // How it works, on the big screen: what the camera sees right now, and the four moves to try. el: the parts of the dialog. Returns how to close it
  const MOVES = [['duck', 'Bend your knees', 'You duck behind cover'], ['lean', 'Lean left or right', 'You peek around a corner'], ['step', 'Step to the side', 'You dodge'], ['up', 'Raise both hands', 'You open your payong']], KIND = { d1: 'duck', l1: 'lean', l2: 'lean', s1: 'step', s2: 'step', u1: 'up' };
  function pose(c, x, y, s, kind, u, col, INK) { // one stick figure, u: how far into the move. y: the floor
    const P = (a, b) => [x + a * s, y + b * s], dir = kind === 'lean' || kind === 'step' ? Math.sign(u) || 1 : 1, v = Math.abs(u), hy = -.66 + (kind === 'duck' ? .3 * v : 0), gx = kind === 'step' ? .42 * u : 0, lx = kind === 'lean' ? .34 * u : 0, sy = hy - .52 + Math.abs(lx) * .18, a = kind === 'up' ? .3 + 2.35 * v : .3, H = P(gx + lx * 1.35, sy - .27);
    const lines = []; for (const q of [-1, 1]) { const h = [gx + q * .1, hy], f = [gx + q * .15, 0], d = Math.hypot(f[0] - h[0], f[1] - h[1]), b = Math.sqrt(Math.max(0, .335 * .335 - d * d / 4)); lines.push([P(...h), P((h[0] + f[0]) / 2 + q * b, (h[1] + f[1]) / 2), P(...f)]); const S = [gx + lx + q * .18, sy], e = [S[0] + q * Math.sin(a) * .26, S[1] + Math.cos(a) * .26], n = [e[0] + q * Math.sin(a + (kind === 'up' ? .25 * v : -.2)) * .25, e[1] + Math.cos(a + (kind === 'up' ? .25 * v : -.2)) * .25]; lines.push([P(...S), P(...e), P(...n)]); lines.push([P(...S), P(...h)]); }
    lines.push([P(gx + lx - .18, sy), P(gx + lx + .18, sy)], [P(gx - .1, hy), P(gx + .1, hy)]); c.lineCap = c.lineJoin = 'round'; for (const [q, k] of [[INK, .13], [col, .07]]) { c.strokeStyle = q; c.lineWidth = k * s; c.beginPath(); for (const l of lines) l.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); } for (const [q, r] of [[INK, .165], [col, .13]]) { c.fillStyle = q; c.beginPath(); c.arc(...H, r * s, 0, 7); c.fill(); }
  }
  function guide(el, kit) {
    const t0 = performance.now(), done = new Set(), { INK } = kit; let raf = 0, at = 0, text = '', next = '', nextT = 0, here = t0, names = '?', shown = '';
    el.moves.replaceChildren(...MOVES.map(([k, t, s]) => { const d = document.createElement('div'), c = document.createElement('canvas'), b = document.createElement('b'), m = document.createElement('small'); d.dataset.k = k; c.width = 300; c.height = 200; c.setAttribute('aria-hidden', 'true'); b.textContent = t; m.textContent = s; d.append(c, b, m); return d; })); const tiles = [...el.moves.children];
    trying = k => { const q = KIND[k]; if (!q || done.has(q)) return; done.add(q); const d = tiles.find(d => d.dataset.k === q); d.classList.add('ok'); kit.ding?.(); };
    const status = now => {
      if (st === 'wait') return 'Getting the camera ready. If this screen asks, allow the camera'; if (st === 'bad') return why + '. Everything works with the phones too'; if (st !== 'on') return 'The camera is off';
      const B = [...folk, ...loose].filter(f => f.l && f.s), name = pid => people().find(p => p.pid === pid)?.nm || 'You'; if (!B.length) return now - here > 1500 ? 'I can’t see anybody yet. Stand in front of this screen, and turn on a light' : ''; here = now;
      if (asked) return name(asked) + ': raise both hands'; if (B.some(f => !f.s.hips)) return 'Step back until your hips are in the picture too'; if (B.every(f => f.s.w < .07)) return 'Come a little closer'; if (twins && now / 1e3 - twins.t < 8) return name(twins.a) + ' and ' + name(twins.b) + ' wear similar colors. Stay a step apart, or one changes shirt';
      const m = MOVES.find(m => !done.has(m[0])); return !m ? 'You’re ready!' : (done.size ? 'Good! Now: ' : 'I can see you. Try it: ') + m[1].toLowerCase();
    };
    const people1 = () => { const P = people(), n = folk.filter(f => f.lost < AWAY).length, k = P.length > 1 && st === 'on' ? P.map(p => p.pid + p.nm + (folk.some(f => f.pid === p.pid && f.lost < AWAY) ? 1 : asked === p.pid ? 2 : 0)).join() + n : ''; if (k === names) return; names = k; el.who.hidden = !k; if (!k) return; const was = el.who.contains(document.activeElement) ? document.activeElement.dataset.p : null, span = document.createElement('span'); span.textContent = 'Pick a name, then that player raises both hands:';
      el.who.replaceChildren(span, ...P.map(p => { const b = document.createElement('button'), on = folk.some(f => f.pid === p.pid && f.lost < AWAY); b.type = 'button'; b.dataset.p = p.pid; b.textContent = p.nm; b.setAttribute('aria-pressed', on); if (asked === p.pid) b.classList.add('ask'); b.disabled = !on && n >= 4; b.onclick = () => { if (folk.some(f => f.pid === p.pid && f.lost < AWAY)) api.drop(p.pid); else if (asked === p.pid) asked = null; else api.ask(p.pid); }; return b; })); if (was) [...el.who.querySelectorAll('button')].find(b => b.dataset.p === was)?.focus(); };
    const tick = now => { raf = requestAnimationFrame(tick); look(now); if (now - at < 40) return; at = now; people1();
      const s = status(now) || text; if (s !== next) { next = s; nextT = now; } if (s !== text && (!text || now - nextT > 350)) el.say.textContent = text = s;
      const c = el.view.getContext('2d'); c.setTransform(el.view.width / 480, 0, 0, el.view.width / 480, 0, 0); c.clearRect(0, 0, 480, 360); figures(c, 0, 0, 480, 360, kit); if (st !== 'on' || !L.length) { c.globalAlpha = .55; pose(c, 240, 318, 200, 'stand', 0, '#d8d4c8', '#1d1a1680'); c.globalAlpha = 1; }
      const q = MOVES.find(m => !done.has(m[0]))?.[0] || ''; if (q !== shown) { shown = q; tiles.forEach(d => d.classList.toggle('now', d.dataset.k === q)); }
      tiles.forEach((d, i) => { const k = d.dataset.k, c = d.firstChild.getContext('2d'), w = (now - t0) / 1e3 * .55 + i * .2, s = Math.sin(w * 6.283), u = calm ? 1 : k === 'lean' || k === 'step' ? clamp(s * 1.6, -1, 1) : clamp(.5 - Math.cos(w * 6.283) * .8, 0, 1); if (calm && d.drawn) return; d.drawn = 1; c.clearRect(0, 0, 300, 200); c.strokeStyle = '#1d1a1630'; c.lineWidth = 5; c.beginPath(); c.moveTo(40, 189); c.lineTo(260, 189); c.stroke(); if (k === 'step') { c.globalAlpha = .22; pose(c, 150, 187, 103, 'stand', 0, '#ffc917', INK); c.globalAlpha = 1; } pose(c, 150, 187, 103, k, u, '#ffc917', INK); });
      if (now - here > 75e3 && st === 'on' || now - t0 > 3e5) kit.close(); }; raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); trying = null; for (const f of [...folk, ...loose]) f.cr = f.ln = f.um = 0; };
  }
  const hint = () => st === 'wait' ? 'Getting the camera ready' : st === 'bad' ? why : st !== 'on' ? '' : asked ? (people().find(p => p.pid === asked)?.nm || 'You') + ':\nraise both hands' : !L.length && performance.now() / 1e3 - seenAt > 2 ? 'Stand back a little,\nso it can see you' : !folk.length && people().length > 1 ? 'On your phone, tap\nUse big screen\ncamera' : twins && performance.now() / 1e3 - twins.t < 5 ? [twins.a, twins.b].map(i => people().find(p => p.pid === i)?.nm).join(' and ') + ': shirts\nlook alike, keep apart' : '';
  const api = { on, off: () => off(), look, draw, guide, can, hint, ask: pid => { folk = folk.filter(f => f.pid !== pid); asked = pid; }, drop: pid => { folk = folk.filter(f => f.pid !== pid); if (asked === pid) asked = null; }, linked: pid => folk.some(f => f.pid === pid && f.lost < AWAY) ? 1 : asked === pid ? 2 : 0, get st() { return st; }, get why() { return why; }, _t: { differ, get twins() { return twins; }, get loose() { return loose; }, measure, read, fresh, found, get folk() { return folk; }, get ms() { return ms; }, get full() { return full; }, size: v => { size = v; } } }; return api;
};
if (typeof module === 'object') module.exports = Body;
