/* ==========================================================================
   MEDIA PEMBELAJARAN INFORMATIKA KELAS 9 - SCRIPT UTAMA
   Urutan isi: (1) Aplikasi utama + Firebase  (2) Akun siswa & konfirmasi guru
               (3) Bab 3 DigiLab               (4) Penanganan video lokal
   Catatan: ditulis sebagai skrip biasa (bukan type="module") agar tetap bisa
   dibuka lewat klik ganda index.html maupun GitHub Pages.
   ========================================================================== */

/* ===== (1) APLIKASI UTAMA + FIREBASE ===== */
const __appReady = (async function () {
const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js");
const { 
      getFirestore, collection, addDoc, deleteDoc, doc, updateDoc, 
      onSnapshot, getDocs, getDoc, setDoc, arrayUnion, arrayRemove 
    } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");

    const firebaseConfig = {
      apiKey: "AIzaSyCcteYGlVMoWO2C4IWniu7rjghxSPoXAXg",
      authDomain: "situs-informatika-9.firebaseapp.com",
      databaseURL: "https://situs-informatika-9-default-rtdb.firebaseio.com",
      projectId: "situs-informatika-9",
      storageBucket: "situs-informatika-9.firebasestorage.app",
      messagingSenderId: "475564592954",
      appId: "1:475564592954:web:20a5b3fe52f20293590a03"
    };

    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app);

    let isTeacher = false;
    let quizTimerInterval = null;
    let isQuizActive = false;
    let quizLocked = false;
    let webcamStream = null;

    // FUNGSI VERIFIKASI NIP GURU VIA FIREBASE FIRESTORE (TANPA HARDCODE DI KODE HTML)
    async function verifyTeacherNIP(inputNIP) {
      const configRef = doc(db, "config", "teacher_access");
      try {
        const configSnap = await getDoc(configRef);
        if (configSnap.exists()) {
          return String(configSnap.data().nip || "").trim() === inputNIP;
        }
        return false;
      } catch (error) {
        console.warn("Gagal koneksi verifikasi NIP Firestore:", error);
        return false;
      }
    }

    // DATABASE 30 SOAL LATIHAN BAB 1 (PENYAJIAN DATA)
    const m1TkaQuestions = [
      {
        q: "1. Kumpulan fakta mentah berupa angka atau teks yang belum memiliki struktur dan arti informasi jelas dinamakan...",
        options: ["Data Mentah", "Tabel Terstruktur", "Diagram Informasi", "Database Terolah"],
        answer: 0,
        why: "Data mentah adalah kumpulan fakta atau nilai yang belum dikelompokkan dan belum memiliki konteks penjelasan."
      },
      {
        q: "2. Pada perangkat lunak spreadsheet seperti Excel atau Google Sheets, pertemuan antara kolom B dan baris ke-5 disebut sebagai...",
        options: ["Baris B5", "Kolom B5", "Sel B5", "Range B5"],
        answer: 2,
        why: "Sel (Cell) adalah perpotongan antara kolom (huruf) dan baris (angka)."
      },
      {
        q: "3. Penulisan yang benar untuk menyatakan kumpulan sel (Range) dari sel A1 hingga sel A10 adalah...",
        options: ["A1-A10", "A1..A10", "A1;A10", "A1:A10"],
        answer: 3,
        why: "Notasi range dalam spreadsheet dipisahkan oleh tanda titik dua (:)."
      },
      {
        q: "4. Budi menulis rumus =SUMM(A1:A5) di spreadsheet. Setelah ditekan Enter, layar menunjukkan error #NAME?. Kesalahan terjadi karena...",
        options: ["Range sel kurang banyak", "Penulisan nama fungsi SUM salah ketik kelebihan huruf M", "Harus menggunakan tanda titik koma", "Tidak diawali tanda kutip"],
        answer: 1,
        why: "Error #NAME? muncul karena nama fungsi rumus tidak dikenali akibat salah ketik (=SUMM)."
      },
      {
        q: "5. Formula yang benar untuk menghitung rata-rata nilai siswa dari sel B2 sampai B8 adalah...",
        options: ["=AVG(B2:B8)", "=AVERAGE(B2:B8)", "=RATA(B2:B8)", "=MEAN(B2:B8)"],
        answer: 1,
        why: "Fungsi baku untuk statistik nilai rata-rata pada spreadsheet adalah AVERAGE."
      },
      {
        q: "6. Di sel D2 terdapat angka 80, sel D3 angka 90, dan sel D4 angka 70. Jika dimasukkan formula =AVERAGE(D2:D4), hasilnya adalah...",
        options: ["70", "80", "240", "85"],
        answer: 1,
        why: "Rata-rata = (80 + 90 + 70) / 3 = 240 / 3 = 80."
      },
      {
        q: "7. Rumus yang tepat untuk mencari nilai ujian tertinggi pada rentang C2 sampai C20 adalah...",
        options: ["=MAXIMUM(C2:C20)", "=HIGHEST(C2:C20)", "=MAX(C2:C20)", "=TOP(C2:C20)"],
        answer: 2,
        why: "Fungsi untuk nilai tertinggi disingkat MAX."
      },
      {
        q: "8. Kegunaan dari formula =MIN(E2:E10) adalah...",
        options: ["Menghitung selisih nilai E2 dan E10", "Mencari nilai terkecil pada rentang E2 sampai E10", "Menjumlahkan nilai minimum sel", "Membagi nilai E2 dengan E10"],
        answer: 1,
        why: "Fungsi MIN digunakan khusus untuk mencari nilai terkecil dari sekumpulan data."
      },
      {
        q: "9. Ani menulis rumus =IF(C2>=75; Lulus; Remidial) dan mendapat pesan error. Penulisan rumus yang sudah dibenarkan adalah...",
        options: ["=IF(C2>=75; \"Lulus\"; \"Remidial\")", "=IF(C2=>75; Lulus; Remidial)", "=SUM(C2>=75; \"Lulus\"; \"Remidial\")", "=IF C2>=75 THEN Lulus"],
        answer: 0,
        why: "Teks keluaran pada fungsi IF wajib diapit oleh tanda petik ganda (\"...\")."
      },
      {
        q: "10. Setiap penulisan rumus atau fungsi matematika pada aplikasi spreadsheet WAJIB diawali dengan simbol...",
        options: ["#", "@", "=", "$"],
        answer: 2,
        why: "Simbol sama dengan (=) adalah perintah wajib agar spreadsheet mengolah sel sebagai kalkulasi rumus."
      },
      {
        q: "11. Sel B2 berisi angka 85. Apakah hasil keluaran dari formula =IF(B2>80; \"Sangat Baik\"; \"Cukup\")?",
        options: ["Cukup", "Sangat Baik", "#VALUE!", "85"],
        answer: 1,
        why: "Karena nilai B2 (85) lebih besar dari 80 (Kondisi BENAR), maka menghasilkan teks \"Sangat Baik\"."
      },
      {
        q: "12. Seorang siswa dinyatakan Lulus HANYA JIKA Nilai Tugas (B2) >= 75 DAN Nilai Ujian (C2) >= 75. Penulisan rumus yang benar adalah...",
        options: ["=IF(OR(B2>=75; C2>=75); \"Lulus\"; \"Remidial\")", "=IF(AND(B2>=75; C2>=75); \"Lulus\"; \"Remidial\")", "=IF(B2>=75 AND C2>=75; \"Lulus\"; \"Remidial\")", "=AND(IF(B2>=75); \"Lulus\")"],
        answer: 1,
        why: "Logika AND mewajibkan seluruh syarat terpenuhi secara bersamaan."
      },
      {
        q: "13. Nilai Tugas (B2) = 90 dan Nilai Ujian (C2) = 60. Jika dieksekusi formula =IF(AND(B2>=75; C2>=75); \"Lulus\"; \"Remidial\"), hasilnya adalah...",
        options: ["Lulus", "Remidial", "Istimewa", "#N/A"],
        answer: 1,
        why: "Karena C2 (60) kurang dari 75, maka kondisi AND bernilai SALAH dan menghasilkan \"Remidial\"."
      },
      {
        q: "14. Rumus =IF(OR(B2>=90; C2>=90); \"Beasiswa\"; \"Reguler\") digunakan. Jika B2 = 95 dan C2 = 60, hasil keluaran sel adalah...",
        options: ["Reguler", "Beasiswa", "Remidial", "Error"],
        answer: 1,
        why: "Logika OR akan bernilai BENAR jika minimal salah satu syarat terlampaui (B2 = 95 >= 90)."
      },
      {
        q: "15. Kapan fungsi logika OR pada rumus spreadsheet akan bernilai BENAR (TRUE)?",
        options: ["Hanya saat semua syarat bernilai benar", "Saat minimal salah satu syarat bernilai benar", "Saat semua syarat bernilai salah", "Saat tidak ada syarat yang terpenuhi"],
        answer: 1,
        why: "Fungsi OR cukup memerlukan satu syarat bernilai benar untuk menghasilkan status TRUE."
      },
      {
        q: "16. Kapan fungsi logika AND pada rumus spreadsheet akan bernilai BENAR (TRUE)?",
        options: ["Saat minimal satu syarat benar", "Saat seluruh syarat tanpa kecuali wajib bernilai benar", "Saat syarat pertama saja yang benar", "Saat seluruh syarat bernilai salah"],
        answer: 1,
        why: "Fungsi AND mewajibkan semua syarat bernilai benar."
      },
      {
        q: "17. Jenis diagram yang paling cocok untuk membandingkan jumlah siswa antar kelas 9.1 sampai 9.11 secara langsung adalah...",
        options: ["Diagram Garis", "Diagram Batang", "Diagram Lingkaran", "Diagram Pohon"],
        answer: 1,
        why: "Diagram Batang sangat efektif membandingkan kuantitas atau jumlah antar kategori berbeda."
      },
      {
        q: "18. Jenis diagram yang paling tepat untuk menyajikan tren perubahan suhu udara dari hari Senin sampai Minggu adalah...",
        options: ["Diagram Lingkaran", "Diagram Batang", "Diagram Garis", "Diagram Hirarki"],
        answer: 2,
        why: "Diagram Garis dirancang untuk memperlihatkan tren perkembangan data berdasarkan urutan waktu."
      },
      {
        q: "19. Visualisasi data Diagram Lingkaran (Pie Chart) paling tepat digunakan saat ingin menyajikan...",
        options: ["Tren perubahan berdasarkan kurun waktu", "Proporsi persentase bagian dari keseluruhan (100%)", "Hubungan sebab akibat dua variabel", "Langkah-langkah instruksi algoritma"],
        answer: 1,
        why: "Diagram Lingkaran menunjukkan proporsi persentase tiap bagian terhadap total keseluruhan."
      },
      {
        q: "20. Total 100 siswa: 50 siswa suka Futsal, 25 Basket, 25 Voli. Jika disajikan pada Diagram Lingkaran, sektor Futsal membentuk porsi sudut...",
        options: ["90° (25%)", "180° (50%)", "360° (100%)", "45° (12.5%)"],
        answer: 1,
        why: "50 dari 100 adalah 50%. Setengah lingkaran bernilai 180° (50% dari 360°)."
      },
      {
        q: "21. Citra mengetik SUM(A1:A3) di sel tanpa menyertakan simbol sama dengan (=). Efek yang terjadi pada spreadsheet adalah...",
        options: ["Menghitung hasil penjumlahan sel", "Menampilkan teks tulisan \"SUM(A1:A3)\" biasa", "Menampilkan pesan error #VALUE!", "Sel otomatis terhapus"],
        answer: 1,
        why: "Tanpa diawali tanda =, spreadsheet menganggap isian sebagai teks biasa bukan rumus."
      },
      {
        q: "22. Fungsi statistik baku yang digunakan untuk menghitung banyaknya sel yang berisi angka adalah...",
        options: ["=SUM(...)", "=COUNT(...)", "=MAX(...)", "=AVERAGE(...)"],
        answer: 1,
        why: "Fungsi COUNT digunakan untuk menghitung jumlah sel yang berisi nilai numerik."
      },
      {
        q: "23. Apakah hasil keluaran dari instruksi formula =SUM(10; 20; 30)?",
        options: ["10", "30", "60", "20"],
        answer: 2,
        why: "SUM akan menjumlahkan seluruh angka dalam argumen: 10 + 20 + 30 = 60."
      },
      {
        q: "24. Apakah hasil kalkulasi dari instruksi formula =AVERAGE(10; 20; 30)?",
        options: ["20", "60", "10", "30"],
        answer: 0,
        why: "Rata-rata = (10 + 20 + 30) / 3 = 60 / 3 = 20."
      },
      {
        q: "25. Penulisan fungsi rumus statistik berikut yang SALAH secara sintaks baku adalah...",
        options: ["=MAX(B1:B10)", "=MAX(B1; B2; B3)", "=MAXIMUM(B1:B10)", "=MAX(10; 20; 50)"],
        answer: 2,
        why: "Nama fungsi baku spreadsheet adalah MAX, bukan MAXIMUM."
      },
      {
        q: "26. Diketahui data nilai di sel A1:A4 adalah 70, 80, 90, 100. Formula yang tepat mencari selisih nilai tertinggi dan terendah adalah...",
        options: ["=MAX(A1:A4) - MIN(A1:A4)", "=SUM(A1:A4) - AVERAGE(A1:A4)", "=HIGH(A1:A4) - LOW(A1:A4)", "=MAX(A1:A4) + MIN(A1:A4)"],
        answer: 0,
        why: "Selisih didapatkan dengan mengurangkan nilai tertinggi (=MAX) dengan nilai terendah (=MIN)."
      },
      {
        q: "27. Mengapa tabel lebih baik digunakan dibanding paragraf teks narasi panjang dalam menyajikan data hasil tes?",
        options: ["Karena tabel memakai lebih banyak gambar", "Kategori data tersusun rapi dalam baris-kolom sehingga mudah dibandingkan", "Karena tabel menghemat baterai laptop", "Sebab tabel tidak bisa diubah"],
        answer: 1,
        why: "Tabel menyusun data secara terstruktur dalam baris dan kolom sehingga memudahkan perbandingan."
      },
      {
        q: "28. Muncul pesan kesalahan #REF! pada lembar kerja spreadsheet. Penyebab kesalahan tersebut adalah...",
        options: ["Rumus salah ketik nama fungsi", "Rumus mengacu pada sel yang telah terhapus atau tidak valid", "Ukuran lebar kolom kurang luas", "Terjadi pembagian dengan angka nol"],
        answer: 1,
        why: "Error #REF! (Reference Error) terjadi saat acuan sel pada rumus sudah terhapus atau hilang."
      },
      {
        q: "29. Perhatikan rumus bertingkat: =IF(A1>=90; \"A\"; IF(A1>=80; \"B\"; \"C\")). Jika sel A1 berisi nilai 85, maka hasil predikatnya adalah...",
        options: ["A", "B", "C", "Error"],
        answer: 1,
        why: "Nilai 85 tidak memuat >= 90 (Lanjut ke syarat 2), 85 memuat >= 80, sehingga menghasilkan \"B\"."
      },
      {
        q: "30. Di Google Sheets, menu yang digunakan untuk memberikan warna sel berselang-seling agar tabel rapi dan mudah dibaca adalah...",
        options: ["Chart / Diagram", "Alternating Colors (Warna berganti-ganti)", "Sort Range", "Conditional Formatting"],
        answer: 1,
        why: "Alternating Colors adalah fitur bawaan Google Sheets untuk memberi warna latar sel berganti-ganti pada tabel."
      }
    ];

    // =========================================================================
    // DATABASE LENGKAP LATIHAN SOAL (TKA) INFORMATIKA KELAS IX (4 VARIAN DUPLIKAT x 40 PG + 10 ESSAY)
    // =========================================================================
    const tkaVariantProfiles = [
      {
        id: 1,
        label: "Varian #1 (Paket Dasar)",
        s1: {
          system: "E-Kantin",
          p1Name: "Budi", p1Belanja: "65.000", p1Bayar: "Rp. 55.000,-", p1WrongLowBayar: "Rp. 63.000,-",
          p2Name: "Ani", p2Belanja: "45.000", p2Bayar: "Rp. 45.000,-", p2WrongNonBayar: "Rp. 42.000,-", p2WrongMemBayar: "Rp. 43.000,-",
          poin: 10, threshold: "50.000", potMemHigh: "10.000", potMemLow: "2.000", potNonHigh: "3.000",
          cBelanja: "30.000", cBayar: "28.000",
          tfCompareBelanja: "Rp60.000", tfWrongDiff: "Rp10.000", tfRealDiff: "Rp7.000"
        },
        s2: {
          kkm: 75, istThreshold: 90,
          rows: [
            { name: "Andi", tugas: 85, ujian: 90, avg: "87,5", status: "Lulus" },
            { name: "Budi", tugas: 70, ujian: 65, avg: "67,5", status: "Remidial" },
            { name: "Citra", tugas: 95, ujian: 92, avg: "93,5", status: "Lulus" },
            { name: "Dewi", tugas: 80, ujian: 70, avg: "75,0", status: "Remidial" }
          ],
          lulusNames: "Andi dan Citra", topName: "Citra", topAvg: "93,5",
          remidial1Name: "Dewi", remidial1Tugas: 80, remidial1Ujian: 70,
          remidial2Name: "Budi", istNames: "Andi dan Citra"
        },
        s3: {
          game: "Hiu & Ikan", hero: "Hiu", target: "Ikan Kecil", enemy: "Kepiting",
          baseSpeed: 4, thresh1: 5, speed1: 8, thresh2: 15, speed2: 12, enemySpeed: 3,
          q16Caught: 7, q17Score: 16
        },
        s4: {
          stackBottom: "Ahmad", stackMid: "Budi", stackTop: "Cici"
        }
      },
      {
        id: 2,
        label: "Varian #2 (Duplikat Angka & Nama B)",
        s1: {
          system: "Koperasi Digital Siswa (KDS)",
          p1Name: "Raka", p1Belanja: "80.000", p1Bayar: "Rp. 68.000,-", p1WrongLowBayar: "Rp. 77.000,-",
          p2Name: "Sinta", p2Belanja: "50.000", p2Bayar: "Rp. 50.000,-", p2WrongNonBayar: "Rp. 46.000,-", p2WrongMemBayar: "Rp. 47.000,-",
          poin: 15, threshold: "60.000", potMemHigh: "12.000", potMemLow: "3.000", potNonHigh: "4.000",
          cBelanja: "40.000", cBayar: "37.000",
          tfCompareBelanja: "Rp75.000", tfWrongDiff: "Rp12.000", tfRealDiff: "Rp8.000"
        },
        s2: {
          kkm: 78, istThreshold: 92,
          rows: [
            { name: "Galih", tugas: 88, ujian: 92, avg: "90,0", status: "Lulus" },
            { name: "Hana", tugas: 72, ujian: 68, avg: "70,0", status: "Remidial" },
            { name: "Indra", tugas: 96, ujian: 94, avg: "95,0", status: "Lulus" },
            { name: "Jihan", tugas: 84, ujian: 74, avg: "79,0", status: "Remidial" }
          ],
          lulusNames: "Galih dan Indra", topName: "Indra", topAvg: "95,0",
          remidial1Name: "Jihan", remidial1Tugas: 84, remidial1Ujian: 74,
          remidial2Name: "Hana", istNames: "Galih dan Indra"
        },
        s3: {
          game: "Elang & Merpati", hero: "Elang", target: "Merpati", enemy: "Gagak Hitam",
          baseSpeed: 5, thresh1: 6, speed1: 10, thresh2: 18, speed2: 15, enemySpeed: 4,
          q16Caught: 8, q17Score: 19
        },
        s4: {
          stackBottom: "Dedi", stackMid: "Eka", stackTop: "Farah"
        }
      },
      {
        id: 3,
        label: "Varian #3 (Duplikat Angka & Nama C)",
        s1: {
          system: "Smart Kantin SMP",
          p1Name: "Dimas", p1Belanja: "55.000", p1Bayar: "Rp. 47.000,-", p1WrongLowBayar: "Rp. 52.500,-",
          p2Name: "Nadia", p2Belanja: "35.000", p2Bayar: "Rp. 35.000,-", p2WrongNonBayar: "Rp. 33.000,-", p2WrongMemBayar: "Rp. 32.500,-",
          poin: 20, threshold: "40.000", potMemHigh: "8.000", potMemLow: "2.500", potNonHigh: "2.000",
          cBelanja: "25.000", cBayar: "22.500",
          tfCompareBelanja: "Rp50.000", tfWrongDiff: "Rp8.000", tfRealDiff: "Rp6.000"
        },
        s2: {
          kkm: 80, istThreshold: 95,
          rows: [
            { name: "Kevin", tugas: 90, ujian: 95, avg: "92,5", status: "Lulus" },
            { name: "Laras", tugas: 75, ujian: 70, avg: "72,5", status: "Remidial" },
            { name: "Mira", tugas: 98, ujian: 96, avg: "97,0", status: "Lulus" },
            { name: "Naufal", tugas: 86, ujian: 76, avg: "81,0", status: "Remidial" }
          ],
          lulusNames: "Kevin dan Mira", topName: "Mira", topAvg: "97,0",
          remidial1Name: "Naufal", remidial1Tugas: 86, remidial1Ujian: 76,
          remidial2Name: "Laras", istNames: "Kevin dan Mira"
        },
        s3: {
          game: "Robot & Baterai", hero: "Robot", target: "Baterai", enemy: "Laser Merah",
          baseSpeed: 3, thresh1: 4, speed1: 7, thresh2: 12, speed2: 11, enemySpeed: 5,
          q16Caught: 6, q17Score: 13
        },
        s4: {
          stackBottom: "Gilang", stackMid: "Hilda", stackTop: "Irfan"
        }
      },
      {
        id: 4,
        label: "Varian #4 (Duplikat Angka & Nama D)",
        s1: {
          system: "Kios Otomatis Sekolah (KOS)",
          p1Name: "Fajar", p1Belanja: "90.000", p1Bayar: "Rp. 75.000,-", p1WrongLowBayar: "Rp. 85.000,-",
          p2Name: "Tari", p2Belanja: "60.000", p2Bayar: "Rp. 60.000,-", p2WrongNonBayar: "Rp. 55.000,-", p2WrongMemBayar: "Rp. 55.000,-",
          poin: 25, threshold: "75.000", potMemHigh: "15.000", potMemLow: "5.000", potNonHigh: "5.000",
          cBelanja: "50.000", cBayar: "45.000",
          tfCompareBelanja: "Rp80.000", tfWrongDiff: "Rp15.000", tfRealDiff: "Rp10.000"
        },
        s2: {
          kkm: 76, istThreshold: 91,
          rows: [
            { name: "Oscar", tugas: 86, ujian: 91, avg: "88,5", status: "Lulus" },
            { name: "Putri", tugas: 71, ujian: 67, avg: "69,0", status: "Remidial" },
            { name: "Qori", tugas: 97, ujian: 93, avg: "95,0", status: "Lulus" },
            { name: "Rizky", tugas: 82, ujian: 72, avg: "77,0", status: "Remidial" }
          ],
          lulusNames: "Oscar dan Qori", topName: "Qori", topAvg: "95,0",
          remidial1Name: "Rizky", remidial1Tugas: 82, remidial1Ujian: 72,
          remidial2Name: "Putri", istNames: "Oscar dan Qori"
        },
        s3: {
          game: "Kucing & Tikus", hero: "Kucing", target: "Tikus", enemy: "Anjing Penjaga",
          baseSpeed: 6, thresh1: 8, speed1: 11, thresh2: 20, speed2: 16, enemySpeed: 4,
          q16Caught: 10, q17Score: 21
        },
        s4: {
          stackBottom: "Joko", stackMid: "Kartika", stackTop: "Lukman"
        }
      }
    ];

    function buildTKAStimuliForProfile(prof) {
      const { s1, s2, s3, s4 } = prof;
      return {
        1: `
          <div class="p-5 rounded-2xl bg-sky-50 border border-sky-200 space-y-4">
            <div class="flex items-center justify-between flex-wrap gap-2 border-b border-sky-200 pb-2">
              <span class="text-xs font-extrabold uppercase tracking-wider text-sky-800 bg-sky-200 px-3 py-1 rounded-full">STIMULUS 1 • ALUR LOGIKA MESIN KASIR</span>
              <span class="text-xs font-bold text-slate-600">${s1.system}</span>
            </div>
            <p class="text-sm text-slate-700 leading-relaxed">
              Sebuah unit layanan sekolah menggunakan mesin kasir otomatis (<strong>${s1.system}</strong>) yang bekerja mengikuti urutan Diagram Alur (<em>Flowchart</em>) berikut:
            </p>
            <div class="bg-white p-4 rounded-xl border border-sky-100 overflow-x-auto">
              <svg viewBox="0 0 680 540" class="w-full max-w-2xl mx-auto h-auto">
                <rect x="275" y="10" width="130" height="36" rx="18" fill="#e2e8f0" stroke="#475569" stroke-width="2"/>
                <text x="340" y="33" font-size="12" font-weight="bold" text-anchor="middle" fill="#0f172a">Mulai</text>
                <line x1="340" y1="46" x2="340" y2="68" stroke="#475569" stroke-width="2"/>

                <polygon points="210,68 490,68 470,106 190,106" fill="#e0e7ff" stroke="#4338ca" stroke-width="2"/>
                <text x="340" y="91" font-size="11" font-weight="bold" text-anchor="middle" fill="#1e1b4b">Input: Status_Member, Total_Belanja</text>
                <line x1="340" y1="106" x2="340" y2="128" stroke="#475569" stroke-width="2"/>

                <rect x="235" y="128" width="210" height="36" rx="6" fill="#f1f5f9" stroke="#475569" stroke-width="2"/>
                <text x="340" y="150" font-size="11" font-weight="bold" text-anchor="middle" fill="#0f172a">Poin = 0 ; Potongan = 0</text>
                <line x1="340" y1="164" x2="340" y2="186" stroke="#475569" stroke-width="2"/>

                <polygon points="340,186 455,222 340,258 225,222" fill="#fef3c7" stroke="#b45309" stroke-width="2"/>
                <text x="340" y="226" font-size="11" font-weight="bold" text-anchor="middle" fill="#78350f">Status_Member = "Ya"?</text>

                <polyline points="225,222 165,222 165,265" fill="none" stroke="#475569" stroke-width="2"/>
                <text x="195" y="215" font-size="11" font-weight="bold" fill="#15803d">Ya</text>
                <rect x="105" y="265" width="120" height="32" rx="6" fill="#dcfce7" stroke="#15803d" stroke-width="2"/>
                <text x="165" y="285" font-size="11" font-weight="bold" text-anchor="middle" fill="#14532d">Poin = ${s1.poin}</text>
                <line x1="165" y1="297" x2="165" y2="318" stroke="#475569" stroke-width="2"/>

                <polygon points="165,318 265,352 165,386 65,352" fill="#fef3c7" stroke="#b45309" stroke-width="2"/>
                <text x="165" y="349" font-size="10" font-weight="bold" text-anchor="middle" fill="#78350f">Total_Belanja</text>
                <text x="165" y="362" font-size="10" font-weight="bold" text-anchor="middle" fill="#78350f">≥ ${s1.threshold}?</text>

                <polyline points="65,352 45,352 45,402" fill="none" stroke="#475569" stroke-width="1.5"/>
                <text x="52" y="345" font-size="10" font-weight="bold" fill="#15803d">Ya</text>
                <rect x="5" y="402" width="135" height="32" rx="5" fill="#f8fafc" stroke="#475569" stroke-width="1.5"/>
                <text x="72" y="422" font-size="10" font-weight="bold" text-anchor="middle">Potongan = ${s1.potMemHigh}</text>

                <polyline points="265,352 280,352 280,402" fill="none" stroke="#475569" stroke-width="1.5"/>
                <text x="272" y="345" font-size="10" font-weight="bold" fill="#b91c1c">Tidak</text>
                <rect x="195" y="402" width="135" height="32" rx="5" fill="#f8fafc" stroke="#475569" stroke-width="1.5"/>
                <text x="262" y="422" font-size="10" font-weight="bold" text-anchor="middle">Potongan = ${s1.potMemLow}</text>

                <polyline points="455,222 515,222 515,318" fill="none" stroke="#475569" stroke-width="2"/>
                <text x="485" y="215" font-size="11" font-weight="bold" fill="#b91c1c">Tidak</text>

                <polygon points="515,318 615,352 515,386 415,352" fill="#fef3c7" stroke="#b45309" stroke-width="2"/>
                <text x="515" y="349" font-size="10" font-weight="bold" text-anchor="middle" fill="#78350f">Total_Belanja</text>
                <text x="515" y="362" font-size="10" font-weight="bold" text-anchor="middle" fill="#78350f">≥ ${s1.threshold}?</text>

                <polyline points="415,352 405,352 405,402" fill="none" stroke="#475569" stroke-width="1.5"/>
                <text x="408" y="345" font-size="10" font-weight="bold" fill="#15803d">Ya</text>
                <rect x="348" y="402" width="135" height="32" rx="5" fill="#f8fafc" stroke="#475569" stroke-width="1.5"/>
                <text x="415" y="422" font-size="10" font-weight="bold" text-anchor="middle">Potongan = ${s1.potNonHigh}</text>

                <polyline points="615,352 625,352 625,402" fill="none" stroke="#475569" stroke-width="1.5"/>
                <text x="615" y="345" font-size="10" font-weight="bold" fill="#b91c1c">Tidak</text>
                <rect x="538" y="402" width="135" height="32" rx="5" fill="#f8fafc" stroke="#475569" stroke-width="1.5"/>
                <text x="605" y="422" font-size="10" font-weight="bold" text-anchor="middle">Potongan = 0</text>

                <line x1="72" y1="434" x2="72" y2="452" stroke="#475569" stroke-width="1.5"/>
                <line x1="262" y1="434" x2="262" y2="452" stroke="#475569" stroke-width="1.5"/>
                <line x1="415" y1="434" x2="415" y2="452" stroke="#475569" stroke-width="1.5"/>
                <line x1="605" y1="434" x2="605" y2="452" stroke="#475569" stroke-width="1.5"/>
                <line x1="72" y1="452" x2="605" y2="452" stroke="#475569" stroke-width="1.5"/>
                <line x1="340" y1="452" x2="340" y2="466" stroke="#475569" stroke-width="2"/>

                <rect x="195" y="466" width="290" height="30" rx="6" fill="#f1f5f9" stroke="#475569" stroke-width="2"/>
                <text x="340" y="485" font-size="11" font-weight="bold" text-anchor="middle">Total_Bayar = Total_Belanja - Potongan</text>
                <line x1="340" y1="496" x2="340" y2="508" stroke="#475569" stroke-width="2"/>

                <text x="340" y="525" font-size="11" font-weight="bold" text-anchor="middle" fill="#1e1b4b">Output: Tampilkan Total_Bayar dan Poin → [Selesai]</text>
              </svg>
            </div>
          </div>
        `,
        2: `
          <div class="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
            <div class="flex items-center justify-between flex-wrap gap-2 border-b border-emerald-200 pb-2">
              <span class="text-xs font-extrabold uppercase tracking-wider text-emerald-800 bg-emerald-200 px-3 py-1 rounded-full">STIMULUS 2 • PENGOLAHAN DATA SPREADSHEET</span>
              <span class="text-xs font-bold text-slate-600">KKM Kelulusan: ${s2.kkm}</span>
            </div>
            <p class="text-sm text-slate-700">Perhatikan tabel lembar kerja (<em>Spreadsheet</em>) pengolahan nilai siswa berikut:</p>
            <div class="overflow-x-auto border rounded-xl bg-white p-2 shadow-sm">
              <table class="w-full text-xs text-left border-collapse">
                <thead>
                  <tr class="bg-slate-800 text-white font-bold">
                    <th class="p-2 border border-slate-700">Baris \ Kolom</th>
                    <th class="p-2 border border-slate-700">A (No.)</th>
                    <th class="p-2 border border-slate-700">B (Nama)</th>
                    <th class="p-2 border border-slate-700">C (Tugas)</th>
                    <th class="p-2 border border-slate-700">D (Ujian)</th>
                    <th class="p-2 border border-slate-700">E (Rata-Rata)</th>
                    <th class="p-2 border border-slate-700">F (Status Kelulusan)</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-200 font-mono">
                  ${s2.rows.map((r, idx) => `
                    <tr>
                      <td class="p-2 font-bold bg-slate-100">${idx + 2}</td>
                      <td class="p-2">${idx + 1}</td>
                      <td class="p-2 font-sans font-bold">${r.name}</td>
                      <td class="p-2">${r.tugas}</td>
                      <td class="p-2">${r.ujian}</td>
                      <td class="p-2 text-sky-800">=AVERAGE(C${idx + 2}:D${idx + 2})</td>
                      <td class="p-2 text-emerald-800">=IF(AND(C${idx + 2}&gt;=${s2.kkm}; D${idx + 2}&gt;=${s2.kkm});"Lulus";"Remidial")</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        `,
        3: `
          <div class="p-5 rounded-2xl bg-violet-50 border border-violet-200 space-y-3">
            <div class="flex items-center justify-between flex-wrap gap-2 border-b border-violet-200 pb-2">
              <span class="text-xs font-extrabold uppercase tracking-wider text-violet-800 bg-violet-200 px-3 py-1 rounded-full">STIMULUS 3 • PEMROGRAMAN VISUAL SCRATCH</span>
              <span class="text-xs font-bold text-slate-600">Game '${s3.game}'</span>
            </div>
            <p class="text-sm text-slate-700">Pada game Scratch <strong>'${s3.game}'</strong>, skrip pada masing-masing Sprite diatur sebagai berikut:</p>
            <div class="grid md:grid-cols-2 gap-3 text-xs">
              <div class="codebox"><strong>Skrip Sprite ${s3.target}:</strong>
when ⚑ clicked
set [Skor] to 0
set [Kecepatan] to ${s3.baseSpeed}
forever
  move (Kecepatan) steps
  if on edge, bounce
  if &lt;(Skor) &gt; ${s3.thresh1}&gt; then set [Kecepatan] to ${s3.speed1}
  if &lt;(Skor) &gt; ${s3.thresh2}&gt; then set [Kecepatan] to ${s3.speed2}
  if &lt;touching [${s3.hero}]?&gt; then
    change [Skor] by 1
    play sound [Bite]
    go to (random position)
  end
end</div>
              <div class="codebox"><strong>Skrip Sprite ${s3.enemy}:</strong>
when ⚑ clicked
forever
  move (${s3.enemySpeed}) steps
  if &lt;touching [${s3.hero}]?&gt; then
    say [GAME OVER!] for (2) secs
    stop [all]
  end
end</div>
            </div>
          </div>
        `,
        4: `
          <div class="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
            <div class="flex items-center justify-between flex-wrap gap-2 border-b border-amber-200 pb-2">
              <span class="text-xs font-extrabold uppercase tracking-wider text-amber-800 bg-amber-200 px-3 py-1 rounded-full">STIMULUS 4 • BERPIKIR KOMPUTASIONAL &amp; STRUKTUR DATA</span>
              <span class="text-xs font-bold text-slate-600">Simulasi Perpustakaan Digital</span>
            </div>
            <p class="text-sm text-slate-700 leading-relaxed">
              Di perpustakaan digital sekolah, petugas mengelola dua sistem data:<br>
              • <strong>Printer Queue (Antrean Cetak):</strong> Berkas yang dikirim paling awal akan dicetak terlebih dahulu.<br>
              • <strong>Tumpukan Buku (Stack):</strong> Buku dikembalikan ditumpuk ke atas <code>[${s4.stackBottom} (Bawah), ${s4.stackMid} (Tengah), ${s4.stackTop} (Atas)]</code>. Petugas mengambil dari posisi paling atas.
            </p>
          </div>
        `
      };
    }

    function buildTKAPGForProfile(prof) {
      const { s1, s2, s3, s4 } = prof;
      return [
        // STIMULUS 1 (1 - 5)
        {
          num: 1, stimulus: 1, type: "single",
          q: `1. ${s1.p1Name} melakukan transaksi di mesin kasir ${s1.system} dengan memasukkan data Status_Member = "Ya" dan Total_Belanja = ${s1.p1Belanja}. Jika alur diagram di atas dijalankan dari atas ke bawah, hasil Total_Bayar dan Poin yang tampil di layar kasir secara berurutan adalah...`,
          options: [
            `${s1.p1Bayar} dan ${s1.poin}`,
            `${s1.p1Bayar} dan 0`,
            `${s1.p1WrongLowBayar} dan ${s1.poin}`,
            `Rp. ${s1.p1Belanja},- dan 0`
          ],
          answer: 0,
          why: `Status_Member = 'Ya' menghasilkan Poin = ${s1.poin}. Total_Belanja (${s1.p1Belanja}) >= ${s1.threshold} mendapat Potongan = ${s1.potMemHigh}, sehingga Total_Bayar = ${s1.p1Bayar}.`
        },
        {
          num: 2, stimulus: 1, type: "single",
          q: `2. ${s1.p2Name} berbelanja dengan memasukkan data Status_Member = "Tidak" dan Total_Belanja = ${s1.p2Belanja}. Hasil Total_Bayar dan Poin yang tampil di layar kasir untuk transaksi ${s1.p2Name} adalah...`,
          options: [
            `${s1.p2WrongNonBayar} dan ${s1.poin}`,
            `${s1.p2WrongMemBayar} dan 0`,
            `${s1.p2Bayar} dan 0`,
            `${s1.p2Bayar} dan ${s1.poin}`
          ],
          answer: 2,
          why: `Status_Member = 'Tidak' membuat Poin tetap 0, dan Total_Belanja (${s1.p2Belanja}) < ${s1.threshold} mendapat Potongan = 0, sehingga Total_Bayar = ${s1.p2Bayar}.`
        },
        {
          num: 3, stimulus: 1, type: "complex",
          q: `3. (Pilihan Ganda Kompleks) Berdasarkan penelusuran alur kerja mesin kasir ${s1.system} di atas, pilihlah semua pernyataan yang BENAR! (Jawaban benar lebih dari satu)`,
          options: [
            `Jika Status member = "ya" dan total belanja = ${s1.cBelanja},- hasil akhirnya adalah total bayar = ${s1.cBayar} dan poin = ${s1.poin}`,
            `Pelanggan dengan status member = "tidak" akan selalu memiliki nilai poin = 0 berapa pun total belanjanya.`,
            `Jika status member = "tidak" dan total belanja = ${s1.threshold},- pelanggan mendapatkan potongan = Rp. ${s1.potMemHigh},-`,
            `Langkah perhitungan total bayar = total belanja – potongan hanya dijalankan jika pelanggan berstatus member.`
          ],
          answer: [0, 1],
          why: `Pernyataan 1 & 2 Benar. Non-member belanja ${s1.threshold} mendapat potongan Rp ${s1.potNonHigh} (bukan ${s1.potMemHigh}), dan Total_Bayar dihitung untuk semua pelanggan.`
        },
        {
          num: 4, stimulus: 1, type: "tf_table",
          q: `4. (Tabel Benar/Salah) Tentukan Benar atau Salah untuk setiap pernyataan mengenai diagram alur ${s1.system} di atas!`,
          statements: [
            `Jika pelanggan Member berbelanja tepat Rp${s1.threshold}, alur diagram menuju cabang YA sehingga mendapat Potongan Rp${s1.potMemHigh}.`,
            `Simbol Belah Ketupat pada diagram alur di atas digunakan untuk memeriksa kondisi/keputusan (Status_Member dan Total_Belanja).`,
            `Jika Member dan Non-Member sama-sama berbelanja ${s1.tfCompareBelanja}, selisih Total_Bayar keduanya adalah ${s1.tfWrongDiff}.`
          ],
          answer: ["Benar", "Benar", "Salah"],
          why: `Pernyataan 1 Benar (>= ${s1.threshold}). Pernyataan 2 Benar. Pernyataan 3 Salah karena selisih potongannya adalah ${s1.tfRealDiff} (bukan ${s1.tfWrongDiff}).`
        },
        {
          num: 5, stimulus: 1, type: "single",
          q: `5. Struktur kontrol percabangan pada program algoritma ${s1.system} di atas paling tepat dimodelkan menggunakan bentuk penulisan ....`,
          options: ["Percabangan Tunggal", "Percabangan Ganda", "Percabangan Bersarang", "Perulangan"],
          answer: 2,
          why: `Di dalam cabang percabangan Status_Member terdapat pengecekan kondisi lagi (Total_Belanja >= ${s1.threshold}), sehingga disebut Percabangan Bersarang (Nested If).`
        },

        // STIMULUS 2 (6 - 15)
        {
          num: 6, stimulus: 2, type: "single",
          q: `6. Guru menambahkan formula uji ketuntasan Ujian untuk ${s2.remidial1Name} pada baris 5: =IF(D5>=${s2.kkm}; "Tuntas"; "Belum Tuntas"). Berdasarkan tabel data nilai di atas, teks apakah yang akan muncul?`,
          options: ["Tuntas", "Belum Tuntas", "Remedial", "#NAME?"],
          answer: 1,
          why: `Nilai D5 (Ujian ${s2.remidial1Name}) adalah ${s2.remidial1Ujian}. Karena ${s2.remidial1Ujian} >= ${s2.kkm} bernilai SALAH, maka hasilnya adalah 'Belum Tuntas'.`
        },
        {
          num: 7, stimulus: 2, type: "single",
          q: `7. Apakah hasil keluaran Status Kelulusan pada tabel untuk ${s2.remidial1Name} (Tugas = ${s2.remidial1Tugas}, Ujian = ${s2.remidial1Ujian})?`,
          options: ["Lulus", "Remedial", "Istimewa", "#Name?"],
          answer: 1,
          why: `Formula menggunakan logika AND(C5>=${s2.kkm}; D5>=${s2.kkm}). Karena D5 = ${s2.remidial1Ujian} (< ${s2.kkm}), maka statusnya 'Remidial' (Remedial).`
        },
        {
          num: 8, stimulus: 2, type: "complex",
          q: "8. (Pilihan Ganda Kompleks) Pilihlah semua pernyataan yang BENAR berdasarkan tabel nilai di atas! (Jawaban benar lebih dari satu)",
          options: [
            `Jumlah siswa yang dinyatakan 'Lulus' adalah sebanyak 2 orang (${s2.lulusNames})`,
            `Rata-rata nilai tertinggi diraih oleh ${s2.topName} dengan nilai sebesar ${s2.topAvg}`,
            `${s2.remidial1Name} dinyatakan Lulus karena nilai Tugasnya mencapai ${s2.remidial1Tugas}`,
            `${s2.remidial2Name} dinyatakan Remidial karena kedua nilainya di bawah ${s2.kkm}`
          ],
          answer: [0, 1, 3],
          why: `${s2.lulusNames} Lulus (2 orang), rata-rata ${s2.topName} = ${s2.topAvg}, dan ${s2.remidial2Name} Remidial. ${s2.remidial1Name} dinyatakan Remidial karena nilai ujiannya ${s2.remidial1Ujian}.`
        },
        {
          num: 9, stimulus: 2, type: "tf_table",
          q: "9. (Tabel Benar/Salah) Tentukan Benar atau Salah untuk setiap pernyataan mengenai formula spreadsheet berikut!",
          statements: [
            "Jika rumus di E2 ditulis =AVRG(C2:D2), layar akan menampilkan pesan error #NAME?.",
            "Diagram Batang adalah pilihan terbaik untuk membandingkan rata-rata nilai antar siswa.",
            "Jika sel C3 dihapus permanen, sel yang merujuk pada C3 akan menampilkan error #REF!."
          ],
          answer: ["Benar", "Benar", "Benar"],
          why: "Ketiga pernyataan Benar: AVRG bukan fungsi baku (#NAME?), Diagram Batang cocok untuk perbandingan kategori, dan menghapus sel acuan menyebabkan #REF!."
        },
        {
          num: 10, stimulus: 2, type: "single",
          q: "10. Formula spreadsheet yang digunakan untuk mencari nilai tertinggi dari rentang data nilai (C2:D5) adalah ....",
          options: ["=MAX(C2:D5)", "=HIGH(C2:D5)", "=TOP(C2:D5)", "=MAXIMUM(C2:D5)"],
          answer: 0,
          why: "Fungsi baku spreadsheet untuk nilai tertinggi adalah =MAX(...)."
        },
        {
          num: 11, stimulus: 2, type: "single",
          q: "11. Notasi range yang menunjukkan seluruh sel data nilai Tugas dari baris 2 hingga baris 5 pada kolom C adalah...",
          options: ["C2-C5", "C2..C5", "C2:C5", "C2;C5"],
          answer: 2,
          why: "Notasi range menggunakan tanda titik dua (:), yaitu C2:C5."
        },
        {
          num: 12, stimulus: 2, type: "single",
          q: `12. Jika syarat predikat diset =IF(OR(C2>=${s2.istThreshold}; D2>=${s2.istThreshold}); "Istimewa"; "Reguler"), siapakah yang mendapat predikat Istimewa?`,
          options: [`Hanya ${s2.topName}`, `${s2.istNames}`, `${s2.topName} dan ${s2.remidial1Name}`, "Semua Siswa"],
          answer: 1,
          why: `Siswa yang memiliki minimal satu nilai (Tugas atau Ujian) >= ${s2.istThreshold} adalah ${s2.istNames}.`
        },
        {
          num: 13, stimulus: 2, type: "single",
          q: "13. Kumpulan fakta mentah berupa angka atau teks yang belum diproses dan belum memiliki arti informasi jelas dinamakan...",
          options: ["Data Mentah", "Tabel Terstruktur", "Informasi Digital", "Database Terolah"],
          answer: 0,
          why: "Data Mentah adalah kumpulan fakta yang belum diolah atau dikelompokkan."
        },
        {
          num: 14, stimulus: 2, type: "single",
          q: "14. Jenis diagram yang paling tepat digunakan untuk menyajikan proporsi persentase kelulusan siswa dari keseluruhan (100%) adalah...",
          options: ["Diagram Garis", "Diagram Batang", "Diagram Lingkaran (Pie Chart)", "Diagram Area"],
          answer: 2,
          why: "Diagram Lingkaran (Pie Chart) menunjukkan proporsi persentase dari total 100%."
        },
        {
          num: 15, stimulus: 2, type: "single",
          q: "15. Untuk melihat tren kenaikan atau penurunan nilai Try Out siswa dari bulan ke bulan, jenis diagram yang paling cocok adalah...",
          options: ["Diagram Garis (Line Chart)", "Diagram Lingkaran (Pie Chart)", "Diagram Batang", "Diagram Hirarki"],
          answer: 0,
          why: "Diagram Garis (Line Chart) paling efektif untuk menampilkan tren perkembangan berdasarkan waktu."
        },

        // STIMULUS 3 (16 - 25)
        {
          num: 16, stimulus: 3, type: "single",
          q: `16. Pada game '${s3.game}', saat ${s3.hero} telah mengumpulkan ${s3.q16Caught} ${s3.target} (Skor = ${s3.q16Caught}), berapakah nilai variabel Kecepatan ${s3.target} saat itu?`,
          options: [`${s3.baseSpeed} Step`, `${s3.speed1} Step`, `${s3.speed2} Step`, `${s3.thresh2} Step`],
          answer: 1,
          why: `Karena Skor = ${s3.q16Caught} memenuhi kondisi (Skor > ${s3.thresh1}) dan belum > ${s3.thresh2}, maka Kecepatan diatur menjadi ${s3.speed1} Step.`
        },
        {
          num: 17, stimulus: 3, type: "complex",
          q: `17. (Pilihan Ganda Kompleks) Pilih semua pernyataan yang BENAR tentang game Scratch '${s3.game}' di atas! (Jawaban benar lebih dari satu)`,
          options: [
            `Setiap kali ${s3.hero} menyentuh ${s3.target}, nilai Skor bertambah 1 poin.`,
            `Ketika Skor mencapai ${s3.q17Score} poin, kecepatan ${s3.target} menjadi ${s3.speed2} langkah`,
            `Menyentuh ${s3.enemy} memberikan bonus skor sebesar ${s3.enemySpeed} poin`,
            `Blok 'if on edge, bounce' mencegah ${s3.target} keluar dari layar panggung`
          ],
          answer: [0, 1, 3],
          why: `Pernyataan 1, 2, dan 4 Benar. Menyentuh ${s3.enemy} menyebabkan GAME OVER dan menghentikan semua skrip.`
        },
        {
          num: 18, stimulus: 3, type: "tf_table",
          q: "18. (Tabel Benar/Salah) Tentukan Benar atau Salah untuk setiap pernyataan mengenai Scratch berikut!",
          statements: [
            "Blok warna Kuning (when flag clicked) tergolong kategori Events sebagai pemicu skrip.",
            `Instruksi stop [all] hanya berfungsi menyembunyikan gambar ${s3.enemy}.`,
            "Batas sistem koordinat Sumbu X pada panggung Stage Scratch adalah -240 hingga +240."
          ],
          answer: ["Benar", "Salah", "Benar"],
          why: "Pernyataan 1 & 3 Benar. Pernyataan 2 Salah karena stop [all] menghentikan seluruh jalannya program, bukan menyembunyikan sprite."
        },
        {
          num: 19, stimulus: 3, type: "single",
          q: "19. Area utama pada antarmuka Scratch tempat animasi, objek sprite, dan pementasan program dieksekusi dinamakan....",
          options: ["Script Area", "Stage", "Pallette Blocks", "Costumes Pane"],
          answer: 1,
          why: "Stage adalah panggung utama tempat animasi dan permainan ditampilkan."
        },
        {
          num: 20, stimulus: 3, type: "single",
          q: "20. Kategori kode blok Scratch berwarna Biru yang berfungsi mengatur gerakan dan perpindahan posisi dinamakan...",
          options: ["Motion", "Looks", "Control", "Sensing"],
          answer: 0,
          why: "Kategori Motion (Biru) mengatur perpindahan dan arah gerak sprite."
        },
        {
          num: 21, stimulus: 3, type: "single",
          q: "21. Untuk membuat instruksi perulangan tanpa henti pada Scratch, kita menggunakan blok kode...",
          options: ["Repeat (10)", "Forever", "Repeat Until", "Wait (1) Secs"],
          answer: 1,
          why: "Blok Forever menjalankan instruksi di dalamnya secara terus-menerus tanpa henti."
        },
        {
          num: 22, stimulus: 3, type: "single",
          q: "22. Kategori kode blok Scratch yang berfungsi mendeteksi sentuhan kursor mouse atau objek lain dinamakan...",
          options: ["Operator", "Variables", "Sensing", "Events"],
          answer: 2,
          why: "Kategori Sensing (Biru Muda/Cyan) berfungsi sebagai sensor deteksi sentuhan dan input."
        },
        {
          num: 23, stimulus: 3, type: "single",
          q: "23. Pada game 'Tangkap Apel', perintah untuk menggeser posisi Mangkok ke kanan sebesar 10 langkah saat panah kanan ditekan adalah...",
          options: ["Change Y by 10", "Change X by 10", "Set X to 10", "Turn Right 10 Degrees"],
          answer: 1,
          why: "Geser ke kanan berarti menambah nilai koordinat horizontal (Change X by 10)."
        },
        {
          num: 24, stimulus: 3, type: "single",
          q: "24. Perintah Scratch yang digunakan untuk menghentikan seluruh jalannya program animasi/game saat Game Over adalah...",
          options: ["Stop [all]", "Hide", "Delete this clone", "Clear"],
          answer: 0,
          why: "Blok Stop [all] menghentikan seluruh skrip di semua sprite."
        },
        {
          num: 25, stimulus: 3, type: "single",
          q: "25. Papan kerja tempat kita menyeret (drag) dan menyusun balok-balok perintah menjadi satu skrip dinamakan...",
          options: ["Stage", "Sprite Pane", "Script Area", "Backdrop Palette"],
          answer: 2,
          why: "Script Area adalah lembar kerja tempat merangkai blok-blok kode."
        },

        // STIMULUS 4 (26 - 40)
        {
          num: 26, stimulus: 4, type: "single",
          q: `26. Jika petugas perpustakaan mengambil 2 buah buku teratas dari tumpukan [${s4.stackBottom} (Bawah), ${s4.stackMid} (Tengah), ${s4.stackTop} (Atas)], buku siapakah yang masih tersisa di meja?`,
          options: [s4.stackTop, s4.stackMid, s4.stackBottom, "Tidak ada buku tersisa"],
          answer: 2,
          why: `Prinsip Stack (LIFO): 2 buku teratas yang diambil adalah ${s4.stackTop} lalu ${s4.stackMid}, sehingga yang tersisa di bawah adalah ${s4.stackBottom}.`
        },
        {
          num: 27, stimulus: 4, type: "complex",
          q: "27. (Pilihan Ganda Kompleks) Pilih semua pernyataan yang BENAR tentang Stack dan Queue! (Jawaban benar lebih dari satu)",
          options: [
            "Antrean cetak printer menerapkan prinsip FIFO (First In, First Out)",
            "Fitur Undo pada pengolah kata menerapkan prinsip LIFO (Last In, First Out)",
            "Menambahkan elemen baru pada Stack dinamakan Enqueue",
            "Mengeluarkan elemen dari Queue dinamakan Dequeue"
          ],
          answer: [0, 1, 3],
          why: "Pernyataan 1, 2, dan 4 Benar. Menambahkan elemen pada Stack dinamakan Push (bukan Enqueue)."
        },
        {
          num: 28, stimulus: 4, type: "tf_table",
          q: "28. (Tabel Benar/Salah) Tentukan Benar atau Salah untuk pernyataan Berpikir Komputasional berikut!",
          statements: [
            "Menyaring informasi tidak penting dan fokus pada poin utama dinamakan Abstraksi.",
            "Algoritma Binary Search dapat langsung digunakan pada data acak tidak terurut.",
            "Dalam struktur data Queue, elemen terakhir masuk akan diproses paling awal."
          ],
          answer: ["Benar", "Salah", "Salah"],
          why: "Pernyataan 1 Benar. Pernyataan 2 Salah (Binary Search wajib data terurut). Pernyataan 3 Salah (Queue adalah FIFO: pertama masuk diproses paling awal)."
        },
        {
          num: 29, stimulus: 4, type: "single",
          q: "29. Proses memecah masalah besar dan kompleks menjadi sub-masalah kecil yang lebih mudah dikelola disebut....",
          options: ["Abstraksi", "Dekomposisi", "Pengenalan Pola", "Algoritma"],
          answer: 1,
          why: "Dekomposisi adalah pemecahan masalah kompleks menjadi bagian-bagian kecil."
        },
        {
          num: 30, stimulus: 4, type: "single",
          q: "30. Metode pencarian data yang bekerja dengan membagi dua rentang data terurut secara berulang dinamakan...",
          options: ["Linear Search", "Binary Search", "Bubble Sort", "Insertion Sort"],
          answer: 1,
          why: "Binary Search membagi dua ruang pencarian secara berulang pada data terurut."
        },
        {
          num: 31, stimulus: 4, type: "single",
          q: "31. Algoritma pengurutan yang bekerja membandingkan pasangan elemen bertetangga dan menukarnya jika urutannya salah adalah...",
          options: ["Bubble Sort", "Selection Sort", "Quick Sort", "Merge Sort"],
          answer: 0,
          why: "Bubble Sort membandingkan dan menukar elemen yang bersebelahan secara berulang."
        },
        {
          num: 32, stimulus: 4, type: "single",
          q: "32. Operasi penambahan elemen baru ke dalam tumpukan (Stack) dinamakan...",
          options: ["Pop", "Push", "Enqueue", "Dequeue"],
          answer: 1,
          why: "Push adalah operasi menambah elemen ke puncak Stack; Pop adalah mengambilnya."
        },
        {
          num: 33, stimulus: 4, type: "single",
          q: "33. Teknik memecah program besar menjadi subprogram kecil agar lebih terstruktur dan reusable disebut...",
          options: ["Abstraksi", "Modularisasi Program", "Kompilasi", "Enkapsulasi"],
          answer: 1,
          why: "Modularisasi Program memecah program besar menjadi fungsi/prosedur kecil."
        },
        {
          num: 34, stimulus: 4, type: "single",
          q: "34. Perbedaan utama antara Function dan Procedure pada pemrograman adalah...",
          options: [
            "Function mengembalikan nilai hasil (return value), sedangkan Procedure tidak",
            "Procedure menggunakan variabel, sedangkan Function tidak",
            "Function hanya untuk angka, Procedure untuk teks",
            "Tidak ada perbedaan fungsi"
          ],
          answer: 0,
          why: "Function mengembalikan nilai (return value), sedangkan Procedure hanya menjalankan aksi tanpa nilai balik."
        },
        {
          num: 35, stimulus: 4, type: "single",
          q: "35. Kumpulan modul atau fungsi siap pakai yang disimpan dalam satu wadah sehingga dapat dipanggil berulang kali dinamakan...",
          options: ["Compiler", "Library (Pustaka)", "Variable", "Flowchart"],
          answer: 1,
          why: "Library (Pustaka) berisi kumpulan fungsi/modul siap pakai."
        },
        {
          num: 36, stimulus: 4, type: "single",
          q: "36. Manfaat utama dari konsep Reusability pada penggunaan Library program adalah...",
          options: [
            "Kode dapat digunakan kembali di berbagai proyek tanpa menulis dari nol",
            "Menghapus bug secara otomatis",
            "Mempercepat koneksi internet",
            "Mengubah kode visual menjadi fisik"
          ],
          answer: 0,
          why: "Reusability memungkinkan kode digunakan ulang pada berbagai proyek."
        },
        {
          num: 37, stimulus: 4, type: "single",
          q: "37. Simbol berbentuk Oval (Terminator) pada bagan alur Flowchart berfungsi untuk...",
          options: [
            "Memproses perhitungan",
            "Menyatakan titik Mulai (Start) atau Selesai (Stop)",
            "Membaca input data",
            "Mengambil keputusan"
          ],
          answer: 1,
          why: "Terminator (Oval) menandai awal (Start) dan akhir (Stop) flowchart."
        },
        {
          num: 38, stimulus: 4, type: "single",
          q: "38. Simbol Flowchart berbentuk Belah Ketupat (Decision) digunakan untuk...",
          options: [
            "Titik Start/Stop",
            "Mengambil keputusan atau percabangan logika",
            "Input / Output data",
            "Menghubungkan halaman"
          ],
          answer: 1,
          why: "Belah ketupat (Decision) digunakan untuk pengujian kondisi logika (Ya/Tidak)."
        },
        {
          num: 39, stimulus: 4, type: "single",
          q: "39. Perintah membaca masukan data dari pengguna dalam Flowchart disimbolkan dengan bangun...",
          options: ["Persegi panjang", "Jajar genjang", "Belah ketupat", "Lingkaran"],
          answer: 1,
          why: "Jajar genjang digunakan untuk proses Input dan Output."
        },
        {
          num: 40, stimulus: 4, type: "single",
          q: "40. Deskripsi langkah-langkah algoritma yang ditulis menggunakan bahasa natural terstruktur menyerupai kode asli dinamakan...",
          options: ["Flowchart", "Pseudocode", "Bahasa Mesin", "Diagram Batang"],
          answer: 1,
          why: "Pseudocode adalah penulisan algoritma terstruktur menyerupai kode program."
        }
      ];
    }

    // Bank soal TKA tergandakan (4 Varian Lengkap = 160 Soal PG berparameter beda)
    const tkaDuplicatedBank = tkaVariantProfiles.map((prof) => ({
      id: prof.id,
      label: prof.label,
      stimuliHTML: buildTKAStimuliForProfile(prof),
      pgQuestions: buildTKAPGForProfile(prof)
    }));

    const tkaStimuliHTML = tkaDuplicatedBank[0].stimuliHTML;
    const tkaPGQuestions = tkaDuplicatedBank[0].pgQuestions;

    const tkaEssayQuestions = [
      {
        num: 1,
        title: "Soal Essay 1 (Stack vs Queue)",
        q: "Jelaskan perbedaan mendasar antara struktur data Stack (Tumpukan) dan Queue (Antrean) berdasarkan prinsip operasionalnya, serta berikan masing-masing 1 contoh penerapannya!",
        key: "Stack menggunakan prinsip LIFO (Last In, First Out), contoh: Tumpukan piring/buku atau fitur Undo. Queue menggunakan prinsip FIFO (First In, First Out), contoh: Antrean tiket kasir atau antrean printer. (Skor maks: 10 poin)"
      },
      {
        num: 2,
        title: "Soal Essay 2 (Dekomposisi & Abstraksi)",
        q: "Sebuah tim siswa merancang sistem pendaftaran siswa baru. Jelaskan bagaimana penerapan teknik Dekomposisi dan Abstraksi pada tugas tersebut!",
        key: "Dekomposisi memecah proyek menjadi modul kecil (formulir, verifikasi dokumen, pembayaran). Abstraksi menyaring data penting (Nama, NISN, Alamat) dan mengabaikan detail tak relevan (warna baju favorit). (Skor maks: 10 poin)"
      },
      {
        num: 3,
        title: "Soal Essay 3 (Spreadsheet IF AND vs IF OR)",
        q: "Jelaskan perbedaan logika formula =IF(AND(B2>=75; C2>=75); \"Lulus\"; \"Remidial\") dengan =IF(OR(B2>=75; C2>=75); \"Lulus\"; \"Remidial\")!",
        key: "IF AND mewajibkan KEDUA syarat (B2 DAN C2) bernilai >= 75 untuk Lulus. IF OR cukup MINIMAL SALAH SATU syarat bernilai >= 75 untuk Lulus. (Skor maks: 10 poin)"
      },
      {
        num: 4,
        title: "Soal Essay 4 (Analisis Visualisasi Diagram)",
        q: "Tentukan jenis diagram yang paling tepat untuk menyajikan: (A) Tren nilai Try Out 1 s/d 4 selama 4 bulan, dan (B) Persentase siswa Lulus vs Remidial! Berikan alasannya!",
        key: "(A) Diagram Garis (Line Chart) karena efektif menunjukkan tren perkembangan seiring waktu. (B) Diagram Lingkaran (Pie Chart) karena tepat menunjukkan proporsi persentase bagian dari total 100%. (Skor maks: 10 poin)"
      },
      {
        num: 5,
        title: "Soal Essay 5 (Function vs Procedure)",
        q: "Jelaskan perbedaan utama antara Function dan Procedure dalam pemrograman, lalu berikan masing-masing 1 contoh penerapannya dalam aplikasi sehari-hari (misalnya pada aplikasi kasir atau game)!",
        key: "Perbedaan: Function mengembalikan nilai hasil pemrosesan (return value) untuk dipakai di bagian program lain, sedangkan Procedure hanya menjalankan serangkaian perintah/aksi tanpa mengembalikan nilai. Contoh: Function menghitung total harga belanja/skor game lalu mengembalikan angka hasilnya; Procedure menampilkan tulisan 'GAME OVER!' di layar atau mencetak struk belanja. (Skor maks: 10 poin)"
      },
      {
        num: 6,
        title: "Soal Essay 6 (Manfaat Library)",
        q: "Sebutkan dan jelaskan 3 (tiga) manfaat utama penggunaan Library dalam pemrograman komputer!",
        key: "1. Reusability (kode dapat dipakai ulang berulang kali). 2. Abstraction (menyembunyikan kerumitan internal). 3. Efficiency (menghemat waktu pengembangan aplikasi). (Skor maks: 10 poin)"
      },
      {
        num: 7,
        title: "Soal Essay 7 (Penyusunan Diagram Alur / Flowchart)",
        q: "Uraikan susunan simbol Diagram Alur (Flowchart) sederhana untuk menentukan kategori umur pengguna dengan ketentuan: Program dimulai (Mulai) -> Membaca masukan data umur -> Jika umur >= 18 tampilkan 'Dewasa', selain itu tampilkan 'Anak-anak' -> Program berakhir (Selesai). Sebutkan simbol yang tepat!",
        key: "(1) Simbol Oval (Terminator): Mulai -> (2) Simbol Jajar Genjang (Input/Output): Input umur -> (3) Simbol Belah Ketupat (Decision): Apakah umur >= 18? dengan cabang Ya menuju Simbol Jajar Genjang Tampilkan 'Dewasa' dan cabang Tidak menuju Simbol Jajar Genjang Tampilkan 'Anak-anak' -> (4) Kedua cabang menyatu menuju Simbol Oval (Terminator): Selesai. (Skor maks: 10 poin)"
      },
      {
        num: 8,
        title: "Soal Essay 8 (Antarmuka Scratch Stage)",
        q: "Jelaskan fungsi komponen Stage pada Scratch serta sebutkan batas-batas nilai sistem koordinat Kartesius (Sumbu X dan Y) yang dimilikinya!",
        key: "Stage adalah layar panggung utama tempat animasi dan objek dieksekusi. Sistem koordinat: Titik pusat (0,0), Sumbu X (-240 s/d +240), Sumbu Y (-180 s/d +180). (Skor maks: 10 poin)"
      },
      {
        num: 9,
        title: "Soal Essay 9 (Algoritma Game Tangkap Apel)",
        q: "Jelaskan alur algoritma pergerakan dan penambahan skor pada Sprite Apel dalam game Scratch 'Tangkap Apel'!",
        key: "1. Diset Skor = 0. 2. Dalam perulangan forever, Apel muncul di posisi X acak dan Y=180. 3. Apel bergerak turun (change y by -5). 4. Jika menyentuh Mangkok, Skor bertambah 1 dan Apel kembali ke atas. (Skor maks: 10 poin)"
      },
      {
        num: 10,
        title: "Soal Essay 10 (Akselerasi & Game Over Scratch)",
        q: "Bagaimana cara merancang skrip agar pergerakan Ikan mengalami akselerasi saat Skor bertambah, serta apa yang terjadi jika Hiu menabrak Kepiting?",
        key: "1. Dibuat variabel Kecepatan. Disisipkan pengecekan: IF (Skor)>5 THEN set Kecepatan to 8; IF (Skor)>15 THEN set Kecepatan to 12. 2. Tabrakan Kepiting memicu pesan GAME OVER! dan mengeksekusi stop [all]. (Skor maks: 10 poin)"
      }
    ];

    function showToast(msg) {
      const t = document.getElementById("toast");
      t.textContent = msg;
      t.classList.add("show");
      setTimeout(() => t.classList.remove("show"), 3000);
    }

    function convertToEmbedUrl(url) {
      if (!url) return '';
      let videoId = '';
      if (url.includes('youtu.be/')) {
        videoId = url.split('youtu.be/')[1].split('?')[0];
      } else if (url.includes('youtube.com/watch')) {
        const urlParams = new URLSearchParams(new URL(url).search);
        videoId = urlParams.get('v');
      } else if (url.includes('youtube.com/embed/')) {
        return url;
      }
      return videoId ? `https://www.youtube.com/embed/${videoId}` : url;
    }

    function checkStudentIdentity() {
      const name = localStorage.getItem("student_name");
      const cls = localStorage.getItem("student_class");
      if (name && cls) {
        document.getElementById("student-identity-display").textContent = `${name} (${cls})`;
      } else {
        document.getElementById("student-modal").classList.remove("hidden");
      }
    }

    document.getElementById("student-identity-form").onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById("input-student-name").value;
      const cls = document.getElementById("input-student-class").value;
      const wibTime = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

      localStorage.setItem("student_name", name);
      localStorage.setItem("student_class", cls);
      document.getElementById("student-identity-display").textContent = `${name} (${cls})`;
      document.getElementById("student-modal").classList.add("hidden");
      if (typeof refreshTKACooldownUI === "function") refreshTKACooldownUI();

      try {
        await addDoc(collection(db, "absen_harian"), {
          studentName: name,
          studentClass: cls,
          timeString: wibTime,
          timestamp: new Date()
        });
        showToast("Absen harian berhasil dicatat!");
      } catch (err) {
        showToast("Gagal menyimpan absen: " + err.message);
      }
    };

    document.getElementById("btn-edit-student").onclick = () => {
      document.getElementById("input-student-name").value = localStorage.getItem("student_name") || "";
      document.getElementById("input-student-class").value = localStorage.getItem("student_class") || "";
      document.getElementById("student-modal").classList.remove("hidden");
    };

    // Mode Switcher & Otentikasi NIP Guru
    document.getElementById("student-mode-button").onclick = () => switchMode("student");
    document.getElementById("teacher-mode-button").onclick = () => {
      document.getElementById("access-code").value = "";
      document.getElementById("access-message").textContent = "";
      document.getElementById("access-overlay").classList.remove("hidden");
    };
    document.getElementById("access-cancel").onclick = () => document.getElementById("access-overlay").classList.add("hidden");
    
    document.getElementById("access-form").onsubmit = async (e) => {
      e.preventDefault();
      const inputNIP = document.getElementById("access-code").value.trim();
      const msgEl = document.getElementById("access-message");
      const submitBtn = e.target.querySelector("button[type='submit']");
      
      msgEl.textContent = "Memverifikasi Password...";
      msgEl.className = "text-sm font-bold text-sky-600 mt-2";
      submitBtn.disabled = true;

      const isValid = await verifyTeacherNIP(inputNIP);
      submitBtn.disabled = false;

      if (isValid) {
        document.getElementById("access-overlay").classList.add("hidden");
        msgEl.textContent = "";
        isTeacher = true;
        window.__isTeacher = true;
        initTeacherListeners();
        switchMode("teacher");
        showToast("Akses Guru Berhasil!");
      } else {
        msgEl.textContent = "Password Guru salah!";
        msgEl.className = "text-sm font-bold text-rose-600 mt-2";
      }
    };

    function switchMode(mode) {
      const isStud = mode === "student";
      document.getElementById("student-mode").classList.toggle("active", isStud);
      document.getElementById("teacher-mode").classList.toggle("active", !isStud);
      document.getElementById("student-mode-button").classList.toggle("active-student", isStud);
      document.getElementById("teacher-mode-button").classList.toggle("active-teacher", !isStud);
    }

    // Tabs Navigasi
    document.querySelectorAll(".module-button").forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll(".module-button").forEach(b => b.classList.remove("active"));
        document.querySelectorAll(".module-view").forEach(v => v.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(btn.dataset.module).classList.add("active");
      };
    });

    document.querySelectorAll(".subchapter-button").forEach(btn => {
      btn.onclick = () => {
        const parent = btn.closest(".module-view");
        parent.querySelectorAll(".subchapter-button").forEach(b => b.classList.remove("active"));
        parent.querySelectorAll(".subchapter-view").forEach(v => v.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(btn.dataset.subchapter).classList.add("active");
      };
    });

    document.querySelectorAll(".teacher-tab").forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll(".teacher-tab").forEach(b => b.classList.remove("active"));
        document.querySelectorAll(".teacher-tab-panel").forEach(p => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(btn.dataset.teacherTab).classList.add("active");
      };
    });

    document.querySelectorAll(".accordion-trigger").forEach(btn => {
      btn.onclick = () => {
        document.getElementById(btn.dataset.accordion).classList.toggle("open");
      };
    });

    function updateProgress() {
      const checkboxes = document.querySelectorAll(".progress-check");
      const checked = document.querySelectorAll(".progress-check:checked");
      const pct = checkboxes.length ? Math.round((checked.length / checkboxes.length) * 100) : 0;
      document.getElementById("progress-text").textContent = pct + "%";
      document.getElementById("progress-fill").style.width = pct + "%";
      if (pct === 100) {
        document.getElementById("badge-container").classList.remove("hidden");
      }
    }
    document.querySelectorAll(".progress-check").forEach(chk => chk.onchange = updateProgress);

    // SYSTEM INTERAKTIF 30 LATIHAN SOAL BAB 1
    let m1TkaCurrentIdx = 0;
    let m1TkaUserAnswers = new Array(m1TkaQuestions.length).fill(null);

    function renderM1TkaQuestion() {
      const qObj = m1TkaQuestions[m1TkaCurrentIdx];
      document.getElementById("m1-tka-counter").textContent = `Soal ${m1TkaCurrentIdx + 1} / ${m1TkaQuestions.length}`;
      document.getElementById("m1-tka-question-text").textContent = qObj.q;

      const optsContainer = document.getElementById("m1-tka-options-container");
      optsContainer.innerHTML = "";

      const userAns = m1TkaUserAnswers[m1TkaCurrentIdx];

      qObj.options.forEach((optText, optIdx) => {
        const optLabel = document.createElement("label");
        const isSelected = userAns === optIdx;
        optLabel.className = `flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition ${isSelected ? 'bg-sky-50 border-sky-500 font-bold' : 'bg-white border-slate-200 hover:bg-slate-50'}`;
        optLabel.innerHTML = `
          <input type="radio" name="m1_tka_opt" value="${optIdx}" ${isSelected ? 'checked' : ''} class="w-4 h-4 text-sky-600">
          <span>${String.fromCharCode(65 + optIdx)}. ${optText}</span>
        `;

        optLabel.querySelector("input").onchange = () => {
          m1TkaUserAnswers[m1TkaCurrentIdx] = optIdx;
          showM1TkaFeedback();
        };

        optsContainer.appendChild(optLabel);
      });

      showM1TkaFeedback();
    }

    const COOLDOWN_24H_MS = 24 * 60 * 60 * 1000;

    function formatRemainingTime(ms) {
      const totalSec = Math.max(0, Math.ceil(ms / 1000));
      const hrs = Math.floor(totalSec / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;
      return `${hrs} jam ${mins} menit ${secs} detik`;
    }

    function showM1TkaFeedback() {
      const userAns = m1TkaUserAnswers[m1TkaCurrentIdx];
      const fbBox = document.getElementById("m1-tka-feedback");

      if (userAns === null) {
        fbBox.classList.add("hidden");
        return;
      }

      fbBox.classList.remove("hidden");
      fbBox.className = "mt-4 p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs font-bold text-sky-900";
      fbBox.innerHTML = `✓ <strong>Jawaban Soal No. ${m1TkaCurrentIdx + 1} tersimpan.</strong> Silakan lanjut ke soal berikutnya.`;
    }

    function initM1TkaQuiz() {
      const btnPrev = document.getElementById("btn-m1-tka-prev");
      const btnNext = document.getElementById("btn-m1-tka-next");
      const btnRestart = document.getElementById("btn-m1-tka-restart");

      const checkM1Cooldown = () => {
        const lastAttempt = Number(localStorage.getItem("m1_tka_last_attempt") || 0);
        const elapsed = Date.now() - lastAttempt;
        if (lastAttempt && elapsed < COOLDOWN_24H_MS) {
          document.getElementById("m1-tka-quiz-box").classList.add("hidden");
          document.getElementById("m1-tka-result-card").classList.remove("hidden");
          btnRestart.disabled = true;
          btnRestart.className = "mt-4 bg-slate-400 text-white font-bold px-5 py-2.5 rounded-xl text-sm cursor-not-allowed";
          btnRestart.textContent = `Terkunci (${formatRemainingTime(COOLDOWN_24H_MS - elapsed)})`;
          return true;
        }
        btnRestart.disabled = false;
        btnRestart.className = "mt-4 bg-sky-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm hover:bg-sky-800";
        btnRestart.textContent = "Ulangi Latihan Soal";
        return false;
      };

      btnPrev.onclick = () => {
        if (m1TkaCurrentIdx > 0) {
          m1TkaCurrentIdx--;
          renderM1TkaQuestion();
        }
      };

      btnNext.onclick = () => {
        if (m1TkaCurrentIdx < m1TkaQuestions.length - 1) {
          m1TkaCurrentIdx++;
          renderM1TkaQuestion();
        } else {
          let correctCount = 0;
          m1TkaUserAnswers.forEach((ans, idx) => {
            if (ans === m1TkaQuestions[idx].answer) correctCount++;
          });
          const score = Math.round((correctCount / m1TkaQuestions.length) * 100);
          window.dispatchEvent(new CustomEvent("bab-score",{detail:{bab:1,score:score}}));
          localStorage.setItem("m1_tka_last_attempt", String(Date.now()));

          document.getElementById("m1-tka-quiz-box").classList.add("hidden");
          document.getElementById("m1-tka-result-card").classList.remove("hidden");
          document.getElementById("m1-tka-score-text").textContent = `Skor Akhir: ${score} / 100`;
          checkM1Cooldown();
        }
      };

      btnRestart.onclick = () => {
        if (checkM1Cooldown()) return;
        m1TkaCurrentIdx = 0;
        m1TkaUserAnswers.fill(null);
        document.getElementById("m1-tka-quiz-box").classList.remove("hidden");
        document.getElementById("m1-tka-result-card").classList.add("hidden");
        renderM1TkaQuestion();
      };

      if (!checkM1Cooldown()) {
        renderM1TkaQuestion();
      }
    }

    window.checkHoax = function(isHoax) {
      const res = document.getElementById("hoax-result");
      if (isHoax) {
        res.textContent = "Jawaban Benar! Ini adalah contoh pancingan Hoaks.";
        res.className = "mt-2 text-sm font-bold text-emerald-700";
      } else {
        res.textContent = "Jawaban Kurang Tepat. Hati-hati dengan klaim yang tidak masuk akal.";
        res.className = "mt-2 text-sm font-bold text-rose-700";
      }
    };

    const passInput = document.getElementById("pass-test-input");
    if(passInput) {
      passInput.oninput = () => {
        const val = passInput.value;
        const lbl = document.getElementById("pass-strength-label");
        if(!val) {
          lbl.textContent = "Belum diisi";
          lbl.className = "text-sm font-extrabold text-slate-400";
        } else if (val.length < 6) {
          lbl.textContent = "Lemah (Sangat Mudah Ditebak)";
          lbl.className = "text-sm font-extrabold text-rose-600";
        } else if (val.length >= 8 && /[A-Z]/.test(val) && /[0-9]/.test(val)) {
          lbl.textContent = "Sangat Kuat!";
          lbl.className = "text-sm font-extrabold text-emerald-600";
        } else {
          lbl.textContent = "Sedang";
          lbl.className = "text-sm font-extrabold text-amber-600";
        }
      };
    }

    document.getElementById("search-input").oninput = (e) => {
      const query = e.target.value.toLowerCase();
      document.querySelectorAll(".search-target").forEach(card => {
        const text = card.textContent.toLowerCase();
        card.style.display = text.includes(query) ? "block" : "none";
      });
    };

    document.getElementById("btn-print-summary").onclick = () => window.print();

    // INTERAKTIVITAS BAB 2
    let simStep = -1;
    let simNumber = 8;

    function initFlowchartTracing() {
      const btnNext = document.getElementById("btn-sim-next");
      const btnReset = document.getElementById("btn-sim-reset");
      if (!btnNext || !btnReset) return;

      btnNext.onclick = () => {
        if (simStep === -1) {
          const numInput = document.getElementById("sim-number-input");
          simNumber = Number(numInput.value) || 0;
        }
        simStep++;
        document.querySelectorAll(".flow-step").forEach((el, idx) => {
          el.classList.toggle("current", idx === simStep);
          el.classList.toggle("done", idx < simStep);
        });

        const isEven = simNumber % 2 === 0;
        const msgs = [
          "1. Start: Program dimulai pada simbol Terminator Oval.",
          `2. Input: Membaca nilai masukan angka = ${simNumber} pada Jajar Genjang.`,
          `3. Decision: Menguji (${simNumber} MOD 2 = ${Math.abs(simNumber % 2)}). Apakah sisa bagi = 0? (${isEven ? 'YA, Benar!' : 'TIDAK, Salah!'}).`,
          `4. Output: Mencetak hasil ke layar: "${isEven ? 'Genap' : 'Ganjil'}" pada Jajar Genjang.`,
          "5. Stop: Eksekusi flowchart selesai pada simbol Terminator Oval."
        ];

        document.getElementById("sim-feedback").textContent = msgs[simStep] || "Penelusuran selesai.";
        if (simStep >= 4) btnNext.disabled = true;
      };

      btnReset.onclick = () => {
        simStep = -1;
        document.querySelectorAll(".flow-step").forEach(el => el.classList.remove("current", "done"));
        document.getElementById("sim-feedback").textContent = 'Tekan "Langkah Berikutnya" untuk memulai penelusuran.';
        btnNext.disabled = false;
      };
    }

    // Matching Game Bab 2
    const matchPairs = [
      ["Function", "Subprogram yang mengembalikan suatu nilai hasil (return value)."],
      ["Procedure", "Subprogram yang menjalankan perintah tanpa return value."],
      ["Library", "Kumpulan modul kode siap pakai yang dapat digunakan berulang kali."],
      ["Flowchart", "Diagram simbolis visual yang menggambarkan alur langkah algoritma."],
      ["Pseudocode", "Deskripsi langkah algoritma terstruktur menyerupai kode asli."],
      ["Tracing", "Proses menelusuri dan menguji logika program langkah demi langkah."]
    ];

    let selectedTermIdx = null;
    let matchedSet = new Set();

    function renderMatchingGame() {
      const termsCol = document.getElementById("terms-column");
      const defsCol = document.getElementById("defs-column");
      if (!termsCol || !defsCol) return;

      termsCol.innerHTML = "";
      defsCol.innerHTML = "";

      matchPairs.forEach(([term], idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "term";
        btn.textContent = `${idx + 1}. ${term}`;
        btn.dataset.index = idx;
        btn.onclick = () => {
          if (matchedSet.has(idx)) return;
          selectedTermIdx = idx;
          termsCol.querySelectorAll(".term").forEach(b => b.classList.toggle("selected", Number(b.dataset.index) === idx));
          document.getElementById("match-feedback-msg").textContent = `Pilih definisi yang tepat untuk istilah "${term}" di sebelah kanan.`;
        };
        termsCol.appendChild(btn);
      });

      const shuffledOrder = [3, 0, 5, 1, 4, 2];
      shuffledOrder.forEach(idx => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "definition";
        btn.textContent = matchPairs[idx][1];
        btn.dataset.index = idx;
        btn.onclick = () => {
          if (matchedSet.has(idx)) return;
          const msg = document.getElementById("match-feedback-msg");
          if (selectedTermIdx === null) {
            msg.textContent = "Pilih dulu salah satu istilah di sebelah kiri!";
            return;
          }

          if (selectedTermIdx === idx) {
            matchedSet.add(idx);
            btn.classList.add("matched");
            btn.disabled = true;

            const termBtn = termsCol.querySelector(`[data-index="${idx}"]`);
            if (termBtn) {
              termBtn.classList.remove("selected");
              termBtn.classList.add("matched");
              termBtn.disabled = true;
            }

            selectedTermIdx = null;
            document.getElementById("match-count-badge").textContent = `${matchedSet.size} / 6 Terpasang`;
            if (matchedSet.size === 6) { window.dispatchEvent(new CustomEvent("bab-score",{detail:{bab:2,score:Math.max(0,100-(window.__m2Wrong||0)*10)}})); }
            msg.textContent = matchedSet.size === 6 ? "Luar Biasa! Semua istilah Bab 2 berhasil terpasang sempurna! 🎉" : "Jawaban Tepat! Silakan pilih istilah berikutnya.";
          } else {
            window.__m2Wrong=(window.__m2Wrong||0)+1; btn.classList.add("wrong");
            setTimeout(() => btn.classList.remove("wrong"), 600);
            msg.textContent = "Definisi belum sesuai. Coba pilih pasangan lain!";
          }
        };
        defsCol.appendChild(btn);
      });

      const restartBtn = document.getElementById("btn-restart-match");
      if (restartBtn) {
        restartBtn.onclick = () => { window.__m2Wrong = 0;
          matchedSet.clear();
          selectedTermIdx = null;
          document.getElementById("match-count-badge").textContent = "0 / 6 Terpasang";
          document.getElementById("match-feedback-msg").textContent = "Pilih salah satu istilah di sebelah kiri untuk memulai.";
          renderMatchingGame();
        };
      }
    }

    // KAMERA DEPAN & PENGAWASAN LATIHAN SOAL (TKA)
    async function startFrontCamera() {
      if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
        alert("Fitur pengawasan kamera memerlukan koneksi HTTPS aman. Silakan akses aplikasi melalui tautan https://");
        throw new Error("Protokol tidak aman (HTTP)");
      }

      try {
        webcamStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 320 }, height: { ideal: 240 } },
          audio: false
        });
        const videoEl = document.getElementById("simulasi-webcam");
        videoEl.srcObject = webcamStream;
        videoEl.classList.remove("hidden");
      } catch (err) {
        if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
          alert("Akses kamera ditolak! Izinkan akses kamera depan di browser Anda untuk melanjutkan.");
        } else {
          alert("Kamera tidak ditemukan atau sedang digunakan aplikasi lain: " + err.message);
        }
        throw err;
      }
    }

    function stopFrontCamera() {
      if (webcamStream) {
        webcamStream.getTracks().forEach(track => track.stop());
        webcamStream = null;
      }
      const videoEl = document.getElementById("simulasi-webcam");
      if (videoEl) {
        videoEl.srcObject = null;
        videoEl.classList.add("hidden");
      }
    }

    function lockSimulasiScreen(reasonText) {
      if (!isQuizActive || quizLocked) return;
      quizLocked = true;
      document.getElementById("quiz-lock-reason").textContent = reasonText;
      document.getElementById("quiz-lock-overlay").classList.remove("hidden");
    }

    document.getElementById("quiz-unlock-form").onsubmit = async (e) => {
      e.preventDefault();
      const inputNIP = document.getElementById("quiz-unlock-pin").value.trim();
      const msgEl = document.getElementById("quiz-unlock-msg");
      
      msgEl.textContent = "Memeriksa Password...";
      const isValid = await verifyTeacherNIP(inputNIP);

      if (isValid) {
        quizLocked = false;
        document.getElementById("quiz-lock-overlay").classList.add("hidden");
        document.getElementById("quiz-unlock-pin").value = "";
        msgEl.textContent = "";
        showToast("Layar berhasil dibuka!");
      } else {
        msgEl.textContent = "Password Guru salah!";
      }
    };

    document.addEventListener("visibilitychange", () => {
      if (isQuizActive && document.hidden) {
        lockSimulasiScreen("Terdeteksi berpindah tab atau meminimalkan browser!");
      }
    });

    window.addEventListener("blur", () => {
      if (isQuizActive && !quizLocked) {
        lockSimulasiScreen("Terdeteksi kehilangan fokus layar / membuka aplikasi lain!");
      }
    });

    // PROTEKSI VIEW SOURCE / INSPECT ELEMENT GLOBAL DI MODE SISWA
    document.addEventListener("keydown", (e) => {
      if (isTeacher) return;
      if (
        e.key === "F12" ||
        (e.ctrlKey && (e.key === "u" || e.key === "U" || e.key === "s" || e.key === "S")) ||
        (e.ctrlKey && e.shiftKey && ["I", "i", "J", "j", "C", "c"].includes(e.key))
      ) {
        e.preventDefault();
        if (isQuizActive) {
          lockSimulasiScreen("Terdeteksi mencoba membuka Developer Tools / melihat kode sumber!");
        }
        return;
      }
      if (
        isQuizActive &&
        (e.key === "PrintScreen" ||
          (e.ctrlKey && (e.key === "p" || e.key === "P" || e.key === "c" || e.key === "C")) ||
          (e.ctrlKey && e.shiftKey && (e.key === "S" || e.key === "s")))
      ) {
        e.preventDefault();
        lockSimulasiScreen("Terdeteksi mencoba mengambil tangkapan layar (screenshot) / menyalin teks!");
      }
    });

    document.addEventListener("contextmenu", (e) => {
      if (!isTeacher) {
        e.preventDefault();
        if (isQuizActive) {
          lockSimulasiScreen("Klik kanan dilarang selama Latihan Soal (TKA) berlangsung!");
        }
      }
    });

    function getTKACooldownStorageKey(packetTitle) {
      return "tka_cd_" + btoa(unescape(encodeURIComponent(packetTitle))).replace(/[^a-zA-Z0-9]/g, "").slice(0, 28);
    }

    function getTKAAttemptCountStorageKey(packetTitle) {
      return "tka_cnt_" + btoa(unescape(encodeURIComponent(packetTitle))).replace(/[^a-zA-Z0-9]/g, "").slice(0, 28);
    }

    // Seeded PRNG (Mulberry32) & Fisher-Yates Shuffle untuk pengacakan konsisten pasca 24 jam
    function hashStringSeed(str) {
      let h = 1779033703 ^ str.length;
      for (let i = 0; i < str.length; i++) {
        h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
        h = (h << 13) | (h >>> 19);
      }
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return (h ^= h >>> 16) >>> 0;
    }

    function createSeededRng(seedStr) {
      let a = hashStringSeed(seedStr);
      return function() {
        let t = (a += 0x6D2B79F5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    function seededShuffleArray(arr, rng) {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function cloneAndShuffleQuestion(qObj, displayNum, rng) {
      const cleanText = qObj.q.replace(/^\d+\.\s*/, "");
      const numberedQ = `${displayNum}. ${cleanText}`;

      if (qObj.type === "single") {
        const paired = qObj.options.map((text, idx) => ({
          text,
          isCorrect: idx === qObj.answer
        }));
        const shuffled = seededShuffleArray(paired, rng);
        return {
          ...qObj,
          q: numberedQ,
          options: shuffled.map(item => item.text),
          answer: shuffled.findIndex(item => item.isCorrect)
        };
      }

      if (qObj.type === "complex") {
        const paired = qObj.options.map((text, idx) => ({
          text,
          isCorrect: qObj.answer.includes(idx)
        }));
        const shuffled = seededShuffleArray(paired, rng);
        return {
          ...qObj,
          q: numberedQ,
          options: shuffled.map(item => item.text),
          answer: shuffled.map((item, idx) => item.isCorrect ? idx : -1).filter(idx => idx !== -1)
        };
      }

      if (qObj.type === "tf_table") {
        const paired = qObj.statements.map((stmt, idx) => ({
          stmt,
          ans: qObj.answer[idx]
        }));
        const shuffled = seededShuffleArray(paired, rng);
        return {
          ...qObj,
          q: numberedQ,
          statements: shuffled.map(item => item.stmt),
          answer: shuffled.map(item => item.ans)
        };
      }

      return { ...qObj, q: numberedQ };
    }

    async function checkTKACooldown(packetTitle) {
      const studentName = (localStorage.getItem("student_name") || "").trim().toLowerCase();
      const studentClass = (localStorage.getItem("student_class") || "").trim();
      let latestAttemptMs = Number(localStorage.getItem(getTKACooldownStorageKey(packetTitle)) || 0);
      let firestoreAttemptCount = 0;
      const localAttemptCount = Number(localStorage.getItem(getTKAAttemptCountStorageKey(packetTitle)) || (latestAttemptMs > 0 ? 1 : 0));

      // Verifikasi juga ke Firestore agar tetap terkunci & menghitung jumlah percobaan lintas perangkat
      if (studentName && studentName !== "anonim") {
        try {
          const snap = await getDocs(collection(db, "ulangan_harian"));
          snap.forEach((docSnap) => {
            const d = docSnap.data();
            if (
              String(d.studentName || "").trim().toLowerCase() === studentName &&
              String(d.studentClass || "").trim() === studentClass &&
              d.babTitle === packetTitle
            ) {
              firestoreAttemptCount++;
              const recordMs = d.submittedAtMs
                ? Number(d.submittedAtMs)
                : (d.timestamp && typeof d.timestamp.toMillis === "function" ? d.timestamp.toMillis() : 0);
              if (recordMs > latestAttemptMs) latestAttemptMs = recordMs;
            }
          });
        } catch (err) {
          console.warn("Gagal memeriksa riwayat cooldown Firestore:", err);
        }
      }

      const attemptCount = Math.max(localAttemptCount, firestoreAttemptCount);
      const elapsed = Date.now() - latestAttemptMs;
      if (latestAttemptMs > 0 && elapsed < COOLDOWN_24H_MS) {
        return { locked: true, remainingMs: COOLDOWN_24H_MS - elapsed, attemptCount, latestAttemptMs };
      }
      return { locked: false, remainingMs: 0, attemptCount, latestAttemptMs };
    }

    let tkaCooldownInterval = null;
    async function refreshTKACooldownUI() {
      const selectEl = document.getElementById("simulasi-target-select");
      const btnStart = document.getElementById("btn-start-quiz");
      const bannerEl = document.getElementById("tka-cooldown-banner");
      const timerEl = document.getElementById("tka-cooldown-timer");
      if (!selectEl || !btnStart) return;

      if (tkaCooldownInterval) clearInterval(tkaCooldownInterval);
      const status = await checkTKACooldown(selectEl.value);

      if (status.locked) {
        let rem = status.remainingMs;
        bannerEl.classList.remove("hidden");
        btnStart.disabled = true;
        btnStart.className = "mt-6 bg-slate-400 text-white font-bold px-6 py-3 rounded-xl text-base cursor-not-allowed";
        btnStart.textContent = "Terkunci (Tunggu Jeda 24 Jam)";
        timerEl.textContent = formatRemainingTime(rem);

        tkaCooldownInterval = setInterval(() => {
          rem -= 1000;
          if (rem <= 0) {
            clearInterval(tkaCooldownInterval);
            refreshTKACooldownUI();
          } else {
            timerEl.textContent = formatRemainingTime(rem);
          }
        }, 1000);
      } else {
        bannerEl.classList.add("hidden");
        btnStart.disabled = false;
        btnStart.className = "mt-6 bg-amber-500 text-white font-bold px-6 py-3 rounded-xl text-base hover:bg-amber-600 shadow-md";
        btnStart.textContent = status.attemptCount > 0
          ? "Mulai Ulang (Varian Soal Baru & Acak Jawaban)"
          : "Izinkan Kamera & Mulai Latihan Soal (TKA)";
      }
    }

    const simSelectEl = document.getElementById("simulasi-target-select");
    if (simSelectEl) {
      simSelectEl.onchange = () => refreshTKACooldownUI();
    }

    let currentActiveTKAPacket = null;

    function getSelectedTKAPacket(titleSelect, attemptCount = 0) {
      const shouldShuffle = attemptCount > 0;
      const variantIdx = attemptCount % tkaDuplicatedBank.length;
      const activeBank = tkaDuplicatedBank[variantIdx];

      const studentKey = `${localStorage.getItem("student_name") || "anon"}_${localStorage.getItem("student_class") || "-"}`;
      const dayEpoch = Math.floor(Date.now() / COOLDOWN_24H_MS);
      const rng = createSeededRng(`${studentKey}|${titleSelect}|attempt:${attemptCount}|epoch:${dayEpoch}`);

      let rawPG = [];
      let rawEssays = [];
      let minutes = 120;

      if (titleSelect.includes("Stimulus 1")) {
        rawPG = activeBank.pgQuestions.filter(q => q.stimulus === 1);
        minutes = 20;
      } else if (titleSelect.includes("Stimulus 2")) {
        rawPG = activeBank.pgQuestions.filter(q => q.stimulus === 2);
        minutes = 30;
      } else if (titleSelect.includes("Stimulus 3")) {
        rawPG = activeBank.pgQuestions.filter(q => q.stimulus === 3);
        minutes = 30;
      } else if (titleSelect.includes("Stimulus 4")) {
        rawPG = activeBank.pgQuestions.filter(q => q.stimulus === 4);
        minutes = 40;
      } else if (titleSelect.includes("Bagian I:")) {
        rawPG = activeBank.pgQuestions;
        minutes = 90;
      } else if (titleSelect.includes("Bagian II:")) {
        rawEssays = tkaEssayQuestions;
        minutes = 45;
      } else {
        rawPG = activeBank.pgQuestions;
        rawEssays = tkaEssayQuestions;
        minutes = 120;
      }

      let finalPG = [];
      if (rawPG.length > 0) {
        if (shouldShuffle) {
          // Kelompokkan per stimulus agar setiap soal tetap berada di bawah Stimulus yang sesuai,
          // lalu acak urutan kelompok stimulus dan acak urutan soal serta pilihan jawaban di dalamnya.
          const stimulusIds = [...new Set(rawPG.map(q => q.stimulus))];
          const shuffledStimulusIds = seededShuffleArray(stimulusIds, rng);
          let displayCounter = 1;
          shuffledStimulusIds.forEach((stimId) => {
            const groupQs = rawPG.filter(q => q.stimulus === stimId);
            const shuffledGroup = seededShuffleArray(groupQs, rng);
            shuffledGroup.forEach((qObj) => {
              finalPG.push(cloneAndShuffleQuestion(qObj, displayCounter++, rng));
            });
          });
        } else {
          finalPG = rawPG.map((qObj, idx) => ({
            ...qObj,
            q: `${idx + 1}. ${qObj.q.replace(/^\d+\.\s*/, "")}`
          }));
        }
      }

      let finalEssays = rawEssays;
      if (rawEssays.length > 0 && shouldShuffle) {
        finalEssays = seededShuffleArray(rawEssays, rng).map((eObj, idx) => ({
          ...eObj,
          title: `Soal Essay ${idx + 1}`
        }));
      }

      return {
        pg: finalPG,
        essays: finalEssays,
        minutes,
        stimuliHTML: activeBank.stimuliHTML,
        variantLabel: shouldShuffle
          ? `${activeBank.label} • Soal & Pilihan Jawaban Diacak (Pasca 24 Jam)`
          : `${activeBank.label} • Urutan Standar`,
        isShuffled: shouldShuffle
      };
    }

    // MEMULAI LATIHAN SOAL (TKA)
    const btnStartQuiz = document.getElementById("btn-start-quiz");
    if (btnStartQuiz) {
      btnStartQuiz.onclick = async () => {
        const studentName = (localStorage.getItem("student_name") || "").trim();
        if (!studentName || studentName === "Anonim") {
          document.getElementById("student-modal").classList.remove("hidden");
          showToast("Silakan isi Absen Harian terlebih dahulu sebelum memulai ujian!");
          return;
        }

        const titleSelect = document.getElementById("simulasi-target-select").value;
        const cooldown = await checkTKACooldown(titleSelect);
        if (cooldown.locked) {
          refreshTKACooldownUI();
          showToast("Paket soal masih terkunci. Silakan tunggu jeda 24 jam!");
          return;
        }

        const packet = getSelectedTKAPacket(titleSelect, cooldown.attemptCount);
        currentActiveTKAPacket = packet;

        try {
          await startFrontCamera();
        } catch (e) {
          return;
        }

        isQuizActive = true;
        quizLocked = false;

        document.getElementById("quiz-start-banner").classList.add("hidden");
        document.getElementById("quiz-form").classList.remove("hidden");
        document.getElementById("quiz-timer-box").classList.remove("hidden");
        document.getElementById("current-simulasi-title").textContent = titleSelect;
        const variantBadge = document.getElementById("current-simulasi-variant-badge");
        if (variantBadge) {
          variantBadge.textContent = packet.variantLabel;
        }

        const container = document.getElementById("simulasi-questions-container");
        container.innerHTML = "";

        if (packet.pg.length > 0) {
          const pgHeader = document.createElement("div");
          pgHeader.className = "p-3.5 rounded-xl bg-slate-900 text-white font-extrabold text-sm";
          pgHeader.textContent = `BAGIAN I: PILIHAN GANDA (${packet.pg.length} SOAL)`;
          container.appendChild(pgHeader);
        }

        let lastStimulus = null;
        packet.pg.forEach((qObj) => {
          if (qObj.stimulus !== lastStimulus) {
            lastStimulus = qObj.stimulus;
            const stimDiv = document.createElement("div");
            stimDiv.innerHTML = packet.stimuliHTML[qObj.stimulus] || "";
            container.appendChild(stimDiv);
          }

          const qBox = document.createElement("div");
          qBox.className = "p-5 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-3";

          if (qObj.type === "single") {
            qBox.innerHTML = `
              <div class="flex justify-between items-start gap-2">
                <p class="font-extrabold text-slate-900 text-sm leading-relaxed">${qObj.q}</p>
                <span class="text-[11px] bg-sky-100 text-sky-800 font-bold px-2.5 py-0.5 rounded-full shrink-0">PG Tunggal</span>
              </div>
              <div class="space-y-2 text-sm">
                ${qObj.options.map((opt, i) => `
                  <label class="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer">
                    <input type="radio" name="tka_pg_${qObj.num}" value="${i}" class="mt-1">
                    <span><strong>${String.fromCharCode(65 + i)}.</strong> ${opt}</span>
                  </label>
                `).join("")}
              </div>
            `;
          } else if (qObj.type === "complex") {
            qBox.innerHTML = `
              <div class="flex justify-between items-start gap-2">
                <p class="font-extrabold text-slate-900 text-sm leading-relaxed">${qObj.q}</p>
                <span class="text-[11px] bg-violet-100 text-violet-800 font-bold px-2.5 py-0.5 rounded-full shrink-0">PG Kompleks</span>
              </div>
              <div class="space-y-2 text-sm">
                ${qObj.options.map((opt, i) => `
                  <label class="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-100 hover:bg-violet-50/40 cursor-pointer">
                    <input type="checkbox" name="tka_pg_${qObj.num}" value="${i}" class="mt-1 rounded">
                    <span>${opt}</span>
                  </label>
                `).join("")}
              </div>
            `;
          } else if (qObj.type === "tf_table") {
            qBox.innerHTML = `
              <div class="flex justify-between items-start gap-2">
                <p class="font-extrabold text-slate-900 text-sm leading-relaxed">${qObj.q}</p>
                <span class="text-[11px] bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full shrink-0">Tabel Benar/Salah</span>
              </div>
              <div class="overflow-x-auto border rounded-xl">
                <table class="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr class="bg-slate-100 text-slate-800 font-bold">
                      <th class="p-2.5 border-b">Pernyataan</th>
                      <th class="p-2.5 border-b text-center w-20">Benar</th>
                      <th class="p-2.5 border-b text-center w-20">Salah</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-200">
                    ${qObj.statements.map((stmt, sIdx) => `
                      <tr>
                        <td class="p-2.5 text-slate-700">${stmt}</td>
                        <td class="p-2.5 text-center"><input type="radio" name="tka_tf_${qObj.num}_${sIdx}" value="Benar"></td>
                        <td class="p-2.5 text-center"><input type="radio" name="tka_tf_${qObj.num}_${sIdx}" value="Salah"></td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            `;
          }

          container.appendChild(qBox);
        });

        if (packet.essays.length > 0) {
          const essayHeader = document.createElement("div");
          essayHeader.className = "p-3.5 rounded-xl bg-violet-900 text-white font-extrabold text-sm mt-6";
          essayHeader.textContent = `BAGIAN II: SOAL URAIAN / ESSAY (${packet.essays.length} SOAL)`;
          container.appendChild(essayHeader);

          packet.essays.forEach((eObj) => {
            const eBox = document.createElement("div");
            eBox.className = "p-5 rounded-2xl border border-violet-200 bg-violet-50/30 space-y-2";
            eBox.innerHTML = `
              <span class="text-xs font-extrabold text-violet-800">${eObj.title}</span>
              <p class="font-bold text-slate-900 text-sm leading-relaxed">${eObj.q}</p>
              <textarea name="tka_essay_${eObj.num}" rows="3" class="w-full border border-slate-300 rounded-xl p-3 text-sm bg-white mt-2" placeholder="Tuliskan jawaban uraianmu secara lengkap di sini..."></textarea>
            `;
            container.appendChild(eBox);
          });
        }

        let duration = packet.minutes * 60;
        document.getElementById("quiz-timer").textContent = `${String(packet.minutes).padStart(2, '0')}:00`;
        quizTimerInterval = setInterval(() => {
          duration--;
          const mins = Math.floor(duration / 60);
          const secs = duration % 60;
          document.getElementById("quiz-timer").textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
          if (duration <= 0) {
            clearInterval(quizTimerInterval);
            document.getElementById("quiz-form").dispatchEvent(new Event("submit"));
          }
        }, 1000);
      };
    }

    // SUBMIT & PENILAIAN LATIHAN SOAL (TKA)
    const quizForm = document.getElementById("quiz-form");
    if (quizForm) {
      quizForm.onsubmit = async (e) => {
        e.preventDefault();
        clearInterval(quizTimerInterval);
        isQuizActive = false;
        stopFrontCamera();

        const titleSelect = document.getElementById("simulasi-target-select").value;
        const packet = currentActiveTKAPacket || getSelectedTKAPacket(titleSelect, 0);

        let earnedPoints = 0;
        let maxPoints = packet.pg.length;
        const reviewItems = [];

        packet.pg.forEach((qObj) => {
          if (qObj.type === "single") {
            const selected = document.querySelector(`input[name="tka_pg_${qObj.num}"]:checked`);
            const userVal = selected ? Number(selected.value) : null;
            const isCorrect = userVal === qObj.answer;
            if (isCorrect) earnedPoints += 1;
            reviewItems.push({
              label: `Soal PG No. ${qObj.num}`,
              question: qObj.q,
              isCorrect,
              userAnswer: userVal !== null ? `${String.fromCharCode(65 + userVal)}. ${qObj.options[userVal]}` : "(Tidak dijawab)",
              correctAnswer: `${String.fromCharCode(65 + qObj.answer)}. ${qObj.options[qObj.answer]}`,
              why: qObj.why
            });
          } else if (qObj.type === "complex") {
            const checkedBoxes = Array.from(document.querySelectorAll(`input[name="tka_pg_${qObj.num}"]:checked`)).map(cb => Number(cb.value)).sort();
            const expected = [...qObj.answer].sort();
            const isCorrect = JSON.stringify(checkedBoxes) === JSON.stringify(expected);
            if (isCorrect) earnedPoints += 1;
            reviewItems.push({
              label: `Soal PG Kompleks No. ${qObj.num}`,
              question: qObj.q,
              isCorrect,
              userAnswer: checkedBoxes.length ? checkedBoxes.map(i => qObj.options[i]).join("; ") : "(Tidak dijawab)",
              correctAnswer: expected.map(i => qObj.options[i]).join("; "),
              why: qObj.why
            });
          } else if (qObj.type === "tf_table") {
            let rowMatches = 0;
            const userRows = [];
            qObj.statements.forEach((stmt, sIdx) => {
              const sel = document.querySelector(`input[name="tka_tf_${qObj.num}_${sIdx}"]:checked`);
              const val = sel ? sel.value : "-";
              userRows.push(`${stmt.slice(0, 45)}... (${val})`);
              if (val === qObj.answer[sIdx]) rowMatches++;
            });
            const isCorrect = rowMatches === qObj.statements.length;
            earnedPoints += (rowMatches / qObj.statements.length);
            reviewItems.push({
              label: `Soal Tabel B/S No. ${qObj.num} (${rowMatches}/${qObj.statements.length} Benar)`,
              question: qObj.q,
              isCorrect,
              userAnswer: userRows.join(" | "),
              correctAnswer: qObj.answer.join(", "),
              why: qObj.why
            });
          }
        });

        const essayResponses = [];
        packet.essays.forEach((eObj) => {
          const ta = document.querySelector(`textarea[name="tka_essay_${eObj.num}"]`);
          const ansText = ta ? ta.value.trim() : "";
          essayResponses.push({
            num: eObj.num,
            title: eObj.title,
            question: eObj.q,
            studentAnswer: ansText || "(Tidak dijawab)",
            key: eObj.key
          });
        });

        const finalScore = maxPoints > 0 ? Math.round((earnedPoints / maxPoints) * 100) : 100;

        document.getElementById("quiz-form").classList.add("hidden");
        document.getElementById("quiz-timer-box").classList.add("hidden");
        document.getElementById("quiz-result-box").classList.remove("hidden");

        if (maxPoints > 0) {
          document.getElementById("quiz-score-display").textContent = `${finalScore} / 100`;
          document.getElementById("quiz-score-detail").textContent = `Skor akhir Anda telah tercatat otomatis ke rekap Guru (${packet.variantLabel}). Paket soal ini terkunci selama 24 jam sebelum dapat dicoba kembali dengan varian soal baru yang diacak.`;
        } else {
          document.getElementById("quiz-score-display").textContent = "Terkirim";
          document.getElementById("quiz-score-detail").textContent = `${essayResponses.length} jawaban Essay telah tersimpan dan siap dikoreksi Guru. Paket soal ini terkunci selama 24 jam.`;
        }

        // Sembunyikan kunci jawaban & pembahasan dari tampilan siswa (tampilkan skor saja)
        const reviewContainer = document.getElementById("tka-review-container");
        reviewContainer.innerHTML = `
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-3">
            <p class="text-xs text-slate-600">Demi menjaga kerahasiaan evaluasi, rincian jawaban benar/salah dan pembahasan tidak ditampilkan.</p>
            <button type="button" id="btn-back-tka-menu" class="bg-slate-800 text-white font-bold px-5 py-2.5 rounded-xl text-xs hover:bg-slate-900">
              Kembali ke Pilihan Paket Soal
            </button>
          </div>
        `;
        document.getElementById("btn-back-tka-menu").onclick = () => {
          document.getElementById("quiz-result-box").classList.add("hidden");
          document.getElementById("quiz-start-banner").classList.remove("hidden");
          refreshTKACooldownUI();
        };

        const studentName = localStorage.getItem("student_name") || "Anonim";
        const studentClass = localStorage.getItem("student_class") || "-";
        const nowMs = Date.now();
        const prevCount = Number(localStorage.getItem(getTKAAttemptCountStorageKey(titleSelect)) || 0);

        localStorage.setItem(getTKACooldownStorageKey(titleSelect), String(nowMs));
        localStorage.setItem(getTKAAttemptCountStorageKey(titleSelect), String(prevCount + 1));
        currentActiveTKAPacket = null;

        try {
          await addDoc(collection(db, "ulangan_harian"), {
            studentName,
            studentClass,
            babTitle: titleSelect,
            variantLabel: packet.variantLabel,
            score: finalScore,
            essayAnswers: essayResponses,
            submittedAtMs: nowMs,
            timestamp: new Date()
          });
          showToast("Skor Latihan Soal (TKA) berhasil disimpan!");
        } catch (err) {
          showToast("Error simpan nilai: " + err.message);
        }
      };
    }

    // FITUR REFLEKSI SISWA
    async function saveStudentReflection(babTitle, notesInputId) {
      const studentName = localStorage.getItem("student_name") || "Anonim";
      const studentClass = localStorage.getItem("student_class") || "-";
      const notes = document.getElementById(notesInputId).value;
      if (!notes.trim()) {
        showToast("Isi catatan refleksi terlebih dahulu.");
        return;
      }
      try {
        await addDoc(collection(db, "jawaban_siswa"), {
          studentName,
          studentClass,
          babTitle,
          notes,
          timestamp: new Date()
        });
        showToast("Refleksi tersimpan ke Guru!");
        document.getElementById(notesInputId).value = "";
      } catch (e) {
        showToast("Gagal kirim: " + e.message);
      }
    }

    document.getElementById("save-m1-btn").onclick = () => saveStudentReflection("Bab 1: Penyajian Data", "module1-notes");
    document.getElementById("save-m2-btn").onclick = () => saveStudentReflection("Bab 2: Algoritma Lanjutan", "module2-notes");
    document.getElementById("save-m3-btn").onclick = () => saveStudentReflection("Bab 3: Literasi Digital", "module3-notes");
    document.getElementById("save-m4-btn").onclick = () => saveStudentReflection("Bab 4: Keamanan Digital", "module4-notes");

    // FITUR TUGAS PRAKTIK
    document.getElementById("tugas-submit-form").onsubmit = async (e) => {
      e.preventDefault();
      const studentName = localStorage.getItem("student_name") || "Anonim";
      const studentClass = localStorage.getItem("student_class") || "-";
      const topic = document.getElementById("tugas-topic").value;
      const link = document.getElementById("tugas-link").value;
      const notes = document.getElementById("tugas-notes").value;

      try {
        await addDoc(collection(db, "tugas_praktik"), {
          studentName,
          studentClass,
          topic,
          link,
          notes,
          grade: "",
          teacherFeedback: "",
          timestamp: new Date()
        });
        showToast("Tugas praktik berhasil dikirim!");
        document.getElementById("tugas-submit-form").reset();
      } catch (err) {
        showToast("Gagal mengirim tugas: " + err.message);
      }
    };

    onSnapshot(collection(db, "tugas_praktik"), (snapshot) => {
      const currentName = localStorage.getItem("student_name");
      const historyContainer = document.getElementById("student-tugas-history");
      const teacherContainer = document.getElementById("rekap-tugas-container");

      historyContainer.innerHTML = "";
      teacherContainer.innerHTML = "";

      let myTaskCount = 0;

      if (snapshot.empty) {
        teacherContainer.innerHTML = "<div class='t-empty'>Belum ada siswa yang mengirim tugas praktik.</div>";
      }

      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const id = docSnap.id;

        if (d.studentName === currentName) {
          myTaskCount++;
          const card = document.createElement("div");
          card.className = "p-4 rounded-xl border bg-slate-50 text-sm";
          card.innerHTML = `
            <div class="flex justify-between font-bold">
              <span class="text-teal-800">${esc(d.topic)}</span>
              ${d.grade ? `<span class="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-lg text-xs">Nilai: ${d.grade}</span>` : `<span class="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-lg text-xs">Belum Dinilai</span>`}
            </div>
            <a href="${safeUrl(d.link)}" rel="noopener noreferrer" target="_blank" class="text-xs text-sky-600 underline block mt-1 truncate">${esc(d.link)}</a>
            ${d.teacherFeedback ? `<p class="mt-2 text-xs bg-white p-2 rounded border text-slate-700"><strong>Catatan Guru:</strong> ${esc(d.teacherFeedback)}</p>` : ''}
          `;
          historyContainer.appendChild(card);
        }

        const tCard = document.createElement("div");
        tCard.className = "t-row col";
        tCard.innerHTML = `
          <div class="flex justify-between items-start">
            <div>
              <p class="t-name">${esc(d.studentName)} <span class="pill pill-violet">${esc(d.studentClass)}</span></p>
              <p class="t-meta" style="color:var(--accent-d);font-weight:700">${esc(d.topic)}</p>
            </div>
            <button data-id="${id}" class="btn-del-tugas btn-danger-text">Hapus</button>
          </div>
          <a href="${safeUrl(d.link)}" rel="noopener noreferrer" target="_blank" class="text-xs text-sky-600 underline block truncate">${esc(d.link)}</a>
          <p class="text-xs text-slate-600 italic">"${esc(d.notes || '-')}"</p>
          <div class="pt-2 border-t flex flex-wrap gap-2 items-center">
            <input type="number" id="grade-input-${id}" value="${esc(d.grade || '')}" placeholder="Nilai (0-100)" class="border rounded-lg px-2 py-1 text-xs w-28">
            <input type="text" id="fb-input-${id}" value="${esc(d.teacherFeedback || '')}" placeholder="Feedback guru..." class="border rounded-lg px-2 py-1 text-xs flex-1">
            <button data-id="${id}" class="btn-save-grade bg-violet-700 text-white px-3 py-2 rounded-lg text-xs font-bold hover:bg-violet-800">Simpan Nilai</button>
          </div>
        `;
        teacherContainer.appendChild(tCard);
      });

      if (myTaskCount === 0) {
        historyContainer.innerHTML = "<p class='text-sm text-slate-500'>Anda belum mengumpulkan tugas praktik.</p>";
      }

      document.querySelectorAll(".btn-save-grade").forEach(btn => {
        btn.onclick = async () => {
          const id = btn.dataset.id;
          const grade = document.getElementById(`grade-input-${id}`).value;
          const teacherFeedback = document.getElementById(`fb-input-${id}`).value;
          await updateDoc(doc(db, "tugas_praktik", id), { grade, teacherFeedback });
          showToast("Nilai & feedback berhasil disimpan!");
        };
      });

      document.querySelectorAll(".btn-del-tugas").forEach(btn => {
        btn.onclick = async () => {
          if (confirm("Hapus kiriman tugas ini?")) {
            await deleteDoc(doc(db, "tugas_praktik", btn.dataset.id));
            showToast("Tugas dihapus.");
          }
        };
      });
    });

    // FORUM DISKUSI
    function escapeForumHtml(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    // Helper keamanan: semua data buatan pengguna wajib di-escape sebelum masuk innerHTML
    const esc = escapeForumHtml;
    function safeUrl(u) {
      try { const x = new URL(String(u || ""), location.href); return /^https?:$/.test(x.protocol) ? x.href : "#"; }
      catch (e) { return "#"; }
    }

    // ===== Avatar forum =====
    // Foto profil tidak disalin ke tiap komentar (dokumen Firestore maks. 1 MB). Komentar hanya menyimpan ID
    // pengguna; fotonya diambil sekali dari koleksi publik "profil_publik" lalu disimpan di memori.
    const SCHOOL_LOGO = "assets/images/logo-sekolah.png";
    const avCache = new Map();
    const avPending = new Set();
    function safeImg(u) { return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(u || "") ? u : ""; }
    function currentUserId() { return isTeacher ? "guru" : (localStorage.getItem("akun_session") || ""); }
    function avatarInner(id, name) {
      const f = avCache.get(id);
      if (f) return `<img src="${f}" alt="" loading="lazy">`;
      if (id === "guru") return `<img src="${SCHOOL_LOGO}" alt="" class="av-logo">`;
      return `<b>${esc((String(name || "?").trim()[0] || "?").toUpperCase())}</b>`;
    }
    function avatarHtml(id, name, size) {
      return `<span class="av av-${size}${id === "guru" ? " av-guru" : ""}" data-av="${esc(id)}" data-name="${esc(name)}">${avatarInner(id, name)}</span>`;
    }
    function refreshAvatars() {
      document.querySelectorAll(".av[data-av]").forEach(el => { el.innerHTML = avatarInner(el.dataset.av, el.dataset.name || ""); });
    }
    async function loadAvatars(ids) {
      const need = [...new Set(ids)].filter(i => i && !avCache.has(i) && !avPending.has(i));
      if (!need.length) return;
      need.forEach(i => avPending.add(i));
      await Promise.all(need.map(async (i) => {
        try { const sn = await getDoc(doc(db, "profil_publik", i)); avCache.set(i, sn.exists() ? safeImg(sn.data().foto) : ""); }
        catch (e) { avCache.set(i, ""); }
        finally { avPending.delete(i); }
      }));
      refreshAvatars();
    }
    window.__setAvatar = (id, foto) => { avCache.set(id, safeImg(foto)); refreshAvatars(); };
    function setForumMeAvatar() {
      const el = document.getElementById("forum-me-av"); if (!el) return;
      const id = currentUserId();
      el.dataset.av = id; el.dataset.name = isTeacher ? "Guru" : (localStorage.getItem("student_name") || "?");
      el.className = "av av-lg" + (isTeacher ? " av-guru" : "");
      loadAvatars([id]); refreshAvatars();
    }
    window.__forumMe = setForumMeAvatar;
    function fmtForumTime(ts) {
      try {
        const dt = ts && ts.toDate ? ts.toDate() : (ts instanceof Date ? ts : (typeof ts === "number" || typeof ts === "string" ? new Date(ts) : null));
        return dt ? dt.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "";
      } catch (e) { return ""; }
    }
    function tsMillis(ts) { try { return ts && ts.toMillis ? ts.toMillis() : (ts instanceof Date ? ts.getTime() : (typeof ts === "string" ? Date.parse(ts) || 0 : (+ts || 0))); } catch (e) { return 0; } }
    const isGuruName = (n) => String(n || "").trim().toUpperCase() === "GURU INFORMATIKA";

    function getCurrentForumUserKey() {
      if (isTeacher) return "GURU INFORMATIKA";
      const name = (localStorage.getItem("student_name") || "").trim();
      const cls = (localStorage.getItem("student_class") || "-").trim();
      if (name) return `${name} (${cls})`;

      let guestId = localStorage.getItem("forum_guest_id");
      if (!guestId) {
        guestId = "Siswa_" + Math.random().toString(36).slice(2, 8);
        localStorage.setItem("forum_guest_id", guestId);
      }
      return guestId;
    }

    function insertEmoticonAtCursor(fieldEl, emoji) {
      if (!fieldEl) return;
      const start = fieldEl.selectionStart ?? fieldEl.value.length;
      const end = fieldEl.selectionEnd ?? fieldEl.value.length;
      const text = fieldEl.value;
      fieldEl.value = text.slice(0, start) + emoji + text.slice(end);
      fieldEl.focus();
      const newPos = start + emoji.length;
      fieldEl.setSelectionRange(newPos, newPos);
    }

    document.querySelectorAll(".forum-emoji-btn").forEach(btn => {
      btn.onclick = () => {
        const msgInput = document.getElementById("forum-message-input");
        insertEmoticonAtCursor(msgInput, btn.dataset.emoji);
      };
    });

    document.getElementById("forum-form").onsubmit = async (e) => {
      e.preventDefault();
      const author = localStorage.getItem("student_name") || "Siswa";
      const cls = localStorage.getItem("student_class") || "-";
      const message = document.getElementById("forum-message-input").value;
      if (!message.trim()) return;

      try {
        await addDoc(collection(db, "forum_diskusi"), {
          author: isTeacher ? "GURU INFORMATIKA" : `${author} (${cls})`,
          authorId: currentUserId(),
          message,
          replies: [],
          reactions: {},
          timestamp: new Date()
        });
        document.getElementById("forum-message-input").value = "";
        showToast("Pertanyaan dikirim ke forum!");
      } catch (err) {
        showToast("Gagal mengirim forum: " + err.message);
      }
    };

    onSnapshot(collection(db, "forum_diskusi"), (snapshot) => {
      const container = document.getElementById("forum-posts-container");
      container.innerHTML = "";
      if (snapshot.empty) {
        container.innerHTML = "<p class='text-sm text-slate-500'>Belum ada diskusi. Jadilah yang pertama bertanya!</p>";
        return;
      }

      const quickReactions = ["👍", "❤️", "💡", "👏", "😂"];
      const replyEmoticons = ["😊", "👍", "👏", "🤔", "💡", "🙏", "😂", "🔥"];
      const currentUserKey = getCurrentForumUserKey();

      const draftReplies = {};
      document.querySelectorAll("[id^='reply-input-']").forEach(el => { if (el.value) draftReplies[el.id] = el.value; });
      const docsSorted = [...snapshot.docs].sort((a, b) => tsMillis(b.data().timestamp) - tsMillis(a.data().timestamp));
      const avatarIds = [];
      setForumMeAvatar();

      docsSorted.forEach((docSnap) => {
        const d = docSnap.data();
        const id = docSnap.id;
        const postDiv = document.createElement("article");
        postDiv.className = "fp";
        const authorId = d.authorId || (isGuruName(d.author) ? "guru" : "");
        avatarIds.push(authorId);

        // Render Tombol Reaksi Cepat + Counter
        const reactionsMap = d.reactions && typeof d.reactions === "object" ? d.reactions : {};
        const reactionButtonsHtml = quickReactions.map((em) => {
          const users = Array.isArray(reactionsMap[em]) ? reactionsMap[em] : [];
          const count = users.length;
          const hasReacted = users.includes(currentUserKey);
          const activeClass = hasReacted
            ? "bg-sky-100 border-sky-400 text-sky-900 font-extrabold shadow-sm"
            : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-sky-50 hover:border-sky-200 font-semibold";
          const tooltip = count > 0
            ? `Direaksi oleh: ${users.join(", ")}`
            : `Beri reaksi ${em}`;

          return `
            <button
              type="button"
              data-id="${id}"
              data-emoji="${em}"
              data-reacted="${hasReacted ? "1" : "0"}"
              title="${escapeForumHtml(tooltip)}"
              class="btn-react-post inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs transition cursor-pointer ${activeClass}">
              <span class="text-sm leading-none">${em}</span>
              <span>${count}</span>
            </button>
          `;
        }).join("");

        // Render Balasan Diskusi (dengan avatar)
        let repliesHtml = "";
        if (d.replies && d.replies.length > 0) {
          repliesHtml = `<div class="fr-list">` + d.replies.map(r => {
            const rid = r.senderId || (isGuruName(r.sender) ? "guru" : "");
            avatarIds.push(rid);
            const guru = rid === "guru";
            return `<div class="fr">${avatarHtml(rid, r.sender, "sm")}<div class="fr-body"><div class="fr-meta"><b>${esc(guru ? "Guru Informatika" : r.sender)}</b>${guru ? '<span class="role-badge">Guru</span>' : ""}<small>${esc(fmtForumTime(r.time))}</small></div><p>${esc(r.text)}</p></div></div>`;
          }).join("") + `</div>`;
        }

        const emojiPickerHtml = replyEmoticons
          .map(em => `<button type="button" data-id="${id}" data-emoji="${em}" class="btn-reply-emoji">${em}</button>`)
          .join("");
        const guruPost = authorId === "guru";

        postDiv.innerHTML = `
          <div class="fp-head">
            ${avatarHtml(authorId, d.author, "md")}
            <div class="fp-who">
              <b>${esc(guruPost ? "Guru Informatika" : d.author)}${guruPost ? '<span class="role-badge">Guru</span>' : ""}</b>
              <small>${esc(fmtForumTime(d.timestamp))}</small>
            </div>
            ${isTeacher ? `<button data-id="${id}" class="btn-del-post btn-danger-text">Hapus</button>` : ""}
          </div>
          <p class="fp-msg">${esc(d.message)}</p>
          <div class="fp-react">${reactionButtonsHtml}</div>
          ${repliesHtml}
          <div class="fp-reply">
            <div id="reply-emoji-picker-${id}" class="reply-picker hidden">${emojiPickerHtml}</div>
            <div class="fp-reply-row">
              <button type="button" data-id="${id}" class="btn-toggle-reply-emoji" title="Pilih Emoticon" aria-label="Pilih emoticon">😊</button>
              <input type="text" id="reply-input-${id}" placeholder="Tulis balasan..." aria-label="Tulis balasan">
              <button data-id="${id}" class="btn-send-reply">Balas</button>
            </div>
          </div>
        `;
        container.appendChild(postDiv);
      });
      Object.keys(draftReplies).forEach(k => { const el = document.getElementById(k); if (el) el.value = draftReplies[k]; });
      loadAvatars(avatarIds);

      // Event Klik Reaksi Emoticon Cepat (Toggle)
      document.querySelectorAll(".btn-react-post").forEach(btn => {
        btn.onclick = async () => {
          const id = btn.dataset.id;
          const emoji = btn.dataset.emoji;
          const alreadyReacted = btn.dataset.reacted === "1";
          const userKey = getCurrentForumUserKey();

          btn.disabled = true;
          try {
            await updateDoc(doc(db, "forum_diskusi", id), {
              [`reactions.${emoji}`]: alreadyReacted ? arrayRemove(userKey) : arrayUnion(userKey)
            });
          } catch (err) {
            showToast("Gagal memperbarui reaksi: " + err.message);
            btn.disabled = false;
          }
        };
      });

      // Event Buka/Tutup Picker Emoticon Balasan
      document.querySelectorAll(".btn-toggle-reply-emoji").forEach(btn => {
        btn.onclick = () => {
          const picker = document.getElementById(`reply-emoji-picker-${btn.dataset.id}`);
          if (picker) picker.classList.toggle("hidden");
        };
      });

      // Event Sisip Emoticon ke Kolom Balasan
      document.querySelectorAll(".btn-reply-emoji").forEach(btn => {
        btn.onclick = () => {
          const replyInput = document.getElementById(`reply-input-${btn.dataset.id}`);
          insertEmoticonAtCursor(replyInput, btn.dataset.emoji);
        };
      });

      // Event Kirim Balasan
      document.querySelectorAll(".btn-send-reply").forEach(btn => {
        btn.onclick = async () => {
          const id = btn.dataset.id;
          const input = document.getElementById(`reply-input-${id}`);
          const text = input.value;
          if (!text.trim()) return;

          const senderName = isTeacher ? "GURU INFORMATIKA" : (localStorage.getItem("student_name") || "Siswa");
          try {
            // arrayUnion = atomik, dua orang membalas bersamaan tidak saling menimpa
            await updateDoc(doc(db, "forum_diskusi", id), { replies: arrayUnion({ sender: senderName, senderId: currentUserId(), text, time: Date.now() }) });
            input.value = "";
            showToast("Balasan ditambahkan!");
          } catch (err) { showToast("Gagal membalas: " + err.message); }
        };
      });

      // Event Hapus Kiriman (Mode Guru)
      document.querySelectorAll(".btn-del-post").forEach(btn => {
        btn.onclick = async () => {
          await deleteDoc(doc(db, "forum_diskusi", btn.dataset.id));
          showToast("Postingan dihapus.");
        };
      });
    });

    // FOTO PROFIL GURU (tampil di forum; bila belum ada, dipakai logo sekolah)
    document.getElementById("t-foto").onchange = (e) => {
      const f = e.target.files[0]; if (!f) return;
      const im = new Image();
      im.onload = async () => {
        const c = document.createElement("canvas"); c.width = c.height = 160;
        const m = Math.min(im.width, im.height);
        c.getContext("2d").drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, 160, 160);
        const foto = c.toDataURL("image/jpeg", 0.8);
        try {
          await setDoc(doc(db, "profil_publik", "guru"), { nama: "Guru Informatika", foto, updatedAt: Date.now() });
          window.__setAvatar("guru", foto); showToast("Foto profil guru diperbarui");
        } catch (err) { showToast("Gagal menyimpan foto: " + err.message); }
      };
      im.src = URL.createObjectURL(f); e.target.value = "";
    };
    loadAvatars(["guru"]);

    // MATERI & VIDEO TAMBAHAN GURU
    document.getElementById("material-form").onsubmit = async (e) => {
      e.preventDefault();
      try {
        await addDoc(collection(db, "materials"), {
          category: document.getElementById("material-category").value,
          title: document.getElementById("material-title").value,
          description: document.getElementById("material-description").value,
          createdAt: new Date()
        });
        showToast("Materi tersimpan!");
        document.getElementById("material-form").reset();
      } catch (e) { showToast("Error: " + e.message); }
    };

    document.getElementById("video-form").onsubmit = async (e) => {
      e.preventDefault();
      try {
        await addDoc(collection(db, "videos"), {
          title: document.getElementById("video-title").value,
          url: document.getElementById("video-url").value,
          createdAt: new Date()
        });
        showToast("Video tersimpan!");
        document.getElementById("video-form").reset();
      } catch (e) { showToast("Error: " + e.message); }
    };

    onSnapshot(collection(db, "materials"), (snap) => {
      const sList = document.getElementById("student-material-list");
      const tList = document.getElementById("teacher-material-list");
      sList.innerHTML = "";
      tList.innerHTML = "";

      if (snap.empty) {
        sList.innerHTML = "<div class='t-empty'>Belum ada materi tambahan.</div>";
        tList.innerHTML = "<div class='t-empty'>Belum ada materi tambahan.</div>";
        return;
      }

      snap.forEach(docSnap => {
        const d = docSnap.data();
        const id = docSnap.id;

        const sc = document.createElement("div");
        sc.className = "card";
        sc.innerHTML = `
          <span class="text-xs font-bold text-violet-700 bg-violet-100 px-2 py-0.5 rounded-full">${esc(d.category)}</span>
          <h4 class="font-extrabold text-lg mt-2">${esc(d.title)}</h4>
          <p class="mt-1 text-slate-600 text-sm">${esc(d.description)}</p>
        `;
        sList.appendChild(sc);

        const tc = document.createElement("div");
        tc.className = "t-row";
        tc.innerHTML = `
          <div>
            <span class="text-xs font-bold text-violet-700 bg-violet-100 px-2 py-0.5 rounded-full">${esc(d.category)}</span>
            <h4 class="font-bold text-slate-900 mt-1">${esc(d.title)}</h4>
            <p class="text-xs text-slate-600 mt-1">${esc(d.description)}</p>
          </div>
          <button data-id="${id}" class="btn-del-mat bg-rose-100 text-rose-700 font-bold text-xs px-3 py-1.5 rounded-lg hover:bg-rose-200 shrink-0">Hapus</button>
        `;
        tList.appendChild(tc);
      });

      document.querySelectorAll(".btn-del-mat").forEach(btn => {
        btn.onclick = async () => {
          if(confirm("Hapus materi ini?")) {
            await deleteDoc(doc(db, "materials", btn.dataset.id));
            showToast("Materi dihapus.");
          }
        };
      });
    });

    onSnapshot(collection(db, "videos"), (snap) => {
      const sList = document.getElementById("student-video-list");
      const tList = document.getElementById("teacher-video-list");
      sList.innerHTML = "";
      tList.innerHTML = "";

      if (snap.empty) {
        sList.innerHTML = "<div class='t-empty'>Belum ada video tambahan.</div>";
        tList.innerHTML = "<div class='t-empty'>Belum ada video tambahan.</div>";
        return;
      }

      snap.forEach(docSnap => {
        const d = docSnap.data();
        const id = docSnap.id;
        const embedUrl = convertToEmbedUrl(d.url);

        const sc = document.createElement("div");
        sc.className = "card";
        sc.innerHTML = `
          <h4 class="font-extrabold text-lg mb-2">${esc(d.title)}</h4>
          <div class="aspect-video w-full rounded-xl overflow-hidden bg-slate-900">
            <iframe class="w-full h-full" src="${esc(embedUrl)}" title="${esc(d.title)}" frameborder="0" allowfullscreen></iframe>
          </div>
        `;
        sList.appendChild(sc);

        const tc = document.createElement("div");
        tc.className = "t-row";
        tc.innerHTML = `
          <div>
            <h4 class="font-bold text-slate-900">${esc(d.title)}</h4>
            <p class="text-xs text-sky-600 truncate max-w-md">${esc(d.url)}</p>
          </div>
          <button data-id="${id}" class="btn-del-vid bg-rose-100 text-rose-700 font-bold text-xs px-3 py-1.5 rounded-lg hover:bg-rose-200 shrink-0">Hapus</button>
        `;
        tList.appendChild(tc);
      });

      document.querySelectorAll(".btn-del-vid").forEach(btn => {
        btn.onclick = async () => {
          if(confirm("Hapus video ini?")) {
            await deleteDoc(doc(db, "videos", btn.dataset.id));
            showToast("Video dihapus.");
          }
        };
      });
    });

    // REKAP ABSEN, ULANGAN (LATIHAN SOAL TKA), REFLEKSI (HANYA DIMUAT SETELAH LOGIN GURU)
    let teacherListenersInitialized = false;
    function initTeacherListeners() {
      if (teacherListenersInitialized || !isTeacher) return;
      teacherListenersInitialized = true;

      onSnapshot(collection(db, "absen_harian"), (snap) => {
        const container = document.getElementById("rekap-absen-container");
        container.innerHTML = "";
        if (snap.empty) {
          container.innerHTML = "<div class='t-empty'>Belum ada absen harian siswa.</div>";
          return;
        }
        snap.forEach(docSnap => {
          const d = docSnap.data();
          const item = document.createElement("div");
          item.className = "t-row";
          item.innerHTML = `
            <div>
              <p class="t-name">${esc(d.studentName)} <span class="pill pill-green">${esc(d.studentClass)}</span></p>
              <p class="t-meta">Waktu absen: ${esc(d.timeString)}</p>
            </div>
            <button data-id="${docSnap.id}" class="btn-del-absen btn-danger-text">Hapus</button>
          `;
          container.appendChild(item);
        });

        document.querySelectorAll(".btn-del-absen").forEach(b => {
          b.onclick = async () => {
            await deleteDoc(doc(db, "absen_harian", b.dataset.id));
            showToast("Data absen dihapus.");
          };
        });
      });

      onSnapshot(collection(db, "ulangan_harian"), (snap) => {
        const container = document.getElementById("rekap-ulangan-container");
        container.innerHTML = "";
        if (snap.empty) {
          container.innerHTML = "<div class='t-empty'>Belum ada hasil nilai Latihan Soal (TKA).</div>";
          return;
        }
        snap.forEach(docSnap => {
          const d = docSnap.data();
          const hasEssays = Array.isArray(d.essayAnswers) && d.essayAnswers.length > 0;
          const essayHtml = hasEssays
            ? `<details class="mt-2 bg-white p-2.5 rounded-lg border text-xs"><summary class="font-bold text-violet-800 cursor-pointer">Lihat ${d.essayAnswers.length} Jawaban Essay Siswa</summary><div class="mt-2 space-y-2">${d.essayAnswers.map(ea => `<div class="border-b pb-1"><p class="font-bold">${esc(ea.title)}</p><p class="text-slate-700">${esc(ea.studentAnswer)}</p></div>`).join("")}</div></details>`
            : "";

          const item = document.createElement("div");
          item.className = "t-row col";
          item.innerHTML = `
            <div class="flex flex-wrap justify-between items-center gap-3">
              <div>
                <p class="t-name">${esc(d.studentName)} <span class="pill pill-amber">${esc(d.studentClass)}</span></p>
                <p class="t-meta">${esc(d.babTitle)}</p>
              </div>
              <div class="flex items-center gap-3">
                <span class="score ${d.score >= 75 ? 'ok' : 'low'}">Nilai PG: ${esc(d.score)}</span>
                <button data-id="${docSnap.id}" class="btn-del-ul btn-danger-text">Hapus</button>
              </div>
            </div>
            ${essayHtml}
          `;
          container.appendChild(item);
        });

        document.querySelectorAll(".btn-del-ul").forEach(b => {
          b.onclick = async () => {
            await deleteDoc(doc(db, "ulangan_harian", b.dataset.id));
            showToast("Nilai dihapus.");
          };
        });
      });

      onSnapshot(collection(db, "jawaban_siswa"), (snap) => {
        const container = document.getElementById("rekap-siswa-container");
        container.innerHTML = "";
        if (snap.empty) {
          container.innerHTML = "<div class='t-empty'>Belum ada refleksi siswa.</div>";
          return;
        }
        snap.forEach(docSnap => {
          const d = docSnap.data();
          const item = document.createElement("div");
          item.className = "t-row";
          item.style.alignItems = "flex-start";
          item.innerHTML = `
            <div style="flex:1;min-width:14rem">
              <p class="t-name">${esc(d.studentName)} <span class="pill pill-sky">${esc(d.studentClass)}</span></p>
              <p class="t-meta" style="color:var(--guru);font-weight:700">${esc(d.babTitle)}</p>
              <p class="text-sm text-slate-700 mt-1">“${esc(d.notes)}”</p>
            </div>
            <button data-id="${docSnap.id}" class="btn-del-ans btn-danger-text">Hapus</button>
          `;
          container.appendChild(item);
        });

        document.querySelectorAll(".btn-del-ans").forEach(b => {
          b.onclick = async () => {
            await deleteDoc(doc(db, "jawaban_siswa", b.dataset.id));
            showToast("Refleksi dihapus.");
          };
        });
      });
    }

    // EKSPOR DATA KE MICROSOFT EXCEL (.XLSX) RAPI
    function sortRecordsByClassAndName(records) {
      return [...records].sort((a, b) => {
        const clsA = String(a.studentClass || "");
        const clsB = String(b.studentClass || "");
        const cmpClass = clsA.localeCompare(clsB, "id", { numeric: true, sensitivity: "base" });
        if (cmpClass !== 0) return cmpClass;
        const nameA = String(a.studentName || "");
        const nameB = String(b.studentName || "");
        return nameA.localeCompare(nameB, "id", { sensitivity: "base" });
      });
    }

    function buildStyledWorksheet(workbook, sheetName, reportTitle, headers, rowsData, headerColorHex) {
      const fullHeaders = ["No.", ...headers];
      const totalCols = fullHeaders.length;
      const ws = workbook.addWorksheet(sheetName, {
        views: [{ state: "frozen", ySplit: 4 }]
      });

      // Baris 1: Judul Laporan
      ws.mergeCells(1, 1, 1, totalCols);
      const titleCell = ws.getCell(1, 1);
      titleCell.value = reportTitle;
      titleCell.font = { name: "Calibri", size: 13, bold: true, color: { argb: "FFFFFFFF" } };
      titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF12304A" } };
      titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
      ws.getRow(1).height = 28;

      // Baris 2: Keterangan Waktu Unduh & Jumlah Data
      ws.mergeCells(2, 1, 2, totalCols);
      const metaCell = ws.getCell(2, 1);
      const waktuUnduh = new Date().toLocaleString("id-ID", { dateStyle: "full", timeStyle: "short" });
      metaCell.value = `Diunduh pada: ${waktuUnduh}   |   Total Data: ${rowsData.length} Baris (Urut Kelas & Nama)`;
      metaCell.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF334155" } };
      metaCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEAF5FF" } };
      metaCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
      ws.getRow(2).height = 20;

      // Baris 3: Spasi pemisah
      ws.getRow(3).height = 8;

      // Baris 4: Header Tabel
      const headerRow = ws.getRow(4);
      headerRow.height = 26;
      const colMaxLen = fullHeaders.map(h => String(h).length);

      fullHeaders.forEach((hText, colIdx) => {
        const cell = headerRow.getCell(colIdx + 1);
        cell.value = hText;
        cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: headerColorHex } };
        cell.alignment = { vertical: "middle", horizontal: colIdx === 0 ? "center" : "left", wrapText: true };
        cell.border = {
          top: { style: "thin", color: { argb: "FFCBD5E1" } },
          left: { style: "thin", color: { argb: "FFCBD5E1" } },
          bottom: { style: "medium", color: { argb: "FF94A3B8" } },
          right: { style: "thin", color: { argb: "FFCBD5E1" } }
        };
      });

      // Aktifkan AutoFilter pada baris header tabel
      ws.autoFilter = {
        from: { row: 4, column: 1 },
        to: { row: 4, column: totalCols }
      };

      // Baris 5+: Isi Data
      rowsData.forEach((rawRow, rIdx) => {
        const excelRow = ws.getRow(5 + rIdx);
        const fullRow = [rIdx + 1, ...rawRow];
        const isEven = rIdx % 2 === 1;

        fullRow.forEach((val, cIdx) => {
          const cell = excelRow.getCell(cIdx + 1);
          const cleanVal = (val === undefined || val === null || val === "") ? "-" : val;
          cell.value = cleanVal;
          cell.font = { name: "Calibri", size: 10.5, color: { argb: "FF0F172A" } };
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: isEven ? "FFF8FAFC" : "FFFFFFFF" }
          };
          cell.alignment = {
            vertical: "middle",
            horizontal: (cIdx === 0 || typeof cleanVal === "number") ? "center" : "left",
            wrapText: true
          };
          cell.border = {
            top: { style: "thin", color: { argb: "FFE2E8F0" } },
            left: { style: "thin", color: { argb: "FFE2E8F0" } },
            bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
            right: { style: "thin", color: { argb: "FFE2E8F0" } }
          };

          const textLen = String(cleanVal).length;
          if (textLen > colMaxLen[cIdx]) colMaxLen[cIdx] = textLen;
        });
      });

      // Atur lebar kolom otomatis (Auto-Fit) agar rapi di Excel
      colMaxLen.forEach((maxLen, cIdx) => {
        const minW = cIdx === 0 ? 7 : 14;
        ws.getColumn(cIdx + 1).width = Math.min(Math.max(maxLen + 5, minW), 55);
      });
    }

    async function exportCollectionToXLSX({ colName, filename, sheetName, reportTitle, headers, mapRowFn, headerColorHex, extraSheetFn }) {
      if (!window.ExcelJS) {
        showToast("Library Excel sedang dimuat, silakan coba beberapa detik lagi.");
        return;
      }

      showToast("Menyiapkan file Excel (.xlsx)...");
      try {
        const snap = await getDocs(collection(db, colName));
        if (snap.empty) {
          showToast("Tidak ada data untuk diekspor!");
          return;
        }

        const unsortedRecords = [];
        snap.forEach(docSnap => {
          unsortedRecords.push(docSnap.data());
        });

        const sortedRecords = sortRecordsByClassAndName(unsortedRecords);
        const rowsData = sortedRecords.map(data => mapRowFn(data));

        const workbook = new ExcelJS.Workbook();
        workbook.creator = "Media Pembelajaran Informatika Kelas 9";
        workbook.created = new Date();

        buildStyledWorksheet(workbook, sheetName, reportTitle, headers, rowsData, headerColorHex);

        if (typeof extraSheetFn === "function") {
          extraSheetFn(workbook, sortedRecords);
        }

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
        showToast(`File ${filename} berhasil diunduh!`);
      } catch (err) {
        console.error("Gagal ekspor XLSX:", err);
        showToast("Gagal mengekspor Excel: " + err.message);
      }
    }

    document.getElementById("btn-export-absen").onclick = () => {
      exportCollectionToXLSX({
        colName: "absen_harian",
        filename: "Rekap_Absen_Informatika.xlsx",
        sheetName: "Absen Harian",
        reportTitle: "REKAPITULASI KEHADIRAN / ABSEN HARIAN SISWA — INFORMATIKA KELAS 9",
        headers: ["Nama Siswa", "Kelas", "Waktu Absen"],
        headerColorHex: "FF047857",
        mapRowFn: d => [d.studentName, d.studentClass, d.timeString]
      });
    };

    document.getElementById("btn-export-ulangan").onclick = () => {
      exportCollectionToXLSX({
        colName: "ulangan_harian",
        filename: "Nilai_Latihan_Soal_TKA.xlsx",
        sheetName: "Rekap Nilai TKA",
        reportTitle: "REKAPITULASI NILAI LATIHAN SOAL (TKA) — INFORMATIKA KELAS 9",
        headers: ["Nama Siswa", "Kelas", "Paket Latihan Soal", "Nilai PG", "Jumlah Essay Dijawab"],
        headerColorHex: "FFB45309",
        mapRowFn: d => [
          d.studentName,
          d.studentClass,
          d.babTitle,
          typeof d.score === "number" ? d.score : Number(d.score || 0),
          Array.isArray(d.essayAnswers) ? d.essayAnswers.length : 0
        ],
        extraSheetFn: (workbook, records) => {
          const essayRows = [];
          records.forEach(d => {
            if (Array.isArray(d.essayAnswers) && d.essayAnswers.length > 0) {
              d.essayAnswers.forEach(ea => {
                essayRows.push([d.studentName, d.studentClass, d.babTitle, ea.title || "-", ea.studentAnswer || "-"]);
              });
            }
          });
          if (essayRows.length > 0) {
            buildStyledWorksheet(
              workbook,
              "Rincian Jawaban Essay",
              "RINCIAN JAWABAN URAIAN / ESSAY TKA — INFORMATIKA KELAS 9",
              ["Nama Siswa", "Kelas", "Paket Soal", "Soal Essay", "Jawaban Siswa"],
              essayRows,
              "FF6D4BC3"
            );
          }
        }
      });
    };

    document.getElementById("btn-export-tugas").onclick = () => {
      exportCollectionToXLSX({
        colName: "tugas_praktik",
        filename: "Data_Tugas_Praktik.xlsx",
        sheetName: "Tugas Praktik",
        reportTitle: "REKAPITULASI PENGUMPULAN & NILAI TUGAS PRAKTIK — INFORMATIKA KELAS 9",
        headers: ["Nama Siswa", "Kelas", "Topik Tugas", "Tautan Link", "Nilai", "Feedback Guru"],
        headerColorHex: "FF0F766E",
        mapRowFn: d => [
          d.studentName,
          d.studentClass,
          d.topic,
          d.link,
          d.grade !== "" && d.grade !== undefined && !isNaN(Number(d.grade)) ? Number(d.grade) : "-",
          d.teacherFeedback || "-"
        ]
      });
    };

    document.getElementById("btn-export-jawaban").onclick = () => {
      exportCollectionToXLSX({
        colName: "jawaban_siswa",
        filename: "Refleksi_Siswa.xlsx",
        sheetName: "Refleksi Siswa",
        reportTitle: "REKAPITULASI CATATAN REFLEKSI PEMBELAJARAN SISWA — INFORMATIKA KELAS 9",
        headers: ["Nama Siswa", "Kelas", "Bab", "Catatan Refleksi"],
        headerColorHex: "FF0369A1",
        mapRowFn: d => [d.studentName, d.studentClass, d.babTitle, d.notes]
      });
    };

    // INISIALISASI HALAMAN
    checkStudentIdentity();
    initM1TkaQuiz();
    refreshTKACooldownUI();
    initFlowchartTracing();
    renderMatchingGame();
    if (window.lucide) lucide.createIcons();
  
})();

/* ===== (2) AKUN SISWA, PROGRES & KONFIRMASI GURU ===== */
(async function () {
  try { await __appReady; } catch (e) { console.warn("Aplikasi utama gagal dimuat:", e); }
const {getApp} = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js");
const {getFirestore,doc,getDoc,setDoc,updateDoc,onSnapshot,collection} = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
const db=getFirestore(getApp()),$=id=>document.getElementById(id),KEY="akun_session",COL="akun_siswa";
let me=null,unsub=null,mode="login",guruPending=false,foto="",kfOn=false,absenDone=false;
/* Absen harian otomatis: tercatat sekali per akun per hari (ID dokumen deterministik, aman dari duplikat lintas perangkat) */
/* Salinan publik minimal (nama + foto, TANPA hash sandi) agar foto tampil di forum tanpa membuka data akun */
async function syncProfilPublik(){
  if(!me||!me.foto)return;
  const k="pp_"+me.id+"_"+me.foto.length;
  if(localStorage.getItem(k))return;
  try{await setDoc(doc(db,"profil_publik",me.id),{nama:me.nama,foto:me.foto,updatedAt:Date.now()});localStorage.setItem(k,"1")}catch(e){console.warn("Sinkron profil publik gagal:",e)}
}
async function autoAbsen(){
  if(!me)return;
  const ymd=new Date().toLocaleDateString("sv-SE"),id=ymd+"_"+me.id,ref=doc(db,"absen_harian",id);
  try{
    if((await getDoc(ref)).exists())return;
    await setDoc(ref,{studentName:me.nama,studentClass:me.kelas,username:me.id,timeString:new Date().toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short"}),timestamp:new Date()});
    toast("Absen hari ini tercatat ✅");
  }catch(err){console.warn("Absen otomatis gagal:",err)}
}
const esc=t=>String(t??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const sha=async t=>{try{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("inf9|"+t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}catch(e){return btoa(unescape(encodeURIComponent("inf9|"+t)))}};
const M=["m1","m2","m3"],prog=a=>Math.round(M.reduce((t,m)=>t+(((a.skor||{})[m]||0)>=70&&(a.konfirmasi||{})[m]?a.skor[m]:0),0)/3);
function toast(t){const e=document.createElement("div");e.className="ag-toast";e.textContent=t;document.body.appendChild(e);setTimeout(()=>e.remove(),3000)}
const msg=t=>$("ag-msg").textContent=t;
const state=a=>M.map((m,i)=>{const sc=(a.skor||{})[m],k=(a.konfirmasi||{})[m];return{i:i+1,sc,k,ok:sc>=70&&k,txt:sc==null?"Belum dikerjakan":sc<70?"Nilai "+sc+" (min. 70)":k?"Nilai "+sc+" ✅ Dikonfirmasi":"Nilai "+sc+" ⏳ Menunggu guru"}});
function render(){if(!me)return;const p=prog(me),st=state(me);
 window.__setAvatar&&window.__setAvatar(me.id,me.foto||"");syncProfilPublik();
 $("bar-name").textContent=me.nama.split(" ")[0];$("bar-av").innerHTML=me.foto?`<img src="${esc(me.foto)}" alt="">`:esc((me.nama[0]||"?").toUpperCase());
 localStorage.setItem("student_name",me.nama);localStorage.setItem("student_class",me.kelas);
 $("student-identity-display").textContent=me.nama+" ("+me.kelas+")";$("btn-edit-student").textContent="Akun Saya";
 $("pb-hello").textContent="Halo, "+me.nama.split(" ")[0]+"! 👋";$("pb-ring").textContent=p+"%";$("pb-ring").style.background="conic-gradient(#7ee7da "+p+"%,rgba(255,255,255,.22) 0)";
 $("pb-nodes").innerHTML=st.map(x=>`<button type="button" class="pb-node ${x.ok?"done":""}" data-go="module${x.i}"><b>Bab ${x.i}</b><small>${x.txt}</small></button>`).join("")+`<button type="button" class="pb-node ${p>=70?"done":""}" id="pb-prof"><b>${p>=70?"🔓":"🔒"} Profil</b><small>${p>=70?"Terbuka! Edit profilmu":"Terbuka di progres 70%"}</small></button>`;
 $("ak-av").innerHTML=me.foto?`<img src="${esc(me.foto)}" alt="">`:esc(me.nama[0]||"?").toUpperCase();
 $("ak-nama").textContent=me.nama;$("ak-sub").textContent="@"+me.id+" • Kelas "+me.kelas;$("ak-bar").style.width=p+"%";$("ak-pct").textContent="Progres belajar: "+p+"%";
 $("ak-tbl").innerHTML="<tr><th>Bab</th><th>Status</th></tr>"+st.map(x=>`<tr><td>Bab ${x.i}</td><td>${x.txt}</td></tr>`).join("");
 $("ak-edit").disabled=p<70;$("ak-lock").className="ak-lock"+(p>=70?" ok":"");$("ak-lock").textContent=p>=70?"🔓 Profil terbuka. Kamu boleh mengedit data dan mengunggah foto.":"🔒 Edit profil & foto terbuka setelah progres 70%: nilai Bab 1, 2, 3 masing-masing ≥ 70 dan sudah dikonfirmasi guru."}
function start(u){unsub&&unsub();unsub=onSnapshot(doc(db,COL,u),s=>{if(!s.exists()){out();return}me={id:u,...s.data()};render();gate();if(!absenDone){absenDone=true;autoAbsen()}},e=>console.warn(e))}
function out(){unsub&&unsub();unsub=null;me=null;absenDone=false;localStorage.removeItem(KEY);gate()}
function gate(){const t=$("teacher-mode")&&$("teacher-mode").classList.contains("active"),pend=guruPending&&!$("access-overlay").classList.contains("hidden");if(guruPending&&!pend)guruPending=false;$("auth-gate").hidden=!!me||t||pend||!!window.__isTeacher;$("student-modal").classList.add("hidden")}
setInterval(gate,400);
document.querySelectorAll(".ag-tabs button").forEach(b=>b.onclick=()=>{mode=b.dataset.t;document.querySelectorAll(".ag-tabs button").forEach(x=>x.classList.toggle("on",x===b));$("ag-reg1").hidden=$("ag-pass2").hidden=mode!=="reg";$("ag-submit").textContent=mode==="reg"?"Buat Akun":"Masuk";msg("")});
$("ag-form").onsubmit=async e=>{e.preventDefault();const u=$("ag-user").value.trim().toLowerCase(),p=$("ag-pass").value;
 if(!/^[a-z0-9_.]{3,20}$/.test(u))return msg("Username 3–20 karakter: huruf kecil, angka, titik, garis bawah.");if(p.length<6)return msg("Kata sandi minimal 6 karakter.");
 try{const ref=doc(db,COL,u),snap=await getDoc(ref),h=await sha(u+"|"+p);
  if(mode==="reg"){const n=$("ag-nama").value.trim(),k=$("ag-kelas").value.trim();if(!n||!k)return msg("Nama dan kelas wajib diisi.");if(p!==$("ag-pass2").value)return msg("Kata sandi tidak sama.");if(snap.exists())return msg("Username sudah dipakai.");
   await setDoc(ref,{nama:n,kelas:k,passHash:h,createdAt:Date.now(),skor:{},konfirmasi:{},foto:""});toast("Akun berhasil dibuat!")}
  else if(!snap.exists()||snap.data().passHash!==h)return msg("Username atau kata sandi salah.");
  msg("");localStorage.setItem(KEY,u);start(u)}catch(err){msg("Gagal terhubung: "+err.message)}};
$("ag-guru").onclick=()=>{guruPending=true;$("teacher-mode-button").click();gate()};
const open=()=>{if(me){$("ak-n").value=me.nama;$("ak-k").value=me.kelas;foto="";$("akun-modal").hidden=false}};
$("btn-akun").onclick=$("btn-edit-student").onclick=open;$("ak-close").onclick=()=>$("akun-modal").hidden=true;$("ak-out").onclick=()=>{$("akun-modal").hidden=true;out()};
document.addEventListener("click",e=>{const g=e.target.closest("[data-go]");if(g){const b=document.querySelector('.module-button[data-module="'+g.dataset.go+'"]');b&&b.click();return}if(e.target.closest("#pb-prof"))open()});
$("ak-foto").onchange=e=>{const f=e.target.files[0];if(!f)return;const im=new Image();im.onload=()=>{const c=document.createElement("canvas");c.width=c.height=160;const m=Math.min(im.width,im.height);c.getContext("2d").drawImage(im,(im.width-m)/2,(im.height-m)/2,m,m,0,0,160,160);foto=c.toDataURL("image/jpeg",.8);$("ak-av").innerHTML=`<img src="${foto}" alt="">`};im.src=URL.createObjectURL(f)};
$("ak-save").onclick=async()=>{if(!me||prog(me)<70)return;const u={nama:$("ak-n").value.trim()||me.nama,kelas:$("ak-k").value.trim()||me.kelas};if(foto)u.foto=foto;try{await updateDoc(doc(db,COL,me.id),u);if(u.foto){await setDoc(doc(db,"profil_publik",me.id),{nama:u.nama,foto:u.foto,updatedAt:Date.now()});window.__setAvatar&&window.__setAvatar(me.id,u.foto)}toast("Profil disimpan");$("akun-modal").hidden=true}catch(err){toast("Gagal: "+err.message)}};
window.addEventListener("bab-score",async e=>{if(!me)return;const m="m"+e.detail.bab,sc=Math.round(e.detail.score);if(sc<=((me.skor||{})[m]||0))return;try{await updateDoc(doc(db,COL,me.id),{["skor."+m]:sc});toast("Nilai Bab "+e.detail.bab+" tersimpan: "+sc)}catch(err){console.warn(err)}});
// panel guru
function kfRender(snap){const rows=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.kelas+a.nama).localeCompare(b.kelas+b.nama));
 $("kf-list").innerHTML=rows.length?`<table class="ak-tbl"><tr><th>Siswa</th>${[1,2,3].map(i=>"<th>Bab "+i+"</th>").join("")}<th>Progres</th><th></th></tr>`+rows.map(a=>`<tr><td><b>${esc(a.nama)}</b><br><small>${esc(a.kelas)} • @${esc(a.id)}</small></td>`+M.map(m=>{const sc=(a.skor||{})[m],k=!!(a.konfirmasi||{})[m];return`<td>${sc==null?"–":sc}<br><button type="button" data-kf="${m}|${a.id}|${k?1:0}" ${!k&&!(sc>=70)?'disabled title="Nilai belum mencapai 70"':''} class="rounded-lg px-2 py-1 text-xs font-bold ${k?"bg-emerald-600 text-white":"bg-violet-100 text-violet-800"}">${k?"✔ Terkonfirmasi":"Konfirmasi"}</button></td>`}).join("")+`<td><b>${prog(a)}%</b></td><td><button type="button" data-rs="${a.id}" class="text-xs text-rose-600 font-bold">Reset sandi</button></td></tr>`).join("")+"</table>":"<div class=\"t-empty\">Belum ada akun siswa.</div>";const pend=rows.reduce((n,a)=>n+M.filter(m=>((a.skor||{})[m]||0)>=70&&!(a.konfirmasi||{})[m]).length,0);window.dispatchEvent(new CustomEvent("kf-stats",{detail:{akun:rows.length,pending:pend}}))}
const startKf=()=>{if(kfOn)return;kfOn=true;onSnapshot(collection(db,COL),kfRender,e=>{$("kf-list").textContent="Gagal memuat: "+e.message})};
document.querySelector('[data-teacher-tab="konfirmasi-siswa"]').addEventListener("click",startKf);
window.addEventListener("guru-aktif",startKf);
$("kf-list").addEventListener("click",async e=>{const k=e.target.closest("[data-kf]"),r=e.target.closest("[data-rs]");try{if(k){const[m,id,v]=k.dataset.kf.split("|");await updateDoc(doc(db,COL,id),{["konfirmasi."+m]:v!=="1"})}
 else if(r&&confirm("Reset kata sandi akun ini menjadi sama dengan username?"))await updateDoc(doc(db,COL,r.dataset.rs),{passHash:await sha(r.dataset.rs+"|"+r.dataset.rs)})}catch(err){alert("Gagal: "+err.message)}});
const sv=localStorage.getItem(KEY);if(sv)start(sv);gate();

})();

/* ===== (3) BAB 3: DIGILAB IX ===== */
/* ==========================================================================
   DIGILAB IX: DETEKTIF SISTEM KOMPUTER — LOGIKA INTERAKTIF (VANILLA JS)
   ========================================================================== */
(function () {
  "use strict";

  // 1. DATA MATERI KOMPONEN KOMPUTER & ANALOGI DAPUR (RPM 1)
  const COMPONENTS_DATA = {
    input: {
      title: "Perangkat Input (Masukan)",
      analogy: "Analogi Dapur: Bahan Mentah (Sayur, Buah, Bumbu)",
      desc: "Perangkat keras yang bertugas memasukkan data, ketikan, gambar, suara, atau perintah dari pengguna ke dalam komputer agar dapat diproses lebih lanjut.",
      examples: "Keyboard, Mouse, Mikrofon, Scanner, Webcam."
    },
    ram: {
      title: "RAM (Random Access Memory)",
      analogy: "Analogi Dapur: Meja Dapur Tempat Meracik",
      desc: "Memori penyimpanan sementara saat aplikasi sedang berjalan. Semakin luas meja dapur (RAM), semakin banyak aplikasi yang bisa dibuka bersamaan tanpa membuat komputer macet (hang). Data di RAM hilang saat listrik mati.",
      examples: "Keping RAM DDR4 / DDR5 di dalam motherboard komputer."
    },
    cpu: {
      title: "CPU (ALU & CU — Central Processing Unit)",
      analogy: "Analogi Dapur: Koki Utama (Tukang Hitung & Pengatur)",
      desc: "Otak utama komputer yang mengolah data. Di dalamnya terdapat ALU (Arithmetic Logic Unit) untuk menghitung matematika/logika, dan CU (Control Unit) untuk mengatur lalu lintas data antarperangkat.",
      examples: "Prosesor Intel Core i3/i5/i7 atau AMD Ryzen."
    },
    storage: {
      title: "Storage (Penyimpanan Permanen)",
      analogy: "Analogi Dapur: Lemari Es / Rak Penyimpanan Bahan",
      desc: "Media penyimpanan permanen untuk sistem operasi, aplikasi, dokumen tugas, foto, dan video. Data tetap tersimpan aman meskipun komputer dimatikan (Shut Down).",
      examples: "SSD (Solid State Drive), Harddisk (HDD), Flashdisk."
    },
    output: {
      title: "Perangkat Output (Keluaran)",
      analogy: "Analogi Dapur: Hidangan Masakan Siap Saji",
      desc: "Perangkat keras yang menampilkan atau menyampaikan hasil pengolahan data dari komputer kepada pengguna dalam bentuk tampilan visual, cetakan, maupun suara.",
      examples: "Monitor, Printer, Speaker, Proyektor / Papan Interaktif Digital."
    }
  };

  // 2. DATA APLIKASI VIRTUAL UNTUK SIMULATOR RAM & CPU
  const VIRTUAL_APPS = [
    { id: "word", name: "Pengolah Kata (Word)", ram: 15, cpu: 12 },
    { id: "music", name: "Pemutar Musik", ram: 12, cpu: 10 },
    { id: "browser", name: "Browser (15 Tab Aktif)", ram: 35, cpu: 28 },
    { id: "video", name: "Pemutar Video HD", ram: 20, cpu: 22 },
    { id: "game", name: "Game 3D Berat", ram: 30, cpu: 32 }
  ];

  // 3. DATA PENCOCOKAN ANALOGI DAPUR (TAB 1 AKTIVITAS)
  const MATCH_PAIRS = [
    { id: "m1", comp: "⌨️ Keyboard & Mouse (Input)", analogy: "🥕 Bahan mentah yang siap diolah" },
    { id: "m2", comp: "📋 RAM (Memori Sementara)", analogy: "🪑 Meja dapur tempat meracik masakan" },
    { id: "m3", comp: "🧮 ALU (Bagian dari CPU)", analogy: "⚖️ Koki bagian menakar & menghitung bumbu" },
    { id: "m4", comp: "🧊 SSD / Harddisk (Storage)", analogy: "🗄️ Lemari es penyimpan stok jangka panjang" },
    { id: "m5", comp: "🖥️ Monitor & Printer (Output)", analogy: "🍽️ Hidangan matang yang disajikan ke meja" }
  ];

  // 4. DATA STUDI KASUS TROUBLESHOOTING (LKPD 1: KASUS RINA, ALDI, LAB)
  const TROUBLESHOOT_CASES = [
    {
      id: "case1",
      tabTitle: "Kasus 1: Rina (Hang)",
      title: "Kasus Rina: Layar Macet (Hang) Saat Multitasking",
      symptom: "Rina membuka 15 tab browser, pemutar musik, dan pengolah kata secara bersamaan. Tiba-tiba kursor macet (hang) dan layar tidak merespons klik.",
      monitorTitle: "SISTEM TIDAK MERESPONS (HANG)",
      monitorSub: "Penggunaan RAM: 98% • Aplikasi membeku",
      monitorType: "error",
      fixedTitle: "KOMPUTER KEMBALI LANCAR!",
      fixedSub: "RAM turun ke 32% • Kursor bergerak normal",
      options: [
        {
          text: "A. Tekan Ctrl + Shift + Esc untuk membuka Task Manager, pilih aplikasi yang macet, lalu klik 'End Task'.",
          correct: true,
          feedback: "Tepat sekali! Menutup aplikasi berlebih melalui Task Manager mengosongkan kapasitas RAM sehingga CPU dapat bekerja normal kembali dengan aman."
        },
        {
          text: "B. Langsung mencabut kabel listrik komputer dari stopkontak agar cepat mati.",
          correct: false,
          feedback: "Kurang tepat! Memutus arus listrik secara paksa berisiko merusak komponen penyimpanan (SSD/HDD) dan menghilangkan dokumen yang belum disimpan."
        },
        {
          text: "C. Mengklik mouse berulang-ulang dengan cepat di seluruh bagian layar.",
          correct: false,
          feedback: "Belum tepat. Mengklik berulang kali justru menambah antrean perintah pada CPU yang sedang kewalahan."
        }
      ]
    },
    {
      id: "case2",
      tabTitle: "Kasus 2: Aldi (Virus)",
      title: "Kasus Aldi: Folder Berubah Jadi Shortcut Setelah Colok Flashdisk",
      symptom: "Setelah mencolokkan flashdisk bekas dari luar sekolah, semua folder di komputer berubah menjadi ikon shortcut dan tidak bisa dibuka.",
      monitorTitle: "PERINGATAN MALWARE / VIRUS SHORTCUT",
      monitorSub: "Terdeteksi file mencurigakan pada Drive D: (USB)",
      monitorType: "error",
      fixedTitle: "ANCAMAN VIRUS BERHASIL DIKARANTINA!",
      fixedSub: "Pemindaian Antivirus selesai • Sistem aman",
      options: [
        {
          text: "A. Jangan klik file shortcut mencurigakan; jalankan pemindaian penuh (Full Scan) menggunakan Windows Security / Antivirus.",
          correct: true,
          feedback: "Benar! File shortcut buatan malware akan menjalankan skrip virus jika diklik. Pemindaian antivirus akan menghapus virus dan memulihkan keamanan sistem."
        },
        {
          text: "B. Mengklik ganda semua ikon shortcut tersebut berkali-kali agar terbuka.",
          correct: false,
          feedback: "Berbahaya! Mengklik file shortcut yang terinfeksi justru akan menyebarkan malware ke seluruh sistem komputer."
        },
        {
          text: "C. Mengganti wallpaper layar agar tampilan komputer terlihat normal kembali.",
          correct: false,
          feedback: "Tidak menyelesaikan masalah. Mengganti tampilan layar tidak menghapus program jahat (malware) yang bersembunyi di penyimpanan."
        }
      ]
    },
    {
      id: "case3",
      tabTitle: "Kasus 3: Lab (No Signal)",
      title: "Kasus Lab: CPU Menyala Tetapi Layar Monitor Gelap 'No Signal'",
      symptom: "Saat tombol power PC ditekan, lampu indikator CPU dan kipas menyala, tetapi layar monitor tetap hitam dengan tulisan 'No Signal'.",
      monitorTitle: "NO SIGNAL (TIDAK ADA SINYAL INPUT)",
      monitorSub: "Monitor aktif, tetapi tidak menerima tampilan dari CPU",
      monitorType: "bsod",
      fixedTitle: "TAMPILAN MONITOR KEMBALI MUNCUL!",
      fixedSub: "Kabel HDMI/VGA terpasang kencang • Desktop tampil",
      options: [
        {
          text: "A. Periksa dan kencangkan kabel penghubung tampilan (HDMI / VGA) antara CPU dan Monitor, serta pastikan sumber input monitor sesuai.",
          correct: true,
          feedback: "Tepat sekali! Pesan 'No Signal' menandakan jalur pengiriman data dari kartu grafis CPU ke perangkat output (Monitor) terputus atau kabelnya longgar."
        },
        {
          text: "B. Mengganti mouse dan keyboard dengan yang baru.",
          correct: false,
          feedback: "Kurang tepat. Mouse dan keyboard adalah perangkat input, sedangkan masalah tidak munculnya gambar berasal dari koneksi output menuju monitor."
        },
        {
          text: "C. Memukul bagian atas monitor secara perlahan agar layarnya menyala.",
          correct: false,
          feedback: "Jangan dilakukan! Tindakan fisik dapat merusak panel layar monitor."
        }
      ]
    }
  ];

  // 5. DATA DIGITAL MINDFULNESS (4 BIDANG DAMPAK LKPD 1 BAGIAN B)
  const MINDFUL_SCENARIOS = [
    {
      id: "mf1",
      domain: "📚 Bidang Pendidikan",
      problem: "Notifikasi pesan dan media sosial muncul terus-menerus saat kamu sedang mengerjakan tugas sekolah di rumah.",
      options: [
        { text: "Mengaktifkan mode 'Do Not Disturb' (Jangan Ganggu) selama 45 menit waktu belajar.", correct: true },
        { text: "Membuka setiap notifikasi seketika sambil menunda tugas hingga larut malam.", correct: false }
      ]
    },
    {
      id: "mf2",
      domain: "👀 Bidang Kesehatan",
      problem: "Mata terasa perih dan leher pegal karena menatap layar komputer/smartphone terlalu lama tanpa jeda.",
      options: [
        { text: "Menerapkan aturan 20-20-20 (setiap 20 menit, lihat objek sejauh 20 kaki selama 20 detik) dan peregangan.", correct: true },
        { text: "Menaikkan kecerahan layar hingga 100% dan terus bermain tanpa istirahat.", correct: false }
      ]
    },
    {
      id: "mf3",
      domain: "🌍 Bidang Lingkungan",
      problem: "Komputer dan monitor di lab atau rumah sering dibiarkan menyala terus meskipun sudah selesai digunakan.",
      options: [
        { text: "Melakukan prosedur Shut Down dan mematikan layar monitor untuk menghemat energi listrik.", correct: true },
        { text: "Membiarkan komputer menyala semalaman agar besok tidak perlu menekan tombol power.", correct: false }
      ]
    },
    {
      id: "mf4",
      domain: "💰 Bidang Ekonomi",
      problem: "Tergoda promo item game online berbayar setiap kali melihat iklan di layar gawai.",
      options: [
        { text: "Menahan diri sejenak, membedakan kebutuhan vs keinginan, dan memprioritaskan tabungan.", correct: true },
        { text: "Langsung membeli semua item promo tanpa berpikir panjang.", correct: false }
      ]
    }
  ];

  // 6. DATA EVALUASI AKHIR (10 SOAL MENGUKUR TP 1.1, TP 1.2, TP 1.3)
  const QUIZ_QUESTIONS = [
    {
      tp: "TP 1.1",
      tpLabel: "TP 1.1 • Siklus Pemrosesan Data",
      question: "1. Urutan siklus pemrosesan data yang benar pada sistem komputer adalah...",
      options: [
        "Output ➔ Proses ➔ Input",
        "Input ➔ Proses ➔ Output",
        "Proses ➔ Input ➔ Storage",
        "Storage ➔ Output ➔ Input"
      ],
      correctIndex: 1,
      explanation: "Komputer bekerja melalui siklus Input (data masuk), Proses (data diolah oleh CPU dan RAM), dan Output (hasil ditampilkan kepada pengguna)."
    },
    {
      tp: "TP 1.1",
      tpLabel: "TP 1.1 • Fungsi Komponen Internal",
      question: "2. Dalam analogi 'Dapur Masak', komponen komputer yang berfungsi seperti 'Meja Dapur' tempat menyimpan data aplikasi secara sementara saat sedang berjalan adalah...",
      options: [
        "RAM (Random Access Memory)",
        "Printer",
        "Keyboard",
        "Power Supply"
      ],
      correctIndex: 0,
      explanation: "RAM menyimpan data aplikasi yang sedang aktif secara sementara. Jika RAM penuh, kerja komputer akan melambat."
    },
    {
      tp: "TP 1.1",
      tpLabel: "TP 1.1 • Bagian CPU (ALU & CU)",
      question: "3. Di dalam otak komputer (CPU), bagian yang bertugas melakukan perhitungan matematika dan operasi logika disebut...",
      options: [
        "Control Unit (CU)",
        "Arithmetic Logic Unit (ALU)",
        "Solid State Drive (SSD)",
        "Monitor LCD"
      ],
      correctIndex: 1,
      explanation: "ALU (Arithmetic Logic Unit) menangani seluruh operasi aritmatika dan logika, sedangkan CU (Control Unit) mengatur lalu lintas perintah."
    },
    {
      tp: "TP 1.1",
      tpLabel: "TP 1.1 • Penyimpanan Permanen",
      question: "4. Andi mengetik surat undangan lalu menyimpannya agar tetap aman meskipun komputer dimatikan (Shut Down). Perangkat tempat menyimpan file tersebut secara permanen adalah...",
      options: [
        "RAM",
        "Scanner",
        "Storage (SSD / Harddisk)",
        "Speaker"
      ],
      correctIndex: 2,
      explanation: "Storage (SSD atau Harddisk) menyimpan data secara permanen, berbeda dengan RAM yang datanya hilang saat daya listrik diputus."
    },
    {
      tp: "TP 1.2",
      tpLabel: "TP 1.2 • Diagnosis Masalah Komputer",
      question: "5. Ketika terlalu banyak tab browser dan aplikasi dibuka bersamaan hingga layar macet (hang), langkah penanganan pertama yang paling aman adalah...",
      options: [
        "Mencabut langsung kabel listrik CPU dari stopkontak",
        "Membuka Task Manager (Ctrl+Shift+Esc) dan menutup aplikasi yang tidak merespons",
        "Menekan tombol power secara paksa berulang-ulang",
        "Menghapus seluruh file di dalam harddisk"
      ],
      correctIndex: 1,
      explanation: "Task Manager memungkinkan kita menutup aplikasi penyebab hang secara aman sehingga ruang RAM kembali lega."
    },
    {
      tp: "TP 1.2",
      tpLabel: "TP 1.2 • Keamanan dari Malware",
      question: "6. Setelah mencolokkan flashdisk dari luar, semua folder berubah menjadi ikon shortcut. Penyebab utama gejala tersebut adalah...",
      options: [
        "Kabel monitor dalam keadaan longgar",
        "Baterai jam komputer habis",
        "Infeksi program jahat (malware / virus shortcut)",
        "Kecerahan layar monitor terlalu rendah"
      ],
      correctIndex: 2,
      explanation: "Perubahan folder menjadi file shortcut secara tiba-tiba merupakan ciri khas infeksi malware yang menyembunyikan folder asli."
    },
    {
      tp: "TP 1.2",
      tpLabel: "TP 1.2 • Masalah Perangkat Output",
      question: "7. Lampu indikator CPU menyala normal, tetapi layar monitor tetap gelap dan menampilkan pesan 'No Signal'. Pemeriksaan pertama yang harus dilakukan adalah...",
      options: [
        "Memeriksa sambungan kabel HDMI/VGA antara CPU dan Monitor",
        "Menginstal ulang aplikasi pengolah kata",
        "Mengganti kabel mouse dan keyboard",
        "Membersihkan cache browser"
      ],
      correctIndex: 0,
      explanation: "'No Signal' berarti monitor tidak menerima sinyal gambar dari CPU, biasanya karena kabel video (HDMI/VGA) terlepas atau longgar."
    },
    {
      tp: "TP 1.2",
      tpLabel: "TP 1.2 • Pemahaman BSOD",
      question: "8. Layar komputer tiba-tiba berubah menjadi biru penuh berisi pesan kesalahan sistem yang memaksa komputer berhenti bekerja disebut...",
      options: [
        "Screen Saver",
        "Blue Screen of Death (BSOD)",
        "Task Manager",
        "File Explorer"
      ],
      correctIndex: 1,
      explanation: "BSOD (Blue Screen of Death) adalah layar peringatan kritis sistem operasi ketika terjadi kesalahan berat pada perangkat keras atau driver."
    },
    {
      tp: "TP 1.3",
      tpLabel: "TP 1.3 • Digital Mindfulness",
      question: "9. Penerapan sikap Digital Mindfulness pada bidang kesehatan saat menggunakan komputer dalam waktu lama adalah...",
      options: [
        "Menatap layar terus-menerus tanpa berkedip agar tugas cepat selesai",
        "Mengistirahatkan mata secara berkala (aturan 20-20-20) dan menjaga posisi duduk tegak",
        "Menggunakan komputer sambil berbaring di tempat gelap",
        "Mengabaikan rasa pegal di leher dan punggung"
      ],
      correctIndex: 1,
      explanation: "Digital Mindfulness mengajak kita sadar akan batas kesehatan fisik dengan mengatur waktu layar dan beristirahat berkala."
    },
    {
      tp: "TP 1.3",
      tpLabel: "TP 1.3 • Dampak Lingkungan & Etika Lab",
      question: "10. Setelah selesai praktik di Lab Komputer SMP Negeri 1 Baubau, tindakan yang mencerminkan kepedulian lingkungan dan ketertiban lab adalah...",
      options: [
        "Membiarkan komputer menyala agar siswa kelas berikutnya tidak perlu menyalakan",
        "Langsung mematikan saklar listrik utama tanpa menutup aplikasi",
        "Menutup semua aplikasi dan melakukan prosedur Shut Down melalui sistem operasi",
        "Meninggalkan sampah kertas di dekat keyboard"
      ],
      correctIndex: 2,
      explanation: "Melakukan Shut Down sesuai prosedur menjaga keawetan perangkat keras komputer sekaligus menghemat energi listrik."
    }
  ];

  // ==================== STATE APLIKASI ====================
  const state = {
    currentStep: 0,
    visitedSteps: new Set([0]),
    studentName: "Siswa Kelas IX",
    pcNumber: "PC-Lab",
    runningApps: new Set(["word"]),
    selectedSourceId: null,
    matchedIds: new Set(),
    activeCaseIndex: 0,
    solvedCases: new Set(),
    solvedMindful: new Set(),
    quizIndex: 0,
    quizAnswers: Array(QUIZ_QUESTIONS.length).fill(null) // null atau index opsi terpilih
  };

  // ==================== INISIALISASI DOM ====================
  document.addEventListener("DOMContentLoaded", () => {
    initNavigation();
    initIdentityForm();
    initGuideModal();
    initComponentDiagram();
    initRamSimulator();
    initMatchActivity();
    initTroubleshootClinic();
    initMindfulnessActivity();
    initQuizEngine();
    initResultActions();
    updateGlobalProgress();
  });

  // ==================== NAVIGASI HALAMAN ====================
  function goToStep(stepIndex) {
    if (stepIndex < 0 || stepIndex > 5) return;
    state.currentStep = stepIndex;
    state.visitedSteps.add(stepIndex);

    document.querySelectorAll(".view-section").forEach((sec, idx) => {
      sec.classList.toggle("active", idx === stepIndex);
    });

    document.querySelectorAll(".step-btn").forEach((btn, idx) => {
      btn.classList.toggle("active", idx === stepIndex);
      btn.classList.toggle("visited", state.visitedSteps.has(idx));
    });

    if (stepIndex === 5) {
      renderFinalResult();
    }

    updateGlobalProgress();
    document.querySelector(".digilab").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function updateGlobalProgress() {
    const pct = Math.round((state.visitedSteps.size / 6) * 100);
    document.getElementById("globalProgressText").textContent = pct + "%";
    document.getElementById("globalProgressBar").style.width = pct + "%";
  }

  function initNavigation() {
    document.querySelectorAll(".step-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const step = Number(btn.dataset.step);
        goToStep(step);
      });
    });

    document.querySelectorAll("[data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = Number(btn.dataset.goto);
        goToStep(target);
      });
    });
  }

  // ==================== IDENTITAS & MODAL PETUNJUK ====================
  function initIdentityForm() {
    const form = document.getElementById("studentForm");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const nameVal = document.getElementById("inputStudentName").value.trim();
      const pcVal = document.getElementById("inputPcNumber").value.trim();

      state.studentName = nameVal || "Siswa Kelas IX";
      state.pcNumber = pcVal || "PC-Lab";

      document.getElementById("displayStudentName").textContent = state.studentName;
      document.getElementById("displayPcNumber").textContent = state.pcNumber;
      goToStep(1);
    });
  }

  function initGuideModal() {
    const modal = document.getElementById("guideModal");
    const openBtns = [document.getElementById("btnOpenGuide"), document.getElementById("btnHeroGuide")];
    const closeBtns = [document.getElementById("btnCloseGuide"), document.getElementById("btnConfirmGuide")];

    openBtns.forEach((b) => b && b.addEventListener("click", () => modal.classList.remove("hidden")));
    closeBtns.forEach((b) => b && b.addEventListener("click", () => modal.classList.add("hidden")));
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.add("hidden");
    });
  }

  // ==================== MATERI: DIAGRAM INTERAKTIF DAPUR DATA ====================
  function initComponentDiagram() {
    const nodes = document.querySelectorAll(".ipo-node");
    nodes.forEach((node) => {
      node.addEventListener("click", () => {
        nodes.forEach((n) => n.classList.remove("active"));
        node.classList.add("active");

        const key = node.dataset.comp;
        const data = COMPONENTS_DATA[key];
        if (!data) return;

        document.getElementById("compAnalogy").textContent = data.analogy;
        document.getElementById("compTitle").textContent = data.title;
        document.getElementById("compDesc").textContent = data.desc;
        document.getElementById("compExamples").textContent = data.examples;
      });
    });
  }

  // ==================== MATERI: SIMULATOR BEBAN RAM & CPU ====================
  function initRamSimulator() {
    const listContainer = document.getElementById("simAppsList");

    VIRTUAL_APPS.forEach((app) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sim-app-btn";
      btn.dataset.appid = app.id;
      btn.innerHTML = `<span>${app.name}</span><span class="app-state">+ Buka</span>`;
      btn.addEventListener("click", () => {
        if (state.runningApps.has(app.id)) {
          state.runningApps.delete(app.id);
        } else {
          state.runningApps.add(app.id);
        }
        renderSimulatorState();
      });
      listContainer.appendChild(btn);
    });

    document.getElementById("btnResetSim").addEventListener("click", () => {
      state.runningApps.clear();
      renderSimulatorState();
    });

    renderSimulatorState();
  }

  function renderSimulatorState() {
    let totalRam = 10; // Baseline OS
    let totalCpu = 6;

    VIRTUAL_APPS.forEach((app) => {
      const btn = document.querySelector(`.sim-app-btn[data-appid="${app.id}"]`);
      const isOpen = state.runningApps.has(app.id);
      if (isOpen) {
        totalRam += app.ram;
        totalCpu += app.cpu;
      }
      if (btn) {
        btn.classList.toggle("running", isOpen);
        btn.querySelector(".app-state").textContent = isOpen ? "✓ Aktif" : "+ Buka";
      }
    });

    totalRam = Math.min(100, totalRam);
    totalCpu = Math.min(100, totalCpu);

    const ramBar = document.getElementById("ramBarFill");
    const cpuBar = document.getElementById("cpuBarFill");
    const banner = document.getElementById("simStatusBanner");

    ramBar.style.width = totalRam + "%";
    cpuBar.style.width = totalCpu + "%";

    ramBar.className = "meter-bar-fill";
    cpuBar.className = "meter-bar-fill";
    banner.className = "sim-status-banner";

    if (totalRam >= 90) {
      ramBar.classList.add("status-danger");
      cpuBar.classList.add("status-danger");
      banner.classList.add("status-danger");
      document.getElementById("ramPercentText").textContent = totalRam + "% (PENUH / HANG!)";
      document.getElementById("cpuPercentText").textContent = totalCpu + "% (Kewalahan)";
      banner.innerHTML = "<strong>🚨 PERINGATAN HANG:</strong> Meja dapur (RAM) penuh sesak! Koki (CPU) macet merespons perintah. Tutup beberapa aplikasi yang tidak dipakai!";
    } else if (totalRam >= 60) {
      ramBar.classList.add("status-warn");
      cpuBar.classList.add("status-warn");
      banner.classList.add("status-warn");
      document.getElementById("ramPercentText").textContent = totalRam + "% (Cukup Padat)";
      document.getElementById("cpuPercentText").textContent = totalCpu + "% (Sibuk)";
      banner.innerHTML = "<strong>⚠️ MULAI MELAMBAT:</strong> Banyak aplikasi terbuka di meja RAM. Jika ditambah lagi, komputer bisa mengalami <em>hang</em>.";
    } else {
      ramBar.classList.add("status-ok");
      cpuBar.classList.add("status-ok");
      banner.classList.add("status-ok");
      document.getElementById("ramPercentText").textContent = totalRam + "% (Lega)";
      document.getElementById("cpuPercentText").textContent = totalCpu + "% (Lancar)";
      banner.innerHTML = "<strong>✅ STATUS NORMAL:</strong> Meja dapur (RAM) masih sangat luas. Koki (CPU) memproses perintah dengan cepat!";
    }
  }

  // ==================== AKTIVITAS: TAB SWITCHING ====================
  function initTabSwitching() {
    const tabBtns = document.querySelectorAll(".tab-btn");
    const tabPanels = document.querySelectorAll(".tab-panel");

    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.dataset.tab;
        tabBtns.forEach((b) => {
          b.classList.toggle("active", b === btn);
          b.setAttribute("aria-selected", b === btn ? "true" : "false");
        });
        tabPanels.forEach((p) => {
          p.classList.toggle("active", p.id === targetId);
        });
      });
    });
  }

  // ==================== AKTIVITAS TAB 1: COCOKKAN ANALOGI ====================
  function initMatchActivity() {
    initTabSwitching();
    renderMatchBoard();

    document.getElementById("btnResetMatch").addEventListener("click", () => {
      state.selectedSourceId = null;
      state.matchedIds.clear();
      setMatchFeedback("Papan diulang. Ketuk komponen di kiri lalu ketuk pasangannya di kanan.", "");
      renderMatchBoard();
    });
  }

  function setMatchFeedback(msg, type) {
    const fb = document.getElementById("matchFeedback");
    fb.textContent = msg;
    fb.className = "match-feedback" + (type ? " " + type : "");
  }

  function renderMatchBoard() {
    const srcWrap = document.getElementById("matchSources");
    const tgtWrap = document.getElementById("matchTargets");
    srcWrap.innerHTML = "";
    tgtWrap.innerHTML = "";

    // Urutan target tetap acak deterministik agar menantang namun konsisten
    const targetOrder = [MATCH_PAIRS[2], MATCH_PAIRS[0], MATCH_PAIRS[4], MATCH_PAIRS[1], MATCH_PAIRS[3]];

    MATCH_PAIRS.forEach((item) => {
      const isMatched = state.matchedIds.has(item.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "match-item" + (isMatched ? " matched" : "") + (state.selectedSourceId === item.id ? " selected" : "");
      btn.textContent = isMatched ? "✓ " + item.comp : item.comp;
      btn.disabled = isMatched;
      btn.draggable = !isMatched;

      btn.addEventListener("dragstart", () => {
        state.selectedSourceId = item.id;
      });

      btn.addEventListener("click", () => {
        state.selectedSourceId = item.id;
        setMatchFeedback(`Terpilih: "${item.comp}". Sekarang ketuk kotak Analogi Dapur yang sesuai di kanan!`, "");
        renderMatchBoard();
      });

      srcWrap.appendChild(btn);
    });

    targetOrder.forEach((item) => {
      const isMatched = state.matchedIds.has(item.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "match-item" + (isMatched ? " matched" : "");
      btn.textContent = isMatched ? "✓ " + item.analogy : item.analogy;
      btn.disabled = isMatched;

      btn.addEventListener("dragover", (e) => e.preventDefault());
      btn.addEventListener("drop", (e) => {
        e.preventDefault();
        handleMatchAttempt(item.id);
      });

      btn.addEventListener("click", () => {
        handleMatchAttempt(item.id);
      });

      tgtWrap.appendChild(btn);
    });

    document.getElementById("matchProgressBadge").textContent = `${state.matchedIds.size}/5`;
  }

  function handleMatchAttempt(targetId) {
    if (!state.selectedSourceId) {
      setMatchFeedback("Pilih terlebih dahulu satu kartu komponen komputer di sebelah kiri!", "err");
      return;
    }

    if (state.selectedSourceId === targetId) {
      state.matchedIds.add(targetId);
      state.selectedSourceId = null;
      if (state.matchedIds.size === MATCH_PAIRS.length) {
        setMatchFeedback("🎉 Luar biasa! Semua 5 komponen berhasil dicocokkan dengan analogi dapurnya!", "ok");
      } else {
        setMatchFeedback("✅ Cocok! Pasangan tepat. Lanjutkan ke komponen berikutnya.", "ok");
      }
    } else {
      setMatchFeedback("❌ Belum sesuai fungsi analoginya. Coba perhatikan kembali peran komponen tersebut!", "err");
    }
    renderMatchBoard();
  }

  // ==================== AKTIVITAS TAB 2: KLINIK TROUBLESHOOTING ====================
  function initTroubleshootClinic() {
    renderCaseSelector();
    renderActiveCase();
  }

  function renderCaseSelector() {
    const wrap = document.getElementById("caseSelector");
    wrap.innerHTML = "";
    TROUBLESHOOT_CASES.forEach((c, idx) => {
      const solved = state.solvedCases.has(c.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "case-pill" + (idx === state.activeCaseIndex ? " active" : "") + (solved ? " solved" : "");
      btn.textContent = (solved ? "✓ " : "") + c.tabTitle;
      btn.addEventListener("click", () => {
        state.activeCaseIndex = idx;
        renderCaseSelector();
        renderActiveCase();
      });
      wrap.appendChild(btn);
    });
    document.getElementById("caseProgressBadge").textContent = `${state.solvedCases.size}/3`;
  }

  function renderActiveCase() {
    const c = TROUBLESHOOT_CASES[state.activeCaseIndex];
    const isSolved = state.solvedCases.has(c.id);
    const ws = document.getElementById("caseWorkspace");

    ws.innerHTML = `
      <div class="case-grid">
        <div>
          <div class="virtual-monitor ${isSolved ? "fixed" : c.monitorType === "bsod" ? "bsod" : ""}" id="virtualMonitor">
            <div class="monitor-icon">${isSolved ? "✅" : "⚠️"}</div>
            <strong>${isSolved ? c.fixedTitle : c.monitorTitle}</strong>
            <small>${isSolved ? c.fixedSub : c.monitorSub}</small>
          </div>
          <div class="case-symptom">
            <strong>Gejala Kasus:</strong><br/>${c.symptom}
          </div>
        </div>
        <div>
          <h4 style="margin-bottom:0.65rem; color:var(--navy-900);">${c.title}</h4>
          <p style="margin-bottom:0.75rem; color:var(--text-muted);">Pilih langkah penanganan pertama yang paling tepat:</p>
          <div class="case-options" id="caseOptionsWrap"></div>
          <div class="quiz-feedback-box ${isSolved ? "fb-correct" : "hidden"}" id="caseFeedbackBox" style="margin-top:0.85rem;">
            ${isSolved ? c.options.find((o) => o.correct).feedback : ""}
          </div>
        </div>
      </div>
    `;

    const optsWrap = document.getElementById("caseOptionsWrap");
    c.options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "case-opt-btn" + (isSolved && opt.correct ? " correct" : "");
      btn.textContent = opt.text;
      btn.addEventListener("click", () => {
        const fbBox = document.getElementById("caseFeedbackBox");
        fbBox.classList.remove("hidden", "fb-correct", "fb-wrong");
        if (opt.correct) {
          state.solvedCases.add(c.id);
          fbBox.classList.add("fb-correct");
          fbBox.textContent = opt.feedback;
          renderCaseSelector();
          renderActiveCase();
        } else {
          btn.classList.add("wrong");
          fbBox.classList.add("fb-wrong");
          fbBox.textContent = opt.feedback;
        }
      });
      optsWrap.appendChild(btn);
    });
  }

  // ==================== AKTIVITAS TAB 3: DIGITAL MINDFULNESS ====================
  function initMindfulnessActivity() {
    const container = document.getElementById("mindfulCardsContainer");
    container.innerHTML = "";

    MINDFUL_SCENARIOS.forEach((sc) => {
      const card = document.createElement("div");
      card.className = "mindful-card";
      card.innerHTML = `
        <h4>${sc.domain}</h4>
        <p>${sc.problem}</p>
        <div class="mindful-choices"></div>
      `;

      const choicesWrap = card.querySelector(".mindful-choices");
      sc.options.forEach((opt) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mindful-choice-btn";
        btn.textContent = opt.text;
        btn.addEventListener("click", () => {
          choicesWrap.querySelectorAll(".mindful-choice-btn").forEach((b) => b.classList.remove("wrong"));
          if (opt.correct) {
            btn.classList.add("correct");
            btn.textContent = "✓ " + opt.text;
            state.solvedMindful.add(sc.id);
            document.getElementById("mindfulProgressBadge").textContent = `${state.solvedMindful.size}/4`;
          } else {
            btn.classList.add("wrong");
          }
        });
        choicesWrap.appendChild(btn);
      });

      container.appendChild(card);
    });
  }

  // ==================== MESIN EVALUASI & SKOR OTOMATIS ====================
  function initQuizEngine() {
    document.getElementById("btnNextQuestion").addEventListener("click", () => {
      if (state.quizIndex < QUIZ_QUESTIONS.length - 1) {
        state.quizIndex++;
        renderQuizQuestion();
      } else {
        goToStep(5);
      }
    });

    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    const q = QUIZ_QUESTIONS[state.quizIndex];
    const userAnswer = state.quizAnswers[state.quizIndex];
    const letters = ["A", "B", "C", "D"];

    document.getElementById("quizCounter").textContent = `Soal ${state.quizIndex + 1} dari ${QUIZ_QUESTIONS.length}`;
    document.getElementById("quizTopicBadge").textContent = q.tpLabel;
    document.getElementById("quizQuestionText").textContent = q.question;

    const optsContainer = document.getElementById("quizOptionsContainer");
    optsContainer.innerHTML = "";

    q.options.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-opt-btn";
      btn.innerHTML = `<span class="opt-letter">${letters[idx]}</span><span>${optText}</span>`;

      if (userAnswer !== null) {
        btn.disabled = true;
        if (idx === q.correctIndex) {
          btn.classList.add("opt-correct");
        } else if (idx === userAnswer) {
          btn.classList.add("opt-wrong");
        }
      } else {
        btn.addEventListener("click", () => handleQuizAnswer(idx));
      }

      optsContainer.appendChild(btn);
    });

    const fbBox = document.getElementById("quizFeedbackBox");
    const nextBtn = document.getElementById("btnNextQuestion");

    if (userAnswer !== null) {
      const isCorrect = userAnswer === q.correctIndex;
      fbBox.classList.remove("hidden", "fb-correct", "fb-wrong");
      fbBox.classList.add(isCorrect ? "fb-correct" : "fb-wrong");
      fbBox.innerHTML = `<strong>${isCorrect ? "✅ Tepat Sekali!" : "💡 Kurang Tepat:"}</strong> ${q.explanation}`;

      nextBtn.classList.remove("hidden");
      nextBtn.textContent = state.quizIndex === QUIZ_QUESTIONS.length - 1 ? "Lihat Kartu Hasil Akhir →" : "Soal Berikutnya →";
    } else {
      fbBox.classList.add("hidden");
      nextBtn.classList.add("hidden");
    }

    updateLiveQuizScore();
  }

  function handleQuizAnswer(selectedIndex) {
    if (state.quizAnswers[state.quizIndex] !== null) return;
    state.quizAnswers[state.quizIndex] = selectedIndex;
    renderQuizQuestion();
  }

  function calculateScoreStats() {
    let totalCorrect = 0;
    let tp1Correct = 0;
    let tp2Correct = 0;
    let tp3Correct = 0;

    QUIZ_QUESTIONS.forEach((q, idx) => {
      if (state.quizAnswers[idx] === q.correctIndex) {
        totalCorrect++;
        if (q.tp === "TP 1.1") tp1Correct++;
        if (q.tp === "TP 1.2") tp2Correct++;
        if (q.tp === "TP 1.3") tp3Correct++;
      }
    });

    return {
      score: totalCorrect * 10,
      totalCorrect,
      tp1Correct,
      tp2Correct,
      tp3Correct
    };
  }

  function updateLiveQuizScore() {
    const stats = calculateScoreStats();
    document.getElementById("liveQuizScore").textContent = stats.score;
  }

  // ==================== LAPORAN HASIL & REFLEKSI ====================
  function renderFinalResult() {
    if (state.quizAnswers.every(a => a !== null)) { window.dispatchEvent(new CustomEvent("bab-score",{detail:{bab:3,score:calculateScoreStats().score}})); }
    const stats = calculateScoreStats();
    document.getElementById("resStudentName").textContent = state.studentName;
    document.getElementById("resPcNumber").textContent = state.pcNumber;
    document.getElementById("finalScoreValue").textContent = stats.score;

    document.getElementById("tp1ScoreText").textContent = `${stats.tp1Correct} / 4 Benar`;
    document.getElementById("tp2ScoreText").textContent = `${stats.tp2Correct} / 4 Benar`;
    document.getElementById("tp3ScoreText").textContent = `${stats.tp3Correct} / 2 Benar`;

    const rankTitle = document.getElementById("finalRankTitle");
    const rankDesc = document.getElementById("finalRankDesc");

    if (stats.score >= 80) {
      rankTitle.textContent = "🏆 Detektif Utama Sistem Komputer";
      rankDesc.textContent = "Sangat Baik! Kamu telah menguasai alur pemrosesan data, troubleshooting dasar, dan Digital Mindfulness.";
    } else if (stats.score >= 60) {
      rankTitle.textContent = "🎖️ Detektif Muda Sistem Komputer";
      rankDesc.textContent = "Baik! Pemahamanmu sudah kuat. Tinjau kembali soal yang masih keliru agar semakin mantap.";
    } else {
      rankTitle.textContent = "🔍 Calon Detektif Komputer";
      rankDesc.textContent = "Terus berlatih! Silakan jelajahi ulang Diagram Dapur Data dan Klinik Troubleshooting lalu ulangi kuis.";
    }
  }

  function initResultActions() {
    document.getElementById("btnPrintResult").addEventListener("click", () => {
      window.print();
    });

    document.getElementById("btnRestartAll").addEventListener("click", () => {
      state.quizIndex = 0;
      state.quizAnswers = Array(QUIZ_QUESTIONS.length).fill(null);
      renderQuizQuestion();
      goToStep(4);
    });
  }
})();

/* ===== (4) VIDEO LOKAL (assets/videos) ===== */
(function () {
  function missing(v) {
    var box = v.closest(".video-box"); if (!box) return;
    v.style.display = "none"; box.querySelector(".video-missing").hidden = false;
  }
  document.addEventListener("error", function (e) {
    if (e.target && /^(SOURCE|VIDEO)$/.test(e.target.tagName)) missing(e.target.closest("video") || e.target);
  }, true);
  window.addEventListener("load", function () {
    document.querySelectorAll("video.lesson-video").forEach(function (v) {
      if (v.networkState === 3 || v.error) missing(v);
    });
  });
})();

/* ===== (5) UI TERPADU: sinkronisasi mode, navigasi, statistik guru, identitas Bab 3 ===== */
(function () {
  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const teacher = $("teacher-mode");
  const icons = () => { try { window.lucide && lucide.createIcons(); } catch (e) {} };
  icons();
  window.addEventListener("load", icons);

  /* --- Mode siswa/guru: satu sumber kebenaran (body[data-mode]) --- */
  let lastMode = null;
  function syncMode() {
    const isT = teacher.classList.contains("active");
    const mode = isT ? "teacher" : "student";
    body.dataset.mode = mode;
    $("student-mode-button").setAttribute("aria-pressed", String(!isT));
    $("teacher-mode-button").setAttribute("aria-pressed", String(isT));
    document.title = isT ? "Panel Guru • Informatika 9" : "Media Pembelajaran Informatika Kelas 9";
    if (lastMode && lastMode !== mode) window.scrollTo({ top: 0, behavior: "smooth" });
    if (isT) window.dispatchEvent(new Event("guru-aktif"));
    lastMode = mode;
  }
  new MutationObserver(syncMode).observe(teacher, { attributes: true, attributeFilter: ["class"] });
  syncMode();
  $("t-exit").addEventListener("click", () => $("student-mode-button").click());

  /* --- Navigasi bab: tandai aktif, gulir tab ke tengah, kembali ke awal materi --- */
  const appbarH = () => ($("chapter-bar") ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--appbar-h")) || 64 : 64);
  function markActive() {
    document.querySelectorAll(".chapter-nav .module-button").forEach((b) => {
      const on = b.classList.contains("active");
      if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    document.querySelectorAll(".t-nav .teacher-tab").forEach((b) => {
      if (b.classList.contains("active")) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
  }
  document.addEventListener("click", (e) => {
    const mb = e.target.closest(".module-button");
    if (mb) {
      setTimeout(() => {
        markActive();
        mb.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
        const view = $(mb.dataset.module), bar = $("chapter-bar");
        if (view && bar && bar.getBoundingClientRect().top <= appbarH() + 2) {
          window.scrollTo({ top: view.getBoundingClientRect().top + window.scrollY - appbarH() - bar.offsetHeight - 8, behavior: "smooth" });
        }
        if (mb.dataset.module === "module3") prefillBab3();
        icons();
      }, 0);
    }
    if (e.target.closest(".teacher-tab")) setTimeout(markActive, 0);
  });
  markActive();

  /* --- Statistik panel guru (dibaca dari daftar yang dirender listener Firestore) --- */
  const MAP = { "rekap-absen-container": "t-stat-absen", "rekap-ulangan-container": "t-stat-tka", "rekap-tugas-container": "t-stat-tugas", "rekap-siswa-container": "t-stat-refleksi" };
  function updCount(id) {
    const c = $(id); if (!c) return;
    const n = c.querySelectorAll(":scope > .t-row").length;
    $(MAP[id]).textContent = n;
    const b = document.querySelector('[data-count="' + id + '"]');
    if (b) b.textContent = n || "";
  }
  Object.keys(MAP).forEach((id) => { const c = $(id); if (c) new MutationObserver(() => updCount(id)).observe(c, { childList: true }); });
  window.addEventListener("kf-stats", (e) => {
    $("t-stat-pending").textContent = e.detail.pending;
    $("t-badge-kf").textContent = e.detail.pending || "";
  });

  /* --- Bab 3: identitas diisi dari akun agar siswa tidak mengisi dua kali --- */
  function prefillBab3() {
    const n = localStorage.getItem("student_name"), k = localStorage.getItem("student_class");
    const a = $("inputStudentName"), b = $("inputPcNumber");
    if (!a || !b) return;
    if (n && !a.value) a.value = n;
    if (k) b.placeholder = "Contoh: " + k + " / PC-05";
  }
  const form = $("studentForm");
  if (form) form.addEventListener("submit", () => {
    const n = localStorage.getItem("student_name"), k = localStorage.getItem("student_class");
    if (!$("inputStudentName").value.trim() && n) $("inputStudentName").value = n;
    if (!$("inputPcNumber").value.trim() && k) $("inputPcNumber").value = "Kelas " + k;
  }, true);
  const akNama = $("ak-nama");
  if (akNama) new MutationObserver(prefillBab3).observe(akNama, { childList: true, characterData: true, subtree: true });

  /* --- Tombol Esc menutup dialog --- */
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const akun = $("akun-modal"); if (akun && !akun.hidden) akun.hidden = true;
    const acc = $("access-overlay"); if (acc && !acc.classList.contains("hidden")) $("access-cancel").click();
  });
})();

/* ===== (6) PWA: pasang aplikasi, service worker, halaman Diskusi ===== */
(function () {
  const $ = (id) => document.getElementById(id);
  const icons = () => { try { window.lucide && lucide.createIcons(); } catch (e) {} };

  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }

  let deferred = null;
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const ua = navigator.userAgent;
  const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = /android/i.test(ua);
  const appUrl = () => location.href.split("#")[0].split("?")[0];

  function refreshInstallUI() {
    const done = standalone();
    $("btn-install").hidden = done;
    document.querySelectorAll("[data-install]").forEach((b) => { b.hidden = done; });
    $("install-banner").hidden = done || localStorage.getItem("pwa_banner_off") === "1";
  }

  function openInstallModal() {
    const steps = isIOS
      ? ["Buka tautan ini di <b>Safari</b> (bukan di dalam WhatsApp).", "Ketuk ikon <b>Bagikan</b> (kotak dengan panah ke atas) di bagian bawah layar.", "Gulir lalu pilih <b>Tambahkan ke Layar Utama</b>.", "Ketuk <b>Tambah</b>. Ikon Jelajah Biner muncul di layar utama."]
      : isAndroid
        ? ["Buka tautan ini di <b>Chrome</b>. Jika terbuka di dalam WhatsApp, ketuk menu ⋮ lalu <b>Buka di Chrome</b>.", "Ketuk menu <b>⋮</b> di pojok kanan atas.", "Pilih <b>Pasang aplikasi</b> atau <b>Tambahkan ke layar utama</b>.", "Ketuk <b>Pasang</b>. Ikon Jelajah Biner muncul di layar utama."]
        : ["Gunakan <b>Google Chrome</b> atau <b>Microsoft Edge</b>.", "Klik ikon <b>Pasang</b> (monitor dengan panah) di ujung kanan bilah alamat, atau menu <b>⋮ → Pasang Jelajah Biner</b>.", "Klik <b>Pasang</b>. Aplikasi terbuka di jendela sendiri dan tersedia di menu Start/Launchpad."];
    $("inst-steps").innerHTML = steps.map((t) => `<li>${t}</li>`).join("");
    $("inst-note").textContent = /^https:$|^http:$/.test(location.protocol) && (location.protocol === "https:" || location.hostname === "localhost")
      ? "Setelah terpasang, kamu bisa membuka Jelajah Biner langsung dari ikon, tanpa mencari tautan lagi."
      : "Catatan: pemasangan hanya berfungsi bila aplikasi dibuka lewat alamat https.";
    $("inst-share").hidden = !navigator.share;
    $("install-modal").hidden = false;
    icons();
  }

  async function askInstall() {
    if (deferred) {
      deferred.prompt();
      try { await deferred.userChoice; } catch (e) {}
      deferred = null;
      refreshInstallUI();
    } else {
      openInstallModal();
    }
  }

  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; refreshInstallUI(); });
  window.addEventListener("appinstalled", () => { deferred = null; refreshInstallUI(); });
  matchMedia("(display-mode: standalone)").addEventListener?.("change", refreshInstallUI);

  $("btn-install").addEventListener("click", askInstall);
  document.querySelectorAll("[data-install]").forEach((b) => b.addEventListener("click", askInstall));
  $("install-dismiss").addEventListener("click", () => { localStorage.setItem("pwa_banner_off", "1"); refreshInstallUI(); });
  $("inst-close").addEventListener("click", () => { $("install-modal").hidden = true; });
  $("install-modal").addEventListener("click", (e) => { if (e.target.id === "install-modal") $("install-modal").hidden = true; });
  $("inst-copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(appUrl()); $("inst-copy").lastChild.textContent = " Tersalin ✓"; }
    catch (e) { window.prompt("Salin tautan aplikasi:", appUrl()); }
  });
  $("inst-share").addEventListener("click", () => navigator.share({ title: "Jelajah Biner — Belajar Informatika", text: "Aplikasi belajar Informatika Kelas 9 SMPN 1 Baubau", url: appUrl() }).catch(() => {}));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") $("install-modal").hidden = true; });
  refreshInstallUI();

  /* Materi guru hanya relevan di halaman Bab; di Diskusi/Tugas/TKA disembunyikan agar halaman fokus */
  document.addEventListener("click", (e) => {
    const mb = e.target.closest(".module-button");
    if (!mb) return;
    const ex = $("extra-materials");
    if (ex) ex.hidden = !/^module[1-4]$/.test(mb.dataset.module);
    if (mb.dataset.module === "module-forum" && window.__forumMe) window.__forumMe();
  });
})();
