/* E_NilaiKu Baguyo — kalkulasi murni (tanpa DOM): nilai murni, konversi, peringkat, CSV, pencocokan isian */
(function (root) {
  const r1 = x => Math.round(x * 10) / 10, num = v => (v === '' || v === null || v === undefined || isNaN(+v)) ? null : +v;
  /** Nilai murni berbobot dari komponen yang ada (bobot dinormalkan). */
  function murni(h, p, a, w) {
    const L = [[num(h), +w.h || 0], [num(p), +w.p || 0], [num(a), +w.a || 0]]; let s = 0, t = 0;
    L.forEach(x => { if (x[0] !== null && x[1] > 0) { s += x[0] * x[1]; t += x[1]; } });
    if (!t) { const v = L.map(x => x[0]).filter(x => x !== null); return v.length ? r1(v.reduce((q, x) => q + x, 0) / v.length) : null; }
    return r1(s / t);
  }
  /** Interpolasi linear [lo,hi] → [min,maks]. jagaNaik: nilai tidak pernah turun. Selalu ≤ maks. */
  function konvInterpolasi(vals, o) {
    const v = vals.filter(x => x !== null), lo = Math.min.apply(null, v), hi = Math.max.apply(null, v), mn = +o.min, mx = +o.maks;
    return vals.map(x => { if (x === null) return null; let y = hi === lo ? Math.max(mn, Math.min(mx, x)) : mn + (x - lo) * (mx - mn) / (hi - lo); if (o.jagaNaik !== false) y = Math.max(y, x); return r1(Math.min(mx, y)); });
  }
  /** Naikkan nilai di bawah KKM mendekati KKM (pita band), urutan peringkat dijaga (tidak ada yang melompati). */
  function konvKKM(vals, o) {
    const kkm = +o.kkm, mx = +o.maks, band = Math.max(0, Math.min(+o.band || 0, mx - kkm)), below = vals.filter(x => x !== null && x < kkm), lo = below.length ? Math.min.apply(null, below) : kkm;
    let out = vals.map(x => x === null ? null : x >= kkm ? x : (kkm <= lo ? kkm : kkm + (x - lo) / (kkm - lo) * band));
    const idx = vals.map((x, i) => i).filter(i => vals[i] !== null).sort((a, b) => vals[a] - vals[b] || a - b); let prev = -1;   // monotonik terhadap nilai murni
    idx.forEach(i => { if (out[i] < prev) out[i] = prev; prev = out[i]; });
    return out.map(x => x === null ? null : r1(Math.min(mx, x)));
  }
  function konversi(vals, o) { return o.metode === 'kkm' ? konvKKM(vals, o) : konvInterpolasi(vals, o); }
  /** Peringkat kompetisi (1,2,2,4) dari total menurun. */
  function rank(tot) { const s = tot.slice().sort((a, b) => b - a); return tot.map(t => s.indexOf(t) + 1); }
  function distribusi(vals, edges) { const out = Array(edges.length - 1).fill(0); vals.forEach(v => { if (v === null) return; for (let i = 0; i < edges.length - 1; i++) if (v >= edges[i] && (v < edges[i + 1] || (i === edges.length - 2 && v <= edges[i + 1]))) { out[i]++; break; } }); return out; }
  const norm = s => String(s == null ? '' : s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9., ]/g, ' ').replace(/\s+/g, ' ').trim().replace(/,/g, '.');
  /** Cocokkan jawaban isian siswa dengan kunci + alternatif (dipisah |). */
  function cocokIsian(ans, kunci, alt) { const a = norm(ans); if (!a) return false; return [kunci].concat(String(alt || '').split('|')).map(norm).filter(Boolean).some(k => k === a); }
  function csv(text) {
    const sep = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',', rows = []; let cur = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) { const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true; else if (c === sep) { cur.push(f); f = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; cur.push(f); rows.push(cur); cur = []; f = ''; } else f += c; }
    if (f !== '' || cur.length) { cur.push(f); rows.push(cur); } return rows.filter(r => r.some(x => String(x).trim() !== ''));
  }
  const api = { murni: murni, konversi: konversi, konvInterpolasi: konvInterpolasi, konvKKM: konvKKM, rank: rank, distribusi: distribusi, cocokIsian: cocokIsian, csv: csv, r1: r1 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CALC = api;
})(typeof window !== 'undefined' ? window : globalThis);
