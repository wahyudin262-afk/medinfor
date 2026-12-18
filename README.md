# Media Pembelajaran Informatika Kelas 9

```text
index.html     # Struktur halaman (Bab 1-4, Mode Guru, layar login)
style.css      # Seluruh tampilan (tema DigiLab, Bab 3, akun siswa)
script.js      # Seluruh logika (Firebase, akun, kuis, simulator, video)
assets/
  images/      # Taruh gambar (.png/.jpg/.svg) di sini
  videos/      # Taruh video (.mp4) di sini
```

## Menambah video
1. Salin file ke `assets/videos/`, misalnya `assets/videos/bab2-flowchart.mp4`.
2. Salin blok ini ke bagian `index.html` yang diinginkan, ganti nama file dan judul:
```html
<figure class="video-box no-print">
  <figcaption><span class="video-tag">🎬 Video Pembelajaran</span><strong>Judul Video</strong><small>Deskripsi singkat.</small></figcaption>
  <video class="lesson-video" controls preload="metadata" playsinline><source src="assets/videos/NAMA-FILE.mp4" type="video/mp4"></video>
  <div class="video-missing" hidden>⚠️ Video belum ditemukan. Simpan file di <code>assets/videos/NAMA-FILE.mp4</code></div>
</figure>
```
Video yang sudah disiapkan slotnya: `bab1-penyajian-data.mp4`, `bab2-algoritma-lanjutan.mp4`, `bab3-tp1-dapur-data.mp4`, `bab3-tp2-troubleshooting.mp4`, `bab3-tp3-digital-mindfulness.mp4`, `bab4-keamanan-digital.mp4`.

## Menambah gambar
1. Salin file ke `assets/images/`.
2. Tulis di `index.html`: `<img src="assets/images/NAMA.png" alt="Deskripsi gambar" class="rounded-xl max-w-full">`

## Catatan
* Gunakan video MP4 (H.264). GitHub menolak file di atas 100 MB.
* Tailwind, ikon, dan Firebase dimuat dari internet, jadi perangkat perlu terhubung ke internet.
* Akun siswa memakai koleksi Firestore `akun_siswa`; Rules Firestore harus mengizinkan baca/tulis ke koleksi ini.

---

## Pembaruan UI Terpadu (v2)

**Tampilan**
- Satu *app bar* untuk semua mode: logo, pemilih mode **Siswa | Guru**, chip akun, tombol cetak. Warna app bar berubah ungu saat Mode Guru aktif.
- **Mode Siswa**: dasbor ringkasan (sapaan, checklist, progres kelulusan, status Bab 1–3 & Profil) + bilah navigasi bab yang menempel di atas saat scroll + pencarian materi. Enam tab: Bab 1–4, Tugas, Latihan TKA.
- **Mode Guru**: kartu statistik (absen, TKA, tugas, refleksi, menunggu konfirmasi), menu samping berkelompok (Pemantauan / Konten / Data) dengan lencana jumlah; menjadi tab horizontal di layar kecil.
- **Bab 3 (DigiLab)** menyatu: header ganda disederhanakan, identitas diisi otomatis dari akun.
- Gerbang login dua kolom, dropdown kelas 9.1–9.11 (menggantikan input bebas), font tunggal, fokus keyboard jelas, tautan "Lewati ke konten", dan dukungan `prefers-reduced-motion`.

**Perbaikan fungsional**
- **Absen harian otomatis** saat siswa login (satu kali per akun per hari). Sebelumnya form absen lama tersembunyi permanen sejak sistem akun dibuat, sehingga Rekap Absen guru tidak terisi.
- **Keamanan (XSS)**: semua data buatan pengguna (nama, catatan, tautan, jawaban essay, judul materi/video) kini di-escape sebelum ditampilkan; tautan hanya menerima `http/https`.
- Tombol "Konfirmasi" nonaktif bila nilai bab belum ≥ 70; statistik "menunggu konfirmasi" terisi sejak guru masuk.
- Teks pada halaman kini bisa diseleksi (area Latihan TKA tetap terkunci).

**Berkas yang diubah**: `index.html` (kerangka), `style.css` (blok "UI TERPADU v2" di akhir), `script.js` (patch escape, absen otomatis, bagian "(5) UI TERPADU").

---

## Pembaruan v2.1 — Jelajah Biner (PWA, Diskusi, Avatar)

**Merek & logo**: aplikasi kini bernama *Jelajah Biner* (logo aplikasi di app bar, favicon, ikon layar utama). Logo SMP Negeri 1 Baubau tampil di halaman login, footer, avatar guru di forum, dan gambar pratinjau tautan (`assets/images/og-image.png`).

**Tombol Pasang Aplikasi (PWA)**: tombol di app bar, banner di dasbor siswa, dan tautan di halaman login. Di Chrome/Edge/Android muncul dialog pasang bawaan; di iPhone dan browser lain muncul panduan langkah demi langkah. Berkas terkait: `manifest.webmanifest`, `sw.js`, `assets/images/icon-*.png`.
- Wajib dibuka lewat **https** (GitHub Pages, Netlify, Firebase Hosting, dsb.) atau `localhost`; tidak berfungsi dari `file://`.
- Pratinjau tautan WhatsApp: ubah `og:image` di `<head>` `index.html` menjadi alamat lengkap, mis. `https://domain-anda/assets/images/og-image.png`.
- Setelah mengubah kode, naikkan `VERSION` di `sw.js` (mis. `jb-v2`) agar cache perangkat siswa diperbarui.

**Forum Diskusi**: kini tab tersendiri ("Diskusi") di navigasi bab, terpisah dari materi. Postingan terbaru di atas, menampilkan waktu, avatar, dan lencana "Guru". Draf balasan tidak hilang saat ada reaksi baru, dan balasan memakai `arrayUnion` (aman bila dua orang membalas bersamaan).

**Avatar**: foto profil siswa (diunggah di *Akun Saya*, tersedia setelah progres ≥ 70%) dan foto guru (klik avatar di panel guru → *Ganti foto*) tampil di postingan dan balasan. Tanpa foto: inisial nama (siswa) atau logo sekolah (guru).
- Foto disimpan di koleksi Firestore baru **`profil_publik/{username}`** (hanya nama + foto, tanpa hash sandi). Pastikan aturan Firestore mengizinkan baca/tulis koleksi ini, sama seperti `forum_diskusi`.
