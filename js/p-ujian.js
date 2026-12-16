/* Ujian & Soal: daftar, editor kunci (6 jenis butir + kode TP), cetak LJK */
const TIPE = [['PG', 'Pilihan Ganda'], ['Isian', 'Isian Singkat'], ['Uraian', 'Uraian'], ['PGK', 'PG Kompleks'], ['BS', 'Benar/Salah'], ['Jodoh', 'Menjodohkan']], BASEN = { PG: 0, Isian: 100, Uraian: 200, PGK: 300, BS: 400, Jodoh: 500 }, MAXT = { PG: 60, Isian: 20, Uraian: 10, PGK: 20, BS: 20, Jodoh: 10 };
const lbl = noLabel;   // dari omr.js
const specOf = id => { const o = { pg: 0, isi: [], ura: [], pgk: [], bs: [], jd: [] }; (DB.X.kunci[id] || []).forEach(k => { const n = String(k.Kunci).length; if (k.Tipe === 'PG') o.pg++; else if (k.Tipe === 'Isian') o.isi.push(+k.Bobot); else if (k.Tipe === 'Uraian') o.ura.push(+k.Bobot); else if (k.Tipe === 'PGK') o.pgk.push(+k.Rubrik || 5); else if (k.Tipe === 'BS') o.bs.push(n); else if (k.Tipe === 'Jodoh') o.jd.push([n, +k.Rubrik || n]); }); return o; };
const mapelAda = () => by(DB.mapel, 'Nama');
let ED = null;
function edFrom(id) {
  const u = DB.X.ujian[id], d = new Date(), ymd = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), S = {}; TIPE.forEach(t => S[t[0]] = []);
  if (u) (DB.X.kunci[id] || []).forEach(k => S[k.Tipe].push({ Kunci: k.Kunci, Alternatif: k.Alternatif, Bobot: +k.Bobot, Rubrik: k.Rubrik, KodeTP: k.KodeTP }));
  const m0 = DB.mapel[0]; return { id: u ? id : '', meta: u ? { Nama: u.Nama, MapelID: u.MapelID, Kelas: u.Kelas, Tanggal: String(u.Tanggal).slice(0, 10), Komponen: u.Komponen, KKM: u.KKM, Status: u.Status } : { Nama: '', MapelID: m0 ? m0.ID : '', Kelas: kelasNames()[0] || '', Tanggal: ymd, Komponen: 'Harian', KKM: m0 ? m0.KKM : 75, Status: 'Aktif' }, soal: S, tab: 'PG' };
}
const newRow = t => t === 'PG' ? { Kunci: 'A', Bobot: 1, KodeTP: '' } : t === 'Isian' ? { Kunci: '', Alternatif: '', Bobot: 2, KodeTP: '' } : t === 'Uraian' ? { Kunci: '', Rubrik: '', Bobot: 5, KodeTP: '' } : t === 'PGK' ? { Kunci: 'AC', Rubrik: 5, Bobot: 2, Alternatif: '', KodeTP: '' } : t === 'BS' ? { Kunci: 'BSB', Bobot: 3, Alternatif: '', KodeTP: '' } : { Kunci: 'ABC', Rubrik: 4, Bobot: 3, Alternatif: '', KodeTP: '' };
PG.ujian = {
  t: 'Ujian & Soal',
  render(arg) {
    if (arg) { if (!ED || ED.key !== arg) { ED = edFrom(arg === 'baru' ? '' : arg); ED.key = arg; if (arg !== 'baru' && !DB.X.ujian[arg]) { ED = null; return empty('Ujian tidak ditemukan.', 'file', '<a class="btn" href="#/ujian">Kembali</a>'); } } return this.editor(); }
    ED = null; const L = by(DB.ujian, 'Tanggal').reverse();
    return `<div class="ph"><div><h1>Ujian & Soal</h1><p>Kelola ujian, kunci jawaban, bobot, dan pemetaan butir ke Tujuan Pembelajaran (TP).</p></div><a class="btn pri" href="#/ujian/baru">${ic('plus')}Buat Ujian</a></div>
    ${L.length ? `<div class="grid g3">${L.map(u => { const a = DB.an[u.ID], ks = DB.X.kunci[u.ID] || [], n = sisKelas(u.Kelas).length, m = DB.X.mapel[u.MapelID], mine = isAdm() || u.Owner === DB.user.id;
      return `<div class="card" style="display:flex;flex-direction:column;gap:10px"><div class="row sp"><b style="font-size:16px">${esc(u.Nama)}</b>${badge(u.Status, u.Status === 'Aktif' ? 'ok' : u.Status === 'Selesai' ? 'inf' : 'mu')}</div>
      <div class="mu sm">${esc(m ? m.Nama : '?')} • Kelas ${esc(u.Kelas)}<br>${esc(String(u.Tanggal).slice(0, 10))} • ${badge(u.Komponen, 'wr')}</div>
      <div class="row" style="gap:8px"><span class="pill">${ks.length} butir</span><span class="pill">${a ? a.n : 0}/${n} peserta</span><span class="pill">KKM ${u.KKM}</span></div>
      <div class="pb ${a && a.n >= n && n ? 'ok' : ''}"><i style="width:${n ? Math.min(100, (a ? a.n : 0) / n * 100) : 0}%"></i></div>
      <div class="row" style="margin-top:auto;gap:8px"><a class="btn sm pri" href="#/input/${u.ID}">${ic('scan')}Input</a><a class="btn sm" href="#/analisis/${u.ID}">${ic('chart')}Analisis</a>${mine ? `<a class="btn sm gh" href="#/ujian/${u.ID}">${ic('edit')}Edit</a>` : ''}<button class="btn sm gh" data-a="ljk" data-id="${u.ID}" title="Cetak LJK">${ic('print')}LJK</button>${mine ? `<button class="btn sm gh ico" data-a="hapusUjian" data-id="${u.ID}" aria-label="Hapus">${ic('trash')}</button>` : ''}</div></div>`; }).join('')}</div>` : `<div class="card">${empty('Belum ada ujian. Buat ujian pertama Anda.', 'file', '<a class="btn pri" href="#/ujian/baru">Buat Ujian</a>')}</div>`}`;
  },
  editor() {
    const E = ED, m = E.meta, mp = DB.X.mapel[m.MapelID], tps = (DB.X.tp[m.MapelID] || []), ks = E.soal, tot = TIPE.reduce((a, t) => a + ks[t[0]].length, 0), mx = TIPE.reduce((a, t) => a + ks[t[0]].reduce((q, r) => q + (+r.Bobot || 0), 0), 0);
    return `<div class="ph"><div><a class="sm" href="#/ujian">← Daftar ujian</a><h1>${E.id ? 'Edit Ujian' : 'Ujian Baru'}</h1></div><div class="row"><button class="btn gh" data-a="edBatal">Batal</button><button class="btn pri" data-a="edSimpan">${ic('check')}Simpan Ujian</button></div></div>
    <div class="card"><div class="grid g3"><div class="fld"><label class="f">Nama ujian</label><input class="in" data-in="edM" data-k="Nama" value="${esc(m.Nama)}" placeholder="mis. PH 1 Bilangan Cacah"></div>
    <div class="fld"><label class="f">Mata pelajaran</label><select class="in" data-ch="edM" data-k="MapelID">${opts(mapelAda().map(x => [x.ID, x.Nama]), m.MapelID, DB.mapel.length ? '' : 'Belum ada mapel')}</select></div>
    <div class="fld"><label class="f">Kelas</label><select class="in" data-ch="edM" data-k="Kelas">${opts(kelasNames(), m.Kelas, kelasNames().length ? '' : 'Belum ada kelas')}</select></div>
    <div class="fld"><label class="f">Tanggal</label><input class="in" type="date" data-ch="edM" data-k="Tanggal" value="${esc(m.Tanggal)}"></div>
    <div class="fld"><label class="f">Masuk komponen nilai</label><select class="in" data-ch="edM" data-k="Komponen">${opts([['Harian', 'Harian (PH/Tugas)'], ['PTS', 'PTS'], ['PAS', 'PAS']], m.Komponen)}</select></div>
    <div class="fld"><label class="f">KKM ujian</label><input class="in num" type="number" min="0" max="100" data-in="edM" data-k="KKM" value="${esc(m.KKM)}"></div></div>
    ${DB.mapel.length ? '' : `<div class="note er">Belum ada mata pelajaran. <a href="#/data">Tambahkan di Data Saya</a> dulu.</div>`}</div>
    <div class="card sec"><div class="row sp"><div><h3>Kunci Jawaban & Pemetaan TP</h3><p class="mu sm">${tot} butir • skor maksimal ${f1(mx)}. Isi <b>Kode TP</b> tiap butir agar T/R e-Rapor bisa dihitung otomatis.</p></div></div>
    <div class="tabs" style="margin:14px 0">${TIPE.map(t => `<button class="${E.tab === t[0] ? 'on' : ''}" data-a="edTab" data-t="${t[0]}">${t[1]} <span class="kbd">${ks[t[0]].length}</span></button>`).join('')}</div>
    <datalist id="dlTP">${tps.map(t => `<option value="${esc(t.Kode)}">${esc(String(t.Deskripsi).slice(0, 60))}</option>`).join('')}</datalist><div id="edBody">${this.body()}</div></div>`;
  },
  body() {
    const t = ED.tab, rows = ED.soal[t], tpIn = (r, i) => `<input class="in sm" list="dlTP" data-in="edR" data-i="${i}" data-k="KodeTP" value="${esc(r.KodeTP)}" placeholder="TP.xxx" style="width:104px">`, bob = (r, i) => `<input class="in sm num" type="number" min="0.5" max="99" step="0.5" data-in="edR" data-i="${i}" data-k="Bobot" value="${esc(r.Bobot)}" style="width:72px">`;
    const del = i => `<button class="btn gh sm ico" data-a="edDel" data-i="${i}" aria-label="Hapus butir">${ic('x')}</button>`, par = (r, i) => `<label class="sm nw"><input type="checkbox" data-ch="edP" data-i="${i}" ${r.Alternatif === 'P' ? 'checked' : ''}> Skor sebagian</label>`;
    let head = '', body = '';
    if (t === 'PG') { head = `<div class="row" style="margin-bottom:12px"><div style="flex:1;min-width:240px"><label class="f">Kunci cepat — ketik berurutan (mis. ABCDDBAC)</label><input class="in" id="qk" data-in="edQK" placeholder="ABCDABCD…" style="text-transform:uppercase;letter-spacing:.12em" value="${esc(rows.map(r => r.Kunci).join(''))}"></div><div><label class="f">Bobot semua PG</label><input class="in num" type="number" min="0.5" step="0.5" id="bAll" value="${rows[0] ? rows[0].Bobot : 1}" style="width:100px"></div><button class="btn" data-a="edBobotAll" style="align-self:flex-end">Terapkan</button></div>`;
      body = rows.map((r, i) => `<tr><td class="b" style="color:var(--pri2)">${i + 1}</td><td><div class="bub">${'ABCDE'.split('').map(l => `<button type="button" class="${r.Kunci === l ? 'on' : ''}" data-a="edKey" data-i="${i}" data-v="${l}">${l}</button>`).join('')}</div></td><td>${bob(r, i)}</td><td>${tpIn(r, i)}</td><td>${del(i)}</td></tr>`).join(''); }
    else if (t === 'Isian') body = rows.map((r, i) => `<tr><td class="b" style="color:var(--pri2)">I${i + 1}</td><td><input class="in sm" data-in="edR" data-i="${i}" data-k="Kunci" value="${esc(r.Kunci)}" placeholder="Kunci jawaban"></td><td><input class="in sm" data-in="edR" data-i="${i}" data-k="Alternatif" value="${esc(r.Alternatif)}" placeholder="Alternatif, pisahkan dengan |"></td><td>${bob(r, i)}</td><td>${tpIn(r, i)}</td><td>${del(i)}</td></tr>`).join('');
    else if (t === 'Uraian') body = rows.map((r, i) => `<tr><td class="b" style="color:var(--pri2)">U${i + 1}</td><td colspan="2"><input class="in sm" data-in="edR" data-i="${i}" data-k="Rubrik" value="${esc(r.Rubrik)}" placeholder="Rubrik / pedoman penskoran (pengingat saat menilai)"></td><td>${bob(r, i)}</td><td>${tpIn(r, i)}</td><td>${del(i)}</td></tr>`).join('');
    else { const pre = t === 'PGK' ? 'K' : t === 'BS' ? 'BS' : 'J', ph = t === 'PGK' ? 'AC' : t === 'BS' ? 'BSB' : 'ABC';
      body = rows.map((r, i) => `<tr><td class="b" style="color:var(--pri2)">${pre}${i + 1}</td><td><input class="in sm" data-in="edR" data-i="${i}" data-k="Kunci" value="${esc(r.Kunci)}" placeholder="${ph}" style="width:130px;text-transform:uppercase"></td><td>${t === 'BS' ? '<span class="mu xs">B/S per pernyataan</span>' : `<span class="xs mu">Opsi </span><input class="in sm num" type="number" min="${t === 'PGK' ? 3 : 2}" max="${t === 'PGK' ? 6 : 10}" data-in="edR" data-i="${i}" data-k="Rubrik" value="${esc(r.Rubrik)}" style="width:60px">`}</td><td>${bob(r, i)}</td><td>${tpIn(r, i)}</td><td>${par(r, i)}${del(i)}</td></tr>`).join(''); }
    const th = t === 'PG' ? ['No', 'Kunci', 'Bobot', 'Kode TP', ''] : t === 'Isian' ? ['No', 'Kunci', 'Alternatif', 'Bobot', 'Kode TP', ''] : t === 'Uraian' ? ['No', 'Rubrik', '', 'Skor maks', 'Kode TP', ''] : ['No', 'Kunci', 'Opsi', 'Bobot', 'Kode TP', ''];
    return `${head}${rows.length ? `<div class="tw"><table class="t"><thead><tr>${th.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>` : empty('Belum ada butir jenis ini.', 'file')}<div class="row" style="margin-top:12px"><button class="btn" data-a="edAdd">${ic('plus')}Tambah butir</button>${t === 'PG' ? `<button class="btn gh" data-a="edAdd5">+5 butir</button>` : ''}${t === 'Isian' || t === 'Uraian' ? '<span class="xs mu">Skor isian & uraian diinput guru saat koreksi (isian dapat dicocokkan otomatis).</span>' : ''}</div>`;
  }
};
const edBody = () => { const b = $('#edBody'); if (b) b.innerHTML = PG.ujian.body(); };
const edHdr = () => { const h = $('.card.sec .mu.sm'); };
INP.edM = (el) => { ED.meta[el.dataset.k] = el.value; }; CHG.edM = (el) => { ED.meta[el.dataset.k] = el.value; if (el.dataset.k === 'MapelID') { const m = DB.X.mapel[el.value]; if (m && !ED.id) ED.meta.KKM = m.KKM; renderPage(true); } };
INP.edR = el => { const r = ED.soal[ED.tab][+el.dataset.i], k = el.dataset.k; r[k] = k === 'Bobot' ? +el.value : (k === 'Kunci' && ED.tab !== 'Isian' && ED.tab !== 'Uraian' ? el.value.toUpperCase().replace(/\s/g, '') : el.value); };
CHG.edP = el => { ED.soal[ED.tab][+el.dataset.i].Alternatif = el.checked ? 'P' : ''; };
INP.edQK = el => { const v = el.value.toUpperCase().replace(/[^A-E]/g, ''); el.value = v; const rows = ED.soal.PG, nb = rows[0] ? rows[0].Bobot : 1; while (rows.length < v.length) rows.push(Object.assign(newRow('PG'), { Bobot: nb })); rows.length = Math.min(rows.length, Math.max(v.length, 0)); v.split('').forEach((c, i) => rows[i].Kunci = c); clearTimeout(INP.edQK.t); INP.edQK.t = setTimeout(() => { edBody(); const q = $('#qk'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } $$('.tabs .kbd')[0].textContent = rows.length; }, 350); };
ACT.edTab = el => { ED.tab = el.dataset.t; renderPage(true); }; ACT.edKey = el => { ED.soal.PG[+el.dataset.i].Kunci = el.dataset.v; edBody(); };
ACT.edAdd = () => { const rows = ED.soal[ED.tab]; if (rows.length >= MAXT[ED.tab]) return toast('Maksimal ' + MAXT[ED.tab] + ' butir untuk jenis ini.', 'err'); const r = newRow(ED.tab); if (rows.length) r.Bobot = rows[rows.length - 1].Bobot; rows.push(r); renderPage(true); };
ACT.edAdd5 = () => { const rows = ED.soal.PG; for (let i = 0; i < 5 && rows.length < MAXT.PG; i++) rows.push(Object.assign(newRow('PG'), { Bobot: rows[0] ? rows[0].Bobot : 1 })); renderPage(true); };
ACT.edDel = el => { ED.soal[ED.tab].splice(+el.dataset.i, 1); renderPage(true); }; ACT.edBobotAll = () => { const v = +$('#bAll').value; if (!(v >= 0.5)) return toast('Bobot minimal 0,5.', 'err'); ED.soal.PG.forEach(r => r.Bobot = v); edBody(); };
ACT.edBatal = () => { ED = null; go('ujian'); };
ACT.edSimpan = () => {
  const E = ED, m = E.meta; if (String(m.Nama).trim().length < 3) return toast('Nama ujian minimal 3 huruf.', 'err'); if (!m.MapelID) return toast('Pilih mata pelajaran.', 'err'); if (!m.Kelas) return toast('Pilih kelas.', 'err');
  const soal = [], local = []; let err = '';
  TIPE.forEach(([t]) => E.soal[t].forEach((r, i) => { const n = BASEN[t] + i + 1, lb = 'Butir ' + lbl(n); let k = String(r.Kunci || '').toUpperCase().replace(/\s/g, ''), rub = r.Rubrik;
    if (t === 'PG' && !/^[A-E]$/.test(k)) err = err || lb + ': pilih kunci A–E.'; if (t === 'PGK' && !/^[A-F]+$/.test(k)) err = err || lb + ': isi kunci (huruf A–F).'; if (t === 'BS' && !/^[BS]{1,8}$/.test(k)) err = err || lb + ': kunci hanya huruf B/S (1–8 karakter).';
    if (t === 'Jodoh' && !/^[A-J]{2,8}$/.test(k)) err = err || lb + ': kunci 2–8 huruf A–J.'; if (t === 'Isian') k = String(r.Kunci || '').trim(); if (!(+r.Bobot >= 0.5)) err = err || lb + ': bobot minimal 0,5.';
    soal.push({ Tipe: t, Kunci: k, Alternatif: r.Alternatif || '', Bobot: +r.Bobot, Rubrik: rub, KodeTP: String(r.KodeTP || '').trim() }); })); if (err) return toast(err, 'err'); if (!soal.length) return toast('Tambahkan minimal satu butir soal.', 'err');
  const id = E.id || rid(), cnt = {}; soal.forEach(s => { cnt[s.Tipe] = (cnt[s.Tipe] || 0) + 1; local.push({ IDUjian: id, No: BASEN[s.Tipe] + cnt[s.Tipe], Tipe: s.Tipe, Kunci: s.Tipe === 'PG' || s.Tipe === 'Isian' || s.Tipe === 'Uraian' ? s.Kunci : s.Kunci, Alternatif: s.Tipe === 'Isian' ? s.Alternatif : s.Alternatif === 'P' ? 'P' : '', Bobot: s.Bobot, Rubrik: s.Tipe === 'PGK' || s.Tipe === 'Jodoh' ? Math.round(+s.Rubrik) || String(s.Kunci).length : s.Tipe === 'Uraian' ? s.Rubrik : '', KodeTP: s.KodeTP }); });
  const u = { ID: id, Nama: m.Nama.trim(), MapelID: m.MapelID, Kelas: m.Kelas, Tanggal: m.Tanggal, Komponen: m.Komponen, KKM: +m.KKM || 75, Semester: (DB.X.ujian[id] || {}).Semester || semKey(), Status: m.Status, Owner: (DB.X.ujian[id] || {}).Owner || DB.user.id };
  DB.kunci = DB.kunci.filter(k => k.IDUjian !== id).concat(local); upLocal('ujian', u); if (!DB.an[id]) DB.an[id] = { items: [], rel: 0, n: 0, maks: 0, hasil: [] }; reindex();
  Q.push('ujian.save', { ujian: Object.assign({}, u, { ID: id }), soal: soal }, { done: r => { sync(true); }, fail: () => sync(true) }); toast('Ujian disimpan.'); ED = null; go('ujian');
};
ACT.hapusUjian = el => { const u = DB.X.ujian[el.dataset.id]; confirmBox(`Hapus ujian <b>${esc(u.Nama)}</b> beserta seluruh kunci dan jawaban siswa? Tindakan ini tidak dapat dibatalkan.`, () => { delLocal('ujian', [u.ID]); DB.kunci = DB.kunci.filter(k => k.IDUjian !== u.ID); delete DB.an[u.ID]; reindex(); Q.push('ujian.delete', { id: u.ID }); renderPage(true); toast('Ujian dihapus.'); }, 'Hapus', true); };
/* ── Cetak LJK ── */
ACT.ljk = el => {
  const id = el.dataset.id, u = DB.X.ujian[id], sp = specOf(id), ns = sisKelas(u.Kelas).length; let np; try { np = ljkPages(sp); } catch (e) { return toast(e.message, 'err'); }
  modal({ title: 'Cetak LJK — ' + esc(u.Nama), body: `<p class="mu sm">LJK memuat Nama, Kelas, <b>No. Urut</b> (2 digit), ${sp.pg} soal PG${sp.pgk.length ? `, ${sp.pgk.length} PG kompleks` : ''}${sp.bs.length ? `, ${sp.bs.length} benar/salah` : ''}${sp.jd.length ? `, ${sp.jd.length} menjodohkan` : ''} (dibaca otomatis), ${sp.isi.length} isian, ${sp.ura.length} uraian. Skor isian & uraian diinput guru. Ukuran: <b>${np} halaman per siswa</b>.</p>
  <div class="fld" style="margin-top:14px"><label class="f">Jenis cetak</label><select class="in" id="pjM"><option value="siswa">Per siswa — nama & No. Urut tercetak (${ns} siswa × ${np} hlm) — disarankan</option><option value="blank">Kosong — siswa menghitamkan No. Urut sendiri (${np} lembar)</option></select></div>
  <div class="note">Kertas <b>F4/Folio 215×330 mm</b>, skala 100%, hitam-putih, tanpa header/footer. Bila printer hanya A4, pilih <i>Fit to page</i>. <b>No. Urut mengikuti urutan nama siswa saat ini</b> — jangan menambah/menghapus siswa kelas ini setelah LJK dicetak.</div>`,
  foot: `<button class="btn gh" data-a="closeModal">Tutup</button><button class="btn pri" data-a="ljkCetak" data-id="${id}">${ic('print')}Cetak / Simpan PDF</button>` });
};
ACT.ljkCetak = el => {
  const id = el.dataset.id, u = DB.X.ujian[id], sp = specOf(id), per = $('#pjM').value === 'siswa', sis = sisKelas(u.Kelas); if (per && sis.length > 99) return toast('No. Urut LJK hanya 2 digit (maks. 99 siswa per kelas). Pilih cetak kosong.', 'err'); if (per && !sis.length) return toast('Kelas ini belum punya siswa.', 'err');
  const base = { judul: u.Nama, mapel: (DB.X.mapel[u.MapelID] || {}).Nama || '', kelas: u.Kelas, spec: sp, id: id }; let pages = [], np;
  try { np = ljkPages(sp); (per ? sis : [null]).forEach((s, i) => { for (let p = 1; p <= np; p++) pages.push(ljkSvg(Object.assign({}, base, s ? { nama: s.Nama, no: i + 1 } : {}, { page: p }))); }); } catch (e) { return toast(e.message, 'err'); }
  closeModal(); const P = $('#prt'); P.className = ''; P.innerHTML = pages.map(p => `<div class="sheet">${p}</div>`).join(''); document.body.classList.add('pj');
  const ps = document.createElement('style'); ps.id = 'pjStyle'; ps.textContent = '@page{size:215mm 330mm;margin:0}'; document.head.appendChild(ps);
  window.onafterprint = () => { document.body.classList.remove('pj'); P.innerHTML = ''; const x = $('#pjStyle'); if (x) x.remove(); window.onafterprint = null; }; setTimeout(() => print(), 150);
};
