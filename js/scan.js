/* Scan LJK kamera penuh (overlay) — pembacaan di browser memakai omr.js; hasil dikoreksi lalu disimpan lewat antrean optimistik */
const Scan = {
  D: null, cur: null, stream: null, loop: 0, busy: false, okN: 0, lastC: null, pend: null, cool: 0, lc: null, ex: '',
  open(ex) {
    const u = DB.X.ujian[ex]; if (!u) return toast('Pilih ujian dulu.', 'err'); const ks = DB.X.kunci[ex] || []; if (!ks.length) return toast('Ujian ini belum punya kunci soal.', 'err');
    const sis = sisKelas(u.Kelas); if (!sis.length) return toast('Kelas ini belum punya siswa.', 'err'); try { ljkPages(specOf(ex)); } catch (e) { return toast(e.message, 'err'); }
    const a = DB.an[ex], done = {}; (a ? a.hasil : []).forEach(h => { if (h[3]) done[h[0]] = 1; });
    this.ex = ex; this.D = { nama: u.Nama, kelas: u.Kelas, spec: specOf(ex), items: ks.map(k => ({ no: +k.No, tipe: k.Tipe, max: +k.Bobot })), siswa: sis.map(s => ({ id: s.ID, nama: s.Nama, done: !!done[s.ID] })) };
    this.pend = null; this.cool = 0; this.cur = null; this.next();
    const el = document.createElement('div'); el.id = 'scan'; el.innerHTML = `<div class="hdr"><button class="btn gh ico" data-a="scanClose" aria-label="Tutup">${ic('x')}</button><div style="flex:1;min-width:0"><b style="display:block;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(u.Nama)} • ${esc(u.Kelas)}</b><span class="xs mu" id="scProg"></span></div><select class="in sm" id="scSel" style="max-width:48%"></select></div>
    <div class="st" id="scSt">Ketuk Mulai Kamera, lalu arahkan ke LJK sampai 4 kotak hitam sudut terlihat.</div><div class="cam" id="scCam" hidden><video id="scVid" playsinline muted></video><canvas class="ov" id="scOv"></canvas></div>
    <div class="res" id="scRes" hidden></div><div class="ctl"><button class="btn pri" id="scStart" style="min-height:52px;padding:0 28px">${ic('cam')}Mulai Kamera</button><button class="shot" id="scShot" hidden aria-label="Ambil foto"></button><label class="sm" style="display:flex;gap:6px;align-items:center;color:#cbd5e1"><input type="checkbox" id="scAuto" checked>Simpan otomatis bila bersih</label></div>`;
    document.body.appendChild(el); document.body.style.overflow = 'hidden'; this.draw(); $('#scSel').onchange = e => { this.cur = e.target.value; }; $('#scStart').onclick = () => this.start(); $('#scShot').onclick = () => this.shot();
  },
  close() { clearTimeout(this.loop); if (this.stream) this.stream.getTracks().forEach(t => t.stop()); this.stream = null; const e = $('#scan'); if (e) e.remove(); document.body.style.overflow = ''; this.pend = null; renderPage(false); },
  st(m, c) { const e = $('#scSt'); if (e) { e.textContent = m; e.className = 'st ' + (c || ''); } },
  next() { const n = this.D.siswa.find(s => !s.done); if (n) this.cur = n.id; else if (!this.cur && this.D.siswa[0]) this.cur = this.D.siswa[0].id; },
  draw() { const D = this.D; $('#scProg').textContent = D.siswa.filter(s => s.done).length + '/' + D.siswa.length + ' siswa terkoreksi'; const s = $('#scSel'); s.innerHTML = ''; D.siswa.forEach((x, i) => s.add(new Option((x.done ? '✓ ' : '') + (i + 1) + '. ' + x.nama, x.id))); s.value = this.cur; },
  async start() {
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) return this.st('Kamera hanya bisa dipakai lewat alamat HTTPS (GitHub Pages), bukan file lokal atau http.', 'w');
    try {
      const tries = [{ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }, { video: { facingMode: 'environment' }, audio: false }, { video: true, audio: false }]; let err = null;
      for (const c of tries) { try { this.stream = await navigator.mediaDevices.getUserMedia(c); err = null; break; } catch (e) { err = e; if (['NotAllowedError', 'NotFoundError', 'NotReadableError', 'SecurityError'].includes(e.name)) break; } }
      if (!this.stream) throw err || new Error('x'); try { await this.stream.getVideoTracks()[0].applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (e) {}
      const v = $('#scVid'); v.srcObject = this.stream; await v.play(); $('#scCam').hidden = false; $('#scStart').hidden = true; $('#scShot').hidden = false; this.okN = 0; this.tick(); this.st('Arahkan ke LJK…');
    } catch (e) { this.st({ NotAllowedError: 'Izin kamera ditolak. Izinkan kamera untuk situs ini di pengaturan browser lalu coba lagi.', NotFoundError: 'Perangkat tidak punya kamera.', NotReadableError: 'Kamera sedang dipakai aplikasi lain.' }[e.name] || 'Kamera tidak tersedia (' + (e.name || '?') + ').', 'w'); }
  },
  guide(det, w, h) {
    const o = $('#scOv'); if (!o) return; o.width = w; o.height = h; const c = o.getContext('2d'); c.lineWidth = 3;
    if (det) { c.strokeStyle = '#34B38A'; c.fillStyle = 'rgba(52,179,138,.18)'; c.beginPath(); det.pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.fill(); c.stroke(); }
    else { const mh = Math.min(h * 0.92, w * 0.7 * 1.535), bw = mh / 1.535; c.strokeStyle = 'rgba(255,255,255,.7)'; c.setLineDash([10, 8]); c.strokeRect((w - bw) / 2, (h - mh) / 2, bw, mh); }
  },
  tick() {
    if (!this.stream) return; const v = $('#scVid');
    if (v && v.videoWidth && !this.busy) {
      const w = 480, h = Math.round(w * v.videoHeight / v.videoWidth); this.lc = this.lc || document.createElement('canvas'); this.lc.width = w; this.lc.height = h; const x = this.lc.getContext('2d', { willReadFrequently: true }); x.drawImage(v, 0, 0, w, h);
      let det = null; try { det = findMarkers(toGray(x.getImageData(0, 0, w, h)), w); } catch (e) {} this.guide(det, w, h);
      if (!det) { this.okN = 0; this.lastC = null; this.st('Arahkan ke LJK — 4 kotak hitam sudut harus terlihat'); }
      else if (det.frac < 0.28) { this.okN = 0; this.st('Dekatkan kamera sampai LJK memenuhi layar', 'w'); }
      else { const c = det.pts.reduce((a, p) => ({ x: a.x + p.x / 4, y: a.y + p.y / 4 }), { x: 0, y: 0 }); this.okN = this.lastC && Math.hypot(c.x - this.lastC.x, c.y - this.lastC.y) < w * 0.02 ? this.okN + 1 : 1; this.lastC = c;
        if (this.pend) this.st('Periksa hasil di bawah, lalu Simpan atau Ulangi', 'o'); else if (this.okN >= 5 && Date.now() > this.cool) { this.st('Membaca…', 'o'); return this.shot(); } else this.st('LJK terdeteksi — tahan stabil…', 'o'); }
    }
    this.loop = setTimeout(() => this.tick(), 250);
  },
  shot() {
    if (this.busy) return; this.busy = true; const v = $('#scVid'), r = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * r); c.height = Math.round(v.videoHeight * r); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    setTimeout(() => { try { const res = scanGray(toGray(c.getContext('2d').getImageData(0, 0, c.width, c.height)), this.D.spec); if (!res.ok) this.st(res.why, 'w'); else this.show(res); } catch (e) { this.st('Gagal membaca: ' + e.message, 'w'); } finally { this.busy = false; if (this.stream && !this.pend) { clearTimeout(this.loop); this.loop = setTimeout(() => this.tick(), 400); } } }, 30);
  },
  show(r) {
    const ss = this.D.siswa; let who = '';
    if (r.noUrut !== null && r.noUrut >= 1 && r.noUrut <= ss.length) { this.cur = ss[r.noUrut - 1].id; who = 'No. Urut ' + r.noUrut + ' → ' + ss[r.noUrut - 1].nama; } else who = 'No. Urut tidak terbaca — memakai siswa terpilih: ' + (ss.find(s => s.id === this.cur) || {}).nama;
    const cv = document.createElement('canvas'); cv.width = r.wg.w; cv.height = r.wg.h; const cx = cv.getContext('2d'), im = cx.createImageData(r.wg.w, r.wg.h); for (let i = 0, j = 0; i < r.wg.d.length; i++, j += 4) { im.data[j] = im.data[j + 1] = im.data[j + 2] = r.wg.d[i]; im.data[j + 3] = 255; } cx.putImageData(im, 0, 0);
    const jpg = cv.toDataURL('image/jpeg', 0.55), ans = {}, jwb = {}, skor = {}, flag = {}, hasAny = Object.keys(r.q).length > 0 || Object.keys(r.s).length > 0, hasPG = Object.keys(r.q).some(n => +n <= 100);
    if (!hasAny) { this.st('Halaman ' + r.page + ' dari ' + r.pages + ' tidak berisi soal berbulatan. Pindai halaman 1.', 'w'); this.cool = Date.now() + 2500; return; }
    Object.keys(r.q).forEach(n => { const q = r.q[n]; if (+n > 300) jwb[n] = q.a || null; else if (q.a) ans[n] = q.a; if (q.st !== 'ok') flag[n] = q.st; }); Object.keys(r.s).forEach(n => { const q = r.s[n]; if (q.v !== null) skor[n] = q.v; if (q.st !== 'ok') flag[n] = q.st; });
    paintRead(cx, this.D.spec, r); this.pend = { ans: ans, jwb: jwb, skor: skor, flag: flag, hasPG: hasPG, total: Object.keys(r.q).length + Object.keys(r.s).length, page: r.page, pages: r.pages, jpg: jpg, ov: cv.toDataURL('image/jpeg', 0.6), who: who }; navigator.vibrate && navigator.vibrate(60); this.paint();
    const bad = Object.keys(flag).filter(k => flag[k] !== 'kosong').length; if ($('#scAuto').checked && !bad && (Object.keys(ans).length || Object.keys(skor).length || Object.keys(jwb).some(k => jwb[k]))) this.save();
  },
  max(no) { const it = this.D.items.find(x => x.no === no); return it ? it.max : 99; },
  paint() {
    const p = this.pend, ks = Object.keys(p.flag), bad = ks.filter(k => p.flag[k] !== 'kosong'), rs = $('#scRes'); rs.hidden = false; const me = this;
    rs.innerHTML = `<h4>${esc(p.who)}${p.pages > 1 ? ' • halaman ' + p.page + '/' + p.pages : ''}</h4><div class="row" style="gap:8px;margin:8px 0">${badge((p.total - ks.length) + ' terbaca', 'ok')}${badge(bad.length + ' perlu dicek', 'wr')}${badge((ks.length - bad.length) + ' kosong', 'mu')}</div>${p.pages > 1 ? '<p class="xs mu">LJK ini punya beberapa halaman — pindai tiap halaman dan simpan satu per satu.</p>' : ''}`
      + (bad.length ? '<p class="xs wr" style="margin:6px 0">Perbaiki butir bertanda di bawah (ketuk jawaban yang benar):</p>' : '') + ks.map(k => { const n = +k, lb = noLabel(n);
        if (n > 300) return `<div class="qrow"><span class="no">${lb}</span><input class="in sm gv" data-k="${k}" maxlength="8" style="text-transform:uppercase;width:120px" value="${esc(p.jwb[k] || '')}" placeholder="mis. AC / BSB"><span class="xs mu">${esc(p.flag[k])}</span></div>`;
        return n <= 100 ? `<div class="qrow"><span class="no">${lb}</span><div class="bub">${'ABCDE'.split('').map(l => `<button data-k="${k}" data-l="${l}" class="${p.ans[k] === l ? 'on' : ''}">${l}</button>`).join('')}</div><span class="xs mu">${esc(p.flag[k])}</span></div>`
          : `<div class="qrow"><span class="no">${lb}</span><input class="in sm sv" data-k="${k}" type="number" inputmode="decimal" min="0" max="${me.max(n)}" step="0.5" style="width:90px" value="${p.skor[k] === undefined ? '' : p.skor[k]}"><span class="xs mu">/ ${me.max(n)} ${esc(p.flag[k])}</span></div>`; }).join('')
      + `<img alt="Hasil bacaan" src="${p.ov}" style="width:100%;max-width:420px;border-radius:12px;margin:10px 0;display:block"><div class="row"><button class="btn pri" id="scSave">Simpan & Lanjut</button><button class="btn gh" id="scRe">Ulangi</button></div>`;
    $$('.bub button', rs).forEach(b => b.onclick = () => { const k = b.dataset.k, l = b.dataset.l; if (p.ans[k] === l) delete p.ans[k]; else p.ans[k] = l; p.flag[k] = 'diperbaiki'; this.paint(); });
    $$('input.gv', rs).forEach(i => i.onchange = () => { const k = i.dataset.k, v = i.value.toUpperCase().replace(/[^A-J_]/g, ''); i.value = v; p.jwb[k] = v || null; p.flag[k] = 'diperbaiki'; });
    $$('input.sv', rs).forEach(i => i.onchange = () => { const k = i.dataset.k; if (i.value === '') delete p.skor[k]; else { let x = Math.round(+i.value * 100) / 100; if (isNaN(x) || x < 0) x = 0; if (x > this.max(+k)) x = this.max(+k); p.skor[k] = x; i.value = x; } p.flag[k] = 'diperbaiki'; });
    $('#scSave').onclick = () => this.save(); $('#scRe').onclick = () => { this.pend = null; rs.hidden = true; this.cool = Date.now() + 1500; this.okN = 0; };
  },
  save() {
    if (!this.pend) return; const p = this.pend, sid = this.cur, s = this.D.siswa.find(a => a.id === sid), pay = { sumber: 'Scan' };
    if (p.hasPG) pay.ans = p.ans; const jw = {}; Object.keys(p.jwb).forEach(k => { jw[k] = p.jwb[k] || ''; }); if (Object.keys(jw).length) pay.jwb = jw; if (Object.keys(p.skor).length) pay.skor = p.skor;
    loadJaw(this.ex).then(() => { commitJawab(this.ex, sid, pay); API.call('foto', { ujian: this.ex, sid: sid, b64: p.jpg.split(',')[1] }); });   // foto ke Drive di latar belakang
    s.done = true; navigator.vibrate && navigator.vibrate(80); this.pend = null; $('#scRes').hidden = true; this.cool = Date.now() + 2500; this.okN = 0; const n = this.D.siswa.find(a => !a.done); this.cur = n ? n.id : sid; this.draw();
    this.st(n ? '✓ ' + s.nama + ' tersimpan. Ganti lembar berikutnya.' : '✓ Semua siswa sudah terkoreksi. Tutup untuk melihat hasil.', 'o');
  }
};
ACT.scanClose = () => Scan.close();
