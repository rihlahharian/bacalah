# My Library — Personal Reading Companion

Aplikasi pencatat perpustakaan pribadi berbasis React + Vite. Antarmuka berbahasa Indonesia dan dirancang untuk membantu membangun kebiasaan membaca.

## Fitur
- Dashboard aktivitas dan buku terakhir dibaca.
- Rak buku fisik dan digital dengan cover berwarna.
- Tambah, edit, hapus, cari, dan filter buku.
- Update halaman terakhir dan catat durasi sesi membaca.
- Target membaca harian, bulanan, dan tahunan.
- Catatan per buku dan OCR foto ke teks menggunakan Tesseract.js.
- Reminder browser (berjalan ketika tab aplikasi terbuka).
- Analitik sesi membaca.
- Ekspor dan impor backup JSON.
- Penyimpanan lokal browser menggunakan LocalStorage.

## Menjalankan di komputer

Pastikan Node.js 20 atau lebih baru sudah terpasang.

```bash
npm install
npm run dev
```

Buka alamat lokal yang ditampilkan Vite (biasanya http://localhost:5173).

Untuk membuat build:

```bash
npm run build
npm run preview
```

## Upload ke GitHub

1. Buat repository baru bernama `my-library-app` di GitHub.
2. Ekstrak ZIP project ini.
3. Upload seluruh isi folder project ke repository (jangan upload folder ZIP-nya).
4. Pastikan file `package.json`, `index.html`, `vite.config.js`, `src/`, dan `.github/` berada di root repository.
5. Buka **Settings → Pages**.
6. Pada **Build and deployment → Source**, pilih **GitHub Actions**.
7. Pastikan branch utama bernama `main`, lalu push perubahan.
8. Buka tab **Actions** dan tunggu workflow `Deploy to GitHub Pages` selesai.
9. Website akan tersedia di `https://USERNAME.github.io/my-library-app/`.

Jika nama repository bukan `my-library-app`, ubah nilai `base` pada `vite.config.js` agar sesuai nama repository, termasuk garis miring di awal dan akhir.

## Catatan penting
- Data disimpan di browser/perangkat yang digunakan. Data tidak otomatis tersinkron antar perangkat atau browser.
- Gunakan menu Pengaturan untuk ekspor backup secara berkala.
- OCR memerlukan koneksi internet pada penggunaan awal untuk mengunduh data bahasa Tesseract.
- Reminder browser memerlukan izin notifikasi dan tab aplikasi tetap terbuka. Untuk notifikasi terjadwal saat aplikasi ditutup, diperlukan backend/push notification.
- Versi ini belum memiliki akun pengguna atau database cloud.
