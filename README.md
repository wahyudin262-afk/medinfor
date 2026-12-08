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
