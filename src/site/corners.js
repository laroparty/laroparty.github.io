// The four campuses as street corners, 1600 x 900: the stages of Suntukan sa Kanto. Each is drawn once into a still picture. venue.js comes first: it has the buildings.
// No seal, logo, mascot or statue of a real school belongs in here. The rules for drawing are in DESIGN.md.
(globalThis.MV ||= {}).corners = 2;
const Corners = ({ TAU, CAM, L }) => {
  const { C, ink, flat, line, box: B, boxI: BI, poly, dot, at, word, place, star, seed, bush } = L, { LIST, parol, glow } = CAM;
  const grad = (c, x0, y0, x1, y1, S) => { const g = c.createLinearGradient(x0, y0, x1, y1); for (const [a, f] of S) g.addColorStop(a, f); return g; };
  const fillSky = (c, S, h = 680) => { c.fillStyle = grad(c, 0, 0, 0, h, S); c.fillRect(0, 0, 1600, 900); };
  const cloud = (c, x, y, s, f) => at(c, x, y, s, () => flat(c, f, () => { for (const [a, b, r] of [[-60, 0, 26], [-26, -16, 36], [18, -22, 42], [60, -4, 30]]) { c.moveTo(a + r, b); c.arc(a, b, r, 0, TAU); } c.rect(-62, -6, 124, 32); }));
  const bulbs = (c, x0, y0, x1, y1, sag, n, cols = [C.red, C.gold, C.leaf, '#5ab4ff', '#ff86c6']) => { line(c, C.ink, 3, () => { c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1); }); for (let i = 1; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * ((y0 + y1) / 2 + sag * 2) + t * t * y1, f = cols[i % cols.length]; glow(c, x, y + 7, 22, f, '77'); dot(c, x, y + 7, 7, C.ink); dot(c, x, y + 7, 5, f); } };
  // The crowd: heads and shirts in campus colours. Plain round people, so the cast stands out
  const folk = (c, x0, x1, y, k, n, s = 7, o = {}) => { const R = seed(s), P = LIST[k], H = ['#2a2020', '#3b241d', '#1d1a16', '#5a3826'], S = ['#f4c79f', '#dca06f', '#c98a5c', '#8a5a3c', '#fbdcc6'];
    for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + (r ? .5 : 0) + R() * .25) / n, h = y - 46 + r * 26 - R() * 12, sk = S[R() * 5 | 0], up = R() < .42, w = R(); if (up) for (const q of R() < .5 ? [-1, 1] : [1]) { line(c, C.ink, 14, () => { c.moveTo(x + q * 17, h + 30); c.lineTo(x + q * 25, h - 20); }); line(c, sk, 8, () => { c.moveTo(x + q * 17, h + 30); c.lineTo(x + q * 25, h - 20); }); }
      ink(c, w < .78 ? P.c : w < .9 ? C.cream : P.d, () => { c.moveTo(x - 23, h + 62); c.lineTo(x - 22, h + 30); c.quadraticCurveTo(x, h + 12, x + 22, h + 30); c.lineTo(x + 23, h + 62); c.closePath(); }, 5); dot(c, x, h, 19, C.ink); dot(c, x, h, 16, sk); const hr = H[R() * 4 | 0], q = R();
      c.save(); c.beginPath(); c.arc(x, h, 16.5, 0, TAU); c.clip(); flat(c, hr, () => { c.moveTo(x - 20, h - 2); c.quadraticCurveTo(x - 4, h - 12, x + 20, h - 4); c.lineTo(x + 20, h - 24); c.lineTo(x - 20, h - 24); c.closePath(); }); c.restore(); if (q < .3) { dot(c, x + 4, h - 20, 8, C.ink); dot(c, x + 4, h - 20, 5.5, hr); }
      for (const e of [-6, 6]) dot(c, x + e, h + 3, 2.3, C.ink, 3); if (up) flat(c, '#5a1f26', () => { c.arc(x, h + 8, 4.6, 0, Math.PI); c.closePath(); }); else line(c, C.ink, 2, () => c.arc(x, h + 6, 3.6, .3, Math.PI - .3));
      if (o.flag !== 0 && R() < .14) { const fx = x + 30; line(c, C.ink, 5, () => { c.moveTo(fx, h + 26); c.lineTo(fx, h - 54); }); ink(c, P.c, () => poly(c, [fx, h - 54], [fx + 46, h - 42], [fx, h - 28]), 4); } } };
  // The fighting floor, from y = 640 down: a kerb at the back, then the street
  const street = (c, a, b, kerb = [C.cream, C.red]) => { c.fillStyle = grad(c, 0, 660, 0, 900, [[0, a], [1, b]]); c.fillRect(0, 660, 1600, 240); B(c, 0, 646, 1600, 6, 0, C.ink); for (let i = 0; i < 27; i++) B(c, i * 60, 651, 60, 15, 0, kerb[i % 2]); B(c, 0, 665, 1600, 5, 0, C.ink); const R = seed(41); for (let i = 0; i < 60; i++) dot(c, R() * 1600, 690 + R() * 200, 2 + R() * 4, '#1d1a1622', 1.5 + R() * 2); };
  const { wall } = L.put;

  const scene = {
    /* España: the rain has just stopped, the street is under water, and it is nearly Christmas */
    espana(c, o = {}) {
      fillSky(c, [[0, '#1b1a4d'], [.4, '#5b2c80'], [.72, '#d2557a'], [1, '#ffb65c']]); for (const [x, y, s] of [[180, 120, 1.5], [620, 70, 1.1], [1120, 130, 1.7], [1480, 60, 1]]) cloud(c, x, y, s, '#3a2a6d'); glow(c, 800, 620, 620, '#ffb65c', '55');
      place(c, 'main', 800, 652, 1.06, { night: 1 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) bulbs(c, 800, 250, 800 + s * (150 + i * 90), 462, 10, 9);
      parol(c, 800, 214, 38, C.gold, C.red);
      place(c, 'house', 92, 652, 1.35, { a: '#f0875a', d: '#c9623c', t: 'LUGAW', n: 4, w: 128, night: 1, g: C.red }); place(c, 'house', 262, 652, 1.3, { a: '#5fb7a5', d: '#3f8f80', t: 'XEROX', n: 3, w: 124, night: 1, s: 5, g: C.blue });
      place(c, 'arch', 1235, 652, 1.5, { night: 1 }); parol(c, 1235, 498, 28, C.red, C.gold); place(c, 'house', 1512, 652, 1.35, { a: '#c584d6', d: '#9458a6', t: 'SILOGAN', n: 4, w: 130, night: 1, s: 7, g: C.ube });
      for (const x of [396, 1045]) place(c, 'lamp', x, 652, 1.3, { on: 1 }); bulbs(c, -10, 250, 400, 300, 34, 13); bulbs(c, 1040, 300, 1610, 230, 38, 17);
      // three strings of electric wires, as everywhere in the city
      for (let i = 0; i < 3; i++) line(c, '#1d1a16aa', 3, () => { c.moveTo(-10, 196 + i * 13); c.quadraticCurveTo(700, 300 + i * 16, 1610, 168 + i * 13); });
      at(c, 560, 668, 1.15, () => L.put.jeep(c, { a: C.red, b: C.gold, t: 'QUIAPO' })); folk(c, 20, 380, 668, 'espana', 7, 12); folk(c, 1050, 1580, 668, 'espana', 10, 29);
      // the flood
      c.fillStyle = grad(c, 0, 640, 0, 900, [[0, '#8a6a9c'], [.3, '#6b5a94'], [1, '#33305f']]); c.beginPath(); c.moveTo(0, 658); for (let x = 0; x <= 1600; x += 40) c.quadraticCurveTo(x + 10, 652, x + 20, 658), c.quadraticCurveTo(x + 30, 664, x + 40, 658); c.lineTo(1600, 900); c.lineTo(0, 900); c.fill(); line(c, C.ink, 5, () => { c.moveTo(0, 658); for (let x = 0; x <= 1600; x += 40) c.quadraticCurveTo(x + 10, 652, x + 20, 658), c.quadraticCurveTo(x + 30, 664, x + 40, 658); });
      const R = seed(77); for (let i = 0; i < 46; i++) { const y = 680 + R() * 205, w = 26 + R() * 90 * (y - 600) / 200, f = ['#ffd76a', '#ff9f8a', '#c9b3ff', '#ffe9c0'][R() * 4 | 0]; B(c, R() * 1600 - w / 2, y, w, 4 + (y - 660) * .018, 3, f + '70'); }
      // what floats by: a slipper, a stool, a paper boat, a duck
      at(c, 130, 850, 1.3, () => { dot(c, 0, 12, 58, '#1d1a1630', 9); ink(c, C.blue, () => c.ellipse(0, 0, 46, 15, -.06, 0, TAU), 5); line(c, C.cream, 7, () => { c.moveTo(-8, -6); c.quadraticCurveTo(14, -24, 24, 0); }); }); at(c, 1460, 842, 1.25, () => { dot(c, 0, 14, 56, '#1d1a1630', 9); BI(c, -38, -52, 76, 14, 5, C.red, 5); for (const x of [-28, 22]) BI(c, x, -38, 9, 46, 2, C.redD, 4); });
      at(c, 300, 742, .95, () => { dot(c, 0, 10, 52, '#1d1a1630', 8); ink(c, C.paper, () => poly(c, [-48, -14], [48, -14], [28, 10], [-28, 10]), 5); ink(c, C.cream, () => poly(c, [0, -52], [24, -14], [-24, -14]), 5); });
      // the two sides stand on a walkway of planks and sandbags over the water
      deck(c, 250, 1350, 788);
    },
    /* Diliman: late morning under the acacias, lanterns already up */
    diliman(c, o = {}) {
      fillSky(c, [[0, '#4fb0ea'], [.6, '#bfe8fb'], [1, '#fff1d0']]); dot(c, 1330, 130, 64, '#fff3b0'); glow(c, 1330, 130, 260, '#fff3b0', '88'); for (const [x, y, s] of [[300, 210, 1.1], [980, 150, 1.4], [1500, 250, 1]]) cloud(c, x, y, s, '#ffffffd0');
      // far hills and a line of trees, then the field that lies lower than the road round it
      flat(c, '#8fcf9a', () => { c.moveTo(0, 470); c.quadraticCurveTo(380, 390, 820, 450); c.quadraticCurveTo(1230, 400, 1600, 460); c.lineTo(1600, 700); c.lineTo(0, 700); }); for (let i = 0; i < 17; i++) at(c, 20 + i * 98, 520 + Math.sin(i * 2.1) * 8, .62, () => L.put.tree(c, { dark: i % 2 })); 
      ink(c, '#6cc57a', () => { c.moveTo(-10, 512); c.quadraticCurveTo(800, 480, 1610, 512); c.lineTo(1610, 700); c.lineTo(-10, 700); }, 6); for (let i = 0; i < 9; i++) flat(c, i % 2 ? '#58b368' : '#7bd08a', () => { c.moveTo(-10, 516 + i * 15); c.quadraticCurveTo(800, 486 + i * 24, 1610, 516 + i * 15); c.lineTo(1610, 531 + i * 15); c.quadraticCurveTo(800, 510 + i * 24, -10, 531 + i * 15); });
      // the white hall of learning across the field
      at(c, 380, 560, 1, () => L.put.hallD(c));
      // the bell tower: a slim concrete shaft, open between its ribs, with the bells up high
      at(c, 1090, 606, 1, () => L.put.tower(c));
      // the road round the field and its jeep with the yellow roof
      street(c, '#7a7788', '#5d5a6c', [C.cream, '#c9b98f']); at(c, 1390, 664, 1.24, () => L.put.ikot(c)); at(c, 200, 664, 1.35, () => L.put.cart(c, { t: 'Isaw', a: LIST.diliman.c, b: '#fff0cd' })); folk(c, 300, 790, 668, 'diliman', 9, 5); folk(c, 830, 1190, 668, 'diliman', 7, 33);
      // the big acacias close by: trunks at the sides, leaves over the top, lanterns in the branches
      for (const [x, s] of [[36, 1], [1580, -1]]) at(c, x, 700, s, () => { ink(c, '#7c4726', () => { c.moveTo(-46, 0); c.quadraticCurveTo(-18, -190, -50, -470); c.lineTo(-50, -720); c.lineTo(20, -720); c.quadraticCurveTo(60, -560, 190, -600); c.lineTo(196, -574); c.quadraticCurveTo(70, -520, 36, -430); c.quadraticCurveTo(16, -190, 48, 0); c.closePath(); }, 7); flat(c, '#5c3219', () => { c.moveTo(-46, 0); c.quadraticCurveTo(-18, -190, -50, -470); c.lineTo(-26, -470); c.quadraticCurveTo(2, -190, -16, 0); }); });
      const leaves = [[-20, 30, 110], [110, 6, 104], [240, 18, 92], [356, -6, 82], [470, 4, 66], [574, -14, 56], [1030, -16, 56], [1130, 0, 68], [1242, -2, 84], [1364, 14, 94], [1490, 8, 108], [1620, 36, 110]], lp = () => { for (const [x, y, r] of leaves) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } }; ink(c, '#3fae62', lp, 8); c.save(); c.beginPath(); lp(); c.clip(); for (const [x, y, r] of leaves) { dot(c, x - r * .25, y + r * .42, r * .8, '#2b8a4c'); } for (const [x, y, r] of leaves) { dot(c, x + r * .3, y + r * .5, r * .2, '#63c981', r * .13); } c.restore();
      [[150, 168, C.red], [318, 142, C.gold], [486, 118, '#5ab4ff'], [1196, 132, '#ff86c6'], [1322, 158, C.gold], [1452, 172, C.leaf]].forEach(([x, y, f]) => { line(c, C.ink, 3, () => { c.moveTo(x, y - 84); c.lineTo(x, y - 20); }); parol(c, x, y, 30, f, C.cream, 0); });
    },
    /* Katipunan: a blue evening below the hill, with the bonfire lit */
    katipunan(c, o = {}) {
      fillSky(c, [[0, '#0f1d5c'], [.45, '#2f57b8'], [.78, '#8fb4f2'], [1, '#ffd9a0']]); const R = seed(19); for (let i = 0; i < 70; i++) dot(c, R() * 1600, R() * 300, 1 + R() * 2, '#ffffffb0'); dot(c, 250, 130, 46, '#fff6d8'); dot(c, 232, 118, 40, '#1f3a8e');
      for (const [x, y, s] of [[520, 260, 1.3], [1380, 210, 1.1]]) cloud(c, x, y, s, '#ffffff40'); flat(c, '#3f6fb0', () => { c.moveTo(0, 520); c.quadraticCurveTo(200, 430, 420, 480); c.quadraticCurveTo(700, 400, 980, 470); c.quadraticCurveTo(1300, 400, 1600, 480); c.lineTo(1600, 700); c.lineTo(0, 700); });
      // the hill, and on it the church with its great folded roof
      ink(c, '#4fa668', () => { c.moveTo(-10, 700); c.lineTo(-10, 600); c.quadraticCurveTo(260, 590, 480, 470); c.quadraticCurveTo(620, 400, 800, 400); c.quadraticCurveTo(980, 400, 1120, 470); c.quadraticCurveTo(1340, 590, 1610, 600); c.lineTo(1610, 700); }, 7); flat(c, '#3c8a55', () => { c.moveTo(-10, 700); c.lineTo(-10, 606); c.quadraticCurveTo(260, 596, 480, 476); c.quadraticCurveTo(560, 436, 640, 418); c.quadraticCurveTo(480, 560, 420, 700); });
      at(c, 800, 424, 1, () => { glow(c, 0, -60, 300, '#ffe9a0', '66'); L.put.church(c); });
      // steps up the hill, trees on both sides
      flat(c, '#e8d9b0', () => poly(c, [778, 432], [822, 432], [900, 660], [700, 660])); for (let i = 0; i < 11; i++) { const t = i / 11, y = 432 + t * t * 220; line(c, '#b9a271', 2 + t * 3, () => { c.moveTo(778 - t * t * 75, y); c.lineTo(822 + t * t * 75, y); }); } for (const [x, y, s, d] of [[560, 486, .5, 1], [620, 452, .42, 0], [985, 452, .42, 1], [1045, 488, .52, 0], [480, 528, .62, 0], [1130, 532, .66, 1]]) at(c, x, y, s, () => L.put.tree(c, { dark: d }));
      // the old gym with its round roof
      at(c, 250, 656, 1, () => L.put.gym(c));
      // stands in blue and white, and the bonfire
      at(c, 1290, 656, 1.35, () => L.put.stand(c, { w: 400, a: LIST.katipunan.c, s: 9 })); street(c, '#6f7aa0', '#474e74', [C.cream, LIST.katipunan.c]); glow(c, 1085, 560, 380, '#ff9b3d', '99'); folk(c, 20, 640, 668, 'katipunan', 11, 8); folk(c, 1210, 1590, 668, 'katipunan', 7, 21); at(c, 1085, 664, 1.25, () => L.put.fire(c));
      bulbs(c, -10, 330, 470, 400, 30, 12, [C.cream, '#a9cbff']); bulbs(c, 1130, 400, 1610, 320, 30, 12, [C.cream, '#a9cbff']);
    },
    /* Taft: noon in the city. The train runs overhead */
    taft(c, o = {}) {
      fillSky(c, [[0, '#63c0f0'], [.7, '#d2f0fb'], [1, '#fff6dc']]); for (const [x, y, s] of [[210, 110, 1.2], [760, 90, 1.5], [1290, 130, 1.1]]) cloud(c, x, y, s, '#ffffffd8');
      const tower = (x, w, h, a, d, q) => { wall(c, x, 660 - h, w, h, a, d); const n = Math.floor((w - 28) / 26); for (let y = 0; y < Math.floor((h - 50) / 34); y++) for (let i = 0; i < n; i++) B(c, x + 20 + i * 26, 660 - h + 18 + y * 34, 17, 21, 2, (i * 3 + y * q) % 7 < 2 ? '#fff3c8' : '#7fb9d4'); BI(c, x - 6, 654 - h, w + 12, 12, 3, d, 5); };
      tower(20, 150, 560, '#e7b591', '#c68b64', 5); tower(196, 120, 440, '#c9d6e6', '#9db0c8', 3); tower(1290, 130, 590, '#bfe0cb', '#8fbf9f', 4); tower(1446, 170, 470, '#f2d390', '#d1a95c', 2); tower(1040, 110, 380, '#d8c8ea', '#b09cc8', 5); tower(470, 104, 360, '#f3c6c0', '#d2958e', 6);
      // the white hall: columns, a wide triangle on top, green in front
      at(c, 800, 658, 1.16, () => L.put.hallT(c));
      // the track on its pillars, and the train on it
      for (const x of [110, 520, 1085, 1490]) { ink(c, '#c9c4bd', () => poly(c, [x - 24, 660], [x - 24, 330], [x - 74, 288], [x + 74, 288], [x + 24, 330], [x + 24, 660]), 6); flat(c, '#a39d97', () => poly(c, [x - 24, 660], [x - 24, 330], [x - 74, 288], [x - 46, 288], [x - 8, 330], [x - 8, 660])); }
      BI(c, -20, 250, 1640, 44, 2, '#dcd7cf', 7); B(c, -20, 278, 1640, 14, 0, '#b3ada6'); for (let i = 0; i < 28; i++) B(c, i * 60 + 10, 258, 3, 14, 0, '#8f8983'); at(c, 690, 252, 1, () => L.put.train(c)); 
      street(c, '#77747f', '#55525f', [C.cream, LIST.taft.c]); at(c, 214, 664, 1.5, () => L.put.cart(c, { t: 'Siomai', a: LIST.taft.c, b: '#fff0cd' })); at(c, 1400, 664, 1.5, () => L.put.cart(c, { t: 'Shawarma', a: C.gold, b: C.cream })); folk(c, 310, 690, 668, 'taft', 7, 14); folk(c, 905, 1290, 668, 'taft', 7, 27);
    }
  };
  // planks on sandbags, over the flood
  function deck(c, x0, x1, y) { const R = seed(5); for (let r = 0; r < 2; r++) for (let x = x0 + 10 + r * 26; x < x1 - 30; x += 56) { ink(c, r ? '#c9a46b' : '#dcbd88', () => c.ellipse(x + 26, y + 34 - r * 0 + r * 20, 31, 14, R() * .1 - .05, 0, TAU), 4.5); } BI(c, x0 - 16, y - 12, x1 - x0 + 32, 36, 6, '#c98a4e', 7); B(c, x0 - 12, y - 8, x1 - x0 + 24, 9, 3, '#e3aa6b'); for (let x = x0 + 70; x < x1; x += 92) { B(c, x, y - 11, 4, 34, 0, '#7c4726'); dot(c, x - 9, y + 6, 2.6, C.ink); dot(c, x + 13, y + 6, 2.6, C.ink); } }
  // Where the fighters stand
  const FLOOR = { espana: 780, diliman: 810, katipunan: 810, taft: 810 };
  return { KEYS: Object.keys(scene), FLOOR, draw: (c, k, o) => { c.save(); scene[k](c, o); c.restore(); } };
};
if (typeof module === 'object') module.exports = Corners;
