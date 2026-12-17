/* Dashboard + pembantu nilai bersama */
const nilaiOf = (sid, mid, kelas) => {
  const s = DB.X.siswa[sid], mm = (mentahMap(mid, kelas || (s && s.Kelas)) || {})[sid], kv = DB.X.konv[kk(sid, mid)], ak = DB.X.akhir[kk(sid, mid)];
  const o = { murni: mm ? mm.murni : null, konv: kv ? +kv.Konversi : null, akhir: ak ? +ak.Nilai : null, catatan: ak ? ak.Catatan : '', komp: mm };
  o.fin = o.akhir !== null ? o.akhir : o.konv !== null ? Math.round(o.konv) : o.murni !== null ? Math.round(o.murni) : null; return o;
};
const tpsOf = (sid, mid) => { const o = {}; (DB.X.tp[mid] || []).forEach(t => { const r = DB.X.tps[sid + '|' + mid + '|' + t.Kode]; o[t.Kode] = r ? r.Status : ''; }); return o; };
const kkmOf = mid => { const m = DB.X.mapel[mid]; return m ? +m.KKM || 75 : 75; };
function statusPair(p) {
  return memo('sp|' + p.mid + '|' + p.kelas, () => {
    const sis = sisKelas(p.kelas), n = sis.length, ex = DB.ujian.filter(u => u.MapelID === p.mid && u.Kelas === p.kelas), have = {};
    ex.forEach(u => { const a = DB.an[u.ID]; if (a) a.hasil.forEach(h => { if (h[3]) have[h[0]] = 1; }); });
    const cnt = (arr, fld) => sis.filter(s => arr[kk(s.ID, p.mid)]).length, nk = cnt(DB.X.konv), na = cnt(DB.X.akhir), tpl = DB.tpl.some(t => t.mapel === p.mid && t.kelas === p.kelas);
    const trs = DB.X.tp[p.mid] || []; let valid = 0, filled = 0;
    sis.forEach(s => { const a = DB.X.akhir[kk(s.ID, p.mid)]; if (!a) return; filled++; const tr = tpsOf(s.ID, p.mid); if (ER.validate(+a.Nilai, trs.map(t => tr[t.Kode])).valid) valid++; });
    const st = [ex.length > 0, n > 0 && Object.keys(have).length >= n, Object.keys(have).length > 0, n > 0 && nk >= n, n > 0 && na >= n, tpl && n > 0 && valid >= n], cur = st.indexOf(false);
    let status = 'Belum lengkap'; if (n > 0 && na >= n) status = valid >= n ? 'Siap' : 'Belum valid';
    const fin = sis.map(s => nilaiOf(s.ID, p.mid, p.kelas).fin).filter(v => v !== null);
    return { n: n, st: st, cur: cur < 0 ? 6 : cur, status: status, filled: fin.length, avg: fin.length ? CALC.r1(fin.reduce((a, b) => a + b, 0) / fin.length) : null, bawah: fin.filter(v => v < kkmOf(p.mid)).length, valid: valid, na: na };
  });
}
const STG = ['1. Ujian', '2. Scan/Input', '3. Analisis', '4. Konversi', '5. Nilai Akhir', '6. Template e-Rapor'];
PG.dashboard = {
  t: 'Dashboard',
  render() {
    const P = pairs(), sem = semKey(), exs = DB.ujian.filter(u => u.Semester === sem || !u.Semester), dinilai = {}, below = {};
    Object.keys(DB.an).forEach(id => DB.an[id].hasil.forEach(h => { if (h[3]) dinilai[h[0]] = 1; }));
    let readyN = 0, totalCls = P.length, avgBy = {};
    P.forEach(p => { const s = statusPair(p); if (s.status === 'Siap') readyN++; sisKelas(p.kelas).forEach(x => { const v = nilaiOf(x.ID, p.mid, p.kelas).fin; if (v !== null) { (avgBy[p.mid] = avgBy[p.mid] || []).push(v); if (v < kkmOf(p.mid)) below[x.ID + p.mid] = 1; } }); });
    const nSis = DB.siswa.filter(s => s.Status === 'Aktif').length, done = Object.keys(dinilai).length;
    const stat = (t, i, v, sub, cl) => `<div class="card stat"><div class="top"><span>${t}</span><span class="ibx">${ic(i)}</span></div><div class="val">${v}</div><div>${sub}</div></div>`;
    const empty0 = !DB.siswa.length || !DB.mapel.length;
    const onb = empty0 ? `<div class="card sec"><h3>Mulai dari sini</h3><p class="mu sm" style="margin-bottom:14px">Siapkan data dasar agar alur koreksi → e-Rapor bisa berjalan.</p><div class="grid g3">
      ${[['1', 'Tambah kelas & siswa', 'Impor dari Excel/CSV atau ketik manual.', 'data', DB.siswa.length], ['2', 'Tambah mata pelajaran & TP', 'Atur KKM, bobot nilai, dan daftar TP.', 'data', DB.mapel.length], ['3', 'Buat ujian & kunci jawaban', 'Pilih jenis soal dan petakan ke TP.', 'ujian', DB.ujian.length]].map(x => `<a href="#/${x[3]}" class="card flat" style="display:block;color:inherit"><div class="row sp"><b style="color:var(--pri2)">Langkah ${x[0]}</b>${x[4] ? badge('Selesai', 'ok') : badge('Belum', 'wr')}</div><h4 style="margin-top:8px">${x[1]}</h4><p class="mu sm">${x[2]}</p></a>`).join('')}</div></div>` : '';
    const mp = Object.keys(avgBy).map(m => ({ n: DB.X.mapel[m].Nama, v: CALC.r1(avgBy[m].reduce((a, b) => a + b, 0) / avgBy[m].length), k: kkmOf(m) }));
    return `<div class="ph"><div><h1>Dashboard Penilaian</h1><p>Ringkasan progres ujian, pemindaian LJK, dan kesiapan e-Rapor semester ini.</p></div><div class="row"><a class="btn" href="#/input">${ic('scan')}Scan LJK</a><a class="btn pri" href="#/ujian/baru">${ic('plus')}Buat Ujian</a></div></div>
    <div class="grid g4">${stat('Ujian Semester Ini', 'file', exs.length, badge(DB.ujian.length + ' total'))}${stat('Siswa Dinilai', 'users', done, badge((nSis ? Math.round(done / nSis * 100) : 0) + '% dari ' + nSis, 'ok'))}${stat('Nilai Di Bawah KKM', 'warn', Object.keys(below).length, badge(Object.keys(below).length ? 'Perlu remedial' : 'Aman', Object.keys(below).length ? 'er' : 'ok'))}${stat('Template e-Rapor Siap', 'down', readyN + '/' + totalCls, badge(totalCls ? Math.round(readyN / totalCls * 100) + '% kelas' : '–', 'wr'))}</div>${onb}
    <div class="card sec"><div class="row sp"><div><h3>Alur Pipeline Penilaian</h3><p class="mu sm">Progres per kelas dan mata pelajaran menuju ekspor e-Rapor.</p></div><div class="leg"><span><i style="background:var(--ok)"></i>Selesai</span><span><i style="background:var(--pri)"></i>Berjalan</span><span><i style="background:var(--c4)"></i>Menunggu</span></div></div>
    <div class="grid" style="margin-top:14px">${P.length ? P.slice(0, 8).map(p => { const s = statusPair(p); return `<a href="#/${s.cur >= 6 ? 'erapor' : ['ujian', 'input', 'analisis', 'konversi', 'akhir', 'erapor'][s.cur]}" data-a="goPair" data-p="${p.mid}|${p.kelas}" class="card flat" style="display:block;color:inherit;padding:16px"><div class="row sp"><b>${esc(p.kelas)} • ${esc(DB.X.mapel[p.mid].Nama)}</b><span class="sm ${s.cur >= 6 ? 'ok' : 'wr'}" style="font-weight:600">${s.cur >= 6 ? 'Tahap 6 dari 6 (Siap ekspor)' : 'Tahap ' + (s.cur + 1) + ' dari 6 (' + STG[s.cur].slice(3) + ')'}</span></div>
      <div class="seg" style="margin-top:12px">${s.st.map((d, i) => `<i class="${d ? 'd' : i === s.cur ? 'c' : ''}"></i>`).join('')}</div><div class="seglb">${STG.map((x, i) => `<span class="${i === s.cur ? 'c' : ''}">${x.replace(' e-Rapor', '')}</span>`).join('')}</div></a>`; }).join('') : empty('Belum ada pasangan kelas–mapel. Buat ujian atau tambahkan kelas pada mapel.', 'grid')}</div></div>
    <div class="grid sec" style="grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)"><div class="card"><div class="row sp"><div><h3>Kesiapan e-Rapor</h3><p class="mu sm">Status validasi nilai per kelas dan mapel</p></div><a class="btn sm" href="#/rekap">Lihat</a></div><div class="tw" style="margin-top:10px"><table class="t"><thead><tr><th>Kelas</th><th>Mata Pelajaran</th><th class="n">Siswa</th><th class="n">Rata-rata</th><th class="c">Status</th></tr></thead><tbody>
    ${P.map(p => { const s = statusPair(p); return `<tr><td><b>${esc(p.kelas)}</b></td><td>${esc(DB.X.mapel[p.mid].Nama)}</td><td class="n">${s.filled}/${s.n}</td><td class="n">${f1(s.avg)}</td><td class="c">${badge(s.status, s.status === 'Siap' ? 'ok' : s.status === 'Belum valid' ? 'er' : 'wr')}</td></tr>`; }).join('') || `<tr><td colspan="5">${empty('Belum ada data.')}</td></tr>`}</tbody></table></div></div>
    <div class="card"><div class="row sp"><div><h3>Rata-rata Nilai per Mapel</h3><p class="mu sm">Nilai akhir (atau konversi/murni bila belum final)</p></div><div class="leg"><span><i style="background:var(--pri)"></i>≥ KKM</span><span><i style="background:var(--kosta)"></i>&lt; KKM</span></div></div>
    ${mp.length ? `<div class="bars">${mp.map(x => `<div class="bc"><div class="bar ${x.v < x.k ? 'lo' : ''}" style="height:${Math.max(3, x.v)}%"><b>${f1(x.v)}</b></div><span>${esc(x.n.length > 9 ? x.n.slice(0, 8) + '…' : x.n)}</span></div>`).join('')}</div>` : empty('Belum ada nilai.', 'chart')}</div></div>`;
  }
};
PG.beranda = { t: 'Dashboard', render() { return PG.dashboard.render(); } };
