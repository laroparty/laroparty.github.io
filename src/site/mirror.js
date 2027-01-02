// Phones only: one phone runs the game, and every other phone draws the same game by itself, with its own view.
// The host sends what changed in the game's state about 30 times a second. Nothing is sent as video, so every picture is sharp and little data is used.
(globalThis.MV ||= {}).mirror = 2;
const Mirror = (() => {
  // Left out at the top: effects go along only once (they move by themselves), and the rest belongs to each phone
  const SKIP = new Set(['fx', 'txt', 'spots', 'me', 'log', 'back', 'all']);
  const round = v => Number.isInteger(v) ? v : Number.isFinite(v) ? Math.round(v * 1e4) / 1e4 : [v > 0 ? 'i' : v < 0 ? '-' : 'n'];
  const same = (a, b) => a === b || Array.isArray(a) && Array.isArray(b) && a[0] === b[0];
  const small = o => { const r = {}; for (const k in o) { const v = o[k]; if (typeof v === 'number') r[k] = Math.round(v * 100) / 100; else if (typeof v === 'string' || v === true) r[k] = v; } return r; };

  /* ---------- the phone that runs the game ---------- */
  // Every object in the state gets a number. [3] means "object 3", so the same player in two lists stays one player.
  function sender(s) {
    const ids = new WeakMap(), sh = new Map(), sent = new WeakSet(); let next = 1, n = 0;
    const plain = v => { if (Array.isArray(v)) return true; const p = Object.getPrototypeOf(v); return p === Object.prototype || p === null; };
    const scan = () => {
      const out = [], seen = new Set(), todo = [s]; const id = o => { let i = ids.get(o); if (!i) ids.set(o, i = next++); return i; };
      const enc = v => { if (typeof v === 'number') return round(v); if (v === null || typeof v === 'string' || typeof v === 'boolean') return v; if (typeof v !== 'object' || !plain(v)) return undefined; const i = id(v); if (!seen.has(i)) { seen.add(i); todo.push(v); } return [i]; };
      seen.add(id(s));
      while (todo.length) {
        const o = todo.pop(), i = id(o), was = sh.get(i);
        if (Array.isArray(o)) { const e = []; for (let k = 0; k < o.length; k++) e.push(enc(o[k]) ?? null); if (!was || was.length !== e.length || e.some((v, k) => !same(v, was[k]))) { sh.set(i, e); out.push([i, 1, e]); } continue; }
        const w = was || {}, u = {}; let d = null, any = !was; if (!was) sh.set(i, w);
        for (const k in o) { if (o === s && SKIP.has(k)) continue; const e = enc(o[k]); if (e === undefined) continue; if (!(k in w) || !same(w[k], e)) { w[k] = u[k] = e; any = true; } }
        for (const k in w) if (o[k] === undefined) { delete w[k]; (d ||= []).push(k); any = true; }
        if (any) out.push(d ? [i, 0, u, d] : [i, 0, u]);
      }
      let gone = null; for (const i of sh.keys()) if (!seen.has(i)) { sh.delete(i); (gone ||= []).push(i); } return [out, gone];
    };
    const fresh = L => { const r = []; for (const f of L) if (!sent.has(f)) { sent.add(f); r.push(small(f)); } return r; };
    return {
      // What changed since the last time. h: where the game stands, z: sounds, l: marks on the floor
      next(t, h, z, l) { const [o, g] = scan(), fx = fresh(s.fx), tx = fresh(s.txt), m = { n: ++n, t: Math.round(t), h, o }; if (g) m.g = g; if (fx.length) m.f = fx.slice(0, 60); if (tx.length) m.x = tx; if (z?.length) m.z = z; if (l?.length) m.l = l; return JSON.stringify(m); },
      // Everything, for a phone that has just come
      full(t, h, b) { return JSON.stringify({ n, t: Math.round(t), h, all: s.g, np: s.ps.length, r: ids.get(s), o: [...sh].map(([i, v]) => Array.isArray(v) ? [i, 1, v] : [i, 0, v]), b }); }
    };
  }

  /* ---------- the other phones ---------- */
  // make(game, players): a game as it starts, whose values are then set. me: this phone's player, who is called 'kb' here as on any screen that is played on directly.
  function receiver({ make, me, before, sound, mark, catchUp }) {
    let s = null, objs = new Map(), q = [], cur = null, wasT = 0, wasG = 0, gap = 33, nr = null, hurt = 0;
    // How late each message came (the last twenty seconds), and how far behind to play. Late is normal now and then, so the wait is as long as nearly all of them need, less what moving on alone can hide (on).
    // It changes little by little, so nothing jumps. What comes after a long gap doesn't count: the phone slept, or the line was away
    const S = [], ON = 160; let lo = 0, L = null, want = 0, count = 0, apart = 0, then = 0, now1 = 1;
    const plan = () => { const a = [...S].sort((x, y) => x - y), b = S.slice(-300).sort((x, y) => x - y), hi = a[a.length * .99 | 0]; lo = b[0]; want = gap + 3 + Math.min(lo + 280, Math.max(b[b.length * .85 | 0], Math.min(lo + 20, hi), hi - 110)); };
    const timed = (late, now) => { if (S.length && Math.abs(late - lo) > 700) { apart ||= now; if (now - apart < 1500) return; S.length = 0; L = null; } if (apart && now - apart < 250) return; apart = 0; S.push(late); if (S.length > 600) S.shift(); if (count++ % 15 === 0 || S.length < 15) plan(); };
    const odd = { i: Infinity, '-': -Infinity, n: NaN }, dec = (v, k) => Array.isArray(v) ? typeof v[0] === 'string' ? odd[v[0]] : objs.get(v[0]) ?? null : k === 'pid' && typeof v === 'string' ? v === me ? 'kb' : v === 'kb' ? 'host' : v : v;
    function apply(m) {
      if (m.all) { s = make(m.all, m.np); s.fx = []; s.txt = []; objs = new Map([[m.r, s]]); } if (!s) return;
      for (const [i, a] of m.o) if (!objs.has(i)) objs.set(i, a ? [] : {});
      for (const [i, a, v, d] of m.o) { const o = objs.get(i); if (a) { o.length = v.length; for (let k = 0; k < v.length; k++) o[k] = dec(v[k]); } else { for (const k in v) o[k] = dec(v[k], k); if (d) for (const k of d) delete o[k]; } }
      if (m.g) for (const i of m.g) objs.delete(i); if (m.all && m.b) catchUp(s, m.b);
      if (m.f) s.fx.push(...m.f); if (m.x) s.txt.push(...m.x); if (m.l) for (const l of m.l) mark(s, l); if (m.z) for (const z of m.z) sound(z);
    }
    return {
      get s() { return s; }, get head() { return cur?.h; },
      add(text, now) { let m; try { m = JSON.parse(text); } catch { return; } if (m.all) hurt = 0; else if (nr !== null && m.n !== nr + 1) hurt = now; nr = m.n; if (hurt && now - hurt < 1500) return; if (m.all) { q = []; cur = null; if (Math.abs(now - m.t - lo) > 700) { S.length = 0; L = null; } } else if (!s && !q.length) return; timed(now - m.t, now); q.push(m); },
      // Plays what came at an even pace, a little behind, so that uneven Wi-Fi doesn't show. Gives how far it is between the last two states (0 to 1). More than 1: the next one is late, and things go on as they moved, for a moment.
      play(now) {
        if (!q.length && !cur) return 1; if (!cur) { apply(cur = q.shift()); wasT = cur.t - gap; wasG = s?.t || 0; }
        if (L === null || Math.abs(want - L) > 600) L = want; const dt = Math.min(100, now - then); then = now; L += Math.max(-.05 * dt, Math.min(.15 * dt, want - L)); const at = now - L; let k = 0;
        // far behind, as after a pause: straight to the newest
        while (q.length && (cur.t <= at || q.length > 24)) { before(s); wasT = cur.t; wasG = s.t; apply(cur = q.shift()); gap += (Math.min(80, Math.max(14, cur.t - wasT)) - gap) * .05; if (++k > 200) break; }
        return now1 = Math.max(0, Math.min(cur.t + ON, at) - wasT) / (cur.t - wasT || 1);
      },
      // The game's own clock, in between as well
      clock: u => s.t - Math.max(0, Math.min(.2, s.t - wasG)) * (1 - u), get shown() { return s ? this.clock(now1) : 0; }, stats: () => ({ jit: Math.round((L || 0) - lo), gap: Math.round(gap), q: q.length, objs: objs.size })
    };
  }
  // Long rows of the same number, such as a painted floor: value, how often, value, how often...
  const pack = a => { const r = []; for (let i = 0; i < a.length;) { let k = i; while (k < a.length && a[k] === a[i]) k++; r.push(a[i], k - i); i = k; } return r; }, unpack = (r, a) => { let i = 0; for (let k = 0; k < r.length; k += 2) { a.fill(r[k], i, i + r[k + 1]); i += r[k + 1]; } return a; };
  return { sender, receiver, pack, unpack };
})();
