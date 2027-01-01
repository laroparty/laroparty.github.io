// What browsers from 2018 to 2021 lack (many TVs have one of those). Everybody else skips this.
(function () {
  var w = window, add = function (o, n, f) { if (o && !o[n]) Object.defineProperty(o, n, { value: f, writable: true, configurable: true }); };
  if (!w.globalThis) w.globalThis = w;
  var at = function (i) { i = Math.trunc(i) || 0; return this[i < 0 ? this.length + i : i]; }; add(Array.prototype, 'at', at); add(String.prototype, 'at', at); [Float32Array, Uint8Array].forEach(function (A) { add(A.prototype, 'at', at); });
  add(Array.prototype, 'flat', function (d) { d = d === undefined ? 1 : d; var o = []; this.forEach(function (v) { if (d > 0 && Array.isArray(v)) o.push.apply(o, v.flat(d - 1)); else o.push(v); }); return o; });
  add(Array.prototype, 'flatMap', function (f, t) { return this.map(f, t).flat(); });
  add(Object, 'hasOwn', function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); });
  add(Object, 'fromEntries', function (L) { var o = {}; Array.from(L).forEach(function (e) { o[e[0]] = e[1]; }); return o; });
  add(String.prototype, 'matchAll', function (r) { var L = [], m, q = new RegExp(r.source, r.flags); while ((m = q.exec(this))) { L.push(m); if (m[0] === '') q.lastIndex++; } return L[Symbol.iterator](); });
  add(String.prototype, 'trimEnd', String.prototype.trimRight); add(w, 'queueMicrotask', function (f) { Promise.resolve().then(f); });
  add(Element.prototype, 'replaceChildren', function () { this.textContent = ''; this.append.apply(this, arguments); });
  add(w.Blob && Blob.prototype, 'arrayBuffer', function () { return new Response(this).arrayBuffer(); }); add(w.Blob && Blob.prototype, 'text', function () { return new Response(this).text(); });
  // Rounded boxes, with one size for all corners or one for each
  var rr = function (x, y, a, b, r) { if (a < 0) { x += a; a = -a; } if (b < 0) { y += b; b = -b; } var R = Array.isArray(r) ? r : [r === undefined ? 0 : r]; R = R.length === 1 ? [R[0], R[0], R[0], R[0]] : R.length === 2 ? [R[0], R[1], R[0], R[1]] : R.length === 3 ? [R[0], R[1], R[2], R[1]] : R;
    var k = Math.min(1, a / (R[0] + R[1] || 1), a / (R[2] + R[3] || 1), b / (R[0] + R[3] || 1), b / (R[1] + R[2] || 1)); R = R.map(function (v) { return Math.max(0, v * k); }); var H = Math.PI / 2;
    this.moveTo(x + R[0], y); this.lineTo(x + a - R[1], y); this.arc(x + a - R[1], y + R[1], R[1], -H, 0); this.lineTo(x + a, y + b - R[2]); this.arc(x + a - R[2], y + b - R[2], R[2], 0, H); this.lineTo(x + R[3], y + b); this.arc(x + R[3], y + b - R[3], R[3], H, 2 * H); this.lineTo(x, y + R[0]); this.arc(x + R[0], y + R[0], R[0], 2 * H, 3 * H); this.closePath(); };
  add(w.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype, 'roundRect', rr); add(w.Path2D && Path2D.prototype, 'roundRect', rr);
  if (w.CSS && CSS.supports && !CSS.supports('aspect-ratio', '1')) document.documentElement.className += ' old';
})();
