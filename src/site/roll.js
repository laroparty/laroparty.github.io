// The phone as a bowling arm: hold the big button, swing the phone forward from below, and the ball goes at the fastest moment of the swing.
// How fast it was is the power, the way it went is the direction, and a twist of the wrist curves the ball. Without the sensor the ball is flicked with a finger.
(globalThis.MV ||= {}).roll = 1;
const Roll = ({ root, fx, wake, calm, get, set, out }) => {
  const D = Math.PI / 180, TAU = Math.PI * 2, INK = '#1d1a16', SUN = '#ffc917', clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hyp = Math.hypot, now = () => performance.now(), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  // What your own swing is like: how fast (r), which way it drifts (y), how much the wrist turns by itself (t)
  const BASE = { r: 520, y: 0, t: 0 }, load = () => { try { const c = JSON.parse(get('ca-roll')); if (['r', 'y', 't'].every(k => Number.isFinite(c[k]))) return c; } catch {} return null; };
  let mode = '', page = 'start', note = '', cal = load(), tests = [], n = 0, o = [], here = 0, held = 0, letgo = 0, pos = 0, aim = 0, whip = 0, glow = 0, good = 0, flash = '';

  const css = document.createElement('style'); css.textContent = `
#rol{flex:1;min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr);gap:10px;padding:10px 10px 12px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}#rol[hidden],#rol [hidden]{display:none!important}
#rol .bar{display:grid;grid-template-columns:1fr 1fr auto;gap:10px;align-items:end}#rol .duo{display:grid;grid-template-columns:1fr 1fr;gap:6px}#rol .duo b{grid-column:1/-1;text-align:center;font-size:16px;line-height:1}
#rol button{min-height:56px;padding:8px 10px;font:inherit;font-weight:800;font-size:17px;border:3px solid ${INK};border-radius:18px;background:#fff6e0;box-shadow:0 5px 0 ${INK};color:${INK};touch-action:manipulation}#rol button.main{background:#ffc917}#rol button:active{transform:translateY(4px);box-shadow:0 1px 0 ${INK}}#rol button:focus-visible{outline:4px solid ${INK};outline-offset:2px}#rol .duo button{font-size:26px;line-height:1;padding:0;touch-action:none}#rol .duo button[disabled]{opacity:.45}
#rol .ballpad{position:relative;border-radius:26px;background:#0000002b;overflow:hidden;min-height:0;touch-action:none}#rol .ballpad.on{background:#0000004d;box-shadow:inset 0 0 0 5px #fff}#rol .ballpad canvas{position:absolute;inset:0;width:100%;height:100%}
#rol .set{grid-row:1/-1;overflow:auto;touch-action:pan-y;display:grid;align-content:safe center;gap:12px;max-width:440px;width:100%;margin:0 auto;padding:4px;box-sizing:border-box;text-align:center}#rol .set h2{margin:0;font-size:28px;line-height:1.12;text-wrap:balance}#rol .set p{margin:0;font-size:17px;line-height:1.4}#rol .set svg{width:min(100%,230px);max-height:28vh;margin:0 auto;display:block}
#rol .tap{min-height:50vh;display:grid;place-items:center;align-content:center;gap:16px;border-radius:26px;background:#0000002b;padding:20px;touch-action:none}#rol .tap.on{background:#0000004d;box-shadow:inset 0 0 0 5px #fff}#rol .pips{display:flex;gap:12px;justify-content:center}#rol .pips i{width:54px;height:54px;border-radius:50%;background:#00000030;display:grid;place-items:center;font:400 20px/1 "Lilita One",Figtree,sans-serif}#rol .pips i.on{background:${SUN};color:${INK};box-shadow:0 0 0 4px ${INK}}
@media(orientation:landscape){#rol{grid-template-rows:none;grid-template-columns:150px minmax(0,1fr)}#rol .bar{grid-template-columns:1fr;align-content:center}#rol .set{grid-column:1/-1;max-width:620px}#rol .tap{min-height:44vh}}@media(orientation:landscape) and (max-height:520px){#rol .set>svg{display:none}#rol .set{gap:9px;padding-bottom:8px}#rol .set h2{font-size:22px}#rol .set p{font-size:15px;line-height:1.3}#rol button{min-height:46px}}`;
  document.head.append(css);
  root.innerHTML = '<div class="bar"><div class="duo"><b>Move</b><button data-m="-1" aria-label="Move left">◀</button><button data-m="1" aria-label="Move right">▶</button></div><div class="duo"><b>Aim</b><button data-a="-1" aria-label="Aim left">↖</button><button data-a="1" aria-label="Aim right">↗</button></div><button data-b="setup">Setup</button></div><div class="ballpad" role="button" aria-label="Hold, swing and let go"><canvas></canvas></div><div class="set" hidden></div>';
  const bar = root.querySelector('.bar'), pad = root.querySelector('.ballpad'), cv = pad.querySelector('canvas'), panel = root.querySelector('.set');
  const mine = () => o[0] === 2 && page === 'play', stance = () => out.pose(Math.round(pos * 100) / 100, Math.round(aim * 100) / 100, 0);

  /* ---------- the motion sensor ---------- */
  // h is where the top edge of the phone points, in the room: x right, y ahead, z up. fwd is straight at the screen
  const M = { t: 0, on: false, h: null, ax: null, yaw: 0, f: [0, 1], w: 0, go: 0, peak: 0, ang: 0, tw: 0, v: null, fired: 0, back: 0 }, Y = { L: [], a: 0, b: 0, n: 0, use: 0 };
  const centre = () => { const a = M.yaw * D; M.f = [Math.sin(a), Math.cos(a)]; };
  function gyro(e) { const r = e.rotationRate; if (!r || typeof r.alpha !== 'number' || typeof r.beta !== 'number' || typeof r.gamma !== 'number') return; Y.L.push([r.alpha, r.beta, r.gamma]); if (Y.L.length > 8) Y.L.shift(); }
  // The gyroscope sees the top of a fast swing better than the angles do. Phones disagree on which axis is which, so it is checked against the angles first
  function speed(R, old, dt, w) {
    const l = Y.L; Y.L = []; if (!l.length) return w; const m = [0, 1, 2].map(i => l.reduce((q, v) => q + v[i], 0) / l.length), t = [[1, 2], [2, 0], [0, 1]].map(([i, j]) => (dot(old[j], R[i]) - dot(old[i], R[j])) / 2 / dt / D), k = hyp(...t);
    if (k > 60 && k < 900) { const f = .96; Y.a = Y.a * f + hyp(t[0] - m[1], t[1] - m[2], t[2] - m[0]) / k; Y.b = Y.b * f + hyp(t[0] - m[0], t[1] - m[1], t[2] - m[2]) / k; Y.n = Y.n * f + 1; if (Y.n > 6) { const lo = Math.min(Y.a, Y.b) / Y.n; Y.use = lo < .45 ? Y.a <= Y.b ? 1 : 2 : 0; } }
    return !Y.use ? w : Math.max(...l.map(v => Y.use === 1 ? hyp(v[1], v[0]) : hyp(v[0], v[2])));
  }
  const armed = () => held || letgo && now() - letgo < 260;
  function sensor(e) {
    if (typeof e.beta !== 'number' || typeof e.gamma !== 'number') return; const t = e.timeStamp > 1 ? e.timeStamp : now(); if (t <= M.t) return; const dt = clamp((t - M.t) / 1000, .004, .1), first = !M.t; M.t = t;
    const a = (e.alpha || 0) * D, b = e.beta * D, g = e.gamma * D, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g), h = [-sa * cb, ca * cb, sb], face = [ca * sg + sa * sb * cg, sa * sg - ca * sb * cg, cb * cg], edge = [h[1] * face[2] - h[2] * face[1], h[2] * face[0] - h[0] * face[2], h[0] * face[1] - h[1] * face[0]], ax = [edge, h, face], old = M.h, was = M.ax;
    if (Math.abs(h[2]) < .8) M.yaw = Math.atan2(h[0], h[1]) / D; M.h = h; M.ax = ax; if (first || !old) return;
    const d = h.map((q, i) => q - old[i]), deg = Math.acos(clamp(dot(h, old), -1, 1)) / D, w = speed(ax, was, dt, deg / dt), tw = (dot(was[0], face) - dot(was[2], edge)) / 2 / D; M.w += (w - M.w) * Math.min(1, dt * 60); if (!armed()) { M.go = 0; M.back = 0; return; }
    const ahead = d[0] * M.f[0] + d[1] * M.f[1], side = d[0] * M.f[1] - d[1] * M.f[0], l = hyp(...d) || 1, on = ahead > l * .25 || M.go && d[2] > l * .5; // the arm swings forward, or is already on its way up
    if (!on) { if (M.go && M.ang > 30) return fire(); M.go = 0; M.ang = M.peak = M.tw = 0; M.v = null; return; }
    if (!M.go) { if (M.w < 120 || now() - M.fired < 500) return; M.go = 1; M.ang = M.peak = M.tw = 0; M.v = [0, 0]; }
    M.ang += deg; M.tw += tw; const f = Math.max(M.w, w * .85); if (f > M.peak) M.peak = f; M.v[0] += side * f; M.v[1] += Math.max(0, ahead) * f; // the fast part of the swing says the most about its direction
    if (M.ang > 32 && M.peak > 170 && (f < M.peak * .78 || M.ang > 150)) fire();
  }
  function fire() {
    const q = { r: M.peak, y: Math.atan2(M.v[0], Math.max(.01, M.v[1])) / D, t: M.tw }; M.go = 0; M.ang = M.peak = M.tw = 0; M.fired = now(); if (q.r < 170) return; whip = 1; letgo = 0;
    if (page === 'test') { if (Math.abs(q.y) > 50) { note = 'Swing straight at the big screen.'; return go('test'); } note = ''; tests.push(q); fx('whoosh'); Buzz.hit(40); if (tests.length < 3) return go('test'); const mid = k => tests.map(v => v[k]).sort((x, y) => x - y)[1]; cal = { r: Math.round(clamp(mid('r'), 260, 1200)), y: Math.round(clamp(mid('y'), -35, 35)), t: Math.round(clamp(mid('t'), -70, 70)) }; set('ca-roll', JSON.stringify(cal)); fx('ready'); return go('ok'); }
    if (!mine()) return; const c = cal || BASE, t = q.t - c.t; send(clamp(.62 + (q.r - c.r) / Math.max(220, c.r) * .9, .08, 1), clamp((q.y - c.y) / 32, -1.6, 1.6), Math.abs(t) < 16 ? 0 : clamp((t - Math.sign(t) * 16) / 55, -1, 1));
  }
  function send(pw, path, spin) { n++; o = [1, ...o.slice(1)]; held = letgo = 0; pad.classList.remove('on'); whip = 1; fx('whoosh'); fx('thud'); Buzz.hit(60, 2); const r = v => Math.round(v * 100) / 100; out.swing([n, r(pw), 0, 0, 0, clamp(r(path / 1.6), -1, 1), r(spin), .01]); spinUp(); }
  // Must be called straight from a tap: iPhones only show the permission question then
  async function ask() {
    if (self.NO_TILT) return 'here'; if (!isSecureContext) return 'secure'; const E = self.DeviceOrientationEvent; if (!E) return 'none'; const F = self.DeviceMotionEvent; if (typeof E.requestPermission === 'function') { let r; const q = E.requestPermission(); try { F?.requestPermission?.().catch(() => {}); } catch {} try { r = await q; } catch { r = 'denied'; } if (r !== 'granted') return 'denied'; }
    if (!M.on) { M.on = true; addEventListener('deviceorientation', sensor); addEventListener('devicemotion', gyro); } for (let i = 0; i < 30 && !M.t; i++) await new Promise(r => setTimeout(r, 50)); return M.t ? 'ok' : 'none';
  }
  const WHY = { here: 'Swinging only works on the website version, so here you flick instead.', none: 'This phone isn’t sharing its motion sensor, so you’re set to flicking.', secure: 'Swinging needs a secure (https) address, so you’re set to flicking.', denied: 'Motion access is off, so you’re set to flicking. To turn it on, close this page, open it again and choose Allow.' };

  /* ---------- pages ---------- */
  const PIC = `<svg viewBox="0 0 260 170" aria-hidden="true"><path d="M34 46 A112 112 0 0 0 214 92" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-dasharray="2 21"/><path d="M196 96 L214 62 L236 92 Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><g transform="rotate(200 104 84)"><rect x="78" y="36" width="52" height="96" rx="13" fill="${INK}"/><rect x="85" y="43" width="38" height="82" rx="7" fill="#5ab4ff"/><circle cx="104" cy="84" r="15" fill="#ff5a4d" stroke="${INK}" stroke-width="4"/></g><circle cx="176" cy="140" r="21" fill="#ff5a4d" stroke="${INK}" stroke-width="5"/><circle cx="171" cy="133" r="3" fill="${INK}"/><circle cx="180" cy="133" r="3" fill="${INK}"/><circle cx="176" cy="141" r="3" fill="${INK}"/></svg>`;
  const b = (k, t, m) => `<button data-b="${k}"${m ? ' class="main"' : ''}>${t}</button>`, ready = () => page === 'play' ? mode === 'motion' ? 1 : 2 : 0;
  function go(p) {
    page = p; const play = p === 'play'; pad.hidden = bar.hidden = !play; panel.hidden = play; held = letgo = 0; pad.classList.remove('on'); out.state(ready(), 1); if (play) { stance(); return spinUp(); }
    panel.innerHTML = p === 'start' ? `${PIC}<h2>Your phone is the ball</h2><p>Hold it tight in your hand, let your arm hang down, and make sure there’s space around you.</p>${self.NO_TILT ? '' : b('motion', 'Turn on swinging', 1)}${b('touch', self.NO_TILT ? 'Start, flick to bowl' : 'Flick on the screen instead', self.NO_TILT)}`
      : p === 'wait' ? '<h2>One moment…</h2><p>If your phone asks about motion, choose Allow.</p>'
      : p === 'test' ? `<div class="tap" data-t="1"><h2>${tests.length ? 'Nice! Again' : 'Try three swings'}</h2><p>${note || 'Point the phone at the big screen and keep your thumb down here. Swing your arm back, then forward like rolling a ball.'}</p><div class="pips">${[1, 2, 3].map(i => `<i${i <= tests.length ? ' class="on"' : ''}>${i}</i>`).join('')}</div></div>${b('skip', 'Skip')}`
      : p === 'ok' ? `<h2>Arm ready!</h2><p><b>1.</b> Point at the big screen and hold your thumb on the ball.</p><p><b>2.</b> Swing back, then forward. The ball rolls by itself. Keep holding the phone!</p><p><b>Curve:</b> twist your wrist while you swing.</p>${b('play', 'Play', 1)}`
      : p === 'why' ? `<h2>Flick to bowl</h2>${note ? `<p>${note}</p>` : ''}<p>Put your finger on the ball and flick it up. Faster flicks roll harder, and a bent flick curves.</p>${b('play', 'Got it', 1)}`
      : `<h2>Bowling setup</h2>${mode === 'motion' ? b('again', 'Measure my swing again') + b('touch', 'Flick on the screen instead') : self.NO_TILT ? '' : b('motion', 'Swing the phone')}${b('play', 'Back to the game', 1)}`;
  }
  const again = () => { tests = []; note = ''; go('test'); };
  root.addEventListener('click', async e => {
    const k = e.target.closest('button[data-b]')?.dataset.b; if (!k) return; wake();
    if (k === 'motion') { const p = ask(); go('wait'); const r = await p; if (r === 'ok') { mode = 'motion'; cal ? go('ok') : again(); } else { mode = 'touch'; note = WHY[r]; go('why'); } }
    else if (k === 'touch') { mode = 'touch'; note = ''; go(page === 'setup' ? 'play' : 'why'); } else if (k === 'again') again(); else if (k === 'skip') { cal ||= { ...BASE }; go('ok'); } else if (k === 'setup') go(mode ? 'setup' : 'start'); else go(k);
  });
  // The practice swings need the thumb on the page too, so the real ones feel the same
  const grab = (el, e) => { e.preventDefault(); wake(); try { el.setPointerCapture(e.pointerId); } catch {} if (M.h) centre(); held = 1; letgo = 0; M.go = 0; el.classList.add('on'); fx('click'); Buzz.hit(15); };
  const drop = el => { if (held) { held = 0; letgo = now(); } el.classList.remove('on'); };
  panel.addEventListener('pointerdown', e => { const q = e.target.closest('[data-t]'); if (q) grab(q, e); }); for (const t of ['pointerup', 'pointercancel']) panel.addEventListener(t, e => { const q = e.target.closest('[data-t]'); if (q) drop(q); });
  let rep = 0; const stop = () => { clearInterval(rep); rep = 0; };
  for (const q of bar.querySelectorAll('.duo button')) { q.addEventListener('pointerdown', e => { e.preventDefault(); wake(); if (!mine()) return; stop(); const step = () => { if (!mine()) return stop(); if (q.dataset.m) pos = clamp(pos + +q.dataset.m * .09, -1, 1); else aim = clamp(aim + +q.dataset.a * .12, -1, 1); stance(); fx('click'); spinUp(); }; step(); rep = setInterval(step, 110); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) q.addEventListener(t, stop); q.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { if (!mine()) return; if (q.dataset.m) pos = clamp(pos + +q.dataset.m * .09, -1, 1); else aim = clamp(aim + +q.dataset.a * .12, -1, 1); stance(); } }); }

  /* ---------- the ball: held while swinging, or flicked with a finger ---------- */
  let F = null; pad.addEventListener('pointerdown', e => { if (o[0] === 0) { e.preventDefault(); wake(); fx('pop'); glow = .6; flash = 'Woo!'; out.act('ch'); return spinUp(); } if (!mine()) return; if (mode === 'motion') return grab(pad, e); e.preventDefault(); wake(); try { pad.setPointerCapture(e.pointerId); } catch {} F = { id: e.pointerId, L: [[now(), e.clientX, e.clientY]], x: e.clientX, y: e.clientY, p: pos }; });
  pad.addEventListener('pointermove', e => { if (!F || F.id !== e.pointerId) return; const t = now(); F.L.push([t, e.clientX, e.clientY]); while (F.L.length > 3 && t - F.L[0][0] > 200) F.L.shift(); if (F.y - e.clientY < 26 && mine()) { const was = pos; pos = clamp(F.p + (e.clientX - F.x) / 130, -1, 1); if (pos !== was) { stance(); spinUp(); } } });
  const end = e => { if (mode === 'motion') return drop(pad); const f = F; F = null; if (!f || e.type !== 'pointerup' || !mine()) return; const L = f.L, z = [now(), e.clientX, e.clientY]; let i = L.length - 1; while (i > 0 && z[0] - L[i - 1][0] < 150) i--; const a = L[i], up = a[2] - z[2], dx = z[1] - a[1], v = hyp(dx, up) / Math.max(20, z[0] - a[0]) * 1000; if (up < 24 || v < 200 || f.y - z[2] < 34) return; const m = L[i + (L.length - 1 - i >> 1)], d1 = Math.atan2(m[1] - a[1], Math.max(6, a[2] - m[2])), d2 = Math.atan2(z[1] - m[1], Math.max(6, m[2] - z[2])), c = m === a ? 0 : d2 - d1; send(clamp((v - 200) / 1700, .05, 1), clamp(Math.atan2(dx, up) / .6, -1.6, 1.6), Math.abs(c) < .16 ? 0 : clamp(c / .9, -1, 1)); };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end); Buzz.rest(pad); if (!Buzz.ios) for (const t of ['touchstart', 'touchmove']) pad.addEventListener(t, e => e.preventDefault(), { passive: false });

  /* ---------- the picture ---------- */
  const word = (c, t, x, y, z, col, w) => { c.font = z + 'px "Lilita One",Figtree,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = z * .22; c.strokeStyle = INK; c.strokeText(t, x, y, w); c.fillStyle = col; c.fillText(t, x, y, w); }, disc = (c, x, y, r, f) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = f; c.fill(); };
  let raf = 0, lf = 0, drawn = ''; const spinUp = () => { if (!raf) { drawn = ''; lf = now(); raf = requestAnimationFrame(frame); } };
  function frame() {
    raf = 0; if (root.hidden || page !== 'play') return; raf = requestAnimationFrame(frame); const t = now(), dt = Math.min(.1, (t - lf) / 1000), key = [o, held, pos, aim, mode, pad.clientWidth, pad.clientHeight].join(); if (!(whip > 0 || glow > 0) && (key === drawn || dt < .03)) return; drawn = key; lf = t; whip = Math.max(0, whip - dt * 2); glow = Math.max(0, glow - dt * .7);
    const r = Math.min(2, devicePixelRatio || 1), w = pad.clientWidth, h = pad.clientHeight; if (!w || !h) return; if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); } const c = cv.getContext('2d'), my = o[0] === 2, tint = getComputedStyle(document.getElementById('pad')).getPropertyValue('--c') || SUN; c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h); if (glow > 0) { c.fillStyle = `rgba(255,232,110,${glow * .5 * (good > 0 ? 1 : .3)})`; c.fillRect(0, 0, w, h); }
    // the lane from above, with the place of the ball and its way
    const lw = Math.min(w * .5, h * .4), X = w / 2, y0 = h * .7, y1 = h * .1; c.globalAlpha = o[0] ? 1 : .35; c.fillStyle = INK; c.beginPath(); c.moveTo(X - lw / 2 - 7, h + 9); c.lineTo(X + lw / 2 + 7, h + 9); c.lineTo(X + lw * .3 + 5, y1 - 7); c.lineTo(X - lw * .3 - 5, y1 - 7); c.fill(); c.fillStyle = '#efbd78'; c.beginPath(); c.moveTo(X - lw / 2, h + 9); c.lineTo(X + lw / 2, h + 9); c.lineTo(X + lw * .3, y1); c.lineTo(X - lw * .3, y1); c.fill();
    for (let j = 0; j < 4; j++) for (let i = 0; i <= j; i++) { if (o[0] && !(o[6] >> (j * (j + 1) / 2 + i) & 1)) continue; const px = X + (i - j / 2) * lw * .15, py = y1 + 40 - j * 9; disc(c, px, py, lw * .05, INK); disc(c, px, py, lw * .038, '#fff6e0'); }
    const R = clamp(lw * .27, 26, 74), bx = X + pos * lw * .3, by = y0 - (o[0] === 1 ? 0 : Math.sin(Math.min(1, whip) * Math.PI) * 30), ang = aim * .22; if (my) for (let i = 1; i < 8; i++) { const q = R * 1.15 + i * h * .052; if (by - q < y1 + 54) break; disc(c, bx + Math.sin(ang) * q, by - Math.cos(ang) * q, 7, INK); disc(c, bx + Math.sin(ang) * q, by - Math.cos(ang) * q, 4.5, '#fff'); }
    if (o[0] !== 1) { disc(c, bx, by, R + 5, INK); disc(c, bx, by, R, tint); disc(c, bx + R * .36, by - R * .42, R * .17, '#ffffffaa'); for (const [x, y] of [[-.2, -.3], [.12, -.34], [-.02, -.04]]) disc(c, bx + x * R, by + y * R, R * .1, INK); } c.globalAlpha = 1;
    const say = !o.length ? '' : glow > 0 && flash ? flash : o[0] === 0 ? 'Tap to cheer!' : o[0] === 1 ? 'Rolling…' : mode === 'motion' ? held ? 'Now swing!' : 'Hold here' : 'Flick it up'; if (say) word(c, say, w / 2, h - 34, Math.min(36, w / 9), o[0] === 2 || glow > 0 ? SUN : '#fff', w - 20);
  }
  go('start');
  return { get mode() { return mode; }, back() { go(mode ? page === 'play' ? 'play' : page : 'start'); }, ready,
    // v: what the big screen says, see own in bowl.js
    update(v, on) {
      here = 1; const was = o; if (!on || !Array.isArray(v) || v.length < 10) { if (o.length) { o = []; spinUp(); } return; } if (v[0] === 2 && was[0] === 1 && v[1] < n && now() - M.fired < 400) v = [1, ...v.slice(1)]; o = v;
      if (v[0] === 2 && was[0] !== 2) { if (!was.length || was[0] === 0 || v[1] !== was[1]) { Buzz.hit([60, 50, 60], 2); fx('ready'); flash = ''; glow = 0; } if (was[0] !== 1) { pos = aim = 0; stance(); } M.fired = Math.max(M.fired, now() - 300); }
      if (v[7] && v[7] !== was[7] || v[0] === 1 && v[1] === was[1] && v[2] !== was[2] && v[2] >= 0) { good = v[7]; flash = v[7] === 2 ? 'Strike!' : v[7] === 1 ? 'Spare!' : v[7] < 0 ? 'Nothing…' : v[2] + (v[2] === 1 ? ' pin' : ' pins'); glow = 1; if (good > 0) { fx('gold'); Buzz.hit(good > 1 ? [90, 40, 90, 40, 160] : [70, 40, 90], 3); } else Buzz.hit(40); }
      for (const q of bar.querySelectorAll('.duo button')) q.disabled = v[0] !== 2; spinUp();
    },
    stop() { here = 0; held = letgo = 0; F = null; stop(); pad.classList.remove('on'); } };
};
