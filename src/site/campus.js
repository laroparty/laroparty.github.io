// Campus Wars: the four campuses and the neutral Barkada, their colours and marks, and characters in campus shirts. The street corners are in corners.js.
// They carry the names of their areas. No seal, logo, mascot or statue of a real school belongs in here. The rules for drawing are in DESIGN.md.
(globalThis.MV ||= {}).campus = 2;
const Campus = ({ TAU, CAST, L }) => {
  const { C, ink, flat, line, box: B, boxI: BI, poly, dot, at, word, place, star, seed, bush } = L;
  // key: name, place, main colour, darker shade, light shade, colour for words on it
  const LIST = {
    espana: { n: 'España', c: '#ffc917', d: '#d99800', l: '#fff0a8', t: '#1d1a16', i: 0 },
    diliman: { n: 'Diliman', c: '#9c1f3a', d: '#6d1228', l: '#e9a0ae', t: '#fff6e0', i: 1 },
    katipunan: { n: 'Katipunan', c: '#1f6fe0', d: '#154aa3', l: '#a9cbff', t: '#fff6e0', i: 2 },
    taft: { n: 'Taft', c: '#1c9a55', d: '#11693a', l: '#a5e3bd', t: '#fff6e0', i: 3 },
    barkada: { n: 'Barkada', c: '#8b5a9e', d: '#633a75', l: '#dcc3e6', t: '#fff6e0', i: 4 }
  }, KEYS = Object.keys(LIST);
  const glow = (c, x, y, r, f, k = '66') => { const g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, f + k); g.addColorStop(1, f + '00'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  // A mark for each campus, next to its colour, so nobody has to tell colours apart: arch, lantern, church roof, train, jeep
  const mark = (c, k, x, y, r, f = '#fff') => at(c, x, y, r / 20, () => { c.fillStyle = c.strokeStyle = f; c.lineJoin = c.lineCap = 'round'; const i = LIST[k]?.i ?? 4;
    if (i === 0) { c.beginPath(); poly(c, [-16, 16], [-16, -10], [16, -10], [16, 16], [7, 16], [7, 4], [-7, 4], [-7, 16]); c.fill(); c.beginPath(); c.arc(0, 4, 7, Math.PI, 0); c.globalCompositeOperation = 'destination-out'; c.fill(); c.globalCompositeOperation = 'source-over'; B(c, -18, -17, 36, 6, 1.5, f); }
    else if (i === 1) { c.beginPath(); for (let q = 0; q < 10; q++) { const e = -Math.PI / 2 + q * Math.PI / 5, u = q % 2 ? 8 : 17; c.lineTo(Math.cos(e) * u, Math.sin(e) * u - 2); } c.closePath(); c.fill(); c.lineWidth = 3; c.beginPath(); c.moveTo(-9, 12); c.lineTo(-11, 19); c.moveTo(9, 12); c.lineTo(11, 19); c.stroke(); }
    else if (i === 2) { c.beginPath(); poly(c, [0, -12], [18, 16], [-18, 16]); c.fill(); B(c, -1.8, -21, 3.6, 12, 1, f); B(c, -5, -18, 10, 3.4, 1, f); }
    else if (i === 3) { B(c, -13, -17, 26, 29, 7, f); c.globalCompositeOperation = 'destination-out'; B(c, -9, -12, 18, 11, 2, f); dot(c, -7, 6, 2.6, f); dot(c, 7, 6, 2.6, f); c.globalCompositeOperation = 'source-over'; c.lineWidth = 3; c.beginPath(); c.moveTo(-8, 13); c.lineTo(-13, 19); c.moveTo(8, 13); c.lineTo(13, 19); c.stroke(); }
    else { for (const [a, b, s] of [[-10, -3, 7], [10, -3, 7], [0, -9, 8]]) { c.beginPath(); c.arc(a, b, s, 0, TAU); c.fill(); } B(c, -18, 5, 36, 11, 5, f); } });
  // The round badge: colour and mark
  const badge = (c, k, x, y, r) => { const q = LIST[k] || LIST.barkada; dot(c, x, y, r, C.ink); dot(c, x, y, r * .86, q.c); c.save(); c.beginPath(); c.arc(x, y, r * .86, 0, TAU); c.clip(); dot(c, x - r * .5, y + r * .6, r * .9, q.d + '66'); c.restore(); const key = k + Math.round(r); let m = badge[key]; if (!m) { m = badge[key] = document.createElement('canvas'); m.width = m.height = Math.ceil(r * 5); const g = m.getContext('2d'); g.scale(2.5, 2.5); mark(g, k, r, r, r * .56, q.t); } c.drawImage(m, x - r, y - r, r * 2, r * 2); };
  // A parol with its two tails
  const parol = (c, x, y, r, f, t = C.cream, lit = 1) => { if (lit) glow(c, x, y, r * 3, f, '55'); for (const s of [-1, 1]) { line(c, C.ink, r * .2, () => { c.moveTo(x + s * r * .5, y + r * .7); c.lineTo(x + s * r * .8, y + r * 1.5); }); line(c, t, r * .1, () => { c.moveTo(x + s * r * .5, y + r * .7); c.lineTo(x + s * r * .8, y + r * 1.5); }); } star(c, x, y, r, f, 0, Math.max(3, r * .18)); star(c, x, y, r * .5, t, 0, 1.5); };

  /* o.face draws another head (the winner picture), o.sk: another colour for the hands.
     A character on two feet in a campus shirt. x, y: between the feet. s: size, 1 is about 190 high. o.who, o.k: campus, o.f: 1 looks right, -1 left, o.p: pose */
  const on = Array(8).fill('barkada'); // on: which campus sits on which place now, like CAST.on. Places without a person get a rival
  const POSE = { // hands and feet, seen from the side of somebody who looks right: [back hand, front hand, back foot, front foot, lean]
    stand: [[-34, -44], [34, -44], [-16, 0], [16, 0], 0], guard: [[10, -74], [40, -84], [-28, 0], [24, 0], .05], punch: [[-6, -70], [84, -80], [-34, 0], [30, 0], .16], cheer: [[-40, -128], [42, -130], [-18, 0], [18, 0], 0], yay: [[-74, -116], [74, -120], [-18, 0], [18, 0], 0]
  };
  const shirt = (c, k, p) => { const Q = LIST[k] || LIST.barkada; ink(c, Q.c, p, 6); return Q; };
  function person(c, x, y, s, ci, o = {}) { const P = Array.isArray(o.p) ? o.p : POSE[o.p] || POSE.stand, f = o.f || 1, Q = LIST[o.k || on[ci]] || LIST.barkada, who = o.who || CAST.on[ci], k = o.k || on[ci], sk = o.sk || CAST.skin(who); if (!o.noShade) dot(c, x - 6 * s, y + 3 * s, 54 * s, '#1d1a1638', 9 * s); c.save(); c.translate(x, y); c.scale(s * f, s); c.rotate(P[4] || 0);
    const limb = (a, b, m, w, fl, sl) => { const mx = (a[0] + b[0]) / 2 + m[0], my = (a[1] + b[1]) / 2 + m[1]; line(c, C.ink, w + 9, () => { c.moveTo(...a); c.quadraticCurveTo(mx, my, ...b); }); line(c, fl, w, () => { c.moveTo(...a); c.quadraticCurveTo(mx, my, ...b); }); if (sl) { const q = .42, u = [(1 - q) * a[0] + q * mx, (1 - q) * a[1] + q * my]; line(c, C.ink, w + 11, () => { c.moveTo(...a); c.lineTo(...u); }); line(c, sl, w + 2, () => { c.moveTo(...a); c.lineTo(...u); }); } }, hand = (p, r = 11) => { dot(c, p[0], p[1], r + 4, C.ink); dot(c, p[0], p[1], r, sk); dot(c, p[0] - 3, p[1] + 3, r * .5, '#1d1a1618'); }, shoe = p => ink(c, C.cream, () => { c.moveTo(p[0] - 11, p[1]); c.lineTo(p[0] - 11, p[1] - 11); c.quadraticCurveTo(p[0] + 6, p[1] - 16, p[0] + 18, p[1] - 3); c.lineTo(p[0] + 18, p[1]); c.closePath(); }, 4.5);
    limb([-16, -72], P[0], [-12, 8], 13, sk, Q.d); hand(P[0]); limb([-9, -34], P[2], [-3, 0], 15, '#3a4468'); shoe(P[2]); limb([9, -34], P[3], [5, 0], 15, '#4a5688'); shoe(P[3]);
    shirt(c, k, () => { c.moveTo(-25, -28); c.quadraticCurveTo(-30, -60, -22, -84); c.quadraticCurveTo(0, -94, 22, -84); c.quadraticCurveTo(30, -60, 25, -28); c.quadraticCurveTo(0, -20, -25, -28); c.closePath(); }); flat(c, Q.d, () => { c.moveTo(-23, -28); c.quadraticCurveTo(-28, -60, -20, -83); c.lineTo(-10, -86); c.quadraticCurveTo(-18, -56, -12, -25); c.closePath(); }); c.save(); if (f < 0) c.scale(-1, 1); const m = person[k] ||= (() => { const v = document.createElement('canvas'); v.width = v.height = 120; const g = v.getContext('2d'); mark(g, k, 60, 60, 52, Q.t); return v; })(); c.drawImage(m, -14 + 3 * f, -55, 28, 28); c.restore();
    c.restore(); if (o.face) o.face(c, x + Math.sin(P[4] || 0) * 108 * s * f, y - 126 * s + (P[5] || 0) * s, 46 * s); else CAST.buddy(c, x + Math.sin(P[4] || 0) * 108 * s * f + 3 * f * s, y - 122 * s + (P[5] || 0) * s, 44 * s, ci, { who, crown: o.crown, lx: f * (o.lx ?? .8), ly: o.ly || 0, happy: o.happy, blink: o.blink, ko: o.ko });
    c.save(); c.translate(x, y); c.scale(s * f, s); c.rotate(P[4] || 0); limb([17, -72], P[1], [-4, 12], 13, sk, Q.c); hand(P[1], 12); c.restore(); }
  return { LIST, KEYS, on, badge, mark, person, parol, POSE, glow, has: k => Object.hasOwn(LIST, k) };
};
if (typeof module === 'object') module.exports = Campus;
