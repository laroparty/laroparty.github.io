// Connects phones to the big screen, browser to browser (WebRTC through PeerJS).
// PeerJS's free public service only introduces the two devices; game data goes directly between them. Two networks that block each other take the detour below.
// Everyone keeps one small "presence" object; the game reads all of them through peers()/onPeers().
// There are two lanes. The sure lane: everything arrives, in order. The quick lane: only the newest counts, so on poor Wi-Fi
// a lost message never holds up the ones behind it. Anything that moves takes the quick lane, and the sure one once it rests.
(globalThis.MV ||= {}).net = 11;
// The detour: when two networks let no direct line through, the same messages go over public message services (MQTT, inside a secure web socket, like any web page).
// Each link has a place and a key of its own, both random. They travel with the introduction, never over a message service, which only sees scrambled data.
// Every service is a road. Everything goes over the two quickest roads at once, and whatever comes first counts: one that stumbles doesn't hold up the game.
// A road that breaks or hangs is made anew, and the link lives on until somebody says goodbye. Nobody has to join again because a service, a phone or the Wi-Fi stumbled.
// link() acts like one of PeerJS's lines, with the three lanes of net.js on it: 0 the sure one, 77 the quick one, 78 the film
const Detour = (() => {
  // The two sides tell each other the numbers, so the order never changes: new ones go at the end. Which one is quickest is measured
  const SITES = () => self.DETOUR || ['wss://mqtt.eclipseprojects.io:443/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://broker.mqttgo.io:8084/mqtt', 'wss://freemqtt.chipstack.vn:8884/mqtt'], now = () => performance.now(), txt = new TextEncoder(), und = new TextDecoder(), can = () => !!(self.crypto?.subtle && self.WebSocket);
  const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join(''), bytes = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
  // As much of MQTT 3.1.1 as is needed: come in, listen to one place, say something, and leave word for the other side in case this line breaks
  const str = s => { const b = typeof s === 'string' ? txt.encode(s) : s; return [b.length >> 8, b.length & 255, ...b]; }, pack = (head, body) => { const L = []; let n = body.length; do { let d = n & 127; n >>= 7; if (n) d |= 128; L.push(d); } while (n); const o = new Uint8Array(1 + L.length + body.length); o[0] = head; o.set(L, 1); o.set(body, 1 + L.length); return o; };
  function site(url, name, hear, [to, word], got, ready, gone, most, first) {
    let ws = null, buf = new Uint8Array(0), ping = 0, dead = 0, rx = now(), asked = 0, seen = rx; const put = b => { try { if (ws?.readyState === 1) ws.send(b); } catch {} };
    const me = { ok: 0, away: 0, hung: 0, next: 0, ms: undefined, lo: 0, qT: 0, t0: rx, upT: 0, tm: 0, get late() { return ws?.bufferedAmount || 0; }, still: t => t - rx,
      send(to, data) { const t = str(to), o = new Uint8Array(t.length + data.length); o.set(t); o.set(data, t.length); put(pack(0x30, o)); },
      // Goodbye on purpose: then the word is not passed on
      close() { if (!dead) put(new Uint8Array([0xe0, 0])); end(); },
      // Does this line still live? Nothing came for so long (quiet): ask the service itself. No answer for another second: it hangs, and another one is made next to it. hurry: after the phone slept, or changed its network
      check(t, quiet, hurry) { const nap = t - seen > 1500; seen = t; if (!me.ok || dead) return 0; if (t - rx < quiet) { asked = me.hung = 0; return 0; } if (!asked || hurry || nap) { asked = hurry ? t - 450 : t; put(pack(0xc0, [])); } else if (t - asked > 7000) end(); else if (t - asked > 950) me.hung = 1; return me.hung; } };
    const end = () => { if (dead) return; dead = 1; me.ok = 0; clearInterval(ping); clearTimeout(slow); try { ws?.close(); } catch {} gone(); }, slow = setTimeout(() => { if (!me.ok) end(); }, most);
    try { ws = new WebSocket(url, 'mqtt'); } catch { setTimeout(end); return me; }
    ws.binaryType = 'arraybuffer'; ws.onerror = ws.onclose = end; const listen = () => put(pack(0x82, [0, 1, ...str(hear), 0]));
    // Nobody has to wait for the answer before going on (first), which saves two trips to a far service. Should one not like that, the next try asks step by step
    ws.onopen = () => { me.came = 1; put(pack(0x10, [...str('MQTT'), 4, 6, 0, 40, ...str(name), ...str(to), ...str(word)])); if (first) { listen(); first(); } };
    ws.onmessage = e => { if (typeof e.data === 'string' || dead) return; rx = now(); asked = me.hung = 0; const d = new Uint8Array(e.data); if (buf.length) { const b = new Uint8Array(buf.length + d.length); b.set(buf); b.set(d, buf.length); buf = b; } else buf = d;
      for (;;) { let n = 0, i = 1, m = 1; for (;; i++) { if (i >= buf.length) return; n += (buf[i] & 127) * m; m *= 128; if (!(buf[i] & 128)) break; } if (i > 4) return end(); if (buf.length < i + 1 + n) return; const k = buf[0] >> 4, p = buf.slice(i + 1, i + 1 + n); buf = buf.slice(i + 1 + n);
        if (k === 2) { if (p[1]) return end(); if (!first) listen(); } else if (k === 9) { if (p[2] > 2) return end(); me.ok = 1; me.upT = now(); clearTimeout(slow); ping = setInterval(() => put(pack(0xc0, [])), 25000); ready(); } else if (k === 3) got(p.slice(2 + (p[0] << 8 | p[1]))); if (dead) return; } };
    return me;
  }
  // host: who was asked for it. ask: { u: which services to meet at, the quickest first, t: the place, k: the key }. The phone calls it without ask, and gets one through told()
  function link(key, metadata, ask, told) {
    const host = !!ask, a = ask || { u: [], t: hex(11), k: hex(16) }, place = h => 'laro/' + a.t + (h ? '/h' : '/p'), on = {}, lane = {}, S = [], T = [], names = [], fails = [], goes = [], good = [], up = [], held = new Map();
    let cs = null, out = 0, want = 0, Q = [], tm = 0, at = 0, chain = Promise.resolve(), inn = Promise.resolve(), shut = 0, via = null, holdT = 0, probeT = 0, turns = 0, empty = 0, byeM = null, lost = 0, none = 0, heardT = 0;
    const say = (k, ...v) => (on[k] || []).forEach(f => { try { f(...v); } catch (e) { setTimeout(() => { throw e; }); } });
    // The roads to use: the two that are quickest there and back. Until that is known, every one that is open. A question without an answer counts as slow from then on, and a road that fills up gets no second copies
    const eff = (w, t) => w.qT ? Math.max(w.ms, t - w.qT) : w.ms, roads = () => { const t = now(), L = S.filter(w => w?.ok && !w.away && !w.hung), K = L.filter(w => w.ms !== undefined && eff(w, t) < 6000).sort((x, y) => eff(x, t) - eff(y, t)), y = K[1]; return !K.length ? L : y && y.late < 20000 && eff(y, t) < y.lo + 500 ? [K[0], y] : [K[0]]; };
    const size = q => q.reduce((n, x) => n + x[1].length, 0), late = () => { const W = roads(), n = size(Q); return W.length ? W[0].late + (n > 30000 ? n : 0) : n; };
    const me = { detour: 1, open: false, metadata, peer: key, get dataChannel() { return lane[0]; }, on(k, f) { (on[k] ||= []).push(f); }, send(m) { put(0, txt.encode(JSON.stringify(m))); }, close() { if (shut) return; if (me.open) { if (byeM) for (const w of S) if (w?.ok) w.send(place(!host), byeM); put(9, [0]); flush(); } finish(600); },
      // Is there a way at the moment?
      get way() { return roads().length > 0; },
      // Everything points to the other page being gone
      get lost() { return empty > 2; },
      // The phone was asleep, or has a network again: look after every road at once
      wake() { if (!me.open || shut) return; const t = now(); S.forEach((w, i) => { if (w?.ok) { w.check(t, 800, 1); ask1(w, i, t); } else if (!w || t - w.t0 > 1500) { fails[i] = 0; if (w) w.wait = 0; clearTimeout(w?.tm); start(i); } }); },
      peerConnection: { iceConnectionState: 'detour', remoteDescription: null, addEventListener() {}, getStats: async () => [], createDataChannel(l, o) { const c = lane[o.id] = { readyState: 'open', binaryType: '', get bufferedAmount() { return late(); }, send(m) { if (shut) throw 0; typeof m === 'string' ? put(o.id, txt.encode(m), 1) : put(o.id, new Uint8Array(m.buffer || m, m.byteOffset || 0, m.byteLength)); }, close() {} }; setTimeout(() => c.onopen?.()); return c; } },
      // For tests and for the curious: every road with its time there and back
      get roads() { const W = roads(); return S.map((w, i) => ({ i, ok: w?.ok || 0, away: w?.away ? 1 : 0, ms: w?.ms === undefined ? null : Math.round(w.ms), hung: w?.hung || 0, used: W.includes(w) ? 1 : 0 })); } };
    lane[0] = { get bufferedAmount() { return late(); }, readyState: 'open' };
    const finish = (wait = 0) => { if (shut) return; shut = 1; for (const x of [tm, giveUp, holdT, toldT, ...S.map(w => w?.tm)]) clearTimeout(x); clearInterval(probeT); setTimeout(() => [...S, ...T].forEach(w => w?.close()), wait); me.open = false; say('close'); }, giveUp = setTimeout(() => { if (!me.open) finish(); }, host ? 20000 : 25000);
    // Everything of one moment goes in one parcel: a message service counts parcels, not letters. No road at all: what moves is old by the time there is one again, so only the sure lane waits, and then everything goes once more
    function put(ch, b, isText) { if (shut) return; if (ch > 9 && me.open && !roads().length) { lost = none = 1; return; } Q.push([ch, b, isText ? 1 : 0]); const gap = 24 - (now() - at); if (gap <= 0) { if (!tm) tm = setTimeout(flush); } else tm ||= setTimeout(flush, gap); }
    function flush() { clearTimeout(tm); tm = 0; if (!Q.length || !cs) return; const W = me.open ? roads() : via ? [via] : []; if (!W.length) { none = 1; return; } at = now(); const q = Q; Q = []; const o = new Uint8Array(4 + q.reduce((n, x) => n + 6 + x[1].length, 0)), v = new DataView(o.buffer); v.setUint32(0, ++out); let i = 4; for (const [c, b, t] of q) { o[i] = c; o[i + 1] = t; v.setUint32(i + 2, b.length); o.set(b, i + 6); i += 6 + b.length; } post(o, W); }
    const seal = async o => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: txt.encode(host ? 'h' : 'p') }, cs, o)), m = new Uint8Array(12 + c.length); m.set(iv); m.set(c, 12); return m; };
    const post = (o, W) => { chain = chain.then(async () => { const m = await seal(o); for (const w of W) w.send(place(!host), m); }).catch(() => {}); };
    // Small parcels without a number, one road each: 1 a question and 2 its answer, which tell how long that road takes there and back. 3: the word left with the service. 4: goodbye
    const probe = (k, i, t) => { const o = new Uint8Array(14), v = new DataView(o.buffer); o[4] = k; o[5] = i; v.setFloat64(6, t); return o; }, ask1 = (w, i, t) => { w.qT ||= t; post(probe(1, i, t), [w]); };
    // Nothing came from the other side for a moment: it may well stand on another service than this one, each with a road that looks fine. Then no road that ever worked waits for its turn any more
    const dry = (t = now()) => t - heardT > 1500 || !roads().length;
    const look = () => { const t = now(), R = roads(), D = dry(t), q = turns++ % 10;
      // The word came on every line that lives, and nothing since: that page may be gone. Then Net looks for it anew, next to this link, which goes on by itself should something come after all. Counted in looks, for time asleep doesn't count
      { const W = S.filter(w => w?.ok && !w.hung && w.still(t) < 2000); empty = W.length && t - heardT > 3000 && W.every(w => w.away) ? empty + 1 : 0; }
      S.forEach((w, i) => { if (!w?.ok) { if (D && w?.wait && good[i] && t - w.t0 > 1000) { w.wait = 0; clearTimeout(w.tm); start(i); } return; } const used = R.includes(w); if (w.check(t, used || D ? 800 : 3000) && !T[i] && t > w.next) { w.next = t + 1000; start(i); } if (w.ok && !w.hung && (D || !q || q === 5 && used)) ask1(w, i, t); }); };
    // There is a way again: what waited goes out, and what was left out is sent anew
    const again = () => { if (!none || !me.open || shut || !roads().length) return; none = 0; if (lost) { lost = 0; say('hole', 0); } if (Q.length) flush(); };
    const begin = w => { via = w; me.open = true; heardT = now(); clearTimeout(giveUp); probeT = setInterval(look, 250); look(); say('open'); /* a page that is being closed has no time left for scrambling, so its goodbye lies ready */ seal(probe(4, 0, 0)).then(m => { byeM = m; }, () => 0); };
    function hear(w, m) { inn = inn.then(async () => { if (shut || m.length < 30) return; let o; try { o = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: m.slice(0, 12), additionalData: txt.encode(host ? 'p' : 'h') }, cs, m.slice(12))); } catch { return; } if (shut) return;
        const v = new DataView(o.buffer), n = v.getUint32(0), t = now();
        // The other side's line to this service broke. For what follows from it see look()
        if (!n && o[4] === 3) { if (!me.open) return; w.away = t; return; }
        heardT = t; empty = 0; if (w.away) w.away = w.qT = 0; again(); say('alive');
        if (!n) { if (!me.open || o.length !== 14) return; if (o[4] === 4) return finish(); const s = v.getFloat64(6), ms = t - s; if (o[4] === 1) post(probe(2, o[5], s), [w]); else if (o[4] === 2 && ms >= 0 && ms < 9000) { w.qT = 0; w.ms = w.ms === undefined ? ms : w.ms + (ms - w.ms) * (ms < w.ms ? .5 : .2); w.lo = Math.min(ms, (w.lo || ms) + 3); } return; }
        if (n <= want) return; if (!me.open) { via = w; if (!host) { /* still needed? The direct line may have come back meanwhile */ if (on.may?.some(f => !f())) return finish(); put(8, [1]); flush(); } begin(w); }
        // One is missing: another road may still bring it, so wait for as long as that one is slower, and a blink more
        const R = roads(); if (want && n > want + 1 && R.length > 1) { held.set(n, o); holdT ||= setTimeout(() => { holdT = 0; inn = inn.then(() => { for (const k of [...held.keys()].sort((x, y) => x - y)) if (k > want) take(held.get(k), k); held.clear(); }).catch(() => {}); }, Math.min(300, Math.max(60, (R[1].ms - R[0].ms || 0) / 2 + 60))); return; }
        take(o, n); while (held.has(want + 1)) take(held.get(want + 1), want + 1); if (held.size && Math.max(...held.keys()) <= want) { held.clear(); clearTimeout(holdT); holdT = 0; } }).catch(() => {}); }
    function take(o, n) { const v = new DataView(o.buffer), hole = want && n > want + 1; want = n; if (shut) return; if (hole) { put(7, [0]); say('hole', 1); }
      for (let i = 4; i + 6 <= o.length;) { const c = o[i], t = o[i + 1], l = v.getUint32(i + 2), b = o.slice(i + 6, i + 6 + l); i += 6 + l; if (c === 0) { let j; try { j = JSON.parse(und.decode(b)); } catch { continue; } say('data', j); } else if (c === 9) return finish(); else if (c === 7) say('hole', 0); else if (lane[c]?.onmessage) try { lane[c].onmessage({ data: t ? und.decode(b) : b.buffer }); } catch (e) { setTimeout(() => { throw e; }); } if (shut) return; } }
    const U = SITES(), L = host ? [...new Set(a.u)].filter(i => Number.isInteger(i) && U[i]) : U.map((_, i) => i), WAIT = [250, 500, 1000, 2000, 4000, 8000, 15000];
    // The phone tells the other side where to meet as soon as the first service answers. All are on the list, those that answered first in front
    let toldT = 0; const tell = () => { toldT ||= setTimeout(() => { if (shut) return; a.u = [...up, ...L.filter(i => !up.includes(i))]; told({ ...a }); }, 120); };
    // The same name each time: then the service closes the old line at once, and doesn't pass on its word a minute late. A line that hangs stays until the new one stands (T), for it may come back to life
    // A try that began while the network was gone may never get anywhere. So they end at different times: once it is back, one of them soon begins anew. After some in vain they get longer, for a very slow network
    const limit = i => { const n = goes[i] = (goes[i] || 0) + 1; return !me.open ? (n < 4 ? 4000 + (i + n) % 4 * 1500 : 9000) : n < 5 ? 2200 + (i + n) % 4 * 700 : 4000 + (i + n) % 3 * 2000; };
    async function start(i) { if (shut) return; const word = await seal(probe(3, i, 0)); if (shut || T[i]) return; const o = S[i], w = site(U[i], names[i] ||= 'laro-' + hex(8), place(host), [place(!host), word], m => hear(w, m), () => stands(i, w), () => breaks(i, w), limit(i), shy[i] ? null : () => greet(i, w)); if (o?.ok) T[i] = w; else { S[i] = w; if (o) { clearTimeout(o.tm); o.close(); } } }
    // The first word on a new line
    const greet = (i, w) => { if (shut || w.met) return; w.met = 1; if (me.open) ask1(w, i, now()); else if (host) hello(w); }, hello = w => { const q = via; via = w; put(8, [1]); flush(); via = q; };
    function stands(i, w) { if (shut || S[i] !== w && T[i] !== w) return w.close(); goes[i] = 0; good[i] = 1; if (T[i] === w) { const o = S[i]; S[i] = w; T[i] = null; w.ms = o.ms; w.lo = o.lo; o.close(); }
      if (me.open) { greet(i, w); again(); } else if (host) greet(i, w); else { if (!up.includes(i)) up.push(i); score[0] = up.length; tell(); } }
    function breaks(i, w) { if (shut) return; if (w.came && !w.upT) shy[i] = !shy[i]; if (T[i] === w) { T[i] = null; return; } if (S[i] !== w) return; if (T[i]) { S[i] = T[i]; T[i] = null; return; } fails[i] = w.upT && now() - w.upT > 2500 ? 1 : (fails[i] || 0) + 1; if (!me.open && !good.some(Boolean) && L.every(k => fails[k] > 1 && !S[k]?.ok)) return finish(); /* not one service answers */
      /* no way at all: keep at it, but go easy on a service that never answered */ w.wait = 1; w.tm = setTimeout(() => { w.wait = 0; start(i); }, Math.min(WAIT[Math.min(6, fails[i] - 1)], good[i] && dry() ? 1000 : 15000) * (1 + Math.random() * .3)); }
    (async () => { cs = await crypto.subtle.importKey('raw', bytes(a.k), 'AES-GCM', false, ['encrypt', 'decrypt']); if (!L.length) return finish(); if (!host) { score[0] = 0; score[1] = L.length; } L.forEach((i, j) => host && j ? setTimeout(() => start(i), j * 150) : start(i)); /* it may get lost */ if (host) { const h = setInterval(() => { if (shut || me.open) return clearInterval(h); S.forEach(w => w?.ok && hello(w)); }, 900); } })().catch(() => finish()); return me;
  }
  // How many of the message services answered the last time, and how many there are
  const score = [0, 0], shy = [], fine = q => isFinite(q?.u?.length) && Array.isArray(q.u) && q.u.length < 9 && /^[0-9a-f]{22}$/.test(q.t) && /^[0-9a-f]{32}$/.test(q.k);
  return { link, can, fine, score };
})();
const Net = (() => {
  const PREFIX = 'couch-arcade-v1-', STALE = 6000, MAX = 14, now = () => performance.now();
  let peer = null, mode = null, code = '', id = 'me', mine = {}, up = false, tries = 0;
  let timer = 0, lastSend = 0, sendT = 0, everJoined = false, run = 0, view = null, hidT = 0, lines = [], turn = 0, lostT = 0, since = 0, known = false;
  const conns = new Map(), peerFns = [], filmFns = [], upFns = [], aimFns = [], quickFns = [], seqs = [0, 0, 0, 0, 0, 0, 0, 0];
  let note = () => {}, onNewCode = () => {};

  const peers = () => [{ peer: id, sameTab: true, presence: mine }, ...[...conns.values()].filter(c => c.data && !c.mute).map(c => ({ peer: c.key, sameTab: false, presence: c.data }))];
  const tell = () => { const p = peers(); peerFns.forEach(f => f({ peers: p })); };
  const setUp = v => { if (up !== v) { up = v; upFns.forEach(f => f(v)); } };
  const sendTo = (c, m) => { try { if (c.link.open) { c.link.send(m); c.said = now(); } } catch {} }, first = () => mode === 'join' ? [...conns.values()][0] : null;
  // Long silence on the detour: whoever is there counts as away for the others, but the line stays, and goes on by itself as soon as something comes
  const mute = c => { c.mute = 1; if (mode === 'join') setUp(false); tell(); }, heard = c => { c.seen = now(); if (!c.mute || conns.get(c.key) !== c) return; c.mute = 0; c.was = null; c.filmed = 0; if (mode === 'join') setUp(true); tell(); queue(); };

  /* ---------- the sure lane ---------- */
  // Only what changed goes out, also deep inside: { x: { t: 9 } } means "x.t is 9 now", and null means "gone".
  const isO = v => v && typeof v === 'object' && !Array.isArray(v);
  const diff = (a, b) => { let u; for (const k in b) { const p = a[k], q = b[k]; if (isO(p) && isO(q)) { const d = diff(p, q); if (d) (u ||= {})[k] = d; } else if (p !== q && JSON.stringify(p) !== JSON.stringify(q)) (u ||= {})[k] = q; } for (const k in a) if (!(k in b)) (u ||= {})[k] = null; return u; };
  const merge = (a, u) => { const o = { ...a }; for (const k of Object.keys(u)) if (u[k] === null) delete o[k]; else o[k] = isO(u[k]) && isO(o[k]) ? merge(o[k], u[k]) : u[k]; return o; };
  // An older page only understands whole values
  const flat = (a, b) => { let u; for (const k in b) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) (u ||= {})[k] = b[k]; for (const k in a) if (!(k in b)) (u ||= {})[k] = null; return u; };
  // Each phone gets its own view of the state, so nobody is sent what only the others need
  const seenBy = c => JSON.parse(JSON.stringify(view ? view(mine, c.data) : mine));
  const full = c => { c.was = seenBy(c); sendTo(c, { d: c.was, n: 2 }); };
  const flush = () => {
    sendT = 0; lastSend = now(); let late = false;
    for (const c of conns.values()) {
      if (!c.link.open || c.mute) continue; if ((c.link.dataChannel?.bufferedAmount || 0) > 700) { late = true; continue; } // it is behind: the next message then carries the newest state, not a queue of old ones
      if (!c.news || !c.was) { full(c); continue; }
      const v = seenBy(c), u = (c.news > 1 ? diff : flat)(c.was, v); if (u) { c.was = v; sendTo(c, { u }); }
    } if (late) sendT ||= setTimeout(flush, 25);
  };
  // Straight away if it can: timers run late on a phone that saves power
  const queue = () => { if (sendT) return; const wait = 9 - (now() - lastSend); if (wait > .5) sendT = setTimeout(flush, wait); else { sendT = 1; Promise.resolve().then(flush); } };

  /* ---------- the quick lane ---------- */
  // Two kinds of message: moments of aiming (long numbers, see aim.js) and small whole numbers [kind, number of the message, values...].
  // The phone times a round trip now and then, which also proves that the lane works. Until then, and if it stops, everything takes the sure lane.
  const older = (a, b) => Number.isFinite(a) && Number.isFinite(b) && ((b - a) & 32767) > 0 && ((b - a) & 32767) < 16384;
  function lane(c) {
    try {
      const d = c.link.peerConnection.createDataChannel('aim', { negotiated: true, id: 77, ordered: false, maxRetransmits: 0 }); d.binaryType = 'arraybuffer'; c.fast = d; c.ping = c.pong = -1e9; c.last = {}; d.onopen = () => { if (mode === 'join') ping(c, now(), 0); };
      d.onmessage = e => {
        if (conns.get(c.key) !== c || !e.data?.byteLength) return; heard(c);
        if (e.data.byteLength % 8) { if (e.data.byteLength % 2) return; const [k, n, ...v] = new Int16Array(e.data); if (older(n, c.last[k]) || n === c.last[k]) return; c.last[k] = n; if (mode === 'join' || c.data) quickFns.forEach(f => f(c.data?.pid, k, v, n)); return; }
        const m = new Float64Array(e.data);
        if (m.length === 1) { if (mode === 'host') { try { d.send(m); } catch {} } else { const t = now(), ms = t - m[0]; if (ms >= 0 && ms < 5000) { c.pong = t; c.low = Math.min(ms, (c.low ?? ms) + 1); c.loss = (c.loss || 0) * .9 + Math.min(3, c.out - 1) * .1; c.out = 0; sure(c, t); } } }
        else if (mode === 'host' && c.data) aimFns.forEach(f => f(c.data.pid, [...m]));
      };
    } catch {}
    try { const f = c.link.peerConnection.createDataChannel('film', { negotiated: true, id: 78, ordered: true }); c.part = ''; c.film = f; f.onmessage = e => { if (conns.get(c.key) !== c || mode !== 'join' || typeof e.data !== 'string') return; heard(c); c.part += e.data.slice(1); if (e.data[0] === '0') { const m = c.part; c.part = ''; filmFns.forEach(g => g(m)); } }; } catch {}
  }
  // Phones only: the state of the game for everyone who draws it on their own phone. news: what changed, all(): everything, for a phone that is new or was too far behind.
  // g: a phone only gets it once it has this game's files (fw in what it says). Long messages go in pieces; 0 in front is the last one.
  function film(g, no, news, all) {
    let whole = null; for (const c of conns.values()) {
      const f = c.film, w = String(c.data?.fw || ''), k = no + '/' + w; if (!f || f.readyState !== 'open' || c.mute || !w.startsWith(g + ':')) continue;
      if (c.filmed === k && f.bufferedAmount > 120000) c.filmed = 0; const old = c.filmed === k; if (!old && f.bufferedAmount > 6000) continue; c.filmed = k;
      const m = old ? news : whole ||= all(); try { for (let i = 0; i < m.length || !i; i += 15000) f.send((i + 15000 < m.length ? '1' : '0') + m.slice(i, i + 15000)); } catch { c.filmed = 0; }
    }
  }
  const works = (c, t) => t - c.pong < (c.link.detour ? 3000 : 1500), sure = (c, t) => { const v = works(c, t) ? 1 : 0; if ((mine.fl || 0) !== v) { mine = { ...mine, fl: v }; queue(); } };
  const ping = (c, t, gap = 300) => { const d = c.fast; if (d && d.readyState === 'open' && t - c.ping > gap) { c.ping = t; c.out = (c.out || 0) + 1; try { d.send(new Float64Array([t])); } catch {} } };
  const small = (d, k, v) => { const a = [k, seqs[k], ...v]; if (a.length % 4 === 0) a.push(0); d.send(new Int16Array(a)); }, count = k => { seqs[k] = seqs[k] + 1 & 32767; };
  const send = (d, f) => { try { if (d.readyState === 'open' && !(d.bufferedAmount > 500)) f(); } catch {} };
  // Says whether the big screen is sure to get it; if not, it has to go the usual way as well.
  // A shot carries two numbers more, and goes three times: a lost one would come much too late.
  function aim(q, shot) {
    const c = first(), d = c?.fast; if (!d || d.readyState !== 'open' || shot && !(c.news > 1)) return false; const t = now(), m = new Float64Array([...q, (c.low || 0) / 2, ...(shot || [])]), go = () => send(d, () => d.send(m));
    ping(c, t); go(); if (shot && !c.link.detour) { setTimeout(go, 28); setTimeout(go, 70); } return works(c, t);
  }
  // How often moves go out: 60 times a second on good Wi-Fi, 40 if messages get lost or take long, 20 if they take very long. A weak connection copes better with fewer.
  const pace = c => c.link.detour ? 33 : c.low > 120 ? 50 : c.low > 45 || c.loss > .03 ? 24 : 14;
  // Where a thumb, a student, a racket or a wheel is.
  // hot = 1: a big move, which goes at once. hot = 2: a button or a swing, which goes at once and twice more in case it gets lost. Says the same as aim().
  const held = {};
  function quick(k, v, hot = 0) {
    const c = first(), d = c?.fast; if (!d || d.readyState !== 'open' || !(c.news > 1)) return false; const t = now(), h = held[k] ||= { at: -1e9, tm: 0, more: 0 }, gap = pace(c);
    const go = () => { clearTimeout(h.tm); h.tm = 0; h.at = now(); count(k); send(d, () => small(d, k, h.v)); if (h.more > 0) { h.more--; h.tm = setTimeout(go, Math.max(28, gap)); } };
    h.v = v; ping(c, t); if (hot > 1 && !c.link.detour) h.more = 2; if (hot > 1 || t - h.at >= (hot ? 12 : gap - 2)) go(); else h.tm ||= setTimeout(go, gap - (t - h.at)); return works(c, t);
  }
  // From the big screen to every phone whose quick lane works
  function places(k, v) { count(k); for (const c of conns.values()) if (c.fast && !c.mute && c.news > 1 && c.data?.fl) send(c.fast, () => small(c.fast, k, v)); }

  /* ---------- coming and going ---------- */
  const drop = c => { if (conns.get(c.key) === c) { conns.delete(c.key); if (mode === 'join') { mine = { ...mine, fl: 0 }; if (!c.cutT) since = now(); beat.t = Math.min(beat.t || 0, now() - 2600); } tell(); if (mode === 'join') setUp(false); } try { c.link.close(); } catch {} };

  const num = l => +l?.metadata?.n || 0, untry = l => { const i = lines.findIndex(q => q.link === l); if (i >= 0) lines.splice(i, 1); };
  function wire(link, key) {
    const c = { link, key, data: null, seen: now(), said: 0 }; /* see around() for link.detour */
    link.on('open', () => {
      const o = conns.get(key), far = link.detour || 0, other = o && o !== c && o.link.open; untry(link);
      // Two lines to the same side: both must keep the same one. A direct line beats the detour, unless the phone took the detour because the direct one broke (x). Else the one that was dialled last. Pages from before that carry no number: there the first line stays
      if (other && (far !== (o.link.detour || 0) ? far && !link.metadata?.x : num(link) && num(o.link) ? num(link) < num(o.link) : mode === 'join' || now() - o.seen < 3000)) return link.close();
      if (mode === 'host' && !o && conns.size >= MAX) { const z = [...conns.values()].find(z => z.mute); if (!z) return link.close(); drop(z); }
      // Who it is stays known, so nobody seems gone for a moment. The detour ends a little after the direct line took over: what is still on its way comes in
      if (o && o !== c) { c.data = o.data; conns.delete(key); const z = o.link, bye = () => { try { z.close(); } catch {} }; if (z.detour && !far) setTimeout(bye, 1500); else bye(); }
      c.seen = now(); conns.set(key, c); full(c); lane(c); if (mode === 'join') { if (far) wasFar = 1; else if (hop && hop !== o?.link) hop.close(); note(far ? 'far' : 'near'); }
      if (mode === 'join') { everJoined = true; setUp(true); if (!far) setTimeout(() => { if (conns.get(key) === c) for (const q of [...lines]) { untry(q.link); try { q.link.close(); } catch {} } }, 1500); } // tries that are still on their way are not needed any more
    });
    // Browsers from 2019 (Samsung TVs of 2021) never say that a phone's line is open when it came in open. Then it is said here, at the latest with the first message.
    const late = () => { const d = link.dataChannel, f = d?.onopen; if (!link.open && d?.readyState === 'open' && f) { d.onopen = null; f.call(d); } };
    if (mode === 'host') link.peerConnection?.addEventListener('datachannel', () => setTimeout(late, 30));
    link.on('data', m => {
      if (mode === 'host' && !link.open) late();
      heard(c);
      if (conns.get(key) !== c || !m) return;
      if (isO(m.u) && c.data) { c.data = merge(c.data, m.u); return tell(); }
      if (typeof m.d !== 'object' || !m.d) return;
      const fresh = !c.data; c.data = m.d; if (m.n) c.news = +m.n || 1; // the other side understands messages with only the changes
      // the same phone coming back on a new connection replaces its old one
      if (mode === 'host' && m.d.pid) for (const o of [...conns.values()]) if (o !== c && o.data && o.data.pid === m.d.pid) drop(o);
      tell(); if (fresh) queue(); // now it is known who this is, so it can get its own view
    });
    // On the detour the first sign of life after a gap is a question or an answer, not yet a message
    link.on('alive', () => heard(c));
    // A message got lost on the detour. mine: one that was for this side, so half of something may be here. Else the other side misses something, and gets everything once more
    link.on('hole', mine => { if (mine) c.part = ''; else { c.was = null; c.filmed = 0; queue(); } });
    const end = () => { const q = lines.find(q => q.link === link); if (q) missed(q); drop(c); }; link.on('close', end); link.on('error', end);
    return c;
  }

  // On mobile data a line can take many seconds, so a try gets eleven. But a try that began while the Wi-Fi was away never gets anywhere,
  // so a fresh one starts next to it: up to three at once when the line was lost a moment ago, two at the start, and one later on, to go easy on everyone
  const most = () => { const t = now() - since; return everJoined ? t < 45000 ? 3 : 1 : t < 20000 ? 2 : 1; };
  const ice = c => c.link.peerConnection?.iceConnectionState, cut = c => c.link.detour ? !!c.mute || c.link.lost || now() - c.seen > 5000 : now() - c.seen > 2400 && (/^(disconnected|failed)$/.test(ice(c)) || c.gotT > 0 && now() - c.gotT > 1900), lone = () => { const c = first(); return !c || cut(c); };
  // Is a silent screen only busy, or is the line dead? On a line that lives, the browser over there still answers by itself, so bytes keep coming in. The browser's own verdict takes six seconds
  const look = async c => { try { let b = 0; (await c.link.peerConnection.getStats()).forEach(r => { if (r.type === 'transport' || r.type === 'candidate-pair') b += r.bytesReceived || 0; }); if (b && b !== c.got) { c.got = b; c.gotT = now(); } } catch {} };
  // Somebody who comes back quickly gets no new welcome from the service, which still has the old line in its books. The new one works all the same
  const served = () => !!peer && !peer.destroyed && !peer.disconnected && (peer.open || known && peer.socket?._socket?.readyState === 1);
  // No direct way after some seconds, though the other side answers: the detour, next to the tries that are still on their way
  let hop = null, hopT = 0, wasFar = 0; /* it was the way last time: then it starts sooner */ const hops = new Set();
  function around() {
    const c = first(); if (mode !== 'join' || hop && hop !== c?.link || !lone() || !served() || !Detour.can() || now() - hopT < 6000) return; hopT = now(); const to = PREFIX + code, n = ++turn, r = run, x = c ? 1 : 0; /* x: there is a line, but a broken one */
    const h = hop = Detour.link(to, { n, x }, null, v => { if (r !== run || hop !== h || !served()) return h.close(); const q = peer.connect(to, { serialization: 'json', reliable: true, metadata: { n: ++turn, v, x } }); if (q) { lines.push({ link: q, t: now() }); wire(q, to); } }); h.on('may', lone); wire(h, to); h.on('close', () => { if (hop === h) hop = null; });
  }
  // The other side answers, and still there is no direct line after a moment
  const stuck = () => { const n = now(); if (mode === 'join' && lone() && lines.some(q => n - q.t > (self.DETOUR_AT || (wasFar || first() ? 600 : 1500)) && q.link.peerConnection?.remoteDescription)) around(); };
  function dial(fresh) {
    if (mode !== 'join' || !served()) return; const c = first(), l = lines[lines.length - 1], t = now(); if (c && !cut(c)) return;
    if (l && (t - l.t < (fresh ? 900 : 3400) || !fresh && lines.length >= most())) return;
    while (lines.length > 2) { const q = lines.shift(); try { q.link.close(); } catch {} }
    const to = PREFIX + code, link = peer.connect(to, { serialization: 'json', reliable: true, metadata: { n: ++turn } }); if (!link) return; lines.push({ link, t });
    wire(link, to); setTimeout(stuck, 1520);
  }
  // A try that came to nothing. Did the other side answer? Then there is no way from one network to the other. If not, it is asleep, or this phone's own line to the service is dead
  function missed(q) {
    untry(q.link); const heard = !!q.link.peerConnection?.remoteDescription; try { q.link.close(); } catch {} beat.t = now() - 2000;
    if (!q.none && mode === 'join' && lone()) { if (!conns.size) note(heard && (!everJoined || now() - since > 25000) ? 'blocked' : 'asleep'); if (heard) around(); else renew(); }
  }
  // A new line to the connection service under the same name. Games that are running don't notice
  function renew(now1) { if (!peer || peer.destroyed) return; try { if (!peer.disconnected) { if (!peer.open && !now1) return; peer.disconnect(); } peer.reconnect(); } catch {} beat.h = now(); const p = peer, r = run; let i = 0; const go = () => { if (r !== run || p !== peer || ++i > 40) return; if (!served()) return setTimeout(go, 150); dial(1); if (everJoined && (wasFar || first())) around(); /* a line that was there broke: the detour starts at the same time */ }; if (mode === 'join') setTimeout(go, 150); }

  // How two devices find a way to each other. The two relays are PeerJS's own, and reported gone by many; they stay in case they come back. A relay of our own can be added as self.RELAY = [{ urls, username, credential }]
  const ICE = () => ({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }, ...(self.RELAY || [])] });
  // The service knows this tab by its token, so after a reload it gets its own code back at once
  const token = () => { try { let t = sessionStorage.getItem('ca-tok'); if (!t) sessionStorage.setItem('ca-tok', t = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)); return { token: t }; } catch { return {}; } };
  const opts = () => ({ debug: 0, config: ICE(), ...(mode === 'host' ? token() : {}), ...(self.PEER_OPTS || {}) }), need = async () => { if (!self.Peer && self.getPeer) await self.getPeer(); };
  // While a player is still typing their name, the phone already gets its line to the connection service
  let spare = null;
  async function warm() {
    try { await need(); } catch { return; } if (mode || spare || !self.Peer) return;
    const p = spare = new Peer(opts()), off = () => { if (spare === p) { spare = null; try { p.destroy(); } catch {} } }; p.on('error', off); p.on('disconnected', off);
  }
  async function open() {
    const r = ++run, live = () => r === run, again = ms => setTimeout(() => { if (live()) open(); }, ms);
    if (peer) { try { peer.destroy(); } catch {} }
    conns.clear(); lines = []; known = false; let had = false;
    try { await need(); } catch { if (live()) { note('offline'); again(3000); } return; } if (!live()) return;
    const old = spare; spare = null; if (mode === 'host') { try { old?.destroy(); } catch {} } peer = mode === 'host' ? new Peer(PREFIX + code, opts()) : old && !old.destroyed ? old : new Peer(opts());
    const ready = v => { if (!live()) return; id = v; tries = 0; known = true; if (had) note('ok'); had = true; if (mode === 'host') { setUp(true); tell(); } else dial(1); }; peer.on('open', ready); if (peer.open) ready(peer.id);
    peer.on('connection', l => { if (!live() || mode !== 'host') return; wire(l, l.peer); const v = l.metadata?.v; if (v && Detour.can() && Detour.fine(v) && !hops.has(v.t)) { hops.add(v.t); if (hops.size > 60) hops.clear(); wire(Detour.link(l.peer, { n: num(l), x: l.metadata.x }, v), l.peer); } });
    peer.on('disconnected', () => { if (live() && !peer.destroyed) setTimeout(() => { if (live() && peer.disconnected && !peer.destroyed) peer.reconnect(); }, 1500); });
    peer.on('error', e => {
      if (!live()) return;
      if (e.type === 'peer-unavailable') {
        const heard = q => q.link.peerConnection?.remoteDescription; if (lines.some(heard)) return; // it did answer, so this is about an older try
        for (const q of [...lines]) if (lines.length < 2 || now() - q.t > 4500) { q.none = 1; missed(q); } if (everJoined) return;                    // the screen went away: the timer below keeps trying
        // Perhaps the first phone is only away for a moment, to send the link. So this goes on for a while
        lostT ||= now(); if (now() - lostT < 120000) return note('missing'); note('gone'); return stop();
      }
      // The line to the service broke, but it had been there. It is made anew from 'disconnected'; the games go on, they don't need it
      if (had && !peer.destroyed && e.type !== 'browser-incompatible') { if (!conns.size && e.type !== 'webrtc') note('offline'); return; }
      if (e.type === 'unavailable-id') {           // our own code from before a reload is freed after a moment
        if (++tries < 4) return again(1500);
        tries = 0; code = onNewCode(); return again(0);
      }
      if (e.type === 'browser-incompatible') return note('unsupported');
      if (mode === 'host' ? !up : !conns.size) note('offline');
      if (peer.destroyed || !peer.open) again(4000);
    });
  }

  function beat() {
    const n = now(), slept = n - (beat.at || n) > 2500; beat.at = n; for (const q of [...lines]) { if (slept) q.t += 2000; if (n - q.t > 11000) missed(q); }
    stuck();
    // On the detour: now and then another try for the direct line. If it comes through, it takes over by itself
    { const c = mode === 'join' && first(); if (c && c.link.detour && !cut(c) && served() && n - (c.again || c.born || (c.born = n)) > 20000 && (c.agains || 0) < 8 && !lines.length) { c.again = n; c.agains = (c.agains || 0) + 1; const to = PREFIX + code, link = peer.connect(to, { serialization: 'json', reliable: true, metadata: { n: ++turn } }); if (link) { lines.push({ link, t: n }); wire(link, to); } } }
    // Neither open nor closed for long: that line to the service hangs
    if (!peer || served() || peer.destroyed || peer.disconnected) beat.h = n; else if (n - beat.h > (everJoined ? 5000 : 8000)) { beat.h = n; try { peer.disconnect(); } catch {} renew(); }
    for (const c of [...conns.values()]) { if (slept) c.seen = Math.max(c.seen, n - STALE + 2600); /* this phone itself was busy: what came meanwhile is still waiting to be read */ const q = n - c.seen, far = c.link.detour, max = mode === 'host' && c.data?.fw && !c.data.fr ? 20000 : far && !c.link.way ? STALE : far || /^(connected|completed)$/.test(ice(c)) ? mode === 'host' ? 10000 : 15000 : STALE; /* busy building a 3D world, or a busy device on a line that is fine: a little longer */
      if (q > (far ? 60000 : max)) drop(c); else { if (far && !c.mute && q > max) mute(c); if (n - c.said > 900) sendTo(c, { b: 1 }); if (mode === 'join') { ping(c, n); if (c.fast) sure(c, n); } } }
    // The line broke, but nobody said goodbye: the Wi-Fi went, or the phone is on another network now. Look for a new way at once, next to the old one, which may still come back
    if (mode === 'join' && first()) { const c = first(); if (n - c.seen > 1900) look(c); else c.got = c.gotT = 0; }
    if (mode === 'join' && first() && cut(first())) { if (!first().cutT) { first().cutT = since = n; renew(); } else dial(); } else if (mode === 'join' && first()) first().cutT = 0;
    if (mode === 'join' && !conns.size && served() && n - (beat.t || 0) > 3000) { beat.t = n; dial(); } else if (peer?.disconnected && !peer.destroyed && n - (beat.r || 0) > 4000) { beat.r = n; renew(); }
  }
  function begin(m, c) { stop(); mode = m; code = c; everJoined = false; tries = 0; lostT = 0; since = beat.t = beat.at = beat.h = now(); open(); timer = setInterval(beat, 1000); }
  function stop() { run++; clearInterval(timer); mode = null; try { hop?.close(); } catch {} hop = null; hopT = -1e9; wasFar = 0; hops.clear(); for (const q of lines) { try { q.link.close(); } catch {} } lines = []; for (const c of conns.values()) { try { c.link.close(); } catch {} } conns.clear(); if (peer) { try { peer.destroy(); } catch {} } peer = null; id = 'me'; setUp(false); tell(); }
  // A phone that was locked, or lost its Wi-Fi for a moment, checks at once whether the link is still alive instead of waiting to find out
  function back(e) {
    if (document.hidden) { hidT = Date.now(); return; } if (!mode || !peer) return; const gone = hidT ? Date.now() - hidT : 0; hidT = 0; /* a phone's own clock may stand still while it sleeps */
    // While a phone is in another app (to send the link, say), its line to the service dies without a word
    if (peer.disconnected || gone > 5000 || e?.type === 'online') { since = now(); /* a way around that was being made meanwhile goes nowhere */ if (hop && !hop.open && now() - hopT > 1500) hop.close(); if (!hop) hopT = -1e9; renew(e?.type === 'online'); } for (const c of [...conns.values()]) { if (mode === 'join' && c.link.detour && gone > 55000) { drop(c); continue; } /* the other side has given it up by now: join anew */ c.link.wake?.(); if (e?.type === 'online') c.again = c.agains = 0; } if (mode !== 'join') return;
    const c = first(), t = now(); if (!c) { beat.t = Math.min(beat.t || 0, t - 2600); return; } if (t - c.seen < 1500) return; c.seen = Math.max(c.seen, t - STALE + 2600); sendTo(c, { b: 1 }); ping(c, t, 0);
  }

  addEventListener('pagehide', () => { for (const c of conns.values()) { try { c.link.close(); } catch {} } });
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  addEventListener('online', back); self.document?.addEventListener?.('visibilitychange', back);

  return {
    host: (c, fn) => { onNewCode = fn; begin('host', c); },
    join: c => begin('join', c), warm,
    leave: stop,
    onNote: f => { note = f; },
    async presence(p) { mine = { ...mine }; for (const k in p) { if (p[k] === null) delete mine[k]; else mine[k] = p[k]; } queue(); },
    peers,
    aim, onAim: f => { aimFns.push(f); },
    quick, places, onQuick: f => { quickFns.push(f); }, older, seqs: () => seqs.slice(), film, onFilm: f => { filmFns.push(f); },
    view: f => { view = f; },
    relays: () => Detour.score.join(' of '),
    // 1: this phone goes the long way round
    far: () => first()?.link.detour || 0,
    roads: () => [...conns.values()].map(c => c.link.roads || 0),
    // The quickest round trip lately, in ms: a busy computer answers late now and then, a slow connection every time
    delay: () => first()?.low || 0,
    onPeers: f => { peerFns.push(f); tell(); },
    onConnection: f => { upFns.push(f); f(up); }
  };
})();
