/* E_NilaiKu Baguyo — inti frontend: API, data lokal (instan), antrean tulis optimistik, router, UI dasar */
'use strict';
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };
const f1 = n => n === null || n === undefined || n === '' || isNaN(+n) ? '–' : (+n).toLocaleString('id-ID', { maximumFractionDigits: 1 });
const rid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const by = (a, k) => a.slice().sort((x, y) => String(x[k]).localeCompare(String(y[k]), 'id', { numeric: true }));
const num = v => (v === '' || v === null || v === undefined || isNaN(+v)) ? null : +v;

/* ───────── Ikon ───────── */
const IP = { grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>', scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10"/>',
  chart: '<path d="M3 3v18h18M7 15v-4M12 15V7M17 15v-6"/>', swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>', list: '<path d="M3 6h.01M3 12h.01M3 18h.01M8 6h13M8 12h13M8 18h13"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>', down: '<path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>', up: '<path d="M12 15V3m0 0L8 7m4-4 4 4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  pie: '<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>', db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14.4c2.2.7 3.5 2.6 3.5 5.6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>', hist: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', check: '<path d="m5 12 5 5 9-10"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>',
  print: '<path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7z"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  out: '<path d="M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M16 17l5-5-5-5M21 12H9"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4"/>',
  warn: '<path d="M12 3 2 20h20zM12 10v4M12 17h.01"/>', cap: '<path d="M2 9l10-5 10 5-10 5zM6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5"/>', ref: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8M3 21v-5h5M21 3v5h-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>', wand: '<path d="m4 20 12-12M15 5l1-2 1 2 2 1-2 1-1 2-1-2-2-1zM18 12l.7-1.4L20 10l-1.3-.6L18 8l-.7 1.4L16 10l1.3.6z"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', sheet: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M10 3v18"/>', home: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>' };
const ic = (n, c) => `<svg class="ic ${c || ''}" viewBox="0 0 24 24" aria-hidden="true">${IP[n] || ''}</svg>`;

/* ───────── API ───────── */
const API = {
  token: LS.get('enb_t') || '', perf: [],
  ok: typeof API_URL === 'string' && /^https:\/\/script\.google\.com\/(a\/[^/]+\/)?macros\/s\/[^/]+\/exec/.test(API_URL),
  async call(a, d, o) {
    o = o || {}; if (!this.ok) return { success: false, message: 'Konfigurasi belum lengkap: isi API_URL di js/config.js dengan URL /exec Web App Anda.' };
    const t0 = performance.now(), ac = new AbortController(), to = setTimeout(() => ac.abort(), o.timeout || 60000);
    try {
      const res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ a: a, d: d || {}, t: this.token }), signal: ac.signal, redirect: 'follow' });
      const j = await res.json(); const tot = Math.round(performance.now() - t0); this.perf.push({ a: a, total: tot, server: j.ms, cached: !!(j.data && j.data.cached) }); if (this.perf.length > 80) this.perf.shift();
      if (j.code === 'AUTH' && a !== 'login') { App.logout(true); }
      return j;
    } catch (e) { return { success: false, net: true, message: e.name === 'AbortError' ? 'Server terlalu lama merespons.' : 'Tidak dapat terhubung ke server. Periksa internet Anda.' }; }
    finally { clearTimeout(to); }
  },
  _in: {}, read(a, d) { const k = a + '|' + this.token + '|' + JSON.stringify(d || {}) + '|' + Q.epoch; if (this._in[k]) return this._in[k]; const p = this.call(a, d); this._in[k] = p; const rm = () => delete this._in[k]; p.then(rm, rm); return p; }
};
window.Perf = { table: () => console.table(API.perf), summary: () => { const g = {}; API.perf.forEach(p => { (g[p.a] = g[p.a] || []).push(p.total); }); const o = {}; Object.keys(g).forEach(k => o[k] = { n: g[k].length, rata_ms: Math.round(g[k].reduce((a, b) => a + b, 0) / g[k].length) }); console.table(o); } };

/* ───────── Data lokal: seluruh data pengguna di memori → pindah menu 0 ms ───────── */
const DB = { ready: false, user: null, set: {}, kelas: [], siswa: [], mapel: [], tp: [], ujian: [], kunci: [], mentah: [], konv: [], akhir: [], tps: [], tpl: [], users: [], an: {}, ver: '', jaw: {}, X: {} };
const unpack = p => (p && p.r ? p.r.map(r => { const o = {}; p.h.forEach((h, i) => o[h] = r[i]); return o; }) : []);
function ingest(b, noSave) {
  DB.user = b.user; DB.set = b.set; DB.sem = b.sem || ''; DB.ver = b.ver; DB.an = b.an || {}; DB.tpl = b.tpl || [];
  ['kelas', 'siswa', 'mapel', 'tp', 'ujian', 'kunci', 'mentah', 'konv', 'akhir', 'tps'].forEach(k => DB[k] = unpack(b[k])); DB.users = b.users ? unpack(b.users) : [];
  DB.ready = true; reindex(); if (!noSave) { if (!LS.set('enb_db', JSON.stringify(b))) LS.del('enb_db'); }
}
function reindex() {
  const X = DB.X = { siswa: {}, mapel: {}, kelas: {}, ujian: {}, kunci: {}, tp: {}, mentah: {}, konv: {}, akhir: {}, tps: {}, memo: {} };
  DB.siswa.forEach(s => X.siswa[s.ID] = s); DB.mapel.forEach(m => X.mapel[m.ID] = m); DB.kelas.forEach(k => X.kelas[k.ID] = k); DB.ujian.forEach(u => X.ujian[u.ID] = u);
  DB.kunci.forEach(k => (X.kunci[k.IDUjian] = X.kunci[k.IDUjian] || []).push(k)); Object.keys(X.kunci).forEach(i => X.kunci[i].sort((a, b) => a.No - b.No));
  DB.tp.forEach(t => (X.tp[t.MapelID] = X.tp[t.MapelID] || []).push(t)); Object.keys(X.tp).forEach(i => X.tp[i].sort((a, b) => (+a.Urut - +b.Urut) || String(a.Kode).localeCompare(String(b.Kode), 'id', { numeric: true })));
  DB.mentah.forEach(r => X.mentah[r.Kunci] = r); DB.konv.forEach(r => X.konv[r.Kunci] = r); DB.akhir.forEach(r => X.akhir[r.Kunci] = r); DB.tps.forEach(r => X.tps[r.Kunci] = r);
}
const semKey = () => DB.sem || ((DB.set.TahunAjaran || '') + ' ' + (DB.set.Semester || 'Ganjil'));   // DB.sem dikirim server = kunci yang dipakai saat menyimpan
const kk = (sid, mid) => sid + '|' + mid + '|' + semKey();
const peran = () => (DB.user && DB.user.peran) || '';
const isAdm = () => peran() === 'Superadmin' || peran() === 'Operator';
const kelasNames = () => { const s = {}; DB.kelas.forEach(k => s[k.Nama] = 1); DB.siswa.forEach(x => s[x.Kelas] = 1); return Object.keys(s).sort((a, b) => a.localeCompare(b, 'id', { numeric: true })); };
const sisKelas = k => by(DB.siswa.filter(s => s.Kelas === k && s.Status === 'Aktif'), 'Nama');   // urutan = No. Urut LJK (sama dengan server)
const bobot = m => ({ h: +m.BobotHarian, p: +m.BobotPTS, a: +m.BobotPAS });
const memo = (k, f) => { const M = DB.X.memo; return k in M ? M[k] : (M[k] = f()); };
/** Komponen otomatis dari ujian (rata-rata nilai per komponen) lalu ditimpa input manual. */
function mentahMap(mid, kelas) {
  return memo('mm|' + mid + '|' + kelas, () => {
    const out = {}, acc = {}, sem = semKey();
    DB.ujian.filter(u => u.MapelID === mid && u.Kelas === kelas && (u.Semester === sem || !u.Semester)).forEach(u => { const a = DB.an[u.ID]; if (!a) return; a.hasil.forEach(h => { if (!h[3]) return; const o = (acc[h[0]] = acc[h[0]] || {}), c = u.Komponen === 'PTS' ? 'p' : u.Komponen === 'PAS' ? 'a' : 'h'; (o[c] = o[c] || []).push(+h[2]); }); });
    const m = DB.X.mapel[mid], w = m ? bobot(m) : { h: 30, p: 30, a: 40 };
    sisKelas(kelas).forEach(s => { const o = acc[s.ID] || {}, mr = DB.X.mentah[kk(s.ID, mid)], v = { h: null, p: null, a: null }, src = { h: 'A', p: 'A', a: 'A' };
      ['h', 'p', 'a'].forEach((c, i) => { const mc = ['Harian', 'PTS', 'PAS'][i], man = mr && mr['Src' + 'HPA'[i]] === 'M' && num(mr[mc]) !== null;
        if (man) { v[c] = +mr[mc]; src[c] = 'M'; } else if (o[c]) v[c] = CALC.r1(o[c].reduce((a, b) => a + b, 0) / o[c].length); });
      out[s.ID] = { h: v.h, p: v.p, a: v.a, murni: CALC.murni(v.h, v.p, v.a, w), src: src }; });
    return out;
  });
}
/** Pasangan (mapel, kelas) yang aktif: dari ujian, daftar kelas mapel, dan nilai tersimpan. */
function pairs() {
  return memo('pairs', () => { const m = {}; const add = (mid, k) => { if (mid && k && DB.X.mapel[mid]) m[mid + '|' + k] = { mid: mid, kelas: k }; };
    DB.ujian.forEach(u => add(u.MapelID, u.Kelas)); DB.mapel.forEach(x => String(x.Kelas || '').split(',').map(s => s.trim()).filter(Boolean).forEach(k => add(x.ID, k)));
    DB.akhir.concat(DB.konv).forEach(r => { const s = DB.X.siswa[r.SiswaID]; if (s) add(r.MapelID, s.Kelas); });
    return Object.keys(m).map(k => m[k]).sort((a, b) => (a.kelas.localeCompare(b.kelas, 'id', { numeric: true })) || String(DB.X.mapel[a.mid].Nama).localeCompare(DB.X.mapel[b.mid].Nama)); });
}

/* ───────── Antrean tulis optimistik ───────── */
const Q = {
  list: [], busy: false, epoch: 0,
  push(a, d, o) { this.epoch++; this.list.push({ a: a, d: d, o: o || {}, n: 0 }); setSync('sv'); this.run(); },
  async run() {
    if (this.busy) return; this.busy = true; let bad = false;
    while (this.list.length) {
      const j = this.list[0], r = await API.call(j.a, j.d);
      if (r.net && j.n < 3) { j.n++; setSync('sv'); await new Promise(z => setTimeout(z, 1500 * j.n)); continue; }
      this.list.shift();
      if (!r.success) { bad = true; toast(r.message || 'Gagal menyimpan.', 'err'); if (j.o.fail) j.o.fail(r); }
      else { if (r.ver) DB.ver = r.ver; if (j.o.done) j.o.done(r); }
    }
    this.busy = false; setSync(bad ? 'er' : 'ok');
    if (bad) await sync(true); else { LS.set('enb_ver', DB.ver); persist(); }
  }
};
function persist() { clearTimeout(persist.t); persist.t = setTimeout(() => { try { const raw = JSON.parse(LS.get('enb_db') || 'null'); if (!raw) return; const P = (n, k) => ({ h: raw[n].h, r: DB[k].map(o => raw[n].h.map(h => o[h])) }); raw.ver = DB.ver; raw.an = DB.an; raw.set = DB.set;
  [['kelas', 'kelas'], ['siswa', 'siswa'], ['mapel', 'mapel'], ['tp', 'tp'], ['ujian', 'ujian'], ['kunci', 'kunci'], ['mentah', 'mentah'], ['konv', 'konv'], ['akhir', 'akhir'], ['tps', 'tps']].forEach(x => raw[x[0]] = P(x[0], x[1])); LS.set('enb_db', JSON.stringify(raw)); } catch (e) {} }, 600); }
function setSync(s) { const e = $('#sync'); if (!e) return; e.className = 'sync ' + s; e.querySelector('span').textContent = s === 'sv' ? 'Menyimpan…' : s === 'er' ? 'Gagal menyimpan' : 'Tersimpan'; }
/** Samakan dengan server: murah (cache server) bila versi sama; muat ulang hanya bila berubah. */
async function sync(force) {
  if (!API.token || (Q.busy || Q.list.length) && !force) return false;
  try {
    if (!force) { const r = await API.read('sync', { ver: DB.ver }); if (!r.success || r.data.same) return false; }
    const r = await API.call('boot', {}); if (!r.success) return false;
    if (r.data.user && r.data.user.wajibGanti) { DB.user = r.data.user; return false; }
    ingest(r.data); DB.jaw = {}; renderPage(false); return true;
  } catch (e) { return false; }
}
const upLocal = (arr, o, key) => { key = key || 'ID'; const i = DB[arr].findIndex(x => x[key] === o[key]); if (i >= 0) Object.assign(DB[arr][i], o); else DB[arr].push(o); reindex(); };
const delLocal = (arr, ids, key) => { key = key || 'ID'; DB[arr] = DB[arr].filter(x => ids.indexOf(x[key]) < 0); reindex(); };
function saveMaster(table, rows, after) {   // optimistik: ubah lokal dulu, simpan di latar belakang
  const arr = { Kelas: 'kelas', Siswa: 'siswa', Mapel: 'mapel', TP: 'tp' }[table]; rows.forEach(r => { if (!r.ID) r.ID = rid(); if (!r.Owner) r.Owner = DB.user.id; upLocal(arr, r); });
  Q.push('master.save', { table: table, rows: rows }, { done: after }); renderPage(true);
}

/* ───────── UI dasar ───────── */
function toast(m, t) { const e = document.createElement('div'); e.className = 'toast ' + (t || ''); e.textContent = m; $('#toasts').appendChild(e); setTimeout(() => e.remove(), t === 'err' ? 6000 : 3200); }
function modal(o) {
  closeModal(); const m = document.createElement('div'); m.className = 'mdl'; m.id = 'mdl';
  m.innerHTML = `<div class="bx ${o.lg ? 'lg' : ''}" role="dialog" aria-modal="true"><div class="hd"><h3>${o.title || ''}</h3><button class="btn gh sm ico" data-a="closeModal" aria-label="Tutup">${ic('x')}</button></div><div class="bd2">${o.body || ''}</div>${o.foot ? `<div class="ft">${o.foot}</div>` : ''}</div>`;
  m.addEventListener('mousedown', e => { if (e.target === m) closeModal(); }); document.body.appendChild(m); const f = $('input,select,textarea', m); if (f && !o.noFocus) setTimeout(() => f.focus(), 30); return m;
}
const closeModal = () => { const m = $('#mdl'); if (m) m.remove(); };
const confirmBox = (msg, ok, label, danger) => { modal({ title: 'Konfirmasi', body: `<p>${msg}</p>`, foot: `<button class="btn gh" data-a="closeModal">Batal</button><button class="btn ${danger ? 'dg' : 'pri'}" id="cfOk">${label || 'Ya, lanjutkan'}</button>` }); $('#cfOk').onclick = () => { closeModal(); ok(); }; };
const badge = (t, c) => `<span class="bd ${c || 'mu'}">${esc(t)}</span>`;
const empty = (t, i, extra) => `<div class="empty">${ic(i || 'info')}<p>${t}</p>${extra || ''}</div>`;
const opts = (arr, sel, ph) => (ph ? `<option value="">${ph}</option>` : '') + arr.map(o => { const v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(l)}</option>`; }).join('');
function download(name, blobOrBytes, type) { const b = blobOrBytes instanceof Blob ? blobOrBytes : new Blob([blobOrBytes], { type: type || 'application/octet-stream' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
const fname = s => String(s).replace(/[^\w.\-]+/g, '_').replace(/_+/g, '_');
function printDoc(html, title) { const p = $('#prt'); p.className = 'doc'; p.innerHTML = html; document.body.classList.add('pp'); const t = document.title; document.title = title || t; window.onafterprint = () => { document.body.classList.remove('pp'); p.innerHTML = ''; p.className = ''; document.title = t; window.onafterprint = null; }; setTimeout(() => print(), 120); }
async function readTable(file) {   // CSV / XLSX → baris (array of array)
  const buf = await file.arrayBuffer(), nm = file.name.toLowerCase();
  if (nm.endsWith('.csv') || nm.endsWith('.txt')) return CALC.csv(new TextDecoder('utf-8').decode(buf).replace(/^\uFEFF/, ''));
  const zip = await JSZip.loadAsync(buf), wb = await zip.file('xl/workbook.xml').async('string'), rels = await zip.file('xl/_rels/workbook.xml.rels').async('string'), rid1 = /<sheet [^>]*r:id="([^"]+)"/.exec(wb)[1];
  const tg = new RegExp('<Relationship [^>]*Id="' + rid1 + '"[^>]*>').exec(rels)[0].match(/Target="([^"]+)"/)[1], path = tg.replace(/^\//, '').replace(/^(?!xl\/)/, 'xl/');
  const P = s => new DOMParser().parseFromString(s, 'application/xml'), NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', sst = [];
  const sf = zip.file('xl/sharedStrings.xml'); if (sf) for (const si of P(await sf.async('string')).getElementsByTagNameNS(NS, 'si')) { let s = ''; for (const t of si.getElementsByTagNameNS(NS, 't')) s += t.textContent; sst.push(s); }
  const rows = [], cn = s => { let n = 0; for (const c of s) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };
  for (const r of P(await zip.file(path).async('string')).getElementsByTagNameNS(NS, 'row')) { const row = []; for (const c of r.getElementsByTagNameNS(NS, 'c')) { const v = c.getElementsByTagNameNS(NS, 'v')[0], t = c.getAttribute('t'); let val = ''; if (t === 'inlineStr') { for (const x of c.getElementsByTagNameNS(NS, 't')) val += x.textContent; } else if (v) val = t === 's' ? sst[+v.textContent] : v.textContent; row[cn(/^[A-Z]+/.exec(c.getAttribute('r'))[0])] = val; } for (let i = 0; i < row.length; i++) if (row[i] === undefined) row[i] = ''; if (row.some(x => String(x).trim() !== '')) rows.push(row); }
  return rows;
}

/* ───────── Router & aksi ───────── */
const PG = {}, ACT = {}, CHG = {}, INP = {};
const NAV = [['dashboard', 'Dashboard', 'grid'], ['ujian', 'Ujian & Soal', 'file'], ['input', 'Input & Scan', 'scan'], ['analisis', 'Analisis Soal', 'chart'], ['konversi', 'Konversi Nilai', 'swap'], ['akhir', 'Nilai Akhir', 'list'], ['rekap', 'Rekap & Leger', 'table'], ['erapor', 'Template e-Rapor', 'down'], ['laporan', 'Laporan', 'pie'], ['data', 'Data Saya', 'db'], ['pengguna', 'Pengguna', 'users', ['Superadmin', 'Operator']], ['pengaturan', 'Pengaturan', 'gear', ['Superadmin', 'Operator']], ['log', 'Log Aktivitas', 'hist', ['Superadmin', 'Operator']]];
const BNAV = ['dashboard', 'input', 'erapor', 'rekap'];
const route = () => { const h = location.hash.replace(/^#\/?/, '').split('/'); return { name: h[0] || '', arg: h[1] || '' }; };
const go = h => { if (location.hash === '#/' + h) renderPage(true); else location.hash = '#/' + h; };
function renderPage(force) {
  const root = $('#pg'); if (!root || !DB.ready) return; const r = route(), p = PG[r.name]; if (!p) return;
  if (force === false) { const a = document.activeElement; if (a && root.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return; if ($('#mdl') || $('#scan')) return; }
  const st = window.scrollY, rk = r.name + '/' + r.arg, same = renderPage.k === rk; renderPage.k = rk; root.innerHTML = p.render(r.arg) || ''; if (p.mount) p.mount(root, r.arg);
  $$('.nav a,.bnav a').forEach(a => a.classList.toggle('on', a.dataset.p === r.name)); $('#ttl').textContent = p.t; window.scrollTo(0, same ? st : 0);
}
function shell() {
  const u = DB.user, nav = NAV.filter(n => !n[3] || n[3].indexOf(u.peran) >= 0);
  $('#app').innerHTML = `<aside class="side"><div class="brand"><div class="lg">${ic('cap')}</div><div><b>${esc(DB.set.NamaApp || 'E_NilaiKu Baguyo')}</b><small>${esc(u.peran)}</small></div></div>
  <nav class="nav">${nav.map(n => `<a href="#/${n[0]}" data-p="${n[0]}" data-a="navClose">${ic(n[2])}${n[1]}</a>`).join('')}</nav>
  <div class="ta"><small>Tahun Ajaran Aktif</small><b>${esc(DB.set.TahunAjaran || '–')} • ${esc(DB.set.Semester || '')}</b></div></aside><div class="scrim" data-a="navClose"></div>
  <div class="main"><header class="top"><div class="row" style="gap:10px"><button class="btn gh ico menu-btn" data-a="navOpen" aria-label="Menu">${ic('menu')}</button><span class="ttl" id="ttl"></span></div>
  <div class="row" style="gap:14px"><div class="sync ok" id="sync"><i></i><span>Tersimpan</span></div><button class="usr" data-a="akun"><span class="meta"><b style="display:block;font-size:14px;line-height:18px">${esc(u.nama)}</b><small class="mu xs">${esc(u.peran)}</small></span><span class="av">${esc((u.nama || '?').trim().charAt(0).toUpperCase())}</span></button></div></header>
  <main class="page" id="pg"></main></div><nav class="bnav">${BNAV.map(k => { const n = NAV.find(x => x[0] === k); return `<a href="#/${k}" data-p="${k}">${ic(n[2])}<span>${n[1].split(' ')[0]}</span></a>`; }).join('')}<a href="#/data" data-p="data">${ic('db')}<span>Data</span></a></nav>`;
}
ACT.closeModal = closeModal; ACT.navOpen = () => document.body.classList.add('mo'); ACT.navClose = () => document.body.classList.remove('mo');
document.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (!a) return; const f = ACT[a.dataset.a]; if (f) { if (a.tagName !== 'A' || !a.getAttribute('href')) e.preventDefault(); f(a, e); } });
document.addEventListener('change', e => { const a = e.target.closest('[data-ch]'); if (a && CHG[a.dataset.ch]) CHG[a.dataset.ch](a, e); });
document.addEventListener('input', e => { const a = e.target.closest('[data-in]'); if (a && INP[a.dataset.in]) INP[a.dataset.in](a, e); });
window.addEventListener('hashchange', () => { if (document.body.classList.contains('authed')) renderPage(true); else App.start(); });

/* ───────── Siklus aplikasi ───────── */
const App = {
  async start() {
    const r = route();
    if (!API.token) { this.pub(r.name); return; }
    const cached = LS.get('enb_db'); let ok = false;
    if (cached) { try { ingest(JSON.parse(cached), true); ok = true; } catch (e) { LS.del('enb_db'); } }
    if (ok) { this.enter(); sync(false); }   // tampil instan dari cache lokal, lalu selaraskan diam-diam
    else { $('#app').innerHTML = '<div class="page"><div class="sk" style="height:120px;margin-bottom:14px"></div><div class="sk" style="height:260px"></div></div>'; document.body.classList.add('authed'); const b = await API.call('boot', {}); if (!b.success) { if (b.code !== 'AUTH') toast(b.message, 'err'); return this.logout(true); } ingest(b.data); this.enter(); }
  },
  enter() {
    document.body.classList.add('authed'); $('#pub').hidden = true; $('#app').hidden = false; $('#app').style.display = '';
    if (DB.user.wajibGanti) return this.paksaGanti();
    shell(); if (!route().name || !PG[route().name]) location.hash = '#/dashboard'; else renderPage(true); this.poll();
  },
  pub(name) { document.body.classList.remove('authed'); $('#app').hidden = true; $('#pub').hidden = false; PUB.show(name === 'masuk' || name === 'daftar' ? name : 'landing'); },
  async login(user) { API.token = user.token; LS.set('enb_t', user.token); await this.start(); },
  logout(silent) { API.token = ''; LS.del('enb_t'); LS.del('enb_db'); LS.del('enb_ver'); DB.ready = false; DB.jaw = {}; Q.list = []; document.body.classList.remove('authed'); closeModal(); if (!silent) toast('Anda telah keluar.'); location.hash = '#/masuk'; this.pub('masuk'); },
  paksaGanti() { shell(); $('#pg').innerHTML = ''; $$('.nav a,.bnav a').forEach(a => a.style.pointerEvents = 'none'); modal({ title: 'Ganti kata sandi awal', noFocus: false, body: `<div class="note" style="margin-bottom:14px">Demi keamanan, Anda wajib mengganti kata sandi awal sebelum memakai aplikasi.</div>
    <div class="fld"><label class="f">Kata sandi saat ini</label><input class="in" id="pw0" type="password" autocomplete="current-password"></div><div class="fld"><label class="f">Kata sandi baru (min. 6 karakter)</label><input class="in" id="pw1" type="password" autocomplete="new-password"></div><div class="fld"><label class="f">Ulangi kata sandi baru</label><input class="in" id="pw2" type="password" autocomplete="new-password"></div>`,
    foot: `<button class="btn gh" data-a="keluar">Keluar</button><button class="btn pri" id="pwOk">Simpan & Lanjut</button>` }); $('#mdl .hd button').remove(); $('#mdl').onmousedown = null; $('#pwOk').onclick = () => this.ganti(); },
  async ganti() { const a = $('#pw0').value, b = $('#pw1').value, c = $('#pw2').value; if (b.length < 6) return toast('Kata sandi baru minimal 6 karakter.', 'err'); if (b !== c) return toast('Pengulangan kata sandi tidak sama.', 'err');
    const r = await API.call('password', { lama: a, baru: b }); if (!r.success) return toast(r.message, 'err'); API.token = r.data.token; LS.set('enb_t', r.data.token); toast('Kata sandi diperbarui.'); closeModal(); const bt = await API.call('boot', {}); if (bt.success) { ingest(bt.data); this.enter(); } },
  poll() { if (this._p) return; this._p = setInterval(() => { if (document.visibilityState === 'visible' && DB.ready && API.token) sync(false); }, 45000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && DB.ready) sync(false); }); }
};
ACT.keluar = () => App.logout(); ACT.akun = () => { const u = DB.user; modal({ title: 'Akun saya', body: `<p><b>${esc(u.nama)}</b><br><span class="mu">${esc(u.peran)} • @${esc(u.username)}</span></p><div class="hr"></div>
  <p class="sm mu">Anda mengelola data milik sendiri. Hanya Superadmin yang dapat melihat seluruh data.</p><div class="row" style="margin-top:14px"><button class="btn" data-a="gantiPw">${ic('lock')}Ganti kata sandi</button><button class="btn gh" data-a="refresh">${ic('ref')}Segarkan data</button><button class="btn dg" data-a="keluar">${ic('out')}Keluar</button></div>` }); };
ACT.refresh = async () => { closeModal(); toast('Menyegarkan data…', 'inf'); await sync(true); toast('Data diperbarui.'); };
ACT.gantiPw = () => { modal({ title: 'Ganti kata sandi', body: `<div class="fld"><label class="f">Kata sandi saat ini</label><input class="in" id="pw0" type="password"></div><div class="fld"><label class="f">Kata sandi baru</label><input class="in" id="pw1" type="password"></div><div class="fld"><label class="f">Ulangi</label><input class="in" id="pw2" type="password"></div>`, foot: `<button class="btn gh" data-a="closeModal">Batal</button><button class="btn pri" id="pwOk">Simpan</button>` }); $('#pwOk').onclick = () => App.ganti(); };
