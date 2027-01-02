// The controls of a game seen through somebody's eyes: where they look, where they walk, and the buttons around it.
// On a phone: the left thumb walks, moving the phone or sliding the right thumb turns the view. With a mouse: as in any such game. Keys alone work as well.
// self.EYE is what the picture follows at once, so that turning never waits for the other screen.
(globalThis.MV ||= {}).eye = 2;
const Eye = ({ root, cv, act, xy, get, set, buzz, touch, left }) => {
  const TAU = Math.PI * 2, PI = Math.PI, D = PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; };
  const E = { on: 0, a: 0, pit: 0, zoom: 0 }, K = {}; self.EYE = E; let seen = -1, st = null, lk = null, fire = new Set(), ms = 0, mx = 0, my = 0, showing = 0, game = null, was = null, ln = 0, lastN = -1, lastH = -1, lastT = -1, ready = 0;
  const css = `#eye{position:absolute;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;color:#fff;font-weight:800}#eye[hidden]{display:none}#eye .lk{position:absolute;inset:0}#eye .st{position:absolute;left:max(18px,env(safe-area-inset-left));bottom:max(18px,env(safe-area-inset-bottom));width:128px;height:128px;border-radius:50%;background:#1d1a1640;border:3px solid #fff6e099;pointer-events:none}#eye .st i{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px;border-radius:50%;background:#fff6e0;border:3px solid #1d1a16}
#eye button{position:absolute;border:3px solid #1d1a16;border-radius:50%;background:#fff6e0;color:#1d1a16;font:800 15px/1.05 var(--text,inherit);width:66px;height:66px;padding:0;box-shadow:0 4px 0 #1d1a16;touch-action:none}#eye button.hit,#eye button[aria-pressed=true]{background:#ffc917}#eye button:disabled{opacity:.45}#eye .sh{width:104px;height:104px;right:calc(max(18px,env(safe-area-inset-right)) + 6px);bottom:26px;background:#f0443a;color:#fff;font:400 23px var(--show,inherit)}#eye .sh.hit{background:#ffc917;color:#1d1a16}
#eye .rl{right:calc(max(18px,env(safe-area-inset-right)) + 122px);bottom:18px}#eye .cr{right:calc(max(18px,env(safe-area-inset-right)) + 112px);bottom:96px}#eye .bal{right:calc(max(18px,env(safe-area-inset-right)) + 30px);bottom:146px}#eye .zm{right:calc(max(18px,env(safe-area-inset-right)) + 110px);bottom:174px;width:58px;height:58px}
#eye .um{right:calc(max(18px,env(safe-area-inset-right)) + 30px);bottom:222px;font-size:14px}#eye .cam{left:calc(max(18px,env(safe-area-inset-left)) + 140px);bottom:68px;width:auto;height:44px;border-radius:22px;padding:0 14px}#eye [hidden]{display:none}#eye .mo{left:calc(max(18px,env(safe-area-inset-left)) + 140px);right:auto;bottom:16px;width:auto;height:44px;border-radius:22px;padding:0 14px;font-size:15px}#eye .ask{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(430px,86%);background:#fff6e0;color:#1d1a16;border:4px solid #1d1a16;border-radius:22px;padding:16px 18px;display:grid;gap:10px;text-align:center;font-weight:600;font-size:16px}#eye .ask[hidden]{display:none}#eye .ask b{font:400 24px var(--show,inherit)}#eye .ask button{position:static;width:100%;height:50px;border-radius:25px;font-size:17px}#eye .ask button:first-of-type{background:#ffc917}#eye .tip{position:absolute;left:0;right:0;bottom:150px;text-align:center;font-size:17px;text-shadow:0 2px 0 #1d1a16,0 0 6px #1d1a16;pointer-events:none}`;
  const el = document.createElement('style'); el.textContent = css; document.head.append(el);
  root.innerHTML = touch ? `<div class="lk"></div><div class="st"><i></i></div><button class="sh" data-h="1">Shoot</button><button class="rl" data-k="rl">Re&shy;load</button><button class="cr" data-k="cr" aria-pressed="false">Duck</button><button class="bal" data-k="bal">Balloon</button><button class="um" data-u="1">Payong</button><button class="cam" data-k="cam" hidden>Camera</button><button class="zm" data-z="1" aria-pressed="false">Zoom</button><button class="mo" data-m="1"></button><div class="ask" hidden><b>Your phone is your eyes</b><span>Turn around with your phone in your hands, and the view turns too. You can always slide your right thumb as well.</span><button data-y="1">Aim by moving the phone</button><button data-y="0">Only my thumbs</button></div>` : '<div class="tip"></div>'; if (!touch) root.style.pointerEvents = 'none';
  const $ = q => root.querySelector(q), mo = $('.mo'), ask = $('.ask'), knob = $('.st i'), base = $('.st');

  /* ---------- the phone as a pair of eyes ---------- */
  // How the phone stands in the world, as a matrix, from the three angles it reports. What counts is how it turned since the last time:
  // round the upright line turns the view, round the screen's own side-to-side line looks up and down. That way it works at any tilt, and there's no middle to find.
  const gy = { want: get('ca-eye') ?? '', on: 0, R: null, t: 0, n: 0, r: 0 };
  const mat = (al, be, ga) => { const [a, b, g] = [al * D, be * D, ga * D], ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g); return [ca * cg - sa * sb * sg, -cb * sa, cg * sa * sb + ca * sg, cg * sa + ca * sb * sg, ca * cb, sa * sg - ca * cg * sb, -cb * sg, sb, cb * cg]; };
  // Which way the picture's right side points on the phone itself
  const side = () => { const o = typeof window.orientation === 'number' ? window.orientation : screen.orientation?.angle || 0, a = (o + (document.documentElement.classList.contains('lies') ? 90 : 0)) * D; return [Math.cos(a), -Math.sin(a)]; };
  function sensor(e) {
    if (e.alpha === null || e.beta === null || e.gamma === null) return; const R = mat(e.alpha, e.beta, e.gamma), O = gy.R, now = performance.now(); gy.R = R; gy.t = now; gy.n++; if (!O) return;
    // the small turn from O to R, seen from the phone (R = O * turn)
    const d = (i, j) => O[i] * R[j] + O[i + 3] * R[j + 3] + O[i + 6] * R[j + 6], x = (d(2, 1) - d(1, 2)) / 2, y = (d(0, 2) - d(2, 0)) / 2, z = (d(1, 0) - d(0, 1)) / 2, m = Math.hypot(x, y, z); if (m > .6) return; // a jump is no turn
    const up = R[6] * x + R[7] * y + R[8] * z, [sx, sy] = side(), nod = x * sx + y * sy, k = E.zoom ? .75 : 1.25; if (!E.on || !showing || !gy.on) return; E.a = wrap(E.a - up * k); E.pit = clamp(E.pit + nod * k, -1.1, 1.1);
    // tipping the phone to one side leans round a corner
    const gx = R[6], g2 = R[7], roll = Math.atan2(-(gx * sx + g2 * sy), Math.hypot(gx * -sy + g2 * sx, R[8])) / D; if (gy.r === 0) gy.r0 = roll; gy.r++; gy.r0 += (clamp(roll, gy.r0 - .02, gy.r0 + .02) - gy.r0); const q = roll - gy.r0, l = q > 24 ? 1 : q < -24 ? -1 : Math.abs(q) < 15 ? 0 : ln; if (l !== ln) { ln = l; act('l' + (l < 0 ? 1 : l > 0 ? 2 : 0)); }
  }
  async function motion(on) { // must come straight from a tap: iPhones only show their question then
    if (!on) { gy.on = 0; gy.want = '0'; set('ca-eye', '0'); if (ln) act('l' + (ln = 0)); return say(); }
    if (self.NO_TILT || !('DeviceOrientationEvent' in window)) { gy.want = '0'; return say('This device can’t feel its own turns. Use your right thumb'); }
    if (typeof DeviceOrientationEvent.requestPermission === 'function') { let a = ''; try { a = await DeviceOrientationEvent.requestPermission(); } catch {} if (a !== 'granted') { gy.want = '0'; return say('Motion is switched off for this page. Use your right thumb'); } }
    if (!gy.live) { gy.live = 1; addEventListener('deviceorientation', sensor); } gy.on = 1; gy.want = '1'; gy.r = 0; set('ca-eye', '1'); say(); const n = gy.n; setTimeout(() => { if (gy.on && gy.n === n) { gy.on = 0; say('This phone doesn’t report how it turns. Use your right thumb'); } }, 1500);
  }
  let tipT = 0; function say(t) { if (!touch) return; mo.textContent = gy.on ? 'Motion on' : 'Motion off'; mo.setAttribute('aria-pressed', !!gy.on); if (t) { let d = $('.tip'); if (!d) { d = document.createElement('div'); d.className = 'tip'; root.append(d); } d.textContent = t; clearTimeout(tipT); tipT = setTimeout(() => d.remove(), 4200); } }

  /* ---------- thumbs ---------- */
  const turn = (dx, dy, k) => { E.a = wrap(E.a + dx * k); E.pit = clamp(E.pit - dy * k * .85, -1.1, 1.1); };
  if (touch) {
    const P = new Map(), cap = e => { try { root.setPointerCapture(e.pointerId); } catch {} }, press = (b, v) => b.classList.toggle('hit', v);
    root.addEventListener('pointerdown', e => {
      if (e.target.closest('.ask')) return; e.preventDefault(); cap(e); const b = e.target.closest('button'), [x, y] = xy(e, root), w = root.clientWidth, h = root.clientHeight;
      if (b) { press(b, true); if (b.dataset.h) { fire.add(e.pointerId); buzz(10); P.set(e.pointerId, { k: 'aim', x, y, b }); } else if (b.dataset.k) { act(b.dataset.k); buzz(8); P.set(e.pointerId, { k: 'b', b }); } else if (b.dataset.u) { act('u1'); buzz(8); P.set(e.pointerId, { k: 'u', b }); } else if (b.dataset.z) { E.zoom = E.zoom ? 0 : 1; b.setAttribute('aria-pressed', !!E.zoom); P.set(e.pointerId, { k: 'b', b }); } else P.set(e.pointerId, { k: 'm', b }); return; }
      if (x < w * .42 && !st) { st = { id: e.pointerId, x, y }; const cx = clamp(x, 70, w * .42), cy = clamp(y, 70, h - 70); st.x = cx; st.y = cy; base.style.left = cx - 64 + 'px'; base.style.top = cy - 64 + 'px'; base.style.bottom = 'auto'; P.set(e.pointerId, { k: 'st' }); walk(x, y); } else P.set(e.pointerId, { k: 'aim', x, y, x0: x, y0: y, t0: performance.now(), a0: E.a, p0: E.pit });
    });
    const walk = (x, y) => { let u = (x - st.x) / 52, v = (y - st.y) / 52; const m = Math.hypot(u, v); if (m > 1) { u /= m; v /= m; } st.u = m < .16 ? 0 : u; st.v = m < .16 ? 0 : v; knob.style.transform = `translate(${u * 42}px,${v * 42}px)`; };
    root.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const [x, y] = xy(e, root); if (p.k === 'st') walk(x, y); else if (p.k === 'aim') { const s = Math.min(1.9, .75 + Math.hypot(x - p.x, y - p.y) / 16); turn(x - p.x, y - p.y, (E.zoom ? .0026 : .0052) * s); p.x = x; p.y = y; } });
    const up = e => { const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); fire.delete(e.pointerId); if (p.b) press(p.b, false); if (p.k === 'u') act('u0'); /* a quick flick down reloads, and the view goes back to where it was */ if (p.t0 && performance.now() - p.t0 < 230 && p.y - p.y0 > 64 && Math.abs(p.x - p.x0) < (p.y - p.y0) * .55) { E.a = p.a0; E.pit = p.p0; act('rl'); buzz(12); } if (p.k === 'st') { st = null; knob.style.transform = ''; base.style.left = base.style.top = base.style.bottom = ''; } }; root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    // iPhones want a real click for the question about motion
    root.addEventListener('click', e => { const y = e.target.closest('[data-y]'), m = e.target.closest('[data-m]'); if (y) { ask.hidden = true; motion(y.dataset.y === '1'); } else if (m) motion(!gy.on); else if (gy.want === '1' && !gy.live) motion(true); }); root.addEventListener('touchstart', e => { if (!e.target.closest('.ask,.mo') && gy.live) e.preventDefault(); }, { passive: false });
    E.drop = () => { P.clear(); fire.clear(); st = null; knob.style.transform = ''; base.style.left = base.style.top = base.style.bottom = ''; root.querySelectorAll('.hit').forEach(b => b.classList.remove('hit')); }; say();
  }

  /* ---------- mouse and keys ---------- */
  const locked = () => document.pointerLockElement === cv, KEY = { KeyR: 'rl', KeyC: 'cr', ControlLeft: 'cr', ShiftLeft: 'cr', KeyE: 'bal', KeyV: 'cam' };
  if (!touch) {
    cv.addEventListener('mousedown', e => { if (!showing) return; if (!locked() && e.button === 0) { try { const r = cv.requestPointerLock?.(); r?.catch?.(() => {}); } catch {} if (!self.NO_LOCK && cv.requestPointerLock && !E.once) { E.once = 1; return; } } if (e.button === 2) E.zoom = 1; else if (e.button === 0) ms = 1; });
    document.addEventListener('pointerlockchange', () => { if (!locked() && showing && E.once) left?.(); });
    addEventListener('mouseup', e => { if (e.button === 2) E.zoom = 0; else ms = 0; }); cv.addEventListener('contextmenu', e => { if (showing) e.preventDefault(); });
    addEventListener('mousemove', e => { if (showing && (locked() || e.target === cv && E.once)) turn(clamp(e.movementX || 0, -200, 200), clamp(e.movementY || 0, -200, 200), (E.zoom ? .5 : 1) * .0023); });
    addEventListener('keydown', e => { K[e.code] = 1; if (!showing || e.repeat) return; if (KEY[e.code]) { act(KEY[e.code]); e.preventDefault(); } if (e.code === 'KeyQ' || e.code === 'KeyF') act(e.code === 'KeyQ' ? 'l1' : 'l2'); if (e.code === 'KeyX') act('u1'); }); addEventListener('keyup', e => { K[e.code] = 0; if (showing && (e.code === 'KeyQ' || e.code === 'KeyF')) act('l0'); if (showing && e.code === 'KeyX') act('u0'); }); addEventListener('blur', () => { for (const k in K) K[k] = 0; ms = 0; E.zoom = 0; });
  }
  return {
    // Shown while somebody plays on this very device. o: what the game says about them (own() of splat.js)
    show(on, o) {
      if (on && o) { if (game !== o.g) { game = o.g; seen = -1; lastN = lastH = lastT = -1; E.zoom = 0; } const q = o.own; if (q[9] !== seen) { seen = q[9]; E.a = wrap(q[10] / 1e3); E.pit = 0; E.zoom = 0; gy.r = 0; ln = 0; }
        if (lastN >= 0) { if (q[5] > lastN) buzz(14); if (q[6] > lastH) buzz(60); if (q[7] > lastT) buzz(35); } lastN = q[5]; lastH = q[6]; lastT = q[7];
        if (touch && showing) { const d = q.join(); if (d !== was) { was = d; $('.cr').setAttribute('aria-pressed', !!q[4]); $('.cr').textContent = q[4] ? 'Stand' : 'Duck'; $('.bal').disabled = !(q[3] > 0) || !!q[8]; $('.rl').disabled = q[0] >= 12 || !!q[1] || !!q[8]; $('.sh').disabled = !!q[8]; $('.zm').setAttribute('aria-pressed', !!E.zoom); $('.um').disabled = !!q[8] || q[12] < 3 && !q[13]; const cm = $('.cam'); cm.hidden = !q[15]; cm.textContent = q[16] === 1 ? 'Camera sees you' : q[16] === 2 ? 'Raise both hands' : 'Use big screen camera'; cm.setAttribute('aria-pressed', !!q[16]); } } }
      on = on ? 1 : 0; if (on && !touch) { const t = locked() ? '' : 'Click once to look around with the mouse'; if ($('.tip').textContent !== t) $('.tip').textContent = t; } if (on === showing) return; showing = E.on = on; root.hidden = !on; self.THUMBS3 = on && touch; if (!on) { fire.clear(); ms = 0; E.zoom = 0; E.drop?.(); if (!touch && locked()) document.exitPointerLock?.(); } else if (touch) { was = null; if (gy.want === '') ask.hidden = false; else if (gy.want === '1' && !gy.live && typeof DeviceOrientationEvent?.requestPermission !== 'function') motion(true); else if (gy.want === '1' && !gy.live) ask.hidden = false; say(); }
    },
    // What the hands do, as every game gets it: x and y walk, h shoots, ax and ay say where the eyes point
    read(s, dt = 1 / 60) {
      if (touch) { s.x = st?.u || 0; s.y = st?.v || 0; s.h = fire.size ? 1 : 0; } else { s.x = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0); s.y = (K.KeyS ? 1 : 0) - (K.KeyW ? 1 : 0); s.h = ms || K.Space ? 1 : 0; const t = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0), u = (K.ArrowUp ? 1 : 0) - (K.ArrowDown ? 1 : 0); E.a = wrap(E.a + t * 2.3 * dt); E.pit = clamp(E.pit + u * 1.3 * dt, -1.1, 1.1); const m = Math.hypot(s.x, s.y); if (m > 1) { s.x /= m; s.y /= m; } }
      s.ax = clamp(E.a / PI, -1, 1); s.ay = clamp(E.pit / 1.3, -1, 1); s.taps = 0; s.mo = touch ? 0 : 1;
    },
    hint: () => !touch && showing && !locked() && !E.once, get motion() { return gy.on; }, _sensor: sensor, E
  };
};
