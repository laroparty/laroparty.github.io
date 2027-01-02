// Playing with your body in front of the BIG screen: its camera sees you duck, lean, step aside and raise your hands. Phones never use their camera.
// The picture stays on this device: mp/work.js turns it into a few points, and only stick figures are ever drawn.
(globalThis.MV ||= {}).body = 1;
const Body = ({ act, people, color, say, calm }) => {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, num = Number.isFinite;
  let st = 'off', why = '', worker = null, video = null, stream = null, busy = 0, L = [], folk = [], asked = null, full = 1, spare = null, many = 0, last = 0, seenAt = 0, size = [640, 480], ms = 60, sent = 0;
  // Every person the camera follows: pid, where they are, and how they stand when they stand still
  const mid = (l, a, b) => [(l[a][0] + l[b][0]) / 2, (l[a][1] + l[b][1]) / 2], ok = q => q && q[2] > .45;
  // What one body does. Everything is measured in the width of the shoulders, so it doesn't matter how far away somebody stands. Left and right are the person's own
  function measure(l, asp) {
    const S = mid(l, 11, 12), w3 = Math.hypot((l[11][0] - l[12][0]) * asp, l[11][1] - l[12][1]), hips = ok(l[23]) && ok(l[24]), Hp = hips ? mid(l, 23, 24) : null, long = Hp ? Math.hypot((S[0] - Hp[0]) * asp, S[1] - Hp[1]) : 0, w = Math.max(w3, long * .55, .04);
    // leaning: shoulders beside the hips; without hips in the picture, a slanted shoulder line. In the camera's picture a person's right is on the left
    const tilt = Hp ? Math.atan2((Hp[0] - S[0]) * asp, Math.max(.01, Hp[1] - S[1])) : Math.atan2(l[12][1] - l[11][1], Math.abs(l[11][0] - l[12][0]) * asp) * .8, up = [15, 16].filter(i => ok(l[i]) && l[i][1] < l[0][1] - w * .1).length;
    return { x: (Hp ? Hp[0] : S[0]) * asp, sx: S[0] * asp, y: S[1], w, tilt, up, hips: hips ? 1 : 0 };
  }
  const fresh = (pid, m) => ({ pid, x: m.x, sx: m.sx, y0: m.y, x0: m.x, w0: m.w, t0: m.tilt, cr: 0, ln: 0, um: 0, n: 0, lost: 0, stepT: -9, vx: 0 });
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
  function found(list) {
    const t = performance.now() / 1e3, dt = clamp(t - last, .01, .4), asp = size[0] / size[1]; last = t; L = list.filter(l => l.length > 24 && ok(l[11]) && ok(l[12]) && ok(l[0])); if (L.length) seenAt = t; const M = L.map(l => measure(l, asp)), left = new Set(M.keys()), P = people(); folk = folk.filter(f => P.some(p => p.pid === f.pid));
    // everybody keeps their own body: the nearest one to where they were
    const pairs = []; folk.forEach((f, i) => M.forEach((m, j) => { const d = Math.abs(m.sx - f.sx) / f.w0; if (d < 2.2 + Math.min(3, f.lost * 2)) pairs.push([d, i, j]); })); pairs.sort((a, b) => a[0] - b[0]); const had = new Set(); for (const [, i, j] of pairs) { if (had.has(i) || !left.has(j)) continue; had.add(i); left.delete(j); const f = folk[i], K = f.s; if (K) for (const k in M[j]) { const u = M[j][k]; if (k === 'up' || k === 'hips') continue; const far = Math.abs(u - K[k]) / (k === 'tilt' ? .25 : f.w0 * .5); M[j][k] = K[k] + (u - K[k]) * clamp(.35 + far, 0, 1); } f.s = M[j]; f.l = L[j]; read(f, M[j], t, dt, act); }
    folk.forEach((f, i) => { if (had.has(i)) return; f.lost += dt; f.l = null; if (f.lost > .5) { if (f.cr) act(f.pid, 'd0'); if (f.ln) act(f.pid, 'l0'); if (f.um) act(f.pid, 'u0'); f.cr = f.ln = f.um = 0; } }); folk = folk.filter(f => f.lost < 6);
    // whose is a new body? Alone: clear. Otherwise whoever asked last raises both hands
    const free = P.filter(p => !folk.some(f => f.pid === p.pid)); if (asked && !free.some(p => p.pid === asked)) asked = null; const who = P.length === 1 && free.length ? free[0].pid : asked; if (!who || !left.size) return;
    const C = [...left].filter(j => P.length === 1 || M[j].up === 2).sort((a, b) => M[b].w - M[a].w); if (C.length) { const f = fresh(who, M[C[0]]); f.l = L[C[0]]; if (M[C[0]].up === 2) f.um = 1; folk.push(f); asked = null; say?.(who); }
  }
  function off(r = '') { st = r ? 'bad' : 'off'; why = r; for (const f of folk) { if (f.cr) act(f.pid, 'd0'); if (f.ln) act(f.pid, 'l0'); if (f.um) act(f.pid, 'u0'); } folk = []; L = []; worker?.terminate(); spare?.terminate(); worker = spare = null; stream?.getTracks().forEach(t => t.stop()); stream = null; if (video) video.srcObject = null; busy = 0; }
  const can = () => !!(navigator.mediaDevices?.getUserMedia && self.Worker && self.WebAssembly && self.createImageBitmap && self.isSecureContext);
  async function on() {
    if (st === 'on' || st === 'wait') return; if (!can()) return off('This screen has no camera to use'); st = 'wait'; why = '';
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user' } }); } catch (e) { return off(e?.name === 'NotAllowedError' ? 'The camera wasn’t allowed' : e?.name === 'NotFoundError' ? 'No camera on this screen' : 'The camera is busy'); }
    if (st !== 'wait') return stream.getTracks().forEach(t => t.stop()); stream.getVideoTracks()[0]?.addEventListener('ended', () => { if (st !== 'off') off('The camera stopped'); });
    video ||= Object.assign(document.createElement('video'), { muted: true, playsInline: true }); video.setAttribute('playsinline', ''); video.srcObject = stream; try { await video.play(); } catch {} if (st !== 'wait') return;
    // Too slow for the careful model: the quick one gets ready in a worker of its own, so the camera never looks away
    const quick = () => { if (spare) return; const q = spare = new Worker('mp/work.js?v=1'); q.onerror = () => { if (q === spare) { spare = null; q.terminate(); } }; q.onmessage = e => { if (q !== spare) return; if (!e.data.ready) { spare = null; return q.terminate(); } worker?.terminate(); worker = q; spare = null; busy = 0; ms = 30; many = 0; listen(q); }; q.postMessage({ start: clamp(people().length, 1, 4), quick: 1 }); };
    const listen = w => { w.onerror = () => { if (w === worker) off('This screen is too old for it'); }; w.onmessage = e => { if (w !== worker) return; const d = e.data; if (d.slow) return quick(); if (d.ready) { st = 'on'; seenAt = performance.now() / 1e3; } else if (d.bad) off('This screen is too old for it'); else if (d.L === null) busy = 0; else if (d.L) { busy = 0; full = d.full; ms += (d.ms - ms) * .1; found(d.L); } }; };
    const w = worker = new Worker('mp/work.js?v=1'); listen(w); w.postMessage({ start: clamp(people().length, 1, 4) });
  }
  async function look(t) { // as often as this device manages, at most 20 times a second
    if (st !== 'on' || busy || t - sent < Math.max(50, ms * 1.6) || !video || video.readyState < 2) return; sent = t; busy = 1; const n = clamp(people().length, 1, 4); if (n !== many) { many = n; worker.postMessage({ many: n }); }
    try { size = [video.videoWidth || 640, video.videoHeight || 480]; const pic = await createImageBitmap(video); if (!worker) return pic.close(); worker.postMessage({ pic, t }, [pic]); } catch { busy = 0; }
  }
  // The little window on the big screen: who is seen, as stick figures in their team's colour, the right way round like a mirror
  const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
  function draw(c, x, y, w, h, kit) {
    const { rr, label, INK, SUN } = kit; rr(c, x - 6, y - 6, w + 12, h + 46, 16, INK); rr(c, x, y, w, h, 11, '#33443c'); label(c, 'Big screen camera', x + w / 2, y + h + 20, 25, SUN); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    const asp = size[0] / size[1], sc = Math.min(w / asp, h) , ox = x + (w - sc * asp) / 2, X = q => ox + (1 - q[0]) * sc * asp, Y = q => y + (h - sc) / 2 + q[1] * sc; c.lineCap = 'round';
    for (const l of L) { const f = folk.find(f => f.l === l), col = f ? color(f.pid) : '#ffffff90'; for (const [u, k] of [[INK, 15], [col, 8]]) { c.strokeStyle = u; c.lineWidth = k; c.beginPath(); for (const [a, b] of BONES) if (ok(l[a]) && ok(l[b])) { c.moveTo(X(l[a]), Y(l[a])); c.lineTo(X(l[b]), Y(l[b])); } c.stroke(); } const r = Math.max(11, Math.hypot(X(l[11]) - X(l[12]), Y(l[11]) - Y(l[12])) * .34); c.fillStyle = INK; c.beginPath(); c.arc(X(l[0]), Y(l[0]), r + 4, 0, 7); c.fill(); c.fillStyle = f ? col : '#d8d4c8'; c.beginPath(); c.arc(X(l[0]), Y(l[0]), r, 0, 7); c.fill(); if (f) { const p = people().find(p => p.pid === f.pid); if (p) label(c, p.nm, clamp(X(l[0]), x + 50, x + w - 50), Math.max(y + 18, Y(l[0]) - r - 18), 24, '#fff'); } }
    c.restore(); const t = hint(); if (t) { const P = t.split('\n'); P.forEach((s, i) => label(c, s, x + w / 2, y + h / 2 + (i - (P.length - 1) / 2) * 32, 27, '#fff')); }
  }
  const hint = () => st === 'wait' ? 'Getting the camera ready' : st === 'bad' ? why : st !== 'on' ? '' : asked ? (people().find(p => p.pid === asked)?.nm || 'You') + ':\nraise both hands' : !L.length && performance.now() / 1e3 - seenAt > 2 ? 'Stand back a little,\nso it can see you' : !folk.length && people().length > 1 ? 'Press Camera\non your phone' : '';
  return { on, off: () => off(), look, draw, can, hint, ask: pid => { folk = folk.filter(f => f.pid !== pid); asked = pid; }, drop: pid => { folk = folk.filter(f => f.pid !== pid); if (asked === pid) asked = null; }, linked: pid => folk.some(f => f.pid === pid) ? 1 : asked === pid ? 2 : 0, get st() { return st; }, get why() { return why; }, _t: { measure, read, fresh, found, get folk() { return folk; }, get ms() { return ms; }, get full() { return full; }, size: v => { size = v; } } };
};
if (typeof module === 'object') module.exports = Body;
