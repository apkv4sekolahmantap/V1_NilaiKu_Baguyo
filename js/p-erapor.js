/* Template e-Rapor: impor template kosong → cocokkan siswa & TP → periksa T/R & validasi → unduh .xlsx siap unggah */
const IDB = {
  _db: null, open() { if (this._db) return this._db; return this._db = new Promise((ok, no) => { try { const r = indexedDB.open('enb', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } }); },
  async get(k) { const d = await this.open(); if (!d) return null; return new Promise(ok => { const q = d.transaction('f').objectStore('f').get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); }); },
  async set(k, v) { const d = await this.open(); if (!d) return; return new Promise(ok => { const t = d.transaction('f', 'readwrite'); t.objectStore('f').put(v, k); t.oncomplete = ok; t.onerror = ok; }); },
  async clear() { const d = await this.open(); if (!d) return; return new Promise(ok => { const t = d.transaction('f', 'readwrite'); t.objectStore('f').clear(); t.oncomplete = ok; t.onerror = ok; }); }
};
const bufToB64 = buf => { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); };
const b64ToBuf = b64 => { const s = atob(b64), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; };
const normK = s => String(s || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim(), normN = s => String(s || '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();
let EP = { key: '', step: 0, meta: {}, data: null, loading: false, recompute: false, buf: {} };
const tplOf = p => DB.tpl.find(t => t.mapel === p.mid && t.kelas === p.kelas);
async function getMeta(t) { if (EP.meta[t.id]) return EP.meta[t.id]; const r = await API.call('tpl.get', { id: t.id }); if (!r.success) throw new Error(r.message); return (EP.meta[t.id] = r.data.meta); }
async function getBuf(t) {
  if (EP.buf[t.id]) return EP.buf[t.id]; let b = await IDB.get('tpl_' + t.id); if (!b) { const r = await API.call('tpl.get', { id: t.id, file: 1 }); if (!r.success) throw new Error(r.message); b = b64ToBuf(r.data.b64); IDB.set('tpl_' + t.id, b); EP.meta[t.id] = r.data.meta; } return (EP.buf[t.id] = b);
}
const thr = () => ({ optimal: +DB.set.TPOptimal || 80, perlu: +DB.set.TPPerlu || 70 });
/** Susun baris ekspor: cocokkan siswa via NISN (cadangan: nama), nilai rapor, T/R tersimpan atau dihitung otomatis. */
async function assemble(p, recompute) {
  const t = tplOf(p); if (!t) return null; const meta = await getMeta(t), codes = meta.tp.map(x => x.kode), M = await loadTPH(p.mid, p.kelas), sis = DB.siswa.filter(s => s.Kelas === p.kelas), byN = {}, byName = {};
  sis.forEach(s => { if (s.NISN) byN[String(s.NISN).trim()] = s; byName[normN(s.Nama)] = s; });
  const rows = meta.rows.map(r => {
    const s = byN[r.nisn] || byName[normN(r.nama)] || null, o = { t: r, s: s, nilai: null, tr: {}, auto: false, via: s ? (byN[r.nisn] ? 'NISN' : 'nama') : null };
    codes.forEach(k => o.tr[k] = ''); if (!s) return o; const v = nilaiOf(s.ID, p.mid, p.kelas); o.nilai = v.fin; o.final = v.akhir !== null; if (v.fin === null) return o;
    const st = tpsOf(s.ID, p.mid), has = codes.some(k => DB.X.tps[s.ID + '|' + p.mid + '|' + k]);
    if (has && !recompute) codes.forEach(k => o.tr[k] = st[k] || ''); else {
      const pm = {}, mm = (M || {})[s.ID] || {}; codes.forEach(k => { const e = mm[k]; pm[k] = e && e[1] ? e[0] / e[1] * 100 : null; });
      const d = decideTR(codes, pm, v.fin); o.tr = d.tr; o.warn = d.warn; o.auto = true; }
    return o; });
  return { t: t, meta: meta, codes: codes, rows: rows };
}
const decideTR = (codes, pm, n) => ER.decideTR(codes, pm, n, thr());
const vOf = (r, codes) => r.nilai === null ? { valid: false, reason: r.s ? 'Nilai rapor belum ada' : 'Siswa belum ada di aplikasi' } : ER.validate(r.nilai, codes.map(k => r.tr[k]));
async function persistTR(p, A) {   // simpan T/R ke Ketercapaian_TP (optimistik)
  const rows = []; A.rows.forEach(r => { if (!r.s || r.nilai === null) return; A.codes.forEach(k => { const key = r.s.ID + '|' + p.mid + '|' + k, o = { Kunci: key, SiswaID: r.s.ID, MapelID: p.mid, KodeTP: k, Persen: '', Status: r.tr[k], Manual: r.manual ? 1 : 0 }; const i = DB.tps.findIndex(x => x.Kunci === key); if (i >= 0) { if (DB.tps[i].Status === o.Status) return; DB.tps[i] = o; } else if (!o.Status) return; else DB.tps.push(o); rows.push({ sid: r.s.ID, mapel: p.mid, kode: k, persen: '', status: r.tr[k], manual: r.manual }); }); });
  if (rows.length) { reindex(); for (let i = 0; i < rows.length; i += 1500) Q.push('tps.save', { rows: rows.slice(i, i + 1500) }); } return rows.length;
}
async function buildFile(p, A) {
  const nilai = {}, tr = {}; A.rows.forEach(r => { if (!r.s || r.nilai === null) return; nilai[r.t.nisn] = r.nilai; tr[r.t.nisn] = r.tr; });
  const buf = await getBuf(A.t), out = await ER.fill(buf, { nilai: nilai, tr: tr }); const bad = A.rows.filter(r => r.s && r.nilai !== null && !vOf(r, A.codes).valid).length; return { bytes: out.bytes, terisi: out.terisi, bad: bad, name: A.t.berkas || ('f_nilai__' + fname(p.kelas) + '__' + fname(DB.X.mapel[p.mid].Nama) + '.xlsx') };
}
const xlsxType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
PG.erapor = {
  t: 'Template e-Rapor',
  render() {
    const p = pickPair(SEL.pair), head = `<div class="ph"><div><h1>Template e-Rapor</h1><p>Validasi ketercapaian TP (T/R) sebelum mengunduh berkas Excel resmi e-Rapor.</p></div></div>`;
    if (!p) return head + `<div class="card">${empty('Belum ada kelas–mapel. Buat ujian atau atur kelas pada mapel dulu.', 'down', '<a class="btn pri" href="#/ujian/baru">Buat Ujian</a>')}</div>`;
    const key = p.mid + '|' + p.kelas; SEL.pair = key; if (EP.key !== key) { EP.key = key; EP.step = 0; EP.data = null; EP.err = ''; } LS.set('enb_pair', key); const t = tplOf(p); if (!EP.step) EP.step = t ? 3 : 1;
    if (t && !EP.data && !EP.loading) { EP.loading = true; assemble(p, EP.recompute).then(A => { EP.data = A; EP.loading = false; EP.recompute = false; if (route().name === 'erapor') renderPage(true); }).catch(e => { EP.loading = false; EP.err = e.message; toast(e.message, 'err'); renderPage(true); }); }
    const S = ['Impor template kosong', 'Cocokkan siswa & TP', 'Periksa T/R & validasi', 'Unduh'], stp = `<div class="card"><div class="stp">${S.map((s, i) => { const n = i + 1, st = n === EP.step ? 'on' : (t && n < EP.step) || (n === 1 && t) ? 'dn' : ''; return `<button class="s ${st}" style="background:none;text-align:left;font:inherit;cursor:${t || n === 1 ? 'pointer' : 'not-allowed'};${n === EP.step ? '' : 'border-color:transparent'}" data-a="epStep" data-n="${n}"><span class="no">${st === 'dn' ? ic('check') : n}</span><span><small>Langkah ${n}${n === EP.step ? ' • Aktif' : st === 'dn' ? ' • Selesai' : ''}</small>${s}</span></button>`; }).join('')}</div></div>`;
    const sel = `<div class="card sec"><div class="row sp"><select class="in" style="max-width:380px" data-ch="epPair">${pairOpts(key)}</select>${t ? `<span class="pill">${ic('sheet')}${esc(t.berkas)}</span>` : badge('Belum ada template', 'wr')}</div></div>`;
    return head + stp + sel + `<div class="sec">${EP.step === 1 || !t ? this.s1(p, t) : !EP.data ? `<div class="card">${EP.err ? `<div class="note er">${esc(EP.err)}</div>` : '<div class="sk" style="height:60px;margin-bottom:10px"></div><div class="sk" style="height:200px"></div>'}</div>` : EP.step === 2 ? this.s2(p) : EP.step === 3 ? this.s3(p) : this.s4(p)}</div>`;
  },
  s1(p, t) {
    return `<div class="card"><h3>Impor template kosong dari e-Rapor</h3><p class="mu sm" style="margin:4px 0 14px">Unduh template nilai untuk mapel & kelas ini dari e-Rapor (file <b>f_nilai__…xlsx</b>), lalu unggah di sini. Aplikasi membaca siswa (NISN) dan daftar TP, dan menyimpan ID internal e-Rapor agar berkas hasil identik dengan aslinya.</p>
    <label class="drop" id="epDrop" for="epFile">${ic('up')}<p style="margin-top:8px"><b>Seret berkas .xlsx ke sini</b> atau ketuk untuk memilih</p><p class="xs">Format: f_nilai__[kelas]__[mapel].xlsx</p></label><input type="file" id="epFile" accept=".xlsx" hidden>
    ${t ? `<div class="note ok" style="margin-top:14px">Template tersimpan: <b>${esc(t.berkas)}</b> (${esc(String(t.waktu).slice(0, 10))}). Unggah berkas baru bila e-Rapor memperbarui daftar siswa/TP.<div class="row" style="margin-top:10px"><button class="btn sm pri" data-a="epStep" data-n="2">Lanjut: cocokkan →</button></div></div>` : ''}</div>`;
  },
  s2(p) {
    const A = EP.data, m = A.rows.filter(r => r.s), un = A.rows.filter(r => !r.s), sisIn = new Set(m.map(r => r.s.ID)), extra = DB.siswa.filter(s => s.Kelas === p.kelas && s.Status === 'Aktif' && !sisIn.has(s.ID)), tps = DB.X.tp[p.mid] || [], tcode = new Set(tps.map(x => x.Kode));
    const used = new Set(); (DB.ujian.filter(u => u.MapelID === p.mid && u.Kelas === p.kelas)).forEach(u => (DB.X.kunci[u.ID] || []).forEach(k => k.KodeTP && used.add(k.KodeTP))); const miss = A.codes.filter(c => !used.has(c));
    return `<div class="grid g3"><div class="card stat"><div class="top"><span>Siswa dalam template</span></div><div class="val">${A.rows.length}</div></div><div class="card stat"><div class="top"><span>Cocok (NISN/nama)</span></div><div class="val ok">${m.length}</div></div><div class="card stat"><div class="top"><span>Tidak ditemukan di aplikasi</span></div><div class="val ${un.length ? 'er' : ''}">${un.length}</div></div></div>
    ${un.length ? `<div class="card sec"><div class="row sp"><div><h3>Siswa belum ada di aplikasi</h3><p class="mu sm">Nilainya tidak akan diisi pada berkas. Tambahkan ke Data Siswa agar ikut terisi.</p></div><button class="btn pri" data-a="epAddSis">${ic('plus')}Tambahkan ${un.length} siswa</button></div><div class="tw" style="margin-top:10px;max-height:240px"><table class="t"><thead><tr><th>NISN</th><th>Nama</th></tr></thead><tbody>${un.map(r => `<tr><td>${esc(r.t.nisn)}</td><td>${esc(r.t.nama)}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
    ${extra.length ? `<div class="note sec">${extra.length} siswa aktif kelas ${esc(p.kelas)} tidak ada di template (mungkin pindah/belum terdaftar di e-Rapor): ${extra.slice(0, 6).map(s => esc(s.Nama)).join(', ')}${extra.length > 6 ? '…' : ''}.</div>` : ''}
    <div class="card sec"><h3>Tujuan Pembelajaran (TP)</h3><div class="tw" style="margin-top:10px"><table class="t"><thead><tr><th>Kode</th><th>Deskripsi</th><th class="c">Di master TP</th><th class="c">Dipakai di kunci soal</th></tr></thead><tbody>${A.meta.tp.map(x => `<tr><td><b>${esc(x.kode)}</b></td><td class="sm">${esc(x.desk)}</td><td class="c">${tcode.has(x.kode) ? badge('Ada', 'ok') : badge('Baru', 'wr')}</td><td class="c">${used.has(x.kode) ? badge('Ya', 'ok') : badge('Belum', 'mu')}</td></tr>`).join('')}</tbody></table></div>
    ${miss.length ? `<div class="note" style="margin-top:12px">${miss.length === A.codes.length ? 'Belum ada butir soal yang dipetakan ke TP.' : 'TP berikut belum dipakai pada kunci soal: <b>' + miss.map(esc).join(', ') + '</b>.'} T/R untuk TP tanpa data akan ditebak — isi <b>Kode TP</b> di menu Ujian & Soal agar akurat.</div>` : ''}</div>
    <div class="row sec" style="justify-content:flex-end"><button class="btn pri" data-a="epStep" data-n="3">Lanjut: periksa T/R →</button></div>`;
  },
  s3(p) {
    const A = EP.data, rs = A.rows.filter(r => r.s), V = rs.map(r => vOf(r, A.codes)), nv = V.filter(v => v.valid).length, nb = rs.length - nv, sem = rs.filter(r => r.nilai !== null && !r.final).length;
    return `<div class="grid g4"><div class="card stat"><div class="top"><span>Total siswa</span></div><div class="val">${A.rows.length}</div></div><div class="card stat"><div class="top"><span>Status valid</span></div><div class="val ok">${nv}</div></div><div class="card stat"><div class="top"><span>Tidak valid</span></div><div class="val ${nb ? 'er' : ''}">${nb}</div></div><div class="card stat"><div class="top"><span>Klik chip T / R</span></div><div class="wr sm" style="font-weight:600">Ketuk chip untuk ubah status</div></div></div>
    ${sem ? `<div class="note sec">${sem} siswa belum punya <b>Nilai Akhir</b> final — memakai hasil konversi/nilai murni sementara. <a href="#/akhir">Finalkan di Nilai Akhir</a>.</div>` : ''}
    <div class="card sec" style="padding:0"><div class="row sp" style="padding:14px 18px;border-bottom:1px solid var(--bd)"><div class="row" style="gap:10px"><span class="pill">${ic('sheet')}${esc(A.t.berkas)}</span><span class="leg"><span><i style="background:var(--ok)"></i>T = Tercapai optimal</span><span><i style="background:var(--err)"></i>R = Perlu bimbingan</span></span></div><button class="btn sm" data-a="epRecalc">${ic('wand')}Hitung ulang T/R otomatis</button></div>
    <div class="tw" style="max-height:62vh"><table class="t"><thead><tr><th>No</th><th>NISN</th><th>Nama siswa</th><th class="c">Nilai rapor</th>${A.codes.map(c => `<th class="c" title="${esc((A.meta.tp.find(x => x.kode === c) || {}).desk || '')}">${esc(c)}</th>`).join('')}<th>Validasi</th></tr></thead><tbody>
    ${A.rows.map((r, i) => { const v = vOf(r, A.codes), act = r.s && r.nilai !== null; return `<tr class="${r.s && !v.valid ? 'bad' : ''}"><td>${i + 1}</td><td class="mu">${esc(r.t.nisn)}</td><td>${esc(r.t.nama)}${r.s ? '' : ' <span class="xs er">(tidak ada di aplikasi)</span>'}</td><td class="c"><b>${r.nilai === null ? '–' : r.nilai}</b></td>${A.codes.map(k => `<td class="c">${act ? `<button class="chip ${r.tr[k]}" data-a="epChip" data-i="${i}" data-k="${esc(k)}" aria-label="${esc(k)}: ${r.tr[k] || 'kosong'}">${r.tr[k] || '·'}</button>` : '<span class="mu">–</span>'}</td>`).join('')}<td>${r.s ? `${badge(v.valid ? 'Valid' : 'Tidak Valid', v.valid ? 'ok' : 'er')} ${v.valid ? '' : `<span class="xs er">${esc(v.reason)}</span>`}${r.warn && r.warn.length && !v.valid ? '' : ''}` : badge('Dilewati', 'mu')}</td></tr>`; }).join('')}</tbody></table></div></div>
    <div class="row sec" style="justify-content:space-between"><button class="btn gh" data-a="epStep" data-n="2">← Cocokkan</button><button class="btn pri" data-a="epStep" data-n="4">Lanjut: unduh →</button></div>`;
  },
  s4(p) {
    const A = EP.data, rs = A.rows.filter(r => r.s && r.nilai !== null), bad = rs.filter(r => !vOf(r, A.codes).valid).length, skip = A.rows.length - rs.length, cls = pairs().filter(x => x.kelas === p.kelas), nTpl = cls.filter(x => tplOf(x)).length;
    return `<div class="card"><div class="row" style="gap:16px;align-items:flex-start"><div class="ibx" style="width:56px;height:56px;border-radius:16px;background:${bad ? 'var(--c4)' : '#14532d'};display:grid;place-items:center;flex:none">${ic(bad ? 'warn' : 'check')}</div><div style="flex:1"><h3>${bad ? 'Ada ' + bad + ' siswa yang belum valid' : 'Semua siswa valid — siap diunggah ke e-Rapor'}</h3>
    <p class="mu sm" style="margin-top:4px">${rs.length} siswa akan diisi${skip ? `, ${skip} dilewati (belum ada nilai/tidak cocok)` : ''}. Berkas hasil memakai struktur dan ID e-Rapor asli.</p>${bad ? '<div class="note er" style="margin-top:12px">Siswa tidak valid akan ditolak e-Rapor saat impor. Perbaiki di langkah 3, atau tetap unduh bila ingin memperbaiki langsung di Excel.</div>' : ''}
    <div class="row" style="margin-top:16px"><button class="btn pri" style="min-height:50px" data-a="epDown">${ic('down')}Unduh ${esc(A.t.berkas)}</button><button class="btn" data-a="epZip" ${nTpl < 1 ? 'disabled' : ''}>${ic('file')}Unduh semua mapel kelas ${esc(p.kelas)} (ZIP, ${nTpl} berkas)</button></div></div></div></div>
    <div class="note sec">Cara mengunggah: buka e-Rapor → menu <b>Import Nilai Rapor</b> → pilih berkas yang diunduh ini. Pastikan kolom Validasi tidak berisi "Tidak Valid".</div><div class="row sec"><button class="btn gh" data-a="epStep" data-n="3">← Kembali periksa T/R</button></div>`;
  }
};
CHG.epPair = el => { SEL.pair = el.value; LS.set('enb_pair', SEL.pair); EP.step = 0; EP.data = null; EP.err = ''; renderPage(true); };
ACT.epStep = el => { const n = +el.dataset.n, p = pickPair(SEL.pair); if (n > 1 && !tplOf(p)) return toast('Unggah template kosong dulu.', 'inf'); EP.step = n; renderPage(true); };
ACT.epRecalc = () => { confirmBox('Hitung ulang T/R seluruh siswa dari hasil analisis? Perubahan manual Anda akan ditimpa.', () => { EP.data = null; EP.recompute = true; renderPage(true); }, 'Hitung ulang'); };
ACT.epChip = async el => { const A = EP.data, r = A.rows[+el.dataset.i], k = el.dataset.k, cur = r.tr[k]; r.tr[k] = cur === '' ? 'T' : cur === 'T' ? 'R' : ''; r.manual = true; await persistTR(pickPair(SEL.pair), { rows: [r], codes: A.codes }); renderPage(true); };
ACT.epAddSis = () => { const p = pickPair(SEL.pair), A = EP.data, add = A.rows.filter(r => !r.s).map(r => ({ NISN: r.t.nisn, NIS: '', Nama: r.t.nama.replace(/\b(\w)(\w*)/g, (m, a, b) => a.toUpperCase() + b.toLowerCase()), Kelas: p.kelas, Status: 'Aktif' })); if (!add.length) return; saveMaster('Siswa', add); EP.data = null; toast(add.length + ' siswa ditambahkan.'); };
async function epFile(f) {
  if (!f) return; if (!/\.xlsx$/i.test(f.name)) return toast('Pilih berkas .xlsx dari e-Rapor.', 'err');
  try {
    const buf = await f.arrayBuffer(), meta = await ER.parse(buf), P = pairs(); let p = pickPair(SEL.pair);
    const m = P.find(x => normK(DB.X.mapel[x.mid].Nama) === normK(meta.mapel) && normN(x.kelas) === normN(meta.kelas)) || P.find(x => normN(x.kelas) === normN(meta.kelas) && (normK(DB.X.mapel[x.mid].Nama).indexOf(normK(meta.mapel)) >= 0 || normK(meta.mapel).indexOf(normK(DB.X.mapel[x.mid].Nama)) >= 0));
    if (m) p = m; else if (normN(p.kelas) !== normN(meta.kelas) || (normK(meta.mapel) && normK(DB.X.mapel[p.mid].Nama).indexOf(normK(meta.mapel).slice(0, 5)) < 0)) { if (!confirm('Template ini untuk "' + meta.mapel + '" kelas ' + meta.kelas + ', sedangkan pilihan Anda ' + pairLabel(p) + '. Tetap simpan untuk pilihan Anda?')) return; }
    toast('Menyimpan template…', 'inf'); const light = { title: meta.title, mapel: meta.mapel, kelas: meta.kelas, row2: meta.row2, tp: meta.tp, rows: meta.rows.map(r => ({ nisn: r.nisn, nama: r.nama, B: r.B, C: r.C, D: r.D })) };
    const r = await API.call('tpl.import', { mapel: p.mid, kelas: p.kelas, berkas: f.name, b64: bufToB64(buf), meta: light }); if (!r.success) return toast(r.message, 'err');
    await IDB.set('tpl_' + r.data.id, buf); EP.buf[r.data.id] = buf; EP.meta[r.data.id] = light; SEL.pair = p.mid + '|' + p.kelas; EP.key = SEL.pair; EP.data = null; EP.step = 2; EP.err = '';
    const newTP = meta.tp.filter(x => !(DB.X.tp[p.mid] || []).some(t => t.Kode === x.kode)).map((x, i) => ({ MapelID: p.mid, Kode: x.kode, Deskripsi: x.desk, IDeRapor: x.id, Urut: (DB.X.tp[p.mid] || []).length + i + 1 })); if (newTP.length) saveMaster('TP', newTP);
    await sync(true); toast('Template tersimpan. ' + meta.rows.length + ' siswa & ' + meta.tp.length + ' TP terbaca.'); renderPage(true);
  } catch (e) { toast(e.message || 'Berkas tidak dapat dibaca.', 'err'); }
}
document.addEventListener('change', e => { if (e.target && e.target.id === 'epFile') epFile(e.target.files[0]); });
document.addEventListener('dragover', e => { const d = e.target.closest && e.target.closest('#epDrop'); if (d) { e.preventDefault(); d.classList.add('ov'); } }); document.addEventListener('dragleave', e => { const d = $('#epDrop'); if (d) d.classList.remove('ov'); });
document.addEventListener('drop', e => { const d = e.target.closest && e.target.closest('#epDrop'); if (d) { e.preventDefault(); d.classList.remove('ov'); epFile(e.dataTransfer.files[0]); } });
ACT.epDown = async () => { try { const p = pickPair(SEL.pair), A = EP.data; await persistTR(p, A); const o = await buildFile(p, A); download(o.name, new Blob([o.bytes], { type: xlsxType })); toast(o.terisi + ' siswa terisi' + (o.bad ? ' — ' + o.bad + ' belum valid' : ' — semua valid ✓'), o.bad ? 'wr' : ''); } catch (e) { toast('Gagal membuat berkas: ' + e.message, 'err'); } };
ACT.epZip = async () => {
  const p0 = pickPair(SEL.pair); toast('Menyiapkan berkas semua mapel…', 'inf');
  try { const z = new JSZip(); let n = 0, bad = 0; const names = {};
    for (const p of pairs().filter(x => x.kelas === p0.kelas && tplOf(x))) { const A = await assemble(p, false); await persistTR(p, A); const o = await buildFile(p, A); let nm = o.name; if (names[nm]) nm = nm.replace(/\.xlsx$/i, '_' + (++names[nm]) + '.xlsx'); else names[nm] = 1; z.file(nm, o.bytes); n++; bad += o.bad; }
    download('e-rapor_kelas_' + fname(p0.kelas) + '.zip', await z.generateAsync({ type: 'blob', compression: 'DEFLATE' })); toast(n + ' berkas dalam ZIP' + (bad ? ' — ' + bad + ' siswa belum valid' : ' — semua valid ✓'), bad ? 'wr' : ''); } catch (e) { toast('Gagal membuat ZIP: ' + e.message, 'err'); }
};
