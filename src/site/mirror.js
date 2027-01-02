// Phones only: one phone runs the game, and every other phone draws the same game by itself, with its own view.
// The host sends what changed in the game's state about 30 times a second. Nothing is sent as video, so every picture is sharp and little data is used.
(globalThis.MV ||= {}).mirror = 3;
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
      get s() { return s; }, get head() { return cur?.h; }, get id() { return cur?.n; },
      // Since when something is missing that never came. It lasts until everything comes anew
      get torn() { return hurt; },
      // For how long the newest state shown here was on its way or waited, beyond the quickest one. wait: how long they wait on average
      over: now => cur ? now - cur.t - lo : 0, get wait() { return L === null ? 0 : L - lo; },
      add(text, now) { let m; try { m = JSON.parse(text); } catch { return; } if (m.all) hurt = 0; else if (nr !== null && m.n !== nr + 1) hurt ||= now; nr = m.n; if (hurt && now - hurt < 6000) return; if (m.all) { q = []; cur = null; if (Math.abs(now - m.t - lo) > 700) { S.length = 0; L = null; } } else if (!s && !q.length) return; timed(now - m.t, now); q.push(m); },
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
  /* ---------- the own player, ahead of everything else ---------- */
  // Over a long way the own player would answer a third of a second late, or more. So the game goes on here by itself from the newest state that came, with what the thumbs have done since. Only the own player is drawn from that, with what that player has fired; everything and everybody else stays as it came.
  // Then the next state comes, and where the two don't agree, the difference fades away within a blink.
  const VOID = new Proxy(() => 0, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : VOID, set: () => true, apply: () => VOID }); // swallows whatever is painted on it
  function twin(s) {
    const M = new Map(), cp = o => { if (!o || typeof o !== 'object') return o; let c = M.get(o); if (c) return c; if (ArrayBuffer.isView(o)) { M.set(o, c = o.slice()); return c; } if (Array.isArray(o)) { M.set(o, c = []); for (let i = 0; i < o.length; i++) c[i] = cp(o[i]); return c; } if (o instanceof Map) return new Map(o); if (o instanceof Set) return new Set(o); if (o.getContext || o.drawImage) return VOID; const p = Object.getPrototypeOf(o); if (p !== Object.prototype && p !== null) return o; M.set(o, c = {}); for (const k in o) c[k] = cp(o[k]); return c; };
    const g = {}; M.set(s, g); for (const k in s) if (!SKIP.has(k)) g[k] = cp(s[k]); g.fx = []; g.txt = []; g.spots = null; g.live = 0; return g;
  }
  // step(s, dt): the game itself. feed(p, q, tap): gives a player what the thumbs did. act(s, p, k): a button
  function leader({ step, feed, act }) {
    const H = [], A = [], DT = 1e3 / 60, turn = k => k === 'a' || k === 'yaw' || k === 'pit' || k === 'roll', less = (k, a, b) => { const d = a - b; return turn(k) ? Math.atan2(Math.sin(d), Math.cos(d)) : d; };
    let g = null, next = null, of = null, id = null, me = -1, upTo = 0, last = 0, on = false, was = {}, is = {}, gap = {}, cost = 0, spent = 0, tired = 0, held = false, path = [], names = [], max = 260, ball = '', run = [], near = 0, at0 = null, b0 = null;
    // Chance falls the same way for the same moment, however often that moment is worked out. So a shot that scatters flies alike in every new copy
    let sd = 0; const dice = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const fail = e => { on = false; g = next = null; tired = 9; if (!self.LEAD_ERR) { self.LEAD_ERR = String(e?.stack || e).slice(0, 400); console.warn('lead', e); } };
    const pick = p => { const r = {}; for (const k of names) r[k] = p[k]; return r; };
    const go = now => {
      const luck = Math.random; Math.random = dice;
      try {
        for (let c = 0; !held && upTo + DT <= now && c < 75; c++) {
          const p = g.ps[me], from = upTo; upTo += DT; let q = H[0], tap = 0; for (const e of H) { if (e.t > upTo) break; q = e; if (e.tap && e.t > from) tap = 1; } if (q) feed(p, q, tap); was = pick(p); sd = Math.round(g.t * 60) * 7919 | 0;
          for (const e of A) if (e.t > from && e.t <= upTo) act(g, p, e.k); g.t += DT / 1e3; step(g, DT / 1e3); p.tap = 0; if (g.fx.length) g.fx.length = 0; if (g.txt.length) g.txt.length = 0; is = pick(p);
          // A new start somewhere else: where that is, only the other phone knows. So it waits here for it
          for (const k of names) if (!turn(k) && Math.abs(is[k] - was[k]) > max / 4) { is = was; held = true; } if (!held) { path.push(is); if (ball) run.push([g[ball].px, g[ball].py]); }
        }
      } finally { Math.random = luck; }
    };
    // Between two steps it goes on as it moved
    const spot = now => { const r = {}, u = Math.max(0, Math.min(1, (now - upTo) / DT)); for (const k of names) { const d = less(k, is[k], was[k]); r[k] = is[k] + (Math.abs(d) < (turn(k) ? .5 : max / 4) ? d * u : 0); } return r; };
    // The ball is in the own player's time beside the own player, in the others' time beside the others, and in between on its way
    const roll = (now, b) => { const n = run.length - 1; if (n < 1) return b; const u = near * (n + Math.max(0, Math.min(1, (now - upTo) / DT))), i = Math.min(n - 1, u | 0), [x0, y0] = run[i], [x1, y1] = run[i + 1], k = Math.hypot(x1 - x0, y1 - y0) < max / 4 ? u - i : 1; return [x0 + (x1 - x0) * k + (b[0] - run[0][0]) * (1 - near), y0 + (y1 - y0) * k + (b[1] - run[0][1]) * (1 - near)]; };
    return {
      get on() { return on; }, get cost() { return cost; }, get path() { return path; }, get game() { return on ? g : null; },
      // What the thumbs do, and every button, noted as it goes out
      note(t, q, tap) { const l = H.at(-1); if (!tap && l && l.x === q.x && l.y === q.y && l.h === q.h && l.ax === q.ax && l.ay === q.ay) return; H.push({ ...q, t, tap }); while (H.length > 2 && H[1].t < t - 1600) H.shift(); },
      press(t, k) { A.push({ t, k }); while (A[0].t < t - 1600) A.shift(); },
      // The newest state just as it came, before anything in it is moved for the picture. n: its number, want: whether it is needed
      take(s, n, want) { if (!want || tired > 3 || on && n === id && of === s) return; const t0 = performance.now(); try { next = twin(s); } catch (e) { fail(e); } spent = performance.now() - t0; },
      // i: who in it, span: for how many ms the game has to go on from there (0: not needed), base: where that player is drawn without this, m: further off than this, it jumps, b: the name of a ball in the game. Gives what to draw, or null
      at(s, n, i, now, span, base, m, b = '') {
        const dt = Math.min(100, Math.max(0, now - last)); last = now; max = m; names = Object.keys(base); if (of?.g !== s.g || me !== i) { g = null; on = false; gap = {}; near = 0; at0 = b0 = null; if (tired < 9) tired = 0; } of = s; me = i; ball = b && s[b] ? b : '';
        const had = on, B = ball ? [s[ball].px, s[ball].py] : null; let old = base, oldB = B, anew = false;
        try {
          if (on) { if (span > 1300) held = true; /* nothing has come for a long while: no further on its own */ go(now); old = spot(now); if (B) oldB = roll(now, B); }
          if (!(span > 0) || tired > 3) on = false; else if (next) {
            const t0 = performance.now(); g = next; for (const p of g.ps) { p.bot = 0; /* as the phone that runs the game sees it */ p.pid = p.pid === 'kb' ? 'me' : p.pid === 'host' ? 'kb' : p.pid; }
            upTo = now - Math.min(900, span); was = is = pick(g.ps[me]); path = [is]; if (ball) run = [[g[ball].px, g[ball].py]]; held = false; go(now); on = anew = true; id = n; cost += (performance.now() - t0 + spent - cost) * .06; if (cost > 9) { tired++; cost = 4; } // too much for this phone
          }
        } catch (e) { fail(e); } next = null;
        const cur = on ? spot(now) : base, f = Math.exp(-dt / 110), r = {}, new1 = anew || had !== on; let far = 0, left = 0;
        for (const k of names) { gap[k] = (gap[k] || 0) * f + (new1 ? less(k, old[k], cur[k]) : 0); if (!turn(k) && Math.abs(gap[k]) > max) far = 1; }
        // a new start in the game itself: straight there, not gliding across
        const wide = max / 6 * Math.max(1, dt / 25); if (b0) for (const k of names) if (!turn(k) && Math.abs(base[k] - b0[k]) > wide) far = 1; b0 = base;
        if (far) for (const k of names) gap[k] = 0; for (const k of names) { const e = gap[k] || 0; if (Math.abs(e) > (turn(k) ? .004 : max / 900)) left = 1; r[k] = cur[k] + e; }
        if (B) {
          const c = on ? roll(now, B) : B; gap.bx = (gap.bx || 0) * f + (new1 ? oldB[0] - c[0] : 0); gap.by = (gap.by || 0) * f + (new1 ? oldB[1] - c[1] : 0); if (Math.hypot(gap.bx, gap.by) > max * 1.5) gap.bx = gap.by = 0; if (Math.hypot(gap.bx, gap.by) > .3) left = 1; r.ball = at0 = [c[0] + gap.bx, c[1] + gap.by];
          // whose time it is in, from how near everybody is to it as drawn
          let d = 1e9; s.ps.forEach((p, j) => { if (j !== i && !p.out) d = Math.min(d, Math.hypot(p.px - at0[0], p.py - at0[1])); }); const mine = Math.max(0, Math.hypot(r.px - at0[0], r.py - at0[1]) - 70), his = Math.max(0, d - 70), w = on ? his / (his + mine + 1) : 0; near += (w - near) * (1 - Math.exp(-dt / 90)); if (near < .002) near = 0;
        }
        return on || left ? r : null;
      }
    };
  }
  // Long rows of the same number, such as a painted floor: value, how often, value, how often...
  const pack = a => { const r = []; for (let i = 0; i < a.length;) { let k = i; while (k < a.length && a[k] === a[i]) k++; r.push(a[i], k - i); i = k; } return r; }, unpack = (r, a) => { let i = 0; for (let k = 0; k < r.length; k += 2) { a.fill(r[k], i, i + r[k + 1]); i += r[k + 1]; } return a; };
  return { sender, receiver, leader, pack, unpack };
})();
