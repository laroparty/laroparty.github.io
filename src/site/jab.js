// Suntukan sa Kanto on the phone: a quick jab with the phone is a punch, and a phone held upright is a block. It is switched on by a button, and the buttons keep working.
(globalThis.MV ||= {}).jab = 1;
const Jab = ({ punch, guard }) => {
  let on = 0, got = 0, calmed = 1, last = 0, up = 0, since = 0, flat = 6.9, was = null; const now = () => performance.now();
  function feel(e) {
    const g = e.accelerationIncludingGravity; if (!g || g.z === null || g.z === undefined) return; got = now(); const t = got, a = e.acceleration; let f;
    if (a && a.x !== null && a.x !== undefined) f = Math.hypot(a.x, a.y, a.z); else { const q = [g.x, g.y, g.z]; was ||= q; was = was.map((v, i) => v + (q[i] - v) * .12); f = Math.hypot(...q.map((v, i) => v - was[i])); } // some phones only tell both together
    if (!on) return; if (f < 7) calmed = 1; if (f > 15 && calmed && t - last > 230) { calmed = 0; last = t; punch(Math.min(1, (f - 12) / 24)); }
    // Held upright, hardly any of its weight rests on the glass
    if (f < 6) flat += (Math.abs(g.z) - flat) * .3; const w = flat < 3.2 ? 1 : flat > 4.6 ? 0 : up; if (w !== up) { if (!since) since = t; if (t - since > (w ? 110 : 30)) { up = w; since = 0; guard(w); } } else since = 0;
  }
  return {
    get on() { return on; },
    // Has to start inside a tap: iPhones ask for leave there. Gives 'ok', 'denied' or 'none' (no sensor)
    async start() { const E = self.DeviceMotionEvent, O = self.DeviceOrientationEvent; if (!E) return 'none'; if (typeof O?.requestPermission === 'function' || typeof E.requestPermission === 'function') { let r; const q = typeof O?.requestPermission === 'function' ? O.requestPermission() : E.requestPermission(); try { if (q && O?.requestPermission) E.requestPermission?.().catch(() => {}); } catch {} try { r = await q; } catch { r = 'denied'; } if (r !== 'granted') return 'denied'; } got = 0; addEventListener('devicemotion', feel); for (let i = 0; i < 30 && !got; i++) await new Promise(r => setTimeout(r, 50)); if (!got) { removeEventListener('devicemotion', feel); return 'none'; } on = 1; calmed = 0; last = now(); return 'ok'; },
    stop() { if (!on) return; on = 0; removeEventListener('devicemotion', feel); if (up) { up = 0; guard(0); } }, rest() { if (up) { up = 0; guard(0); } }
  };
};
