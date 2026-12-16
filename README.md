# E_NilaiKu Baguyo

Koreksi soal otomatis → analisis butir soal → konversi nilai → **template import e-Rapor** (`f_nilai__kelas__mapel.xlsx`) — satu aplikasi untuk guru.

- **Frontend** (folder ini): HTML/CSS/JavaScript murni, dihosting di GitHub Pages.
- **Backend**: Google Apps Script sebagai REST API JSON (berkas `Kode.gs` dan `appsscript.json` disajikan terpisah; **tidak** ada di repositori ini).
- Isi satu-satunya konfigurasi di `js/config.js` (`API_URL` = URL `/exec` Web App).
- Panduan lengkap: `PANDUAN-INSTALASI.md`.

Struktur: `index.html`, `css/app.css`, `js/` (`core.js` inti & data lokal, `erapor.js` mesin template e-Rapor, `omr.js` pembaca LJK, `calc.js` kalkulasi, `p-*.js` halaman).
