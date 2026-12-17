# Panduan Instalasi — E_NilaiKu Baguyo v1.0

Aplikasi terdiri dari **dua bagian terpisah**:

| Bagian | Isi | Dipasang di |
|---|---|---|
| **Backend** | `Kode.gs` + `appsscript.json` | Google Apps Script (akun Google Anda) |
| **Frontend** | folder `e-nilaiku-baguyo/` (berisi `index.html`, `css/`, `js/`) | GitHub Pages |

Urutannya: **(1) pasang backend → (2) salin URL-nya ke `js/config.js` → (3) unggah frontend ke GitHub Pages.**

---

## Tahap 1 — Pasang Backend (±10 menit)

1. Buka <https://script.google.com> dengan akun Google yang akan menjadi pemilik data → **Proyek baru**. Beri nama `E_NilaiKu Baguyo API`.
2. Hapus isi `Code.gs`, lalu **tempel seluruh isi `Kode.gs`**. Simpan (Ctrl+S).
3. Klik ⚙️ **Setelan proyek** → centang **"Tampilkan file manifes appsscript.json di editor"**. Kembali ke Editor, buka `appsscript.json`, ganti isinya dengan isi berkas `appsscript.json` yang diberikan, simpan.
4. Di editor, pilih fungsi **`setupAppEnvironment`** pada menu dropdown → **Jalankan**. Beri izin (Lanjutan → Buka … (tidak aman) → Izinkan). Ini normal untuk skrip milik sendiri.
5. Buka **Log eksekusi**. Anda akan melihat ✅ *Folder & spreadsheet dibuat*, ✅ *Superadmin dibuat*. Setup membuat otomatis: folder Drive, spreadsheet database (19 sheet), rahasia sesi, akun Superadmin, dan pemicu (trigger) latar belakang. **Aman dijalankan ulang** — tidak menimpa data.
6. **Terapkan** → **Deployment baru** → jenis **Aplikasi web**:
   - *Jalankan sebagai*: **Saya**
   - *Yang memiliki akses*: **Siapa saja**
   → **Deploy** → **salin URL yang berakhiran `/exec`**.

> **Penting (kecepatan):** setiap kali Anda mengubah `Kode.gs` kelak, gunakan **Terapkan → Kelola deployment → ✏️ → Versi baru → Deploy** supaya URL tetap sama. Jangan buat deployment baru.

**Akun awal:** username `ujangilham`, sandi awal `ujangilham`. Aplikasi **memaksa Anda mengganti sandi** saat login pertama. Lupa sandi Superadmin? Jalankan fungsi `resetSuperadminPassword` dari editor.

---

## Tahap 2 — Isi alamat backend di frontend

1. Ekstrak `E_NilaiKu_Baguyo_Frontend.zip`. Anda mendapat folder **`e-nilaiku-baguyo`**.
2. Buka `e-nilaiku-baguyo/js/config.js` dengan Notepad/VS Code. Ganti:

```js
const API_URL = 'GANTI_DENGAN_URL_EXEC_ANDA';
```
dengan URL `/exec` dari Tahap 1, mis. `'https://script.google.com/macros/s/AKfycb.../exec'`. Simpan.

URL ini bukan rahasia. Semua rahasia (kunci sesi, hash sandi, ID spreadsheet) hanya ada di *Script Properties* backend.

---

## Tahap 3 — Unggah frontend ke GitHub Pages

> ⚠️ **Folder yang di-`git init` adalah `e-nilaiku-baguyo` itu sendiri** (folder yang langsung berisi `index.html`). Bukan folder induknya. Jangan memakai "Add file → Upload files" di web GitHub — struktur `css/` dan `js/` akan rusak dan situs 404. Selalu lewat terminal.

1. Pasang **Git** (<https://git-scm.com/download/win>, pengaturan default) dan buat akun di <https://github.com>.
2. Di GitHub: **New repository** → nama `e-nilaiku` → **Public** → *tanpa* README → **Create**.
3. Buka **PowerShell**, masuk ke folder frontend dan **pastikan `index.html` terlihat di daftar**:

```powershell
cd C:\Users\NAMA_ANDA\Downloads\e-nilaiku-baguyo
dir
```
4. Baru jalankan (ganti `USERNAME`):

```powershell
git init
git add .
git commit -m "E_NilaiKu Baguyo v1.0"
git branch -M main
git remote add origin https://github.com/USERNAME/e-nilaiku.git
git push -u origin main
```
Saat diminta *password*, tempel **Personal Access Token** (GitHub → Settings → Developer settings → Personal access tokens → *Generate new token (classic)* → centang `repo`). Mengetik/menempel token tidak menampilkan karakter apa pun — itu normal.

5. Di repository: **Settings → Pages → Source: Deploy from a branch → `main` / `/ (root)` → Save**. Tunggu 1–2 menit. Alamat aplikasi: `https://USERNAME.github.io/e-nilaiku/`.

**Memperbarui frontend kelak:** ubah berkas → di folder yang sama: `git add .` → `git commit -m "update"` → `git push`.

> Kamera hanya berfungsi di alamat **HTTPS** — GitHub Pages sudah HTTPS.

---

## Tahap 4 — Penyiapan pertama (±15 menit)

1. Buka aplikasi → **Masuk** → `ujangilham` / `ujangilham` → ganti sandi.
2. **Pengaturan**: isi nama sekolah, kepala sekolah, **tahun ajaran & semester**, KKM/batas konversi, batas T/R (default T ≥ 80%, R < 70%). Simpan.
3. **Pengguna**: tambah Operator, Wali Kelas, Guru (sandi awal wajib mereka ganti), atau biarkan guru mendaftar sendiri lalu klik **Setujui**.
4. **Data Saya**: tambah *Mata pelajaran* (KKM, bobot Harian/PTS/PAS), lalu impor *Siswa* dari Excel/CSV (kolom `NIS, NISN, Nama, Kelas`; ada tombol *Template*). **NISN wajib** bila ingin memakai template e-Rapor.

## Tahap 5 — Alur kerja guru sehari-hari

| # | Menu | Yang dilakukan |
|---|---|---|
| 1 | **Ujian & Soal** | Buat ujian, ketik kunci (PG bisa "ketik cepat" `ABCDDBAC`), isi **Kode TP** tiap butir |
| 2 | **Input & Scan** | **Cetak LJK** (F4) → siswa mengisi → **Scan Kamera** (otomatis membaca, koreksi bila perlu) atau input manual |
| 3 | **Analisis Soal** | Lihat P, D, pengecoh, kategori soal, peta penguasaan TP; unduh Excel/PDF |
| 4 | **Konversi Nilai** | Pilih kelas–mapel, metode, lihat pratinjau, lalu klik **Simpan Konversi** (hak simpan: **guru untuk mapel miliknya**, wali kelas untuk kelasnya, Operator/Superadmin untuk semua) |
| 5 | **Nilai Akhir** | *Isi dari konversi*, ubah bila perlu (wajib catatan bila berbeda), **Simpan semua** — hak simpan sama dengan Konversi |
| 6 | **Template e-Rapor** | Unggah template kosong dari e-Rapor → cocokkan → periksa chip **T/R** → **Unduh** `.xlsx` → unggah ke e-Rapor |

**Tentang template e-Rapor:** ID tersembunyi di berkas (kolom B–D, baris 2, ID TP) milik e-Rapor, jadi aplikasi **selalu memakai berkas template kosong dari e-Rapor sebagai dasar** dan hanya mengisi kolom *Nilai Rapor* dan *T/R*. Cocokkan siswa lewat **NISN**. Aturan e-Rapor yang dipatuhi: nilai < 100 → minimal 1 **R** dan 1 **T**; nilai 100 → tanpa R, minimal 1 T. Siswa yang belum ada nilainya dibiarkan apa adanya.

Tips akurasi scan: cahaya merata, LJK rata di meja, 4 kotak hitam sudut terlihat penuh, dekatkan sampai bingkai hijau memenuhi layar. Cetak ulang LJK bila daftar siswa kelas berubah (nomor urut mengikuti urutan nama).

## Tahap 6 — Pindah dari aplikasi lama (opsional)

**Pengaturan → Pindahkan data dari aplikasi lama** → tempel URL spreadsheet Smart Analisa Baguyo / E-Katrol lama → **Pindai dulu** (tidak menulis apa pun) → **Impor sekarang**. Aman diulang (tidak menggandakan data). Sandi pengguna lama tidak ikut dipindah.

---

## Keamanan & privasi

- Rahasia (kunci sesi HMAC, hash sandi per pengguna, ID spreadsheet/folder) **hanya** di *Script Properties*; sheet `Users` tidak menyimpan sandi; frontend tidak berisi rahasia apa pun.
- Peran diperiksa **di server** pada setiap permintaan. Guru hanya melihat data miliknya; Wali Kelas melihat kelasnya; Operator/Superadmin melihat semua. Opsi *Data induk bersama* (Pengaturan) membuat kelas/siswa/mapel/TP buatan admin terlihat (baca saja) oleh semua.
- 5× salah sandi → akun terkunci 15 menit. Sesi berlaku 12 jam; ganti sandi/nonaktifkan akun mengakhiri semua sesi pengguna itu.
- Logout menghapus data & token dari perangkat.
- Untuk memutar kunci sesi (mengeluarkan semua pengguna): jalankan `rotasiSecretSesi`.

## Kecepatan (tanpa jeda antar menu)

- Seluruh data pengguna dimuat **satu kali** lalu disimpan di memori dan di perangkat → berpindah menu **0 ms**, tanpa menunggu server.
- Perubahan tampil **seketika** (optimistik); penyimpanan berjalan di latar belakang (indikator "Menyimpan… / Tersimpan" di atas).
- Sinkronisasi antar perangkat memakai pemeriksaan versi yang sangat murah (tiap 45 detik saat aplikasi terbuka).
- Server memakai cache berlapis berversi + pemanasan otomatis tiap menit (hemat kuota? jalankan `matikanKeepWarm`; hidupkan lagi `nyalakanKeepWarm`).
- Jalankan `cekPerforma` di editor untuk memeriksa cache, pemicu, dan antrean.
- **Setelah mengedit sheet langsung** (bukan lewat aplikasi), jalankan `bersihkanCache`.

## Kuota & batas Google Apps Script

Eksekusi maks 6 menit/permintaan (impor dipecah 300 siswa per panggilan); pemicu 1 menit memakai sebagian kuota harian pemicu — aman untuk 1 sekolah. Foto LJK ≤ ±900 KB (dikompres otomatis). Untuk ujian dengan puluhan ribu baris jawaban, cache sheet jawaban bisa melewati batas 1 MB sehingga bacaan sedikit lebih lambat (tetap berfungsi).

## Pemecahan masalah

| Gejala | Penyebab & solusi |
|---|---|
| Halaman 404 di GitHub Pages | `index.html` tidak di root repo. Ulangi Tahap 3 dari folder `e-nilaiku-baguyo` (pastikan `dir` menampilkan `index.html`). Cek Settings → Pages: `main` / root |
| Tampil "API_URL belum diisi" | Isi `js/config.js` (Tahap 2), lalu `git add . && git commit -m fix && git push` |
| "Tidak dapat terhubung ke server" | Deployment bukan "Siapa saja", atau URL bukan `/exec`. Terapkan ulang sebagai Aplikasi web |
| Perubahan backend tidak berlaku | Buat **Versi baru** pada deployment yang sama (bukan deployment baru) |
| Kamera tidak mau menyala | Pastikan alamat `https://…github.io`, izinkan kamera di browser |
| Template e-Rapor "kolom NISN tidak ditemukan" | Berkas bukan template import nilai dari e-Rapor; unduh ulang dari e-Rapor |
| Siswa "tidak ada di aplikasi" pada template | NISN beda/kosong. Perbaiki di Data Saya atau klik **Tambahkan siswa** di langkah 2 |
| Lupa sandi Superadmin | Jalankan `resetSuperadminPassword` di editor Apps Script |
