/* Konversi Nilai, Nilai Akhir, Rekap & Leger */
const pairLabel = p => p.kelas + ' • ' + DB.X.mapel[p.mid].Nama, pairOpts = sel => opts(pairs().map(p => [p.mid + '|' + p.kelas, pairLabel(p)]), sel);
/** Boleh menyimpan konversi/nilai akhir: Superadmin/Operator, wali kelas tsb, atau pemilik mapel (guru mapel). */
const canKonvPair = p => { if (!p) return false; if (isAdm()) return true; const m = DB.X.mapel[p.mid], k = DB.kelas.find(x => x.Nama === p.kelas && x.WaliID === DB.user.id); return !!k || !!(m && m.Owner === DB.user.id); };
const noKonv = p => `Anda hanya dapat <b>melihat</b> nilai ${p ? esc(pairLabel(p)) : 'ini'} — Anda bukan wali kelas ${p ? esc(p.kelas) : ''} dan mapel ini bukan milik Anda.`, canMentah = () => peran() !== 'Wali Kelas';
function setMentah(sid, mid, comp, val) {
  const key = kk(sid, mid); let r = DB.X.mentah[key]; if (!r) { r = { Kunci: key, SiswaID: sid, MapelID: mid, Semester: semKey(), Harian: '', PTS: '', PAS: '', Murni: '', SrcH: 'A', SrcP: 'A', SrcA: 'A' }; DB.mentah.push(r); }
  const f = { h: 'Harian', p: 'PTS', a: 'PAS' }[comp], sr = { h: 'SrcH', p: 'SrcP', a: 'SrcA' }[comp]; if (val === '') { r[f] = ''; r[sr] = 'A'; } else { r[f] = +val; r[sr] = 'M'; } reindex(); Q.push('mentah.save', { rows: [{ sid: sid, mapel: mid, [comp]: val }] });
}
const SEL = { pair: LS.get('enb_pair') || '' };   // pilihan kelas–mapel bersama semua menu
let KV = { metode: null, min: null, maks: null, band: 5, jaga: true, edit: false }, AK = { dirty: {} };
const pickPair = (cur) => { const P = pairs(); let p = P.find(x => x.mid + '|' + x.kelas === cur) || P[0]; return p || null; };
function kvCompute(p) {
  const sis = sisKelas(p.kelas), mm = mentahMap(p.mid, p.kelas), kkm = kkmOf(p.mid), o = { metode: KV.metode || DB.set.KonvMetode || 'interpolasi', min: num(KV.min !== null ? KV.min : DB.set.KonvMin) || 75, maks: num(KV.maks !== null ? KV.maks : DB.set.KonvMaks) || 95, kkm: kkm, band: +KV.band || 0, jagaNaik: KV.jaga };
  const vals = sis.map(s => mm[s.ID] ? mm[s.ID].murni : null), out = CALC.konversi(vals, o); return { sis: sis, mm: mm, vals: vals, out: out, o: o, kkm: kkm };
}
PG.konversi = {
  t: 'Konversi Nilai',
  render() {
    const p = pickPair(SEL.pair); const head = `<div class="ph"><div><h1>Konversi Nilai</h1><p>Sesuaikan nilai murni ke standar KKM/KKTP — lihat pratinjau sebelum menyimpan.</p></div></div>`;
    if (!p) return head + `<div class="card">${empty('Belum ada kelas–mapel. Buat ujian atau atur kelas pada mapel.', 'swap', '<a class="btn pri" href="#/ujian/baru">Buat Ujian</a>')}</div>`;
    SEL.pair = p.mid + '|' + p.kelas; LS.set('enb_pair', SEL.pair); const C = kvCompute(p), o = C.o, ed = KV.edit && canMentah(), can = canKonvPair(p);
    const saved = C.sis.filter(s => DB.X.konv[kk(s.ID, p.mid)]).length, rows = C.sis.map((s, i) => ({ s: s, v: C.vals[i], k: C.out[i], m: C.mm[s.ID] })), has = rows.filter(r => r.v !== null);
    const E = [0, 50, 60, 70, 80, 90, 100], lb = ['<50', '50–59', '60–69', '70–79', '80–89', '90–100'], d1 = CALC.distribusi(has.map(r => r.v), E), d2 = CALC.distribusi(has.map(r => r.k), E), mx = Math.max(1, ...d1, ...d2);
    const ci = (r, c) => { const v = r.m ? r.m[c] : null, src = r.m ? r.m.src[c] : 'A'; return ed ? `<input class="in sm num" type="number" min="0" max="100" style="width:78px${src === 'M' ? ';border-color:var(--pri)' : ''}" data-ch="kvM" data-id="${r.s.ID}" data-c="${c}" value="${v === null ? '' : v}" placeholder="–" title="${src === 'M' ? 'Input manual (kosongkan untuk otomatis dari ujian)' : 'Otomatis dari ujian'}">` : `${f1(v)}${src === 'M' ? ' <span class="xs wr" title="manual">✎</span>' : ''}`; };
    return head + `<div class="grid" style="grid-template-columns:minmax(260px,340px) minmax(0,1fr);align-items:start"><div class="card"><div class="fld"><label class="f">Kelas • Mata pelajaran</label><select class="in" data-ch="kvPair">${pairOpts(SEL.pair)}</select></div>
    <div class="fld"><label class="f">Metode</label><select class="in" data-ch="kvF" data-k="metode">${opts([['interpolasi', 'Interpolasi linear ke rentang target'], ['kkm', 'Naikkan hingga batas KKM/KKTP']], o.metode)}</select></div>
    <div class="grid g2" style="gap:10px"><div class="fld"><label class="f">Nilai min target</label><input class="in num" type="number" min="0" max="100" data-ch="kvF" data-k="min" value="${o.min}" ${o.metode === 'kkm' ? 'disabled' : ''}></div><div class="fld"><label class="f">Nilai maks target</label><input class="in num" type="number" min="1" max="100" data-ch="kvF" data-k="maks" value="${o.maks}"></div></div>
    ${o.metode === 'kkm' ? `<div class="grid g2" style="gap:10px"><div class="fld"><label class="f">KKM/KKTP mapel</label><input class="in num" value="${C.kkm}" disabled></div><div class="fld"><label class="f">Pita kenaikan</label><input class="in num" type="number" min="0" max="30" data-ch="kvF" data-k="band" value="${o.band}"></div></div>` : `<label class="sm" style="display:flex;gap:8px;align-items:center;margin-bottom:14px"><input type="checkbox" data-ch="kvJ" ${KV.jaga ? 'checked' : ''}> Jangan turunkan nilai siswa</label>`}
    <div class="note" style="margin-bottom:14px">${o.metode === 'kkm' ? 'Nilai di bawah KKM dinaikkan mendekati KKM; urutan peringkat siswa tetap terjaga.' : 'Nilai terendah → min target, tertinggi → maks target; yang lain proporsional.'} Hasil tidak pernah melebihi <b>${o.maks}</b>.</div>
    ${can ? `<button class="btn pri blk" data-a="kvSave" ${has.length ? '' : 'disabled'}>${ic('check')}Simpan Konversi</button>` : `<div class="note er">${noKonv(p)}</div>`}${saved ? `<p class="xs mu tc" style="margin-top:8px">${saved}/${C.sis.length} siswa sudah tersimpan</p>` : ''}</div>
    <div><div class="card"><div class="row sp"><h3>Pratinjau sebelum & sesudah</h3>${canMentah() ? `<button class="btn sm ${KV.edit ? 'pri' : ''}" data-a="kvEdit">${ic('edit')}${KV.edit ? 'Selesai edit komponen' : 'Edit komponen nilai'}</button>` : ''}</div>
    ${has.length ? '' : '<div class="note" style="margin:12px 0">Belum ada nilai murni. Input/scan jawaban ujian atau isi komponen nilai secara manual.</div>'}<div class="tw" style="margin-top:10px;max-height:520px"><table class="t"><thead><tr><th>No</th><th>Nama</th><th class="n">Harian</th><th class="n">PTS</th><th class="n">PAS</th><th class="n">Murni</th><th class="n">Konversi</th><th class="n">Δ</th></tr></thead><tbody>
    ${rows.map((r, i) => `<tr class="${r.k !== null && r.k < C.kkm ? 'bad' : ''}"><td>${i + 1}</td><td>${esc(r.s.Nama)}</td><td class="n">${ci(r, 'h')}</td><td class="n">${ci(r, 'p')}</td><td class="n">${ci(r, 'a')}</td><td class="n">${f1(r.v)}</td><td class="n ${r.k !== null && r.k < C.kkm ? 'low' : 'hi'}"><b>${f1(r.k)}</b></td><td class="n mu">${r.k !== null ? '+' + f1(r.k - r.v) : ''}</td></tr>`).join('') || `<tr><td colspan="8">${empty('Kelas belum punya siswa.')}</td></tr>`}</tbody></table></div></div>
    ${has.length ? `<div class="card sec"><h3>Distribusi nilai</h3><div class="bars" style="height:170px">${lb.map((l, i) => `<div class="bc"><div style="display:flex;gap:3px;align-items:flex-end;height:100%;width:100%;justify-content:center"><div class="bar lo" style="width:40%;height:${d1[i] / mx * 100}%;min-height:2px"><b>${d1[i] || ''}</b></div><div class="bar" style="width:40%;height:${d2[i] / mx * 100}%;min-height:2px"><b>${d2[i] || ''}</b></div></div><span>${l}</span></div>`).join('')}</div><div class="leg"><span><i style="background:var(--kosta)"></i>Sebelum</span><span><i style="background:var(--pri)"></i>Sesudah</span></div></div>` : ''}</div></div>`;
  }
};
CHG.kvPair = el => { SEL.pair = el.value; LS.set('enb_pair', SEL.pair); renderPage(true); }; CHG.kvF = el => { KV[el.dataset.k] = el.type === 'number' ? el.value : el.value; renderPage(true); }; CHG.kvJ = el => { KV.jaga = el.checked; renderPage(true); }; ACT.kvEdit = () => { KV.edit = !KV.edit; renderPage(true); };
CHG.kvM = el => { const p = pickPair(SEL.pair); let v = el.value; if (v !== '') { v = Math.max(0, Math.min(100, +v)); } setMentah(el.dataset.id, p.mid, el.dataset.c, v); renderPage(true); };
ACT.kvSave = () => {
  const p = pickPair(SEL.pair); if (!canKonvPair(p)) return toast('Anda tidak berhak menyimpan konversi untuk mapel/kelas ini.', 'err'); const C = kvCompute(p), rows = []; C.sis.forEach((s, i) => { if (C.vals[i] !== null) rows.push({ sid: s.ID, mapel: p.mid, murni: C.vals[i], konv: C.out[i] }); }); if (!rows.length) return;
  const param = C.o.metode === 'kkm' ? `KKM ${C.kkm}; band ${C.o.band}; maks ${C.o.maks}` : `min ${C.o.min}; maks ${C.o.maks}; ${C.o.jagaNaik ? 'tidak turun' : 'boleh turun'}`;
  rows.forEach(r => { const key = kk(r.sid, p.mid), o = { Kunci: key, SiswaID: r.sid, MapelID: p.mid, Semester: semKey(), Murni: r.murni, Konversi: r.konv, Metode: C.o.metode, Parameter: param, Oleh: DB.user.nama, Waktu: new Date().toISOString() }; const i = DB.konv.findIndex(x => x.Kunci === key); if (i >= 0) DB.konv[i] = o; else DB.konv.push(o); });
  reindex(); Q.push('konv.save', { maks: C.o.maks, metode: C.o.metode, param: param, rows: rows }); toast('Konversi disimpan untuk ' + rows.length + ' siswa.'); renderPage(true);
};
/* ───── Nilai Akhir ───── */
PG.akhir = {
  t: 'Nilai Akhir',
  render() {
    const p = pickPair(SEL.pair), head = `<div class="ph"><div><h1>Nilai Akhir (Nilai Rapor)</h1><p>Nilai bulat 1–100 yang akan masuk e-Rapor. Beri catatan alasan bila berbeda dari hasil konversi.</p></div></div>`;
    if (!p) return head + `<div class="card">${empty('Belum ada kelas–mapel.', 'list')}</div>`; SEL.pair = p.mid + '|' + p.kelas; LS.set('enb_pair', SEL.pair); const sis = sisKelas(p.kelas), can = canKonvPair(p), kkm = kkmOf(p.mid);
    const nKv = sis.filter(s => DB.X.konv[kk(s.ID, p.mid)]).length, nMu = sis.filter(s => nilaiOf(s.ID, p.mid, p.kelas).murni !== null).length;
    const warnKv = nMu && nKv < nMu ? `<div class="note sec">${nKv ? 'Baru ' + nKv + ' dari ' + nMu + ' siswa' : 'Belum ada nilai'} yang konversinya <b>tersimpan</b> untuk <b>${esc(pairLabel(p))}</b>. Buka <a href="#/konversi">Konversi Nilai</a> dan klik <b>Simpan Konversi</b> agar nilainya muncul di sini (tanpa itu, "Isi dari konversi" memakai nilai murni).</div>` : '';
    return head + `<div class="card"><div class="row sp"><select class="in" style="max-width:380px" data-ch="akPair">${pairOpts(SEL.pair)}</select><div class="row">${can ? `<button class="btn" data-a="akAuto">${ic('wand')}Isi dari konversi</button><button class="btn pri" data-a="akSave">${ic('check')}Simpan semua</button>` : badge('Hanya lihat', 'mu')}</div></div></div>${can ? '' : `<div class="note er sec">${noKonv(p)}</div>`}${warnKv}
    <div class="card sec"><div class="tw" style="max-height:640px"><table class="t"><thead><tr><th>No</th><th>Nama</th><th class="n">Murni</th><th class="n">Konversi</th><th class="c" style="width:120px">Nilai Rapor</th><th>Catatan alasan perubahan</th></tr></thead><tbody>${sis.map((s, i) => { const v = nilaiOf(s.ID, p.mid, p.kelas), d = AK.dirty[s.ID], val = d ? d.nilai : (v.akhir !== null ? v.akhir : ''), cat = d ? d.catatan : v.catatan, base = v.konv !== null ? Math.round(v.konv) : v.murni !== null ? Math.round(v.murni) : null, diff = val !== '' && base !== null && +val !== base;
      return `<tr class="${val !== '' && +val < kkm ? 'bad' : ''}"><td>${i + 1}</td><td>${esc(s.Nama)}</td><td class="n">${f1(v.murni)}</td><td class="n">${f1(v.konv)}</td><td class="c"><input class="in sm num" type="number" min="1" max="100" step="1" style="width:84px;${d ? 'border-color:var(--pri)' : ''}" data-in="akV" data-id="${s.ID}" value="${val}" ${can ? '' : 'disabled'}></td><td><input class="in sm" data-in="akC" data-id="${s.ID}" value="${esc(cat)}" placeholder="${diff ? 'Wajib diisi (berbeda dari konversi)' : 'Opsional'}" ${can ? '' : 'disabled'} style="${diff && !cat ? 'border-color:var(--err)' : ''}"></td></tr>`; }).join('') || `<tr><td colspan="6">${empty('Kelas belum punya siswa.')}</td></tr>`}</tbody></table></div></div>`;
  }
};
CHG.akPair = el => { SEL.pair = el.value; LS.set('enb_pair', SEL.pair); AK.dirty = {}; renderPage(true); };
const akD = id => AK.dirty[id] || (AK.dirty[id] = (() => { const p = pickPair(SEL.pair), v = nilaiOf(id, p.mid, p.kelas); return { nilai: v.akhir !== null ? v.akhir : '', catatan: v.catatan || '' }; })());
INP.akV = el => { akD(el.dataset.id).nilai = el.value === '' ? '' : Math.round(+el.value); el.style.borderColor = 'var(--pri)'; }; INP.akC = el => { akD(el.dataset.id).catatan = el.value; };
ACT.akAuto = () => { const p = pickPair(SEL.pair); sisKelas(p.kelas).forEach(s => { const v = nilaiOf(s.ID, p.mid, p.kelas); if (v.akhir === null && !(AK.dirty[s.ID] && AK.dirty[s.ID].nilai !== '')) { const b = v.konv !== null ? v.konv : v.murni; if (b !== null) akD(s.ID).nilai = Math.max(1, Math.min(100, Math.round(b))); } }); renderPage(true); toast('Nilai terisi dari hasil konversi (atau nilai murni). Periksa lalu simpan.', 'inf'); };
ACT.akSave = () => {
  const p = pickPair(SEL.pair), rows = []; let err = ''; if (!canKonvPair(p)) return toast('Anda tidak berhak menyimpan nilai akhir untuk mapel/kelas ini.', 'err');
  Object.keys(AK.dirty).forEach(id => { const d = AK.dirty[id], v = nilaiOf(id, p.mid, p.kelas); if (d.nilai === '') return; if (!(d.nilai >= 1 && d.nilai <= 100)) { err = 'Nilai rapor harus 1–100.'; return; } const base = v.konv !== null ? Math.round(v.konv) : null; if (base !== null && d.nilai !== base && !String(d.catatan).trim()) err = 'Isi catatan alasan untuk nilai yang berbeda dari konversi (' + (DB.X.siswa[id] || {}).Nama + ').'; rows.push({ sid: id, mapel: p.mid, nilai: d.nilai, catatan: d.catatan }); });
  if (err) return toast(err, 'err'); if (!rows.length) return toast('Tidak ada perubahan untuk disimpan.', 'inf');
  rows.forEach(r => { const key = kk(r.sid, p.mid), o = { Kunci: key, SiswaID: r.sid, MapelID: p.mid, Semester: semKey(), Nilai: r.nilai, Catatan: r.catatan || '', Oleh: DB.user.nama, Waktu: new Date().toISOString() }; const i = DB.akhir.findIndex(x => x.Kunci === key); if (i >= 0) DB.akhir[i] = o; else DB.akhir.push(o); });
  reindex(); AK.dirty = {}; Q.push('akhir.save', { rows: rows }); toast('Nilai akhir disimpan (' + rows.length + ' siswa).'); renderPage(true);
};
/* ───── Rekap & Leger ───── */
let RK = { kelas: LS.get('enb_rk') || '' };
const NJENIS = { akhir: 'Nilai Akhir (Rapor)', murni: 'Nilai Murni', konv: 'Nilai Konversi' };
function valOf(jenis, sid, mid, kelas) { const v = nilaiOf(sid, mid, kelas); return jenis === 'murni' ? v.murni : jenis === 'konv' ? v.konv : v.fin; }
function legerData(kelas, jenis) {
  jenis = jenis || 'akhir'; const P = pairs().filter(p => p.kelas === kelas), sis = sisKelas(kelas), cols = P.map(p => ({ p: p, m: DB.X.mapel[p.mid] }));
  const rows = sis.map(s => { const vs = cols.map(c => valOf(jenis, s.ID, c.p.mid, kelas)), got = vs.filter(v => v !== null), tot = got.reduce((a, b) => a + b, 0); return { s: s, vs: vs, tot: CALC.r1(tot), avg: got.length ? CALC.r1(tot / got.length) : null, n: got.length }; });
  const rk = CALC.rank(rows.map(r => r.n ? r.tot : -1)); rows.forEach((r, i) => r.rank = r.n ? rk[i] : null); return { cols: cols, rows: rows, sis: sis, jenis: jenis };
}
PG.rekap = {
  t: 'Rekap & Leger',
  render() {
    const kl = [...new Set(pairs().map(p => p.kelas))]; if (!kl.includes(RK.kelas)) RK.kelas = kl[0] || ''; LS.set('enb_rk', RK.kelas); const head = `<div class="ph"><div><h1>Rekap & Leger Nilai</h1><p>Nilai akhir seluruh mapel per siswa, peringkat, dan kesiapan e-Rapor.</p></div></div>`;
    if (!RK.kelas) return head + `<div class="card">${empty('Belum ada data nilai.', 'table')}</div>`; const L = legerData(RK.kelas);
    return head + `<div class="card"><div class="row sp"><select class="in" style="max-width:260px" data-ch="rkK">${opts(kl, RK.kelas)}</select><div class="row"><button class="btn" data-a="rkPilih">${ic('down')}Unduh Excel</button><button class="btn" data-a="rkPdf">${ic('print')}PDF / Cetak</button></div></div></div>
    <div class="card sec"><div class="tw" style="max-height:680px"><table class="t"><thead><tr><th>No</th><th>Nama</th>${L.cols.map(c => `<th class="n" title="${esc(c.m.Nama)} (KKM ${c.m.KKM})">${esc(c.m.Kode || c.m.Nama.slice(0, 6))}</th>`).join('')}<th class="n">Jumlah</th><th class="n">Rata²</th><th class="c">Rank</th><th class="c">e-Rapor</th></tr></thead><tbody>
    ${L.rows.map((r, i) => { let ok = r.n === L.cols.length && L.cols.length > 0; if (ok) L.cols.forEach(c => { const a = DB.X.akhir[kk(r.s.ID, c.p.mid)]; if (!a) { ok = false; return; } const tr = tpsOf(r.s.ID, c.p.mid); if (!ER.validate(+a.Nilai, (DB.X.tp[c.p.mid] || []).map(t => tr[t.Kode])).valid) ok = false; });
      return `<tr><td>${i + 1}</td><td>${esc(r.s.Nama)}</td>${r.vs.map((v, j) => `<td class="n ${v !== null && v < kkmOf(L.cols[j].p.mid) ? 'low' : ''}">${v === null ? '–' : v}</td>`).join('')}<td class="n"><b>${r.n ? f1(r.tot) : '–'}</b></td><td class="n">${f1(r.avg)}</td><td class="c">${r.rank || '–'}</td><td class="c">${badge(ok ? 'Siap' : r.n ? 'Belum lengkap' : 'Kosong', ok ? 'ok' : r.n ? 'wr' : 'mu')}</td></tr>`; }).join('') || `<tr><td colspan="${L.cols.length + 6}">${empty('Kelas belum punya siswa.')}</td></tr>`}</tbody></table></div><p class="xs mu" style="margin-top:8px">Merah = di bawah KKM mapel. "Siap" = semua mapel terisi dan T/R lolos validasi e-Rapor.</p></div>`;
  }
};
CHG.rkK = el => { RK.kelas = el.value; renderPage(true); };
const waliNama = k => { const kl = DB.kelas.find(x => x.Nama === k), u = kl && DB.users.find(x => x.ID === kl.WaliID); return u ? u.Nama : ''; };
ACT.rkPilih = () => {
  const opt = (k, ic1, t, d) => `<button class="card flat" data-a="rkXls" data-j="${k}" style="display:flex;gap:14px;align-items:center;text-align:left;width:100%;cursor:pointer;margin-bottom:10px;color:inherit"><span class="ibx" style="width:44px;height:44px;border-radius:12px;background:var(--c3);display:grid;place-items:center;color:var(--pri2);flex:none">${ic(ic1)}</span><span><b style="display:block">${t}</b><span class="mu sm">${d}</span></span></button>`;
  modal({ title: 'Unduh Excel — Kelas ' + esc(RK.kelas), body: `<p class="mu sm" style="margin-bottom:14px">Pilih jenis nilai yang ingin diunduh. Tiap berkas berisi ringkasan seluruh mapel plus satu lembar rinci per mapel.</p>
    ${opt('akhir', 'list', 'Leger Nilai Akhir (Rapor)', 'Nilai yang akan masuk e-Rapor, lengkap dengan jumlah, rata-rata, dan peringkat.')}
    ${opt('murni', 'sheet', 'Excel Nilai Murni', 'Nilai asli sebelum konversi: komponen Harian, PTS, PAS dan nilai murni berbobot.')}
    ${opt('konv', 'swap', 'Excel Nilai Konversi', 'Nilai hasil konversi yang sudah disimpan: murni → konversi, selisih, metode, dan parameter.')}` });
};
ACT.rkXls = async el => {
  const jenis = (el && el.dataset && el.dataset.j) || 'akhir', L = legerData(RK.kelas, jenis), i = instansi(), nc = L.cols.length, kls = RK.kelas, judul = jenis === 'murni' ? 'NILAI MURNI' : jenis === 'konv' ? 'NILAI KONVERSI' : 'LEGER NILAI AKHIR';
  if (!L.cols.length) return toast('Belum ada mapel untuk kelas ini.', 'err'); if (jenis === 'konv' && !L.rows.some(r => r.n)) return toast('Belum ada nilai konversi tersimpan untuk kelas ini. Simpan dulu di menu Konversi Nilai.', 'err');
  closeModal(); const avg = L.cols.map((c, j) => { const v = L.rows.map(r => r.vs[j]).filter(x => x !== null); return v.length ? CALC.r1(v.reduce((a, b) => a + b, 0) / v.length) : ''; });
  const used = {}, sn = m => { let b = String(m.Nama).replace(/[\\/?*\[\]:]/g, ' ').slice(0, 24), n = b, k = 2; while (used[n]) n = b.slice(0, 22) + ' ' + k++; used[n] = 1; return n; };
  const sheets = [{ name: 'Ringkasan ' + kls, title: [0], bold: [1, 2], head: [4], land: true, freeze: 5, widths: [6, 34].concat(L.cols.map(() => 13), [10, 10, 8]),
    rows: [[judul + ' — KELAS ' + kls], [i.nama], ['Tahun Ajaran ' + i.ta + (jenis === 'konv' ? ' • hanya nilai konversi yang sudah disimpan' : '')], [], ['No', 'Nama'].concat(L.cols.map(c => c.m.Nama), ['Jumlah', 'Rata-rata', 'Rank'])]
      .concat(L.rows.map((r, k) => [k + 1, r.s.Nama].concat(r.vs.map(v => v === null ? '' : v), [r.n ? r.tot : '', r.avg === null ? '' : r.avg, r.rank || ''])))
      .concat([['', 'Rata-rata kelas'].concat(avg, ['', '', '']), ['', 'KKM'].concat(L.cols.map(c => +c.m.KKM || ''), ['', '', ''])]) }];
  L.cols.forEach(c => { const mid = c.p.mid, kkm = kkmOf(mid), sis = L.sis, mm = mentahMap(mid, kls), head = jenis === 'murni' ? ['No', 'Nama', 'Harian', 'PTS', 'PAS', 'Nilai Murni', 'Status'] : jenis === 'konv' ? ['No', 'Nama', 'Nilai Murni', 'Nilai Konversi', 'Selisih', 'Metode', 'Parameter', 'Status'] : ['No', 'Nama', 'Nilai Murni', 'Nilai Konversi', 'Nilai Akhir', 'Catatan', 'Status'];
    const body = sis.map((s, k) => { const v = nilaiOf(s.ID, mid, kls), m = mm[s.ID] || {}, kv = DB.X.konv[kk(s.ID, mid)], x = jenis === 'murni' ? v.murni : jenis === 'konv' ? v.konv : v.fin, st = x === null ? '' : x >= kkm ? 'Tuntas' : 'Belum tuntas', z = n => n === null || n === undefined ? '' : n;
      return jenis === 'murni' ? [k + 1, s.Nama, z(m.h), z(m.p), z(m.a), z(v.murni), st] : jenis === 'konv' ? [k + 1, s.Nama, z(v.murni), z(v.konv), v.konv !== null && v.murni !== null ? CALC.r1(v.konv - v.murni) : '', kv ? kv.Metode : '', kv ? kv.Parameter : '', st] : [k + 1, s.Nama, z(v.murni), z(v.konv), z(v.akhir !== null ? v.akhir : null), v.catatan || '', st]; });
    sheets.push({ name: sn(c.m), title: [0], bold: [1], head: [3], freeze: 4, land: jenis === 'konv', widths: jenis === 'konv' ? [6, 34, 12, 14, 10, 14, 34, 14] : [6, 34, 12, 12, 12, 24, 14], rows: [[c.m.Nama + ' — Kelas ' + kls + ' — ' + judul], ['KKM/KKTP: ' + kkm + (jenis === 'murni' ? ' • Bobot H/PTS/PAS: ' + c.m.BobotHarian + '/' + c.m.BobotPTS + '/' + c.m.BobotPAS : '')], [], head].concat(body) }); });
  await saveXlsx(fname((jenis === 'murni' ? 'nilai-murni-' : jenis === 'konv' ? 'nilai-konversi-' : 'leger-nilai-') + kls) + '.xlsx', sheets);
};
ACT.rkPdf = () => { const L = legerData(RK.kelas), ttd = `<table style="border:0;margin-top:30px"><tr><td style="border:0;text-align:center;width:50%">Kepala Sekolah<br><br><br><br><u><b>${esc(DB.set.KepalaSekolah || '................')}</b></u><br>${DB.set.NIPKepsek ? 'NIP. ' + esc(DB.set.NIPKepsek) : ''}</td><td style="border:0;text-align:center">Wali Kelas ${esc(RK.kelas)}<br><br><br><br><u><b>${esc(waliNama(RK.kelas) || '................')}</b></u></td></tr></table>`;
  printDoc(docHead('LEGER NILAI', 'Kelas ' + RK.kelas) + `<table><thead><tr><th>No</th><th>Nama</th>${L.cols.map(c => `<th>${esc(c.m.Nama)}</th>`).join('')}<th>Jumlah</th><th>Rata²</th><th>Rank</th></tr></thead><tbody>${L.rows.map((r, k) => `<tr><td>${k + 1}</td><td>${esc(r.s.Nama)}</td>${r.vs.map(v => `<td style="text-align:center">${v === null ? '' : v}</td>`).join('')}<td style="text-align:center">${r.n ? f1(r.tot) : ''}</td><td style="text-align:center">${f1(r.avg)}</td><td style="text-align:center">${r.rank || ''}</td></tr>`).join('')}</tbody></table>${ttd}`, 'Leger ' + RK.kelas); };

ACT.goPair = el => { SEL.pair = el.dataset.p; LS.set('enb_pair', SEL.pair); AK.dirty = {}; };
