// Finds people in the camera picture, away from the game so that nothing stutters. The picture comes in, a few points of each body go back, and the picture is thrown away. Nothing is sent anywhere.
// vision.js, vision_wasm_internal and pose.task: MediaPipe by Google, Apache License 2.0 (LICENSE.txt)
{ // a room of its own: vision.js has many short names
self.exports = {}; self.module = { exports: self.exports }; let pose = null, full = 1, many = 1, slow = [], V = null;
// The careful model first. On a device that is too slow for it: the quick one
const at = f => new URL(f, location.href).href, make = () => V.PoseLandmarker.createFromOptions({ wasmLoaderPath: at('vision_wasm_internal.js'), wasmBinaryPath: at('vision_wasm_internal.wasm') }, { baseOptions: { modelAssetPath: at(full ? 'pose-full.task' : 'pose.task'), delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: many, minPoseDetectionConfidence: .55, minPosePresenceConfidence: .55, minTrackingConfidence: .55 });
// The colour of a shirt as 24 numbers that add up to one: ten hues, dark and light, and four greys. Each point of the chest counts for the two nearest, so a little more or less light changes little.
// Arms and phones in front of the chest don't count, and neither does whoever stands before this person. px: a small copy of the picture, W by H
const shirts = self.shirts = (L, px, W, H) => { const B = L.map(l => { if (l.length < 25 || l[11][2] < .5 || l[12][2] < .5) return null; const P = i => [l[i][0] * W, l[i][1] * H], a = P(12), b = P(11), w = Math.hypot(a[0] - b[0], a[1] - b[1]), hips = l[23][2] > .5 && l[24][2] > .5, c = hips ? P(24) : [a[0], a[1] + w * 1.2], d = hips ? P(23) : [b[0], b[1] + w * 1.2], long = Math.hypot((c[0] + d[0] - a[0] - b[0]) / 2, (c[1] + d[1] - a[1] - b[1]) / 2); return { a, b, c, d, w: Math.max(w, long * .55), arms: [[13, 15], [14, 16]].filter(([i, j]) => l[i][2] > .4 && l[j][2] > .4).map(([i, j]) => { const p = P(i), q = P(j); return [p, [q[0] + (q[0] - p[0]) * .35, q[1] + (q[1] - p[1]) * .35]]; }) }; });
  return B.map((o, n) => { if (!o || o.w < 3.5) return null; const h = new Float32Array(24); let all = 0, got = 0;
    for (let v = .2; v < .81; v += .075) for (let u = .2; u < .81; u += .075) { all++; const x = (o.a[0] * (1 - u) + o.b[0] * u) * (1 - v) + (o.c[0] * (1 - u) + o.d[0] * u) * v, y = (o.a[1] * (1 - u) + o.b[1] * u) * (1 - v) + (o.c[1] * (1 - u) + o.d[1] * u) * v; if (x < 0 || y < 0 || x >= W || y >= H) continue;
      if (o.arms.some(([p, q]) => { const dx = q[0] - p[0], dy = q[1] - p[1], k = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - p[0] - dx * k, y - p[1] - dy * k) < o.w * .2; })) continue;
      if (B.some((q, m) => q && m !== n && q.w > o.w * .97 && Math.abs(x - (q.a[0] + q.b[0] + q.c[0] + q.d[0]) / 4) < q.w * .75 && y > Math.min(q.a[1], q.b[1]) - q.w * .5)) continue;
      const i = ((y | 0) * W + (x | 0)) * 4, r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255, V = Math.max(r, g, b), C = V - Math.min(r, g, b), step = (q, a, b) => { const k = Math.max(0, Math.min(1, (q - a) / (b - a))); return k * k * (3 - 2 * k); }, wc = step(V ? C / V : 0, .2, .42) * step(V, .12, .26); got++;
      if (wc > 0) { const H6 = ((V === r ? (g - b) / C : V === g ? 2 + (b - r) / C : 4 + (r - g) / C) + 6) % 6 / 6 * 10, k = H6 | 0, f = H6 - k, li = step(V, .3, .75); for (const [q, s] of [[k % 10, 1 - f], [(k + 1) % 10, f]]) { h[q] += wc * s * (1 - li); h[10 + q] += wc * s * li; } }
      const G = Math.max(0, Math.min(3, (V - .1) / .28)), k = Math.min(2, G | 0); h[20 + k] += (1 - wc) * (1 - (G - k)); h[21 + k] += (1 - wc) * (G - k); }
    return got < all * .3 ? null : Array.from(h, q => +(q / got).toFixed(4)); }); };
let small = null; const colours = (pic, L) => { if (!L.length) return []; try { small ||= new OffscreenCanvas(160, 120).getContext('2d', { willReadFrequently: true }); small.drawImage(pic, 0, 0, 160, 120); return shirts(L, small.getImageData(0, 0, 160, 120).data, 160, 120); } catch { return []; } };
onmessage = async e => {
  const d = e.data;
  if (d.start) {
    try { importScripts('vision.js'); V = self.module.exports.PoseLandmarker ? self.module.exports : self.exports; many = d.start; full = d.quick ? 0 : 1; pose = await make(); postMessage({ ready: 1 }); } catch (x) { postMessage({ bad: String(x && x.message || x) }); }
  } else if (d.many) { many = d.many; try { await pose?.setOptions({ numPoses: many }); } catch {} }
  else if (d.pic) { if (!pose) { d.pic.close?.(); return postMessage({ L: null }); } let L = [], C = []; const t0 = performance.now(); try { const r = pose.detectForVideo(d.pic, d.t); L = r.landmarks.map(l => l.map(q => [q.x, q.y, q.visibility ?? 1])); r.close?.(); C = colours(d.pic, L); } catch (x) { postMessage({ slip: String(x && x.message || x) }); } d.pic.close?.(); const ms = performance.now() - t0; postMessage({ L, C, ms, full });
    if (full) { slow.push(ms); if (slow.length > 14) { slow.shift(); if ([...slow].sort((a, b) => a - b)[7] > (d.max || 110)) { full = 0; postMessage({ slow: 1 }); } } } }
};
}
