// The winner picture: a "Congratulations!" tarpaulin over the street, with the barkada standing under it. Drawn on the device itself, saved or sent only by whoever taps the button.
// o: { m: 0 somebody won, 1 a draw, 2 the team lost, g: game, gn: its name, r: result in words, s: a number to pick the jokes with, c: [[name, character, campus, computer]], o: the others, the same way }
(globalThis.MV ||= {}).poster = 3;
const Poster = ({ TAU, CAST, CAM, L }) => {
  const W = 1080, H = 1350, { C, ink, flat, line, place, star, seed } = L, INK = '#1d1a16', CREAM = '#fff6e0', GOLD = '#ffc917', SHOW = '"Lilita One",Figtree,sans-serif', READ = 'Figtree,sans-serif';
  // A degree for every game. Warm, never about a person
  const DEG = {
    grim: ['BS in Staying Alive, major in multiple choice', 'Passed with no sleep and three coffees'], quack: ['BS in Acting Normal, major in side-eye', 'AB Chismis, field work completed'],
    bang: ['BS in Merienda Defense, major in pie', 'Zero pies on the face. Almost'], pixel: ['BS in Computer Shop, five hours, no break', 'Doctor of Pixels, still has ten pesos left'],
    dance: ['BS in Sayaw, major in freezing', 'Could not be moved. We tried'],
    bowl: ['BS in Pagulong, major in strikes', 'The pins have asked for a transfer'], clash: ['BS in Parol, major in lights', 'Knows every building, and every hedge'], splat: ['BS in Tago, major in paint', 'Laundry degree, to be finished this weekend'],
    tennis: ['BS in Hampas, major in sunny weather', 'The ball would like a word'], bonk: ['BS in Bonking, with high honks', 'Doctor of Bonk, licensed in all barangays'],
    itaga: ['BS in Hiwa, major in stone', 'Itinaga sa bato, so it must be true'], turbo: ['BS in Overtaking, major in drift', 'Licensed to go beep beep'],
    planes: ['BS in Lipad, major in loops', 'Never failed a landing. Never tried one'], kart: ['BS in Tricycle, major in left turns', 'Special trip, no extra charge'],
    tanks: ['BS in Busina, major in España traffic', 'Arrived on time. In traffic. A miracle'], sumo: ['BS in Tulak, major in crushed ice', 'Still cold, still standing'],
    paint: ['BS in Kalat, major in not cleaning up', 'Painted the plaza. Nobody asked'], trails: ['BS in Pancit, major in long life', 'Long noodles, longer bragging rights'],
    potato: ['BS in Pasa, major in hot kamote', 'Not my kamote, not my problem'], soccer: ['BS in Tsinelas Football, major in goals', 'The neighbour’s window is fine, promise'],
    suntukan: ['BS in Flying Tsinelas, trained by Lola', 'Champion of the kanto until dinner time'], fort: ['BS in Hell Week, survived all of it', 'Hell week: done. Group project: also done']
  }, ANY = ['BS in Laro, major in winning', 'Professional barkada member'], HON = ['Cum Laro', 'Magna cum Laro', 'Summa cum Laro'],
    LOST = ['We tried. We really tried', 'Certificate of Participation'], TIE = ['Nobody lost, so everybody treats', 'Equally magaling. Case closed'],
    PROUD = ['From your proud barkada', 'From the ones who almost won', 'From your number one fans'];
  const pick = (A, s) => A[Math.abs(s | 0) % A.length];
  const words = (c, t, x, y, size, max, f, edge = INK, font = SHOW, w = 400) => { c.textAlign = 'center'; c.textBaseline = 'middle'; let k = size; do { c.font = w + ' ' + k + 'px ' + font; k -= 2; } while (k > 16 && c.measureText(t).width > max); if (edge) { c.lineJoin = 'round'; c.lineWidth = Math.max(8, k * .2); c.strokeStyle = edge; c.strokeText(t, x, y); } c.fillStyle = f; c.fillText(t, x, y); return k; };
  const plain = s => String(s ?? '').replace(/\u2011/g, '-'); // the big letters have no such hyphen
  const names = A => A.length < 2 ? A[0] || '' : A.slice(0, -1).join(', ') + ' and ' + A[A.length - 1];
  const short = s => [...plain(s)].slice(0, 16).join('');
  const clean = A => (Array.isArray(A) ? A : []).slice(0, 8).filter(Array.isArray).map(q => ({ nm: short(q[0]), who: CAST.has(q[1]) ? q[1] : 'turon', k: CAM.has(q[2]) ? q[2] : 'barkada', bot: !!q[3], ci: q[4] | 0 }));
  // A selfie as a sticker on the cartoon body: an oval with a cream rim and an ink line, and a crown for the winner
  const sticker = (F, crown) => (c, x, y, r) => { const oval = (a, f) => { c.beginPath(); c.ellipse(x, y, r + a, r * 1.24 + a, 0, 0, TAU); c.fillStyle = f; c.fill(); }; oval(r * .17, INK); oval(r * .07, CREAM); c.save(); c.beginPath(); c.ellipse(x, y, r, r * 1.24, 0, 0, TAU); c.clip(); c.drawImage(F, x - r, y - r * 1.24, r * 2, r * 2.48); c.restore();
    if (crown) { const k = r / 46; c.save(); c.translate(x, y - 50 * k); c.scale(k, k); ink(c, GOLD, () => { c.moveTo(-30, 8); c.lineTo(-36, -30); c.lineTo(-15, -13); c.lineTo(0, -37); c.lineTo(15, -13); c.lineTo(36, -30); c.lineTo(30, 8); c.closePath(); }, 5); c.restore(); } };
  // me: { ci, face } puts a selfie on whoever has that place
  function draw(c, o, me) {
    const head = (p, crown) => me && me.face && p.ci === me.ci ? { face: sticker(me.face, crown), sk: '#fffdf8' } : {};
    const s = Math.abs(o.s | 0), P = clean(o.c), F = clean(o.o), m = o.m | 0, one = P.length === 1 && !m, K = P.every(p => p.k === P[0]?.k) ? P[0]?.k || 'barkada' : 'barkada', Q = CAM.LIST[m ? 'barkada' : K], rn = seed(s + 7); c.clearRect(0, 0, W, H);
    // the street late in the afternoon
    const g = c.createLinearGradient(0, 0, 0, 1180); g.addColorStop(0, '#3b6fd6'); g.addColorStop(.45, '#ff9b5a'); g.addColorStop(1, '#ffd98a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 11; i++) { const w = 110 + rn() * 60, x = i * 104 - 40, h = 170 + rn() * 190; c.fillStyle = i % 2 ? '#b0577a' : '#984a74'; c.fillRect(x, 1150 - h, w, h); c.fillStyle = '#ffd98a'; for (let a = 0; a < 3; a++) for (let b = 0; b < 5; b++) if (rn() > .45) c.fillRect(x + 20 + a * 30, 1168 - h + b * 40, 14, 20); }
    c.fillStyle = '#6f6a80'; c.fillRect(0, 1140, W, H); c.fillStyle = '#8d889c'; c.fillRect(0, 1132, W, 26); c.fillStyle = '#5d586d'; c.fillRect(0, 1158, W, 6); c.fillStyle = '#ffe9a8'; for (let i = -1; i < 7; i++) c.fillRect(i * 190 + 40, 1322, 110, 10);
    // two bamboo posts and the rope between them
    for (const x of [34, W - 34]) { line(c, INK, 40, () => { c.moveTo(x, 40); c.lineTo(x, 1180); }); line(c, '#d8b04a', 28, () => { c.moveTo(x, 40); c.lineTo(x, 1180); }); for (let y = 130; y < 1180; y += 150) line(c, '#a97f25', 5, () => { c.moveTo(x - 13, y); c.lineTo(x + 13, y); }); }
    const cols = ['#e8303a', GOLD, '#1f6fe0', '#1c9a55', CREAM]; line(c, INK, 6, () => { c.moveTo(34, 40); c.quadraticCurveTo(W / 2, 112, W - 34, 40); }); for (let i = 1; i < 14; i++) { const t = i / 14, x = 34 + (W - 68) * t, y = 40 + 144 * t * (1 - t); ink(c, cols[i % 5], () => { c.moveTo(x - 21, y); c.lineTo(x + 21, y); c.lineTo(x, y + 44); c.closePath(); }, 4); }
    // the tarpaulin: eyelets, strings, a little wind in the lower edge
    const X = 74, Y = 118, TW = W - 148, B = 1052, shape = () => { c.moveTo(X, Y); c.quadraticCurveTo(W / 2, Y + 14, X + TW, Y); c.lineTo(X + TW, B); c.quadraticCurveTo(W * .72, B + 26, W / 2, B + 6); c.quadraticCurveTo(W * .28, B - 14, X, B + 8); c.closePath(); };
    for (const [x, y, u, v] of [[X, Y, 34, 80], [X + TW, Y, W - 34, 80], [X, B, 34, B + 40], [X + TW, B, W - 34, B + 40]]) line(c, INK, 5, () => { c.moveTo(x, y); c.lineTo(u, v); });
    c.fillStyle = '#1d1a1644'; c.save(); c.translate(-14, 18); c.beginPath(); shape(); c.fill(); c.restore(); ink(c, Q.c, shape, 9); c.save(); c.beginPath(); shape(); c.clip();
    const cx = W / 2, cy = 560; c.fillStyle = Q.d; for (let i = 0; i < 18; i += 2) { c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, 1100, (i + .25) * TAU / 18, (i + 1.25) * TAU / 18); c.closePath(); c.fill(); } CAM.glow(c, cx, cy, 430, '#fff6e0', 'cc');
    c.fillStyle = CREAM; c.fillRect(X, 826, TW, 400); c.fillStyle = INK; c.fillRect(X, 820, TW, 8); c.restore();
    for (const [x, y] of [[X + 24, Y + 26], [X + TW - 24, Y + 26], [X + 24, B - 20], [X + TW - 24, B - 22]]) { c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fillStyle = '#c9c4b4'; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); }
    // the words on top
    words(c, m === 2 ? 'Good job, team!' : 'Congratulations!', cx, 196, 112, TW - 90, GOLD); words(c, m === 2 ? plain(o.gn) : m ? plain(o.gn) + ', a draw' : plain(o.gn) + (one ? ' champion' : ' champions'), cx, 284, 54, TW - 110, CREAM);
    // whoever it is for, parols to the left and right
    const n = Math.max(1, P.length), z = n === 1 ? 2.02 : n === 2 ? 1.75 : n === 3 ? 1.5 : n === 4 ? 1.3 : n === 5 ? 1.15 : .95, gap = Math.min(300, (TW - 150) / n); if (n < 3) for (const e of [-1, 1]) { CAM.parol(c, cx + e * 356, 470, 52, e < 0 ? '#e8303a' : '#1f6fe0', GOLD, 0); star(c, cx + e * 300, 640, 20, GOLD, .3, 4); star(c, cx + e * 395, 690, 14, CREAM, .1, 3); }
    P.forEach((p, i) => { const x = cx + (i - (n - 1) / 2) * gap; CAM.person(c, x, 806, z, 0, { who: p.who, k: p.k, p: m === 2 ? 'stand' : n > 3 ? 'cheer' : 'yay', crown: !m, happy: 1, ...head(p, !m), lx: n > 1 ? .25 * (i < n / 2 ? 1 : -1) : .12, noShade: 1 }); });
    if (one) { for (const e of [-1, 1]) CAM.badge(c, K, cx + e * 384, 726, 42); }
    // name on a gold ribbon, degree, result
    const who = P.length > 4 ? P.slice(0, 3).map(p => p.nm).join(', ') + ' and ' + (P.length - 3) + ' more' : names(P.map(p => p.nm)); for (const e of [-1, 1]) ink(c, '#d99800', () => { c.moveTo(cx + e * 400, 812); c.lineTo(cx + e * 502, 812); c.lineTo(cx + e * 474, 858); c.lineTo(cx + e * 502, 904); c.lineTo(cx + e * 400, 904); c.closePath(); }, 6); L.boxI(c, cx - 432, 784, 864, 104, 22, GOLD, 7); words(c, who + (one && P[0].bot ? ' (computer)' : ''), cx, 838, 84, 810, INK, null);
    words(c, m === 2 ? pick(LOST, s) : m ? pick(TIE, s) : one && P[0].bot ? 'Certified computer. We want a rematch' : pick(Object.hasOwn(DEG, o.g) ? DEG[o.g] : ANY, s), cx, 940, 42, TW - 80, INK, null); const all = P.length + F.length, bits = [one && !P[0].bot ? pick(HON, s >> 2) : '', o.r ? plain(o.r).replace(/, \d+$/, '$& points') : '', one && all > 1 ? '1st of ' + all : ''].filter(Boolean); words(c, bits.join(', '), cx, 984, 32, TW - 90, '#8a1420', null, READ, 800);
    words(c, F.length && !m ? F.every(p => p.bot) ? 'From the computers who did their best' : pick(PROUD, s >> 1) : m ? 'From all of us' : 'From your proud self', cx, 1024, 27, TW - 90, '#5d5646', null, READ, 700);
    // the barkada under it, looking up
    const q = F.length, w = Math.min(190, (W - 330) / Math.max(1, q)), k = q > 5 ? .78 : .92, x0 = 60 + w / 2; F.forEach((p, i) => { const x = x0 + i * w, y = 1262 + (i % 2 ? 18 : 0); CAM.person(c, x, y, k, 0, { who: p.who, k: p.k, p: i % 3 === 1 ? 'cheer' : 'stand', lx: .5, ly: -.9, happy: i % 3 === 1, ...head(p) }); }); F.forEach((p, i) => words(c, p.nm, x0 + i * w, 1306 + (i % 2 ? 18 : 0), 26, w - 8, CREAM)); if (!q) { place(c, 'trike', 330, 1290, 1.15); }
    words(c, 'Laro', W - 142, 1228, 92, 240, GOLD); words(c, 'laroparty.github.io', W - 142, 1292, 27, 250, CREAM, INK, READ, 800);
    // confetti over everything but the words
    if (m !== 2) for (let i = 0; i < 54; i++) { const x = rn() * W, y = rn() * 1120, a = rn() * TAU; if (x > X + 30 && x < X + TW - 30 && (y > 130 && y < 330 || y > 770 && y < 1060 || y > 300 && Math.abs(x - cx) < Math.min(420, n * gap / 2 + 50)) || y > 1060) continue; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = cols[i % 5]; c.fillRect(-10, -5, 20, 10); c.restore(); }
  }
  // The window with the picture. $: finds a part of the page, phone: a phone can also take a selfie
  function dialog($, phone) {
    let o = null, ci = -1, file = null, url = '', turn = 0, face = null, ph = null; const D = $('dpic'), cv = document.createElement('canvas'), E = $('wpc'), e = E.getContext('2d'), OX = 300, OY = 300, RX = 196, RY = 243; cv.width = W; cv.height = H;
    const ready = () => Promise.all([document.fonts.load('400 80px "Lilita One"'), document.fonts.load('800 30px Figtree')]).catch(() => 0), part = b => { $('wpa').hidden = b; $('wpb').hidden = !b; $('wph').textContent = b ? 'Your face here' : 'Winner picture'; };
    async function make() { const t = ++turn; file = null; $('wps').disabled = true; await ready(); if (t !== turn) return; draw(cv.getContext('2d'), o, face && { ci, face }); cv.toBlob(b => { if (t !== turn || !b) return; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b); $('wpi').src = url; try { file = new File([b], 'laro-winner.jpg', { type: 'image/jpeg' }); } catch { file = b; } $('wps').disabled = false; }, 'image/jpeg', .93); }
    const text = () => { const can = phone() && ci >= 0; $('wpf').hidden = !can; $('wpx').hidden = !can || !face; $('wpf').textContent = face ? 'Move my face' : 'Put my face in'; $('wps').textContent = phone() ? 'Save or send' : 'Save picture'; $('wpt').textContent = phone() ? (face ? 'Your selfie stays on this phone. It only leaves if you send the picture.' : 'You can also hold the picture to save it.') : 'Players can also save it on their phones, with a selfie as the face.'; };
    $('wps').onclick = () => { if (!file) return; const save = () => { const a = document.createElement('a'); a.href = url; a.download = 'laro-winner.jpg'; document.body.append(a); a.click(); a.remove(); }; let d; try { d = phone() && navigator.canShare && navigator.canShare({ files: [file] }); } catch { d = 0; } if (!d) return save(); navigator.share({ files: [file] }).catch(x => { if (x && x.name !== 'AbortError') save(); }); };
    // Fitting the selfie into the oval: drag to move, two fingers or the slider for the size
    const k0 = () => Math.max(RX * 2 / ph.cv.width, RY * 2 / ph.cv.height), fit = () => { const k = k0() * ph.z, w = ph.cv.width * k / 2, h = ph.cv.height * k / 2; ph.x = Math.min(OX - RX + w, Math.max(OX + RX - w, ph.x)); ph.y = Math.min(OY - RY + h, Math.max(OY + RY - h, ph.y)); return k; };
    const show = () => { const k = fit(), w = ph.cv.width * k, h = ph.cv.height * k, pic = () => e.drawImage(ph.cv, ph.x - w / 2, ph.y - h / 2, w, h); e.fillStyle = INK; e.fillRect(0, 0, 600, 600); pic(); e.fillStyle = '#1d1a16a8'; e.fillRect(0, 0, 600, 600); e.save(); e.beginPath(); e.ellipse(OX, OY, RX, RY, 0, 0, TAU); e.clip(); pic(); e.restore(); e.beginPath(); e.ellipse(OX, OY, RX, RY, 0, 0, TAU); e.lineWidth = 8; e.strokeStyle = GOLD; e.stroke(); $('wpz').value = ph.z * 100; };
    const size = z => { z = Math.min(6, Math.max(1, z)); const q = z / ph.z; ph.x = OX + (ph.x - OX) * q; ph.y = OY + (ph.y - OY) * q; ph.z = z; show(); }, take = () => { const i = $('wpin'); i.value = ''; i.click(); };
    $('wpf').onclick = () => { if (ph) { part(true); show(); } else take(); }; $('wpn').onclick = take; $('wpx').onclick = () => { face = ph = null; text(); make(); }; $('wpz').oninput = () => ph && size($('wpz').value / 100);
    $('wpin').onchange = () => { const f = $('wpin').files[0]; if (!f) return; const u = URL.createObjectURL(f), im = new Image(), bad = () => { URL.revokeObjectURL(u); $('wpt').textContent = 'That photo did not open. Try taking another one.'; };
      im.onerror = bad; im.onload = () => { const w = im.naturalWidth, h = im.naturalHeight; if (!w || !h) return bad(); const k = Math.min(1, 1100 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ph = { cv: c, x: OX, y: OY, z: 1.7 }; part(true); show(); }; im.src = u; };
    $('wpo').onclick = () => { if (!ph) return part(false); const k = fit(), q = 1.3, c = document.createElement('canvas'); c.width = RX * 2 * q; c.height = RY * 2 * q; const g = c.getContext('2d'); g.scale(q, q); g.drawImage(ph.cv, ph.x - ph.cv.width * k / 2 - OX + RX, ph.y - ph.cv.height * k / 2 - OY + RY, ph.cv.width * k, ph.cv.height * k); face = c; part(false); text(); make(); };
    const on = new Map(), at = v => { const r = E.getBoundingClientRect(); return [(v.clientX - r.left) * 600 / r.width, (v.clientY - r.top) * 600 / r.height]; }, far = () => { const [a, b] = [...on.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
    E.onpointerdown = v => { if (!ph) return; v.preventDefault(); try { E.setPointerCapture(v.pointerId); } catch {} if (on.size < 2) on.set(v.pointerId, at(v)); }; E.onpointermove = v => { const a = on.get(v.pointerId); if (!a || !ph) return; const d = on.size > 1 ? far() : 0, n = at(v); on.set(v.pointerId, n); ph.x += (n[0] - a[0]) / on.size; ph.y += (n[1] - a[1]) / on.size; d ? size(ph.z * far() / d) : show(); }; E.onpointerup = E.onpointercancel = v => on.delete(v.pointerId);
    const low = () => D.classList.toggle('low', innerHeight <= 520); addEventListener('resize', low);
    return { open(p, me) { low(); o = p; ci = me; on.clear(); part(false); text(); $('wpi').removeAttribute('src'); make(); if (!D.open) D.showModal(); }, close() { if (D.open) D.close(); }, get face() { return face; } };
  }
  return { W, H, DEG, clean, draw, dialog };
};
if (typeof module !== 'undefined') module.exports = { Poster };
