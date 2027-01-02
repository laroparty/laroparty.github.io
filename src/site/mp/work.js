// Finds people in the camera picture, away from the game so that nothing stutters. The picture comes in, a few points of each body go back, and the picture is thrown away. Nothing is sent anywhere.
// vision.js, vision_wasm_internal and pose.task: MediaPipe by Google, Apache License 2.0 (LICENSE.txt)
{ // a room of its own: vision.js has many short names
self.exports = {}; self.module = { exports: self.exports }; let pose = null, full = 1, many = 1, slow = [], V = null;
// The careful model first. On a device that is too slow for it: the quick one
const at = f => new URL(f, location.href).href, make = () => V.PoseLandmarker.createFromOptions({ wasmLoaderPath: at('vision_wasm_internal.js'), wasmBinaryPath: at('vision_wasm_internal.wasm') }, { baseOptions: { modelAssetPath: at(full ? 'pose-full.task' : 'pose.task'), delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: many, minPoseDetectionConfidence: .55, minPosePresenceConfidence: .55, minTrackingConfidence: .55 });
onmessage = async e => {
  const d = e.data;
  if (d.start) {
    try { importScripts('vision.js'); V = self.module.exports.PoseLandmarker ? self.module.exports : self.exports; many = d.start; full = d.quick ? 0 : 1; pose = await make(); postMessage({ ready: 1 }); } catch (x) { postMessage({ bad: String(x && x.message || x) }); }
  } else if (d.many) { many = d.many; try { await pose?.setOptions({ numPoses: many }); } catch {} }
  else if (d.pic) { if (!pose) { d.pic.close?.(); return postMessage({ L: null }); } let L = []; const t0 = performance.now(); try { const r = pose.detectForVideo(d.pic, d.t); L = r.landmarks.map(l => l.map(q => [q.x, q.y, q.visibility ?? 1])); r.close?.(); } catch (x) { postMessage({ slip: String(x && x.message || x) }); } d.pic.close?.(); const ms = performance.now() - t0; postMessage({ L, ms, full });
    if (full) { slow.push(ms); if (slow.length > 14) { slow.shift(); if ([...slow].sort((a, b) => a - b)[7] > (d.max || 110)) { full = 0; postMessage({ slow: 1 }); } } } }
};
}
