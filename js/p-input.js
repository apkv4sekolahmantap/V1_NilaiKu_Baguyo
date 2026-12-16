/* Input & Scan: input per siswa, per nomor, dan peluncur scan kamera */
function skorButir(k, v) {   // salinan mesin server (hitung instan di perangkat)
  if (v === undefined || v === '' || v === null) return 0; const t = k.Tipe, mx = +k.Bobot, kc = String(k.Kunci), a = String(v);
  if (t === 'PG') return a === kc ? mx : 0;
  if (t === 'PGK') { const ky = [...new Set(kc.split(''))], as = [...new Set(a.split(''))], hit = as.filter(c => ky.indexOf(c) >= 0).length, bad = as.length - hit; if (k.Alternatif === 'P') return Math.round(mx * Math.max(0, hit - bad) / (ky.length || 1) * 100) / 100; return hit === ky.length && bad === 0 ? mx : 0; }
  if (t === 'BS' || t === 'Jodoh') { let ok = 0; for (let i = 0; i < kc.length; i++) if (a.charAt(i) === kc.charAt(i)) ok++; if (k.Alternatif === 'P') return Math.round(mx * ok / (kc.length || 1) * 100) / 100; return ok === kc.length ? mx : 0; }
  const x = +v; return isNaN(x) ? 0 : Math.max(0, Math.min(mx, x));
}
const JAWL = {};   // promise per ujian
function loadJaw(ex) {
  if (DB.jaw[ex]) return Promise.resolve(DB.jaw[ex]); if (JAWL[ex]) return JAWL[ex];
  return JAWL[ex] = API.read('jawaban.get', { ujian: ex }).then(r => { delete JAWL[ex]; if (!r.success) { toast(r.message, 'err'); return (DB.jaw[ex] = {}); } const m = {}; r.data.rows.forEach(x => { (m[x[0]] = m[x[0]] || {})[x[1]] = x[2]; }); return (DB.jaw[ex] = m); });
}
function hasilLokal(ex, sid) {   // hitung ulang 1 siswa di perangkat → dashboard/daftar langsung berubah
  const ks = DB.X.kunci[ex] || [], j = (DB.jaw[ex] || {})[sid] || {}, maks = ks.reduce((a, k) => a + (+k.Bobot || 0), 0) || 1; let v = 0, t = 0; ks.forEach(k => { const x = j[k.No]; if (x !== undefined && x !== '') t++; v += skorButir(k, x); });
  const a = DB.an[ex] = DB.an[ex] || { items: [], rel: 0, n: 0, maks: maks, hasil: [] }, row = [sid, Math.round(v * 100) / 100, Math.round(v / maks * 1000) / 10, t], i = a.hasil.findIndex(h => h[0] === sid); if (i >= 0) a.hasil[i] = row; else a.hasil.push(row); a.n = a.hasil.length; a.maks = maks; reindex();
}
function commitJawab(ex, sid, payload) {   // payload {ans?, jwb?, skor?} → ubah lokal + antre simpan
  const J = (DB.jaw[ex] = DB.jaw[ex] || {}), cur = (J[sid] = J[sid] || {});
  if (payload.ans) Object.keys(cur).forEach(n => { if (+n <= 100) delete cur[n]; }), Object.keys(payload.ans).forEach(n => { if (payload.ans[n]) cur[n] = payload.ans[n]; });
  ['jwb', 'skor'].forEach(f => { if (payload[f]) Object.keys(payload[f]).forEach(n => { const v = payload[f][n]; if (v === '' || v === null || v === undefined) delete cur[n]; else cur[n] = v; }); });
  hasilLokal(ex, sid);
  Q.push('jawaban.save', Object.assign({ ujian: ex, sid: sid, sumber: payload.sumber || 'Manual' }, { ans: payload.ans, jwb: payload.jwb, skor: payload.skor }), { done: r => { DB.an[ex] = r.data.an; reindex(); renderLight(); } });
}
const renderLight = () => { const l = $('#sisList'); if (l) l.innerHTML = PG.input.list(); };
let IN = { ex: LS.get('enb_ex') || '', sid: '', mode: 'siswa', st: null, nomor: '' };
const exMine = () => by(DB.ujian.filter(u => isAdm() || u.Owner === DB.user.id), 'Nama');
PG.input = {
  t: 'Input & Scan',
  render(arg) {
    if (arg && DB.X.ujian[arg]) IN.ex = arg; if (!DB.X.ujian[IN.ex]) IN.ex = (exMine()[0] || {}).ID || ''; LS.set('enb_ex', IN.ex);
    const u = DB.X.ujian[IN.ex], head = `<div class="ph"><div><h1>Input & Scan</h1><p>Koreksi lewat kamera HP atau input manual — hasil langsung terhitung.</p></div></div>`;
    if (!u) return head + `<div class="card">${empty('Belum ada ujian yang bisa diisi. Buat ujian dulu.', 'file', '<a class="btn pri" href="#/ujian/baru">Buat Ujian</a>')}</div>`;
    const sis = sisKelas(u.Kelas), a = DB.an[u.ID], n = a ? a.n : 0;
    if (!IN.sid || !sis.some(s => s.ID === IN.sid) || IN.exFor !== IN.ex) { IN.sid = (sis.find(s => !(a && a.hasil.some(h => h[0] === s.ID && h[3]))) || sis[0] || {}).ID || ''; IN.exFor = IN.ex; IN.st = null; }
    loadJaw(u.ID).then(() => { if (route().name === 'input' && !IN.st) { IN.st = 1; renderPage(false); } });
    return head + `<div class="card"><div class="row sp"><div class="row" style="gap:12px;flex:1;min-width:240px"><select class="in" style="max-width:420px" data-ch="inEx">${opts(exMine().map(x => [x.ID, x.Nama + ' — ' + x.Kelas]), IN.ex)}</select><span class="pill">${n}/${sis.length} siswa</span></div>
    <div class="row"><button class="btn pri" data-a="scanOpen">${ic('cam')}Scan Kamera</button><button class="btn" data-a="ljk" data-id="${u.ID}">${ic('print')}Cetak LJK</button></div></div><div class="pb" style="margin-top:14px"><i style="width:${sis.length ? n / sis.length * 100 : 0}%"></i></div></div>
    <div class="tabs sec" style="max-width:360px"><button class="${IN.mode === 'siswa' ? 'on' : ''}" data-a="inMode" data-m="siswa">Per siswa</button><button class="${IN.mode === 'nomor' ? 'on' : ''}" data-a="inMode" data-m="nomor">Per nomor</button></div>
    <div id="inBody" class="sec">${IN.mode === 'siswa' ? this.perSiswa(u, sis) : this.perNomor(u, sis)}</div>`;
  },
  list() {
    const u = DB.X.ujian[IN.ex], a = DB.an[IN.ex], h = {}; (a ? a.hasil : []).forEach(x => h[x[0]] = x);
    return sisKelas(u.Kelas).map((s, i) => { const r = h[s.ID], ok = r && r[3]; return `<button class="btn ${s.ID === IN.sid ? 'pri' : 'gh'} blk" style="justify-content:space-between;margin-bottom:6px;text-align:left;min-height:42px" data-a="inSis" data-id="${s.ID}"><span style="overflow:hidden;text-overflow:ellipsis">${i + 1}. ${esc(s.Nama)}</span><span>${ok ? `<b>${f1(r[2])}</b> ✓` : '<span class="xs" style="opacity:.6">belum</span>'}</span></button>`; }).join('');
  },
  perSiswa(u, sis) {
    if (!sis.length) return `<div class="card">${empty('Kelas ' + esc(u.Kelas) + ' belum punya siswa.', 'users', '<a class="btn pri" href="#/data">Tambah siswa</a>')}</div>`;
    const ks = DB.X.kunci[u.ID] || [], J = ((DB.jaw[u.ID] || {})[IN.sid]) || {}, s = DB.X.siswa[IN.sid]; if (IN.f !== IN.sid + IN.ex) { IN.f = IN.sid + IN.ex; IN.val = JSON.parse(JSON.stringify(J)); IN.txt = {}; IN.dirty = false; }
    const V = IN.val, lock = DB.set.Kunci === '1' && !isAdm();
    const q = k => { const n = k.No, v = V[n], b = `<span class="no">${lbl(n)}</span>`, mx = `<span class="xs mu">/${k.Bobot}</span>`;
      if (k.Tipe === 'PG') return `<div class="qrow">${b}<div class="bub">${'ABCDE'.split('').map(l => `<button type="button" class="${v === l ? 'on' : ''}" data-a="inPG" data-n="${n}" data-v="${l}">${l}</button>`).join('')}</div></div>`;
      if (k.Tipe === 'PGK') { const m = +k.Rubrik || 5; return `<div class="qrow">${b}<div class="bub">${'ABCDEF'.slice(0, m).split('').map(l => `<button type="button" class="sq ${(v || '').indexOf(l) >= 0 ? 'on' : ''}" data-a="inPGK" data-n="${n}" data-v="${l}">${l}</button>`).join('')}</div><span class="xs mu">pilih semua yang benar</span></div>`; }
      if (k.Tipe === 'BS') { const L = String(k.Kunci).length; return `<div class="qrow">${b}<div class="row" style="gap:10px">${Array.from({ length: L }, (_, i) => `<div class="tc"><div class="xs mu">${i + 1}</div><div class="bub" style="gap:4px"><button type="button" class="sq ${(v || '')[i] === 'B' ? 'on' : ''}" data-a="inBS" data-n="${n}" data-i="${i}" data-v="B">B</button><button type="button" class="sq ${(v || '')[i] === 'S' ? 'on' : ''}" data-a="inBS" data-n="${n}" data-i="${i}" data-v="S">S</button></div></div>`).join('')}</div></div>`; }
      if (k.Tipe === 'Jodoh') { const L = String(k.Kunci).length, m = +k.Rubrik || L; return `<div class="qrow">${b}<div class="row" style="gap:8px">${Array.from({ length: L }, (_, i) => `<div class="tc"><div class="xs mu">${i + 1}</div><select class="in sm" style="width:64px" data-ch="inJd" data-n="${n}" data-i="${i}"><option value="">–</option>${'ABCDEFGHIJ'.slice(0, m).split('').map(l => `<option ${(v || '')[i] === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`).join('')}</div></div>`; }
      if (k.Tipe === 'Isian') { const t = IN.txt[n] || '', mt = t ? CALC.cocokIsian(t, k.Kunci, k.Alternatif) : null; return `<div class="qrow">${b}<input class="in sm" style="max-width:220px" placeholder="Jawaban siswa (opsional)" data-in="inTxt" data-n="${n}" value="${esc(t)}"><input class="in sm num" type="number" step="0.5" min="0" max="${k.Bobot}" style="width:80px" data-in="inSk" data-n="${n}" value="${v === undefined ? '' : esc(v)}" placeholder="skor">${mx}${mt === null ? `<span class="xs mu">kunci: ${esc(k.Kunci)}</span>` : mt ? badge('Cocok ✓', 'ok') : badge('Tidak cocok', 'er')}</div>`; }
      return `<div class="qrow">${b}<input class="in sm num" type="number" step="0.5" min="0" max="${k.Bobot}" style="width:90px" data-in="inSk" data-n="${n}" value="${v === undefined ? '' : esc(v)}" placeholder="skor">${mx}<span class="xs mu" style="flex:1;min-width:140px">${esc(k.Rubrik || '')}</span></div>`; };
    const pgN = ks.filter(k => k.Tipe === 'PG').length;
    return `<div class="grid" style="grid-template-columns:minmax(220px,300px) minmax(0,1fr);align-items:start"><div class="card" style="padding:12px;max-height:72vh;overflow:auto" id="sisList">${this.list()}</div>
    <div class="card"><div class="row sp"><div><h3>${esc(s ? s.Nama : '')}</h3><p class="mu sm" id="inTot">${this.tot(u)}</p></div><div class="row"><button class="btn gh sm" data-a="inClear">Kosongkan</button><button class="btn pri" data-a="inSave" ${lock ? 'disabled' : ''}>${ic('check')}Simpan & Berikutnya</button></div></div>
    ${lock ? '<div class="note er" style="margin-top:10px">Periode input nilai dikunci oleh Operator.</div>' : ''}
    ${pgN ? `<div class="fld" style="margin-top:14px"><label class="f">Ketik cepat jawaban PG (urut dari no. 1), mis. ABCDDBAC</label><input class="in" id="qpg" data-in="inQ" style="text-transform:uppercase;letter-spacing:.14em" placeholder="ABCD…" autocomplete="off"></div>` : ''}
    <div id="qBody">${ks.length ? ks.map(q).join('') : empty('Ujian ini belum punya kunci soal.', 'file')}</div></div></div>`;
  },
  tot(u) { const ks = DB.X.kunci[u.ID] || [], V = IN.val || {}; let v = 0, t = 0; ks.forEach(k => { if (V[k.No] !== undefined && V[k.No] !== '') t++; v += skorButir(k, V[k.No]); }); const mx = ks.reduce((a, k) => a + +k.Bobot, 0) || 1; return `Skor ${f1(v)} / ${f1(mx)} • Nilai <b>${f1(v / mx * 100)}</b> • ${t}/${ks.length} butir terisi`; },
  perNomor(u, sis) {
    const ks = DB.X.kunci[u.ID] || []; if (!IN.nomor || !ks.some(k => k.No === +IN.nomor)) IN.nomor = ks.length ? ks[0].No : ''; const k = ks.find(x => x.No === +IN.nomor), J = DB.jaw[u.ID] || {};
    if (!k) return `<div class="card">${empty('Belum ada kunci soal.', 'file')}</div>`;
    const cell = s => { const v = (J[s.ID] || {})[k.No], id = s.ID;
      if (k.Tipe === 'PG') return `<select class="in sm" style="width:70px" data-ch="pnV" data-id="${id}"><option value="">–</option>${'ABCDE'.split('').map(l => `<option ${v === l ? 'selected' : ''}>${l}</option>`).join('')}</select>${v ? (v === k.Kunci ? badge('benar', 'ok') : badge('salah', 'er')) : ''}`;
      if (k.Tipe === 'Isian' || k.Tipe === 'Uraian') return `<input class="in sm num" type="number" step="0.5" min="0" max="${k.Bobot}" style="width:90px" data-ch="pnV" data-id="${id}" value="${v === undefined ? '' : esc(v)}"> <span class="xs mu">/${k.Bobot}</span>`;
      return `<input class="in sm" style="width:120px;text-transform:uppercase" data-ch="pnV" data-id="${id}" value="${esc(v || '')}" placeholder="${esc(String(k.Kunci).replace(/./g, '·'))}">`; };
    return `<div class="card"><div class="row sp"><div class="row"><label class="f" style="margin:0">Nomor soal</label><select class="in" style="width:auto" data-ch="pnNo">${opts(ks.map(x => [x.No, lbl(x.No) + ' (' + x.Tipe + ', kunci ' + (x.Tipe === 'Uraian' ? '–' : x.Kunci) + ')']), IN.nomor)}</select></div><span class="xs mu">Perubahan tersimpan otomatis</span></div>
    <div class="tw" style="margin-top:12px"><table class="t"><thead><tr><th>No</th><th>Nama siswa</th><th>Jawaban / Skor</th></tr></thead><tbody>${sis.map((s, i) => `<tr><td>${i + 1}</td><td>${esc(s.Nama)}</td><td>${cell(s)}</td></tr>`).join('')}</tbody></table></div></div>`;
  }
};
ACT.inMode = el => { IN.mode = el.dataset.m; renderPage(true); }; CHG.inEx = el => { IN.ex = el.value; LS.set('enb_ex', IN.ex); location.hash = '#/input/' + IN.ex; };
async function inFlush() { if (IN.dirty && IN.val) { const u = DB.X.ujian[IN.ex]; inCommit(u); } }
function inCommit(u) {
  const ks = DB.X.kunci[u.ID] || [], V = IN.val, p = { ans: {}, jwb: {}, skor: {} };
  ks.forEach(k => { const v = V[k.No]; if (k.Tipe === 'PG') { if (v) p.ans[k.No] = v; } else if (k.Tipe === 'Isian' || k.Tipe === 'Uraian') p.skor[k.No] = v === undefined ? '' : v; else p.jwb[k.No] = v === undefined ? '' : v; });
  commitJawab(u.ID, IN.sid, p); IN.dirty = false;
}
ACT.inSis = async el => { await inFlush(); IN.sid = el.dataset.id; IN.f = ''; renderPage(true); };
const inDirty = () => { IN.dirty = true; const t = $('#inTot'); if (t) t.innerHTML = PG.input.tot(DB.X.ujian[IN.ex]); };
ACT.inPG = el => { const n = el.dataset.n; IN.val[n] = IN.val[n] === el.dataset.v ? undefined : el.dataset.v; if (IN.val[n] === undefined) delete IN.val[n]; inDirty(); const b = el.parentNode; $$('button', b).forEach(x => x.classList.toggle('on', IN.val[n] === x.dataset.v)); };
ACT.inPGK = el => { const n = el.dataset.n, c = (IN.val[n] || '').split(''), i = c.indexOf(el.dataset.v); i >= 0 ? c.splice(i, 1) : c.push(el.dataset.v); IN.val[n] = c.sort().join(''); if (!IN.val[n]) delete IN.val[n]; el.classList.toggle('on'); inDirty(); };
ACT.inBS = el => { const k = (DB.X.kunci[IN.ex] || []).find(x => x.No === +el.dataset.n), L = String(k.Kunci).length, a = ((IN.val[el.dataset.n] || '').padEnd(L, '_')).split(''); a[+el.dataset.i] = a[+el.dataset.i] === el.dataset.v ? '_' : el.dataset.v; const s = a.join(''); IN.val[el.dataset.n] = /^_+$/.test(s) ? undefined : s; if (IN.val[el.dataset.n] === undefined) delete IN.val[el.dataset.n]; inDirty(); const q = el.closest('.row'); $$('.tc', q).forEach((c, i) => $$('button', c).forEach(b => b.classList.toggle('on', a[i] === b.dataset.v))); };
CHG.inJd = el => { const k = (DB.X.kunci[IN.ex] || []).find(x => x.No === +el.dataset.n), L = String(k.Kunci).length, a = ((IN.val[el.dataset.n] || '').padEnd(L, '_')).split(''); a[+el.dataset.i] = el.value || '_'; const s = a.join(''); if (/^_+$/.test(s)) delete IN.val[el.dataset.n]; else IN.val[el.dataset.n] = s; inDirty(); };
INP.inSk = el => { const k = (DB.X.kunci[IN.ex] || []).find(x => x.No === +el.dataset.n); if (el.value === '') delete IN.val[el.dataset.n]; else { let x = Math.round(+el.value * 100) / 100; if (isNaN(x) || x < 0) x = 0; if (x > +k.Bobot) { x = +k.Bobot; el.value = x; } IN.val[el.dataset.n] = x; } inDirty(); };
INP.inTxt = el => { const n = el.dataset.n, k = (DB.X.kunci[IN.ex] || []).find(x => x.No === +n); IN.txt[n] = el.value; if (el.value.trim()) { const m = CALC.cocokIsian(el.value, k.Kunci, k.Alternatif); IN.val[n] = m ? +k.Bobot : 0; inDirty(); const r = el.closest('.qrow'); r.querySelector('[data-in=inSk]').value = IN.val[n]; const lastB = r.querySelector('.bd'); const nb = document.createElement('span'); nb.innerHTML = m ? badge('Cocok ✓', 'ok') : badge('Tidak cocok', 'er'); if (lastB) lastB.replaceWith(nb.firstChild); else r.append(nb.firstChild); } };
INP.inQ = el => { const v = el.value.toUpperCase().replace(/[^A-E]/g, ''); el.value = v; const pgs = (DB.X.kunci[IN.ex] || []).filter(k => k.Tipe === 'PG'); pgs.forEach((k, i) => { if (v[i]) IN.val[k.No] = v[i]; else if (i < v.length) delete IN.val[k.No]; }); inDirty(); const pgBtns = $$('.qrow').filter(r => r.querySelector('[data-a=inPG]')); pgBtns.forEach((r, i) => $$('button', r).forEach(b => b.classList.toggle('on', IN.val[pgs[i].No] === b.dataset.v))); };
ACT.inClear = () => { IN.val = {}; IN.txt = {}; IN.dirty = true; renderPage(true); };
ACT.inSave = () => { const u = DB.X.ujian[IN.ex], sis = sisKelas(u.Kelas), i = sis.findIndex(s => s.ID === IN.sid); inCommit(u); const nx = sis[i + 1]; toast('Jawaban ' + (DB.X.siswa[IN.sid] || {}).Nama + ' disimpan.'); if (nx) { IN.sid = nx.ID; IN.f = ''; } renderPage(true); };
CHG.pnNo = el => { IN.nomor = el.value; renderPage(true); };
CHG.pnV = async el => { const u = DB.X.ujian[IN.ex], k = (DB.X.kunci[u.ID] || []).find(x => x.No === +IN.nomor), sid = el.dataset.id; await loadJaw(u.ID); let v = el.value; const p = {};
  if (k.Tipe === 'PG') { const cur = Object.assign({}, (DB.jaw[u.ID][sid] || {})); const ans = {}; Object.keys(cur).forEach(n => { if (+n <= 100) ans[n] = cur[n]; }); if (v) ans[k.No] = v; else delete ans[k.No]; p.ans = ans; }
  else if (k.Tipe === 'Isian' || k.Tipe === 'Uraian') { if (v !== '') { v = Math.max(0, Math.min(+k.Bobot, Math.round(+v * 100) / 100)); el.value = v; } p.skor = { [k.No]: v }; } else { v = v.toUpperCase().replace(/\s/g, ''); el.value = v; p.jwb = { [k.No]: v }; }
  commitJawab(u.ID, sid, p); };
ACT.scanOpen = () => Scan.open(IN.ex);
