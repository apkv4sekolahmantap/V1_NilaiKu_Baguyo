/* E_NilaiKu Baguyo — Mesin Template e-Rapor (f_nilai__kelas__mapel.xlsx)
   • parse : baca template kosong dari e-Rapor (siswa, NISN, ID internal, daftar TP)
   • fill  : isi kolom NILAI RAPOR + T/R pada berkas ASLI (struktur, ID tersembunyi, validasi, proteksi tidak disentuh)
   • decideTR / validate : aturan ketercapaian TP agar lolos validasi e-Rapor
   Bergantung pada JSZip (global), DOMParser & XMLSerializer (browser). */
(function (root) {
  const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const colNum = s => { let n = 0; for (const c of s) n = n * 26 + c.charCodeAt(0) - 64; return n; };
  const colName = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  const splitRef = r => { const m = /^([A-Z]+)(\d+)$/.exec(r); return { c: m[1], r: +m[2] }; };
  const txt = el => { let s = ''; for (const t of el.getElementsByTagNameNS(NS, 't')) s += t.textContent; return s; };

  async function openZip(buf) {
    const zip = await JSZip.loadAsync(buf);
    const wb = await zip.file('xl/workbook.xml').async('string'), rels = await zip.file('xl/_rels/workbook.xml.rels').async('string');
    const rid = /<sheet [^>]*r:id="([^"]+)"/.exec(wb); if (!rid) throw new Error('Berkas bukan lembar kerja Excel yang valid.');
    const relRe = new RegExp('<Relationship [^>]*Id="' + rid[1] + '"[^>]*>'), rel = relRe.exec(rels); const tg = rel && /Target="([^"]+)"/.exec(rel[0]);
    if (!tg) throw new Error('Struktur berkas Excel tidak dikenali.');
    const path = tg[1].replace(/^\//, '').replace(/^(?!xl\/)/, 'xl/');
    return { zip: zip, sheetPath: path };
  }
  const P = s => new DOMParser().parseFromString(s, 'application/xml');
  async function loadSst(zip) {
    const f = zip.file('xl/sharedStrings.xml'); if (!f) return { list: [], doc: null };
    const doc = P(await f.async('string')), list = []; for (const si of doc.getElementsByTagNameNS(NS, 'si')) list.push(txt(si));
    return { list: list, doc: doc };
  }
  function cellMap(doc, sst) {
    const m = {};
    for (const c of doc.getElementsByTagNameNS(NS, 'c')) {
      const v = c.getElementsByTagNameNS(NS, 'v')[0]; let val = null;
      if (c.getAttribute('t') === 'inlineStr') val = txt(c); else if (v) { val = v.textContent; if (c.getAttribute('t') === 's') val = sst.list[+val]; else if (c.getAttribute('t') !== 'str' && val !== '' && !isNaN(+val)) val = +val; }
      if (val !== null && val !== '') m[c.getAttribute('r')] = val;
    }
    return m;
  }
  const clean = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

  /** Baca struktur template. Mengembalikan meta ringan (aman disimpan ke server). */
  async function parse(buf) {
    const { zip, sheetPath } = await openZip(buf), sst = await loadSst(zip), doc = P(await zip.file(sheetPath).async('string')), m = cellMap(doc, sst);
    const title = clean(m.A1), mm = /RAPOR\s+(.+?),\s*KELAS\s+(.+)$/i.exec(title);
    let hdr = 0; for (let r = 1; r <= 12; r++) if (clean(m['E' + r]).toUpperCase() === 'NISN') { hdr = r; break; }
    if (!hdr) throw new Error('Ini bukan template import nilai e-Rapor (kolom NISN tidak ditemukan di baris judul).');
    let kodeRow = 0; for (let r = hdr; r <= hdr + 5; r++) if (/^TP/i.test(clean(m['H' + r]))) { kodeRow = r; break; }
    if (!kodeRow) throw new Error('Kolom Tujuan Pembelajaran (TP.xxx) tidak ditemukan pada template.');
    const tp = []; for (let c = 8; c < 60; c++) { const k = clean(m[colName(c) + kodeRow]); if (!k || /^(TR|OP|NILAI)$/i.test(k)) break; tp.push({ kode: k, id: clean(m[colName(c) + (kodeRow - 2)]), desk: clean(m[colName(c) + (kodeRow - 1)]), col: colName(c) }); }
    const rows = []; for (let r = kodeRow + 1; r < kodeRow + 400; r++) {
      const nisn = clean(m['E' + r]), nama = clean(m['F' + r]); if (!nisn && !nama) break;
      const tr = {}; tp.forEach(t => { const v = clean(m[t.col + r]).toUpperCase(); tr[t.kode] = v === 'T' || v === 'R' ? v : ''; });
      rows.push({ r: r, nisn: nisn, nama: nama, B: clean(m['B' + r]), C: clean(m['C' + r]), D: clean(m['D' + r]), nilai: typeof m['G' + r] === 'number' ? m['G' + r] : '', tr: tr });
    }
    if (!rows.length) throw new Error('Template tidak berisi siswa.');
    return { title: title, mapel: mm ? clean(mm[1]) : '', kelas: mm ? clean(mm[2]) : '', tp: tp, rows: rows, row2: { B1: clean(m.B1), B2: clean(m.B2), C2: clean(m.C2), D2: clean(m.D2) } };
  }

  /** Nilai valid menurut aturan e-Rapor (rumus lembar + catatan validasi). */
  function validate(nilai, trVals) {
    if (nilai === '' || nilai === null || nilai === undefined) return { valid: false, reason: 'Nilai rapor belum ada' };
    const n = +nilai; if (!(n >= 1 && n <= 100) || n !== Math.round(n)) return { valid: false, reason: 'Nilai harus bilangan bulat 1–100' };
    let R = 0, T = 0; (trVals || []).forEach(v => { if (v === 'R') R++; else if (v === 'T') T++; });
    if (n === 100) { if (R > 0) return { valid: false, reason: 'Nilai 100 tidak boleh ada R' }; if (T < 1) return { valid: false, reason: 'Belum ada T' }; return { valid: true, reason: '' }; }
    if (R < 1) return { valid: false, reason: 'Belum ada R' }; if (T < 1) return { valid: false, reason: 'Belum ada T' };
    return { valid: true, reason: '' };
  }

  /** Tentukan T/R tiap TP dari persentase penguasaan. persen: {kode: 0..100|null}. */
  function decideTR(kodes, persen, nilai, opt) {
    opt = opt || {}; const hi = opt.optimal == null ? 80 : +opt.optimal, lo = opt.perlu == null ? 70 : +opt.perlu, tr = {}, warn = []; kodes.forEach(k => tr[k] = '');
    const has = k => persen && persen[k] !== null && persen[k] !== undefined && persen[k] !== '';
    kodes.forEach(k => { if (has(k)) { if (+persen[k] >= hi) tr[k] = 'T'; else if (+persen[k] < lo) tr[k] = 'R'; } });
    const p = k => has(k) ? +persen[k] : null, order = kodes.slice(), anyData = kodes.some(has);
    const byLow = order.slice().sort((a, b) => (p(a) === null ? 101 : p(a)) - (p(b) === null ? 101 : p(b))), byHigh = order.slice().sort((a, b) => (p(b) === null ? -1 : p(b)) - (p(a) === null ? -1 : p(a)));
    const cnt = v => kodes.filter(k => tr[k] === v).length, n = Math.round(+nilai);
    if (!anyData && kodes.length) warn.push('Butir soal belum dipetakan ke TP — T/R ditebak, mohon periksa.');
    if (n === 100) { kodes.forEach(k => { if (tr[k] === 'R') tr[k] = ''; }); if (!cnt('T') && kodes.length) tr[byHigh[0]] = 'T'; }
    else {
      if (!cnt('R') && kodes.length) tr[byLow.find(k => tr[k] !== 'T') || byLow[0]] = 'R';
      if (!cnt('T') && kodes.length > 1) tr[byHigh.find(x => tr[x] !== 'R') || byHigh[0]] = 'T';
      if (kodes.length < 2) warn.push('Mapel hanya punya satu TP: R dan T tidak dapat sekaligus terpenuhi.');
      else if (!cnt('T') || !cnt('R')) warn.push('Aturan T/R belum terpenuhi — ubah manual.');
    }
    return { tr: tr, warn: warn };
  }

  /** Isi berkas ASLI. data = { nilai: {nisn: angka}, tr: {nisn: {kode: 'T'|'R'|''}} } → Uint8Array .xlsx */
  async function fill(buf, data) {
    const { zip, sheetPath } = await openZip(buf), sst = await loadSst(zip), meta = await parse(buf), doc = P(await zip.file(sheetPath).async('string'));
    const sd = doc.getElementsByTagNameNS(NS, 'sheetData')[0], rowEl = {}; for (const r of sd.getElementsByTagNameNS(NS, 'row')) rowEl[+r.getAttribute('r')] = r;
    const sstIdx = v => { let i = sst.list.indexOf(v); if (i >= 0) return i; if (!sst.doc) throw new Error('sharedStrings.xml tidak ada'); const si = sst.doc.createElementNS(NS, 'si'), t = sst.doc.createElementNS(NS, 't'); t.textContent = v; si.appendChild(t); sst.doc.documentElement.appendChild(si); sst.list.push(v); return sst.list.length - 1; };
    function cell(r, col) {
      const ref = col + r, row = rowEl[r]; if (!row) return null; let c = null; for (const x of row.getElementsByTagNameNS(NS, 'c')) if (x.getAttribute('r') === ref) { c = x; break; }
      if (!c) { c = doc.createElementNS(NS, 'c'); c.setAttribute('r', ref); const nxt = Array.from(row.getElementsByTagNameNS(NS, 'c')).find(x => colNum(splitRef(x.getAttribute('r')).c) > colNum(col)); nxt ? row.insertBefore(c, nxt) : row.appendChild(c); }
      return c;
    }
    const clear = c => { while (c.firstChild) c.removeChild(c.firstChild); c.removeAttribute('t'); };
    const setNum = (c, v) => { clear(c); const e = doc.createElementNS(NS, 'v'); e.textContent = String(v); c.appendChild(e); };
    const setStr = (c, v) => { clear(c); c.setAttribute('t', 's'); const e = doc.createElementNS(NS, 'v'); e.textContent = String(sstIdx(v)); c.appendChild(e); };
    const setCache = (c, v, isStr) => { const f = c.getElementsByTagNameNS(NS, 'f')[0]; if (!f) return; let e = c.getElementsByTagNameNS(NS, 'v')[0]; if (!e) { e = doc.createElementNS(NS, 'v'); c.appendChild(e); } e.textContent = String(v); if (isStr) c.setAttribute('t', 'str'); };
    let n = 0, lewat = [];
    meta.rows.forEach(s => {
      const nv = data.nilai ? data.nilai[s.nisn] : undefined, tr = data.tr ? data.tr[s.nisn] : undefined; if (nv === undefined && !tr) { lewat.push(s.nisn); return; }
      if (nv !== undefined) { const g = cell(s.r, 'G'); if (nv === '' || nv === null) clear(g); else setNum(g, Math.round(+nv)); }
      let R = 0, T = 0;
      meta.tp.forEach(t => { const v = tr ? tr[t.kode] : s.tr[t.kode], c = cell(s.r, t.col); if (v === 'T' || v === 'R') { setStr(c, v); v === 'R' ? R++ : T++; } else clear(c); });
      const g = nv !== undefined ? nv : s.nilai; const lc = cell(s.r, 'L'), mc = cell(s.r, 'M'), nc = cell(s.r, 'N');
      if (lc) setCache(lc, R); if (mc) setCache(mc, T);
      if (nc) { let res = ''; if (g !== '' && g !== null) { const gg = +g; res = gg === 100 ? (R > 0 ? 'Tidak Valid' : (R + T > 0 ? 'Valid' : 'Tidak Valid')) : (R === 0 ? 'Tidak Valid' : (R + T > 0 ? 'Valid' : 'Tidak Valid')); } setCache(nc, res, true); }
      n++;
    });
    zip.file(sheetPath, new XMLSerializer().serializeToString(doc));
    if (sst.doc) { const root = sst.doc.documentElement; root.setAttribute('uniqueCount', String(sst.list.length)); root.setAttribute('count', String(Math.max(+root.getAttribute('count') || 0, sst.list.length))); zip.file('xl/sharedStrings.xml', new XMLSerializer().serializeToString(sst.doc)); }
    const wbF = zip.file('xl/workbook.xml'), wb = await wbF.async('string');   // hitung ulang rumus saat dibuka
    zip.file('xl/workbook.xml', /<calcPr[^>]*\/>/.test(wb) ? wb.replace(/<calcPr([^>]*?)\/>/, (m0, a) => /fullCalcOnLoad/.test(a) ? m0 : '<calcPr' + a + ' fullCalcOnLoad="1"/>') : wb.replace('</workbook>', '<calcPr fullCalcOnLoad="1"/></workbook>'));
    const out = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    return { bytes: out, terisi: n, dilewati: lewat };
  }
  const api = { parse: parse, fill: fill, validate: validate, decideTR: decideTR, colName: colName };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ER = api;
})(typeof window !== 'undefined' ? window : globalThis);
