# PRD — Cari Formasi CASN 2026

| | |
|---|---|
| **Status** | Draf v0.1 |
| **Tanggal** | 29 November 2026 |
| **Pemilik** | (isi nama) |
| **Jenis proyek** | Proyek pribadi, dipublikasikan untuk umum |
| **Sumber data** | SSCASN BKN — `https://sscasn.bkn.go.id/daftar-formasi/` |

---

## 1. Ringkasan

Dashboard web yang membantu pelamar CASN 2026 menemukan formasi yang sesuai latar belakangnya. Pengguna cukup mengetik jurusan atau jenjang pendidikannya, lalu dashboard menampilkan **semua formasi yang bisa dilamar dari ketiga jalur seleksi**. Hasilnya bisa disaring per instansi, lokasi, jenis formasi, dan gaji, serta dibandingkan berdampingan.

Pendaftaran CASN 2026 **sedang berjalan**, jadi prioritasnya adalah MVP yang cepat rilis dan datanya akurat, bukan fitur yang banyak.

---

## 2. Latar belakang dan masalah

Halaman resmi SSCASN 2026 menyediakan filter Nama Jabatan, Lokasi Formasi, Jenis Formasi, dan Nama Pendidikan. Untuk pelamar, halaman ini masih menyulitkan karena:

1. **Titik awalnya jabatan, bukan jurusan.** Pelamar berpikir "saya lulusan S-1 Akuntansi, bisa daftar apa saja?", bukan "saya mau jabatan Penelaah Teknis Kebijakan".
2. **Nama jurusan sangat spesifik dan tidak seragam.** Di data ada 1.348 nama pendidikan unik, misalnya `S-1 HUKUM` vs `S-1 ILMU HUKUM` atau `S-1 ADMINISTRASI PUBLIK` vs `S-1 ADMINISTRASI NEGARA`. Pelamar mudah melewatkan formasi karena variasi nama.
3. **Tiga jalur seleksi dipisah per tab** (CASN Nasional, Sekolah Rakyat, Guru Agama Sekolah Rakyat). Pelamar bisa tidak sadar bahwa jalur lain juga cocok untuknya.
4. **Formasi guru tidak mencantumkan jurusan.** Lulusan pendidikan matematika harus menebak sendiri bahwa jabatan yang cocok adalah "Guru Matematika".
5. **Tidak ada ringkasan atau perbandingan.** Pelamar tidak bisa melihat sekilas, misalnya "jurusanku dibuka di 7 instansi, kebutuhan terbanyak di X, gaji tertinggi di Y".

---

## 3. Tujuan dan non-tujuan

### Tujuan
- **G1.** Pengguna menemukan semua formasi yang cocok dengan jurusannya dalam kurang dari 30 detik sejak membuka situs.
- **G2.** Mencakup 100% formasi dari ketiga jalur dan semua jenis pengadaan (CPNS, PPPK Guru, PPPK Teknis).
- **G3.** Data tidak lebih tua dari 12 jam dibanding SSCASN, dan waktu pembaruannya selalu tampil.
- **G4.** Nyaman dipakai di HP, karena mayoritas pelamar mengakses dari ponsel.

### Non-tujuan
- Tidak memproses pendaftaran. Pengguna tetap mendaftar di SSCASN.
- Tidak menjamin kelulusan dan tidak menilai peluang secara statistik pada versi pertama.
- Tidak menyimpan data pribadi pengguna. Tidak ada login di MVP.
- Tidak menggantikan pengumuman resmi instansi. Persyaratan khusus seperti IPK dan akreditasi tetap merujuk ke pengumuman instansi.

---

## 4. Target pengguna

| Persona | Kebutuhan utama |
|---|---|
| **Fresh graduate S-1/D-IV** | "Jurusanku bisa daftar di mana saja?" Ingin daftar lengkap dan gaji. |
| **Lulusan SMA/SMK atau D-III** | Ingin tahu formasi yang menerima jenjangnya. Ada sekitar 3.000 formasi untuk jenjang ini. |
| **Lulusan pendidikan atau guru honorer** | Ingin tahu formasi guru Sekolah Rakyat untuk mapelnya dan lokasinya. |
| **Pelamar formasi khusus** (disabilitas, putra/putri Papua, lulusan terbaik) | Ingin langsung melihat formasi khusus yang relevan. |
| **Pelamar dengan preferensi lokasi** | Ingin formasi di provinsi atau kabupaten tertentu, misalnya dekat rumah. |

---

## 5. User stories

| ID | Sebagai… | Saya ingin… | Supaya… | Prioritas |
|---|---|---|---|---|
| US-01 | pelamar | mengetik jurusan saya dan mendapat saran nama jurusan versi SSCASN | saya tidak salah memilih nama jurusan | P0 |
| US-02 | pelamar | melihat semua formasi yang menerima jurusan saya dari ketiga jalur | tidak ada peluang yang terlewat | P0 |
| US-03 | pelamar | memilih jenjang (SLTA, D-III, S-1, dll.) saja tanpa jurusan | saya bisa melihat formasi yang terbuka untuk jenjang saya | P0 |
| US-04 | pelamar | menyaring hasil per instansi, jalur, jenis pengadaan, jenis formasi, lokasi, dan usia | hasilnya sesuai kondisi saya | P0 |
| US-05 | pelamar | melihat detail formasi (tugas, gaji, usia, syarat dokumen, STR) | saya tahu apa yang harus disiapkan | P0 |
| US-06 | pelamar | membuka formasi yang sama di SSCASN dengan satu klik | saya bisa langsung mendaftar | P0 |
| US-07 | pelamar | melihat ringkasan hasil per instansi dan lokasi | saya mendapat gambaran sebelum melihat rincian | P1 |
| US-08 | lulusan pendidikan | mencari dengan jurusan saya dan ikut mendapat formasi guru yang relevan | formasi guru tidak terlewat meski tanpa field jurusan | P1 |
| US-09 | pelamar | menyimpan formasi favorit dan membandingkan 2–4 formasi | saya bisa memutuskan dengan mudah | P1 |
| US-10 | pelamar | membagikan hasil pencarian lewat link | saya bisa mengirimnya ke teman atau keluarga | P1 |
| US-11 | pelamar | tahu kapan data terakhir diperbarui | saya yakin datanya masih valid | P0 |

---

## 6. Sumber data (sudah diverifikasi 29 Nov 2026)

### 6.1 Endpoint

```
GET https://api-rekrutmen.bkn.go.id/portal/api/event            # daftar jalur (event_id)
GET https://api-rekrutmen.bkn.go.id/portal/api/spf/{event_id}   # formasi satu jalur
```

- **Berubah 1 Des 2026:** `api/spf` tanpa parameter sekarang 404. Formasi diambil per jalur lalu digabung. User-Agent bawaan `curl` ditolak ("bot access not allowed"), tetapi User-Agent pipeline yang menyebut dirinya (`cari-formasi-pipeline/0.1 …`) tetap diterima. Pipeline tidak menyamar sebagai browser.
- Tanpa autentikasi. Data 1 Des 2026: 23.441 formasi dan 141.009 kebutuhan dari 23 instansi (CASN Nasional saja sekitar 54 MB sebelum kompresi).
- Situs SSCASN sendiri menyimpan data ini di browser (IndexedDB) selama 15 menit, lalu menyaring di sisi klien.
- Endpoint lama 2024 (`api-sscasn.bkn.go.id`) mengembalikan HTTP 403 dan tidak dipakai.

Endpoint kedua (ditemukan saat M2): `GET https://api-rekrutmen.bkn.go.id/portal/api/tahapan` berisi jadwal tiap rekrutmen per instansi (tanggal pendaftaran, pengumuman, SKD, dst.) beserta tautannya. Datanya digabung ke formasi lewat `rekrutmen_id`.

Data pelamar (sejak 1 Des 2026): SSCASN tidak punya API jumlah pelamar. BKN merilis jumlah pelamar dan submit per instansi lewat infografis, dan angkanya diketik ke `data/pelamar.json` (riwayat per rilis, terbaru di atas). Build memeriksa bahwa angka per instansi berjumlah sama dengan totalnya. Situs menampilkan "pelamar per kebutuhan" per instansi, bukan per formasi.

### 6.2 Cakupan data

| Jalur (`nama_event`) | Baris formasi | Kebutuhan | Pengadaan | Instansi |
|---|---|---|---|---|
| Seleksi CASN Nasional 2026 | 6.048 | 87.032 | CPNS | 12 instansi pusat |
| Seleksi CASN Sekolah Rakyat 2026 | 1.754 | 8.180 | PPPK Guru (1.734), PPPK Teknis (20) | Kementerian Sosial |
| Seleksi CASN Guru Agama Sekolah Rakyat 2026 | 258 | 331 | PPPK Guru | Kementerian Sosial |
| **Total** | **8.060** | **95.543** | | **13** |

Kebutuhan CASN Nasional per instansi: Kementerian Kehutanan 70.000 · Mahkamah Agung 4.430 · KKP 2.132 · BPKP 2.007 · Kejaksaan 1.660 · Badan Gizi Nasional 1.618 · Kementerian Hukum 1.297 · Kementerian HAM 1.000 · Kementerian Koperasi 986 · BPK 952 · Polri 750 · BSSN 200.

> Tahun ini tidak ada formasi pemerintah daerah di data ini. Kalau formasi pemda dibuka di tahap berikutnya, pipeline harus otomatis menampungnya (lihat R-05).

### 6.3 Kamus field

| Field | Contoh | Catatan |
|---|---|---|
| `id` | UUID | Kunci unik formasi |
| `nama_event` | `Seleksi CASN Nasional 2026` | Jalur seleksi (3 nilai) |
| `jenis_pengadaan` | `CPNS`, `PPPK Guru`, `PPPK Teknis` | |
| `instansi` | `Badan Gizi Nasional` | 13 nilai |
| `nama_jabatan` | `PENELAAH TEKNIS KEBIJAKAN` | 149 jabatan unik |
| `jabatan_kode` | `JP4291044` | |
| `jenis_formasi` | `UMUM`, `PUTRA/PUTRI PAPUA`, `PENYANDANG DISABILITAS`, `LULUSAN TERBAIK` | |
| `lokasi_formasi` | CPNS: `Badan Gizi Nasional \| KPPG Kelas II Pemalang \| Subbagian ...` · PPPK: `Kab. Temanggung` | **Tidak ada field provinsi** |
| `jumlah` | `3` | Jumlah kebutuhan |
| `group_pendidikan` | `Diploma IV \| S-1/Sarjana` | Jenjang. Kosong untuk semua PPPK Guru |
| `nama_pendidikan` | `S-1 AKUNTANSI \| S-1 MANAJEMEN \| ...` | Teks dengan pemisah `\|`. Kosong untuk semua PPPK Guru |
| `penghasilan_min/max` | `6360320` / `7700650` | Kosong untuk semua PPPK. Rentang Rp2,18 jt–Rp19 jt |
| `usia_min/max` | `18` / `35` | |
| `is_butuh_str` | `1` / null | Butuh Surat Tanda Registrasi (tenaga kesehatan) |
| `is_disabilitas` | `1` / `0` / null | Formasi bisa dilamar penyandang disabilitas |
| `jobdesc` | teks | Kosong di sekitar 25% baris |
| `persyaratan[]` | `{nama, mandatory}` | Daftar dokumen. Sekitar 13 MB dan banyak yang berulang |

### 6.4 Celah data dan dampaknya

| # | Celah | Dampak ke produk |
|---|---|---|
| D1 | Tidak ada jumlah pelamar | Tidak bisa menghitung rasio keketatan. Fitur ini **dikeluarkan dari MVP**. |
| D2 | `nama_pendidikan` berupa teks gabungan, 1.348 nama unik | Perlu dipecah dan dinormalisasi agar bisa dicari (lihat §8.1). |
| D3 | PPPK Guru (1.992 baris) tidak punya jurusan | Pencocokan lewat tabel pemetaan mapel ke jurusan (lihat §8.2). |
| D4 | Tidak ada field provinsi, format lokasi berbeda CPNS vs PPPK, dan sekitar 45% kebutuhan hanya diketahui sampai tingkat pulau/wilayah | Perlu kamus wilayah dan kamus unit kerja, serta model `lokasi_level` agar filter tetap jujur (lihat §8.3). |
| D5 | Gaji PPPK kosong | Tampilkan "Gaji tidak dicantumkan", jangan Rp0. |
| D6 | Syarat khusus (IPK, akreditasi, tinggi badan, dll.) tidak ada di API | Tampilkan tautan ke pengumuman resmi instansi (P1, dikurasi manual). |

---

## 7. Fitur

### 7.1 MVP (P0) — target rilis secepatnya

**F1. Pencarian jurusan**
- Kolom pencarian dengan autocomplete dari daftar nama pendidikan hasil normalisasi.
- Toleran salah ketik dan sinonim. Contoh: "akuntansi" memunculkan `S-1 AKUNTANSI`, `D-IV AKUNTANSI`, `S-1 AKUNTANSI SEKTOR PUBLIK`, dan seterusnya.
- Bisa memilih lebih dari satu nama pendidikan, misalnya jika ijazah tertulis dengan nama lain.
- Pilihan alternatif: cari berdasarkan **jenjang saja** (SLTA/SMK, D-III, D-IV, S-1, Profesi, S-2, S-3).

**F2. Daftar hasil formasi**
- Kartu formasi: jabatan, instansi, lokasi (disingkat), jalur, jenis pengadaan, jenis formasi, jumlah kebutuhan, rentang gaji.
- Penanda: `Butuh STR`, `Bisa disabilitas`, `Formasi khusus`.
- Urutan: kebutuhan terbanyak (default), gaji tertinggi, atau nama jabatan.
- Total formasi dan total kebutuhan sesuai filter.
- Pagination atau infinite scroll.

**F3. Filter**
- Jalur seleksi (3), jenis pengadaan (3), instansi (13), jenis formasi (4), **provinsi dan kabupaten/kota** (dengan perilaku khusus untuk lokasi tingkat wilayah, lihat §8.3), rentang gaji, dan usia saya. Filter usia menyembunyikan formasi yang batas usianya tidak sesuai.
- Status filter tersimpan di URL agar bisa dibagikan (lihat F7).

**F4. Detail formasi**
- Semua field pada §6.3, termasuk deskripsi tugas, daftar lengkap jurusan yang diterima, dan daftar dokumen wajib atau opsional.
- Tombol **"Daftar di SSCASN"** yang membuka halaman resmi.

**F5. Info kesegaran data dan disclaimer**
- Label "Data diperbarui: 29 Nov 2026, 12:00 WIB" di header.
- Disclaimer: situs tidak resmi, bukan afiliasi BKN, dan acuan resmi tetap SSCASN serta pengumuman instansi.

### 7.2 P1 — setelah MVP stabil

Status per 29 Nov 2026: **semua P1 selesai (M2)**.

- **F6. Ringkasan hasil** ✅ Grafik kebutuhan yang bisa dialihkan per instansi, per provinsi (hanya lokasi pasti), atau per jalur. Setiap batang adalah pintasan filter.
- **F7. URL yang bisa dibagikan** ✅ Semua filter tersimpan di URL, mis. `?jurusan=S-1+HUKUM|~akuntansi&prov=73&instansi=kemenhut&urut=gaji`. Tombol "Bagikan pencarian" memakai menu bagikan HP atau menyalin tautan.
- **F8. Pencocokan formasi guru** ✅ (sejak M1) Label "Dicocokkan dari mapel".
- **F9. Favorit dan bandingkan** ✅ Simpan (bintang) dan bandingkan 2–4 formasi dalam tabel berdampingan, tersimpan di browser.
- **F10. Tautan pengumuman instansi** ✅ Tidak perlu dikurasi manual: diambil otomatis dari endpoint jadwal SSCASN (`api/tahapan`). 12 dari 13 instansi punya tautan; Kemenhut tidak mencantumkannya.
- **Tambahan: status dan jadwal pendaftaran** ✅ Setiap formasi diberi status buka/ditutup/belum dibuka dari jadwal resmi, plus linimasa tahapan seleksi di panel detail. Formasi yang pendaftarannya sudah ditutup disembunyikan secara bawaan (bisa ditampilkan lewat toggle). Banner di atas menampilkan sisa hari pendaftaran.

### 7.3 P2 — ide lanjutan

- Riwayat perubahan formasi, misalnya formasi baru, dihapus, atau kuotanya berubah sejak pembaruan sebelumnya.
- Peta sebaran formasi.
- Notifikasi jika ada formasi baru untuk jurusan tertentu (butuh email atau push, jadi perlu kebijakan privasi).
- Data pelamar jika kelak tersedia di sumber resmi.

### 7.4 Tampilan dan tema (diputuskan 29 Nov 2026)

Acuan visual ada di preview `preview/index.html`.

- **Satu tema: Sunset Signal** (pemilih tema dihapus setelah M2). Tema ini diambil dari portofolio pemilik (`css/themes.css`): latar gelap #120B0A, aksen emas #F6C453, koral #FF7A59, dan tosca #5EEAD4. Versi terangnya memakai tiga aksen yang sama tetapi digelapkan supaya kontras teks minimal 4,5:1 di latar putih. Font Hanken Grotesk untuk semua teks, dengan angka tabular (sejak 1 Des 2026; sebelumnya Space Grotesk dan Fira Code). Warna dibuat oleh `tools/gen_palettes.py`.
- **Mode tampilan:** otomatis (mengikuti perangkat, bawaan), terang, atau gelap, lewat tiga tombol di header. Pilihan tersimpan di browser.
- **Logo** (1 Des 2026): konsep "Lensa Formasi", kaca pembesar berisi empat kotak dengan satu kotak terpilih, di ubin gradasi senja (#F7B94A → #F0703F → #E2553A). File utama `public/brand.svg` (header dan popup) dan `public/favicon.svg`. Ikon PNG untuk layar HP (`icon-192/512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`) dan `manifest.webmanifest`. Gambar pratinjau tautan `public/og.png` (1200×630) dibuat dari `tools/og.html` dengan Chrome headless; sumber ikon ada di `tools/brand-src/`.
- **Kredit di header** (1 Des 2026): teks kecil "oleh @ali.akbaralqahri" di bawah nama situs, tertaut ke Instagram, di semua halaman dan ukuran layar.
- **Kredit:** footer setiap halaman memuat "© 2026 Cari Formasi · Dibuat oleh @ali.akbaralqahri" (tertaut ke https://www.instagram.com/ali.akbaralqahri/), juga tag `meta author`.
- **Popup disclaimer** saat kunjungan pertama: situs tidak resmi, data otomatis dari SSCASN bisa terlambat atau keliru, gratis tanpa meminta data pribadi, dan kontak Instagram pembuat. Muncul sekali per browser (`localStorage` `cf-disclaimer-v1`). Bisa dibuka lagi dari tautan "Disclaimer" di footer. Kalau isi disclaimer berubah penting, naikkan versinya menjadi `v2` supaya muncul lagi untuk semua pengunjung.
- **Profil pencarian** (1 Des 2026): setelah popup disclaimer, pengunjung baru ditanya jurusan, jenjang, usia, dan provinsi yang diinginkan. Jawabannya tersimpan di browser (`cf-profil`) dan menjadi filter bawaan setiap kali situs dibuka. Semua filter tetap bisa diubah, profil bisa diubah lewat tombol "Ubah profil", dan ada tautan "Kembali ke filter profil". Tautan pencarian yang dibagikan selalu menang atas profil. "Lewati" menyimpan `cf-profil-lewati` supaya popup tidak muncul lagi.
- **Bagian awal dibuat ringkas** (1 Des 2026): strip disclaimer kuning dihapus (disclaimer tetap ada di popup, label header, dan footer), info pendaftaran jadi satu baris, deskripsi satu kalimat, dan tombol "Coba:" diganti tombol profil.
- **Tata letak ringkas** (1 Des 2026, 11 usulan disetujui pemilik; tangkapan sebelum/sesudah di `preview/screenshots/`):
  1. Kartu formasi ringkas: singkatan instansi sebaris dengan lokasi, label jalur/CPNS yang berulang dihapus, nama jurusan huruf normal, tombol Bandingkan/Simpan berupa ikon.
  2. Di HP, kalimat pengantar dan label kolom disembunyikan dan grafik ringkasan dilipat (tombol "Lihat grafik").
  3. Header satu baris; waktu pembaruan data pindah ke baris angka di atas judul. "Bukan situs resmi" tetap di popup awal dan footer.
  4. Label persaingan berwarna di kartu: rendah di bawah 5, sedang 5–20, tinggi di atas 20 pelamar per kebutuhan (per instansi, data BKN).
  5. Panel angka: formasi cocok, kebutuhan, instansi, dan rata-rata persaingan.
  6. Detail formasi dengan tab Ringkasan, Jurusan, Dokumen, Jadwal.
  7. Chip instansi satu baris yang bisa digeser; instansi tanpa hasil disembunyikan.
  8. Tab jalur tanpa hasil disembunyikan.
  9. Judul huruf normal (bukan kapital semua).
  10. Latar polos tanpa titik bintang; panel dan kartu padat.
  11. Kerangka kartu saat data dimuat, kartu muncul dengan transisi singkat saat filter berubah, dan semua animasi mati bila perangkat meminta gerakan dikurangi.
- **Profil instansi** (7 Des 2026): dibuka dari nama instansi di panel detail, tombol "Profil …" saat satu instansi disaring, atau `?lihat=<slug>`. Isinya ringkasan (formasi, kebutuhan, pelamar per kebutuhan, tenggat, gaji, usia), jabatan terbanyak, jurusan yang paling banyak diterima (bisa diketuk untuk menyaring; angkanya tidak dijumlahkan karena satu formasi menerima banyak jurusan), jenjang, dan sebaran lokasi.
- **Pembaruan data** (7 Des 2026): `pipeline/perubahan.py` mencatat setiap perubahan data ke `data/perubahan.json` (bot ikut meng-commit) dan laporan `data/laporan/perubahan.md`. Situs menampilkan tombol "Baru …" di bagian atas yang membuka riwayat pembaruan, label "Baru" pada formasi yang ditambahkan dalam 7 hari terakhir, dan urutan "terbaru ditambahkan". Perubahan urutan syarat atau jurusan tidak dihitung sebagai perubahan.
- **Logo instansi** ditampilkan di chip filter, kartu formasi, panel detail, dan grafik. Logo diambil dari aset publik SSCASN dan disimpan sendiri. Logo BKN tidak dipakai.
- **Tata letak:** di desktop, daftar formasi dengan panel detail di samping. Di HP, daftar formasi dengan detail sebagai lembar dari bawah dan filter yang bisa dilipat.
- Tema dipasang sebelum halaman tampil, supaya tidak ada kedipan warna saat halaman dibuka.

---

## 8. Logika pencocokan

### 8.1 Normalisasi jurusan
1. Pecah `nama_pendidikan` dengan pemisah `|`, lalu hapus spasi di awal dan akhir.
2. Pisahkan **jenjang** (`S-1`, `D-III`, `D-IV`, `SLTA`, `SMK`, `S-2`, `Profesi`, …) dari **nama prodi**.
3. Buat indeks: `nama_pendidikan_asli → [id formasi]`.
4. Buat tabel sinonim kecil yang dikurasi manual untuk kasus umum, misalnya `HUKUM ≈ ILMU HUKUM` dan `ADMINISTRASI PUBLIK ≈ ADMINISTRASI NEGARA`. Sinonim **hanya menjadi saran** ("Mungkin juga cocok"), tidak otomatis ikut dalam hasil. Kelinieran ijazah tetap ditentukan instansi.
5. Pencarian fuzzy dijalankan di sisi klien atas daftar nama unik.

### 8.2 Formasi guru (PPPK Guru, 1.992 baris)
- Ambil nama mapel dari `nama_jabatan`, contoh: `Guru Ahli Pertama - GURU MATEMATIKA` menjadi `MATEMATIKA`.
- Tabel pemetaan mapel ke kata kunci jurusan, contoh: `MATEMATIKA → [PENDIDIKAN MATEMATIKA, MATEMATIKA]` dan `GURU KELAS-SD → [PGSD]`. Ada 24 jabatan guru (18 di Sekolah Rakyat dan 6 guru agama), jadi tabel ini bisa dikurasi manual.
- Hasil dari jalur ini diberi label **"dicocokkan dari nama mapel"**.

### 8.3 Lokasi (filter provinsi dan kabupaten/kota)

Penempatan adalah pertimbangan utama pelamar, jadi filter provinsi dan kabupaten/kota masuk **P0**. Masalahnya, data SSCASN tidak punya field wilayah dan **tingkat ketelitian lokasinya berbeda-beda**. Hasil analisis kasar data 29 Nov 2026:

| Tingkat lokasi | Contoh `lokasi_formasi` | Baris | Kebutuhan |
|---|---|---|---|
| Kab/Kota (langsung) | PPPK: `Kab. Temanggung`, `Kota Pekanbaru` | 1.971 | ~3% |
| Kab/Kota (perlu kamus) | `KPPG Kelas II Pemalang`, `Balai Taman Nasional Wakatobi`, Polres, KPH | 2.286 | ~17% |
| Provinsi | `KPPG Kelas I Jawa Tengah`, `POLDA JATENG`, `BKSDA Riau`, `BPK Perwakilan Provinsi …` | 2.361 | ~16% |
| Wilayah (pulau) | `Balai Penegakan Hukum Kehutanan Wilayah Kalimantan`, `Regional Sumatera` | 306 | **~45%** |
| Kantor pusat | Direktorat, deputi, biro (umumnya Jakarta/Jabodetabek) | 1.098 | ~13% |
| Belum ditentukan | `Kementerian Hukum - Kantor Wilayah`, kode `PTKR - MAHKAMAH AGUNG RI` | 38 | ~5% |

> Hampir separuh kebutuhan (terutama 70.000 formasi Kementerian Kehutanan) **hanya diketahui sampai tingkat pulau atau wilayah**. Provinsi dan kabupaten pastinya baru ditentukan instansi. Dashboard tidak boleh berpura-pura tahu lebih detail dari itu.

**Model data lokasi.** Setiap formasi punya:
- `lokasi_level`: `kabkota` | `provinsi` | `wilayah` | `pusat` | `belum_ditentukan`
- `provinsi[]`: satu provinsi, atau daftar provinsi yang tercakup jika levelnya `wilayah` (misalnya Wilayah Kalimantan berarti 5 provinsi Kalimantan)
- `kabkota`: diisi hanya jika levelnya `kabkota`
- `lokasi_label`: teks singkat yang mudah dibaca, misalnya "Kab. Pemalang, Jawa Tengah" atau "Wilayah Kalimantan (penempatan ditentukan instansi)"

**Perilaku filter:**
- Saat memilih **provinsi**, hasil dibagi dua bagian:
  1. **"Pasti di provinsi ini"** untuk level `kabkota` dan `provinsi`.
  2. **"Mungkin ditempatkan di provinsi ini"** untuk level `wilayah` yang mencakup provinsi tersebut, dengan label yang jelas.
- Saat memilih **kabupaten/kota**, hanya formasi level `kabkota` yang muncul. Formasi level provinsi untuk provinsi itu bisa ditampilkan sebagai saran opsional ("Penempatan di tingkat provinsi").
- Formasi `pusat` punya opsi filter sendiri, "Kantor pusat (Jakarta dan sekitarnya)". Jika pengguna memilih DKI Jakarta, formasi ini ikut ditampilkan di bagian kedua.
- Formasi `belum_ditentukan` tidak pernah disembunyikan diam-diam. Sediakan toggle "Tampilkan formasi yang lokasinya belum ditentukan" (aktif secara default).

**Cara membangun pemetaan:**
1. **Kamus wilayah resmi.** Daftar 38 provinsi dan sekitar 514 kabupaten/kota beserta kode Kemendagri, untuk memetakan lokasi PPPK dan semua nama kabupaten/kota yang muncul di teks.
2. **Kamus singkatan.** Contoh: `JATENG → Jawa Tengah`, `SULTRA → Sulawesi Tenggara`, `METRO JAYA → DKI Jakarta`.
3. **Kamus unit kerja yang dikurasi manual.** Ada sekitar 700 unit daerah unik (BGN 361, Kehutanan 185, KKP 113, Polri 36) yang namanya tidak memuat nama wilayah, misalnya `Balai Taman Nasional Wakatobi → Kab. Wakatobi, Sulawesi Tenggara`. Kerjakan bertahap, mulai dari unit dengan kebutuhan terbanyak.
4. **Kasus ambigu** seperti `KPPG Kelas II Solok` (Kab. Solok atau Kota Solok?) diselesaikan manual dan dicatat di kamus.
5. Pipeline melaporkan **daftar lokasi yang belum terpetakan** setiap kali berjalan, supaya unit baru langsung ketahuan.

**Target:** 100% baris punya `lokasi_level`, ≥ 95% baris level `kabkota`/`provinsi` punya provinsi yang benar, dan semua baris PPPK terpetakan ke kabupaten/kota.

### 8.4 Usia
- Jika pengguna mengisi usianya, sembunyikan formasi dengan `usia < usia_min` atau `usia > usia_max`.
- Tampilkan catatan bahwa usia dihitung per tanggal yang ditetapkan di pengumuman.

---

## 9. Alur pengguna

```
Beranda
 ├─ [Ketik jurusan ▾]  atau  [Pilih jenjang ▾]   (+ usia, opsional)
 └─ Tombol "Cari formasi"
        ↓
Hasil
 ├─ Ringkasan: 312 formasi · 4.120 kebutuhan · 6 instansi   (P1: grafik)
 ├─ Panel filter (drawer di HP)
 ├─ Daftar kartu formasi
 └─ Klik kartu → Detail formasi → [Daftar di SSCASN ↗]
```

Halaman: `/` (beranda dan pencarian), `/formasi/[id]` (detail), `/tentang` (sumber data, disclaimer, cara kerja), dan `/bandingkan` (P1).

---

## 10. Kebutuhan non-fungsional

| Aspek | Target |
|---|---|
| Performa | Muatan awal ≤ 1,5 MB (gzip), hasil pencarian muncul < 200 ms setelah data dimuat, LCP < 2,5 detik di 4G |
| Mobile | Rancang mobile-first. Bisa dipakai pada lebar 360 px. |
| Kesegaran data | Pembaruan otomatis setiap 6–12 jam selama masa pendaftaran |
| Ketersediaan | Situs tetap jalan walaupun API BKN sedang down, karena memakai data terakhir yang berhasil diambil |
| Etika akses data | **Hanya server/CI yang memanggil API BKN**, maksimal beberapa kali per hari. Browser pengunjung tidak pernah memanggil BKN. Pakai User-Agent yang jujur. |
| Privasi | Tidak ada login dan tidak ada data pribadi. Analitik hanya agregat dan tanpa cookie pelacak jika memungkinkan. |
| Aksesibilitas | Kontras warna memenuhi WCAG AA, bisa dinavigasi dengan keyboard, label pada semua input |
| SEO / berbagi | Meta tag dan Open Graph, halaman detail formasi bisa diindeks |

---

## 11. Arsitektur (rekomendasi)

```
┌──────────────┐   cron 6–12 jam   ┌──────────────────────┐   commit / upload   ┌────────────────┐
│  API BKN     │ ────────────────▶ │  Pipeline ETL        │ ──────────────────▶ │  Static site   │
│  /portal/api │                   │  (GitHub Actions)    │                     │  (Vercel /     │
│  /spf        │                   │  fetch → validasi →  │                     │   Cloudflare   │
└──────────────┘                   │  normalisasi → JSON  │                     │   Pages)       │
                                   └──────────────────────┘                     └────────────────┘
```

**Pipeline ETL** (Node.js atau Python):
1. Ambil data dari endpoint, lalu validasi: status 200, `error === false`, jumlah baris wajar (tidak turun lebih dari 20% dari data sebelumnya). Jika gagal validasi, pakai data lama dan kirim alert.
2. Pisahkan `persyaratan` ke tabel lookup tanpa duplikat. Ini menghemat sekitar 13 MB.
3. Normalisasi jurusan, petakan lokasi ke provinsi, dan petakan mapel guru.
4. Hasilkan file:
   - `formasi.json`: data ringkas per formasi
   - `pendidikan-index.json`: nama pendidikan → id formasi
   - `persyaratan.json`: lookup dokumen
   - `meta.json`: waktu pembaruan, jumlah total, versi
5. Simpan snapshot mentah bertanggal untuk riwayat dan untuk fitur perubahan di P2.

**Frontend (diputuskan saat M1):** situs statis HTML + CSS + JavaScript biasa tanpa framework dan tanpa langkah build, di folder `public/`. Alasannya: preview desain sudah lengkap dalam bentuk ini, sehingga paling cepat dirilis selama pendaftaran berjalan. Pencarian dan filter berjalan di klien, karena 8.060 baris masih ringan (~1,4 MB JSON, ~300 KB setelah kompresi). Pencarian memakai pencocokan kata, belum fuzzy. Framework baru dipertimbangkan bila fitur P1/P2 membutuhkannya.

**Hosting:** Vercel, terhubung ke repo `akbaralqahri/CPNS2026-Formasi` dengan Root Directory `public`. Workflow `update-data.yml` memperbarui data (jadwal 6 jam) dan meng-commit-nya; Vercel men-deploy ulang otomatis setiap commit. Workflow GitHub Pages (`deploy-pages.yml`) dihapus 7 Des 2026.

**Kenapa statis:** biaya nol, cepat, tahan lonjakan trafik di akhir masa pendaftaran, dan tidak ada server yang perlu dijaga.

---

## 12. Metrik keberhasilan

| Metrik | Target 30 hari setelah rilis |
|---|---|
| Pencarian yang menghasilkan ≥ 1 formasi | ≥ 85% |
| Klik "Daftar di SSCASN" per sesi pencarian | ≥ 20% |
| Data terlambat > 12 jam | 0 kejadian |
| Baris yang punya `lokasi_level` | 100% |
| Baris level kab/kota atau provinsi yang provinsinya benar (cek sampel) | ≥ 95% |
| Laporan "data salah" dari pengguna | Ditanggapi < 48 jam |

---

## 13. Rencana rilis

Karena pendaftaran sedang berjalan, targetnya dihitung dalam hari, bukan minggu.

| Tahap | Isi | Perkiraan |
|---|---|---|
| **M0 — Pipeline data** ✅ | Script ETL, normalisasi jurusan, pemetaan lokasi, output JSON, cron | Selesai 29 Nov 2026 |
| **M1 — MVP** ✅ | F1–F5, mobile-first, halaman Tentang, deploy GitHub Pages. Saran sinonim jurusan (P1) ikut masuk. | Selesai 29 Nov 2026, menunggu Pages diaktifkan |
| **M2 — P1** ✅ | Ringkasan, URL bisa dibagikan, pencocokan guru, favorit dan bandingkan, tautan pengumuman, status dan jadwal pendaftaran | Selesai 29 Nov 2026 |
| **M3 — Evaluasi** | Lihat metrik dan masukan pengguna, rapikan sinonim dan pemetaan | Berkelanjutan |

---

## 14. Risiko dan mitigasi

| # | Risiko | Kemungkinan | Mitigasi |
|---|---|---|---|
| R-01 | BKN mengubah atau menutup endpoint, atau memasang proteksi | Sedang | Simpan data terakhir yang berhasil, kirim alert saat gagal, situs tetap tampil dengan label tanggal data |
| R-02 | Pengguna salah paham dan mengira situs ini resmi | Sedang | Disclaimer jelas di header dan footer, tidak memakai logo BKN, nama situs tidak meniru SSCASN |
| R-03 | Sinonim atau pemetaan jurusan keliru sehingga pengguna melamar formasi yang tidak linier | Sedang | Sinonim hanya sebagai saran berlabel, selalu tampilkan nama jurusan asli SSCASN, arahkan ke pengumuman instansi |
| R-04 | Lonjakan trafik di akhir masa pendaftaran | Tinggi | Situs statis di CDN |
| R-05 | Struktur data berubah, misalnya ada jalur atau formasi pemda baru | Sedang | Validasi skema di pipeline, jalur dan instansi dibaca dinamis dari data, tidak di-hardcode |
| R-06 | Beban ke server BKN | Rendah | Satu panggilan per 6–12 jam dari CI, bukan dari pengunjung |

---

## 15. Pertanyaan terbuka

1. ~~Batas akhir pendaftaran~~ → Terjawab dari `api/tahapan`: CASN Nasional 2026 dibuka 27 Nov – **21 Des 2026**. Sekolah Rakyat (8–14 Jun 2026) dan Guru Agama Sekolah Rakyat (9–15 Okt 2026) sudah ditutup.
2. **Nama dan domain situs.** Sementara "Cari Formasi" di `akbaralqahri.github.io/CPNS2026-Formasi`. Domain sendiri bisa ditambahkan nanti.
3. **Analitik.** Hosting sudah diputuskan (Vercel). Analitik belum dipasang: Plausible, Umami, atau tanpa analitik?
4. ~~Kanal laporan kesalahan data~~ → GitHub Issues di repo proyek (tautan ada di footer dan halaman Tentang).
5. **Tautan per formasi ke SSCASN.** Situs SSCASN belum terlihat punya URL per formasi, jadi sementara arahkan ke halaman daftar formasi beserta instruksi filternya. Perlu dicek lagi.
6. **Mengikuti tahap seleksi berikutnya.** Apakah dashboard nanti ikut menampilkan info pengumuman hasil atau jadwal SKD, atau tetap fokus ke formasi?

---

## Lampiran A — Jenjang pendidikan di data (`group_pendidikan`)

| Jenjang | Baris |
|---|---|
| Diploma IV \| S-1/Sarjana | 2.048 |
| Diploma III/Sarjana Muda | 1.584 |
| SLTA \| SLTA Kejuruan | 1.407 |
| S-1/Sarjana | 685 |
| Profesi | 238 |
| S-2 | 44 |
| Diploma IV | 27 |
| SLTA Kejuruan / SLTA | 14 / 10 |
| S-3/Doktor | 8 |
| Lainnya (kombinasi, subspesialis) | 3 |
| *(kosong — PPPK Guru)* | 1.992 |

## Lampiran B — Jabatan non-CPNS

- **Guru Agama Sekolah Rakyat (6 jabatan):** Guru Agama Islam, Kristen, Katolik, Hindu, Buddha, dan Khonghucu dan Budi Pekerti.
- **Sekolah Rakyat — PPPK Guru:** Guru Bahasa Indonesia, Bahasa Inggris, BK, Biologi, Ekonomi, Fisika, Geografi, IPA, IPS, Kelas SD, Kimia, Matematika, dan lainnya (total 18 jabatan guru).
- **Sekolah Rakyat — PPPK Teknis (5 jabatan):** Wali Asuh, Wali Asrama, Operator Sekolah, Administrasi Perkantoran, dan Pengelola Keuangan.

## Lampiran C — Batas usia

| Rentang | Baris |
|---|---|
| 18–35 | 5.955 |
| 20–40 | 1.734 |
| 20–50 | 258 |
| 18–40 | 83 |
| 20–45 | 20 |
| Lainnya (18–24 s.d. 18–30) | 10 |
