# Pipeline data formasi (M0)

Mengambil daftar formasi CASN 2026 dari SSCASN, memeriksanya, lalu mengolahnya menjadi file ringkas yang dibaca situs. Hanya memakai pustaka standar Python 3.12, tanpa dependensi tambahan.

## Alur

```
SSCASN (1 GET)  ──►  fetch.py  ──►  data/raw/latest.json.gz
                                          │
                     build.py  ◄──────────┘
                        │
                        ├─► public/data/formasi.json   data untuk situs
                        ├─► public/data/meta.json      waktu pembaruan dan ringkasan
                        ├─► public/data/statistik.json peringkat untuk halaman Statistik dan story IG (statistik.py)
                        ├─► data/laporan/laporan-build.md   yang perlu dicek manual
                        └─► preview/data.json          (dengan --preview)
```

## Menjalankan

```powershell
python -I pipeline/fetch.py
```

```powershell
python -I pipeline/build.py --preview
```

```powershell
python -I -m unittest discover -s pipeline/tests -v
```

`fetch.py` mengambil daftar jalur dari `api/event`, lalu formasi tiap jalur dari `api/spf/{event_id}`, dan menggabungkannya ke `data/raw/latest.json.gz` (format sama seperti sebelumnya).

### Log perubahan (`data/perubahan.json`)

`fetch.py` membandingkan data baru dengan data sebelumnya setiap kali isinya berubah, lalu menambah satu entri ke `data/perubahan.json` dan menulis ulang `data/laporan/perubahan.md`. Untuk menyusun ulang dari semua versi data di git: `python -I pipeline/perubahan.py --isi-riwayat`.

### Data pelamar (`data/pelamar.json`)

Jumlah pelamar per instansi tidak tersedia lewat API, jadi diketik dari infografis resmi BKN. Setiap ada rilis baru:

1. Salin entri teratas di `rilis`, taruh di paling atas, lalu ganti `per` (waktu data, WIB), `sumber`, `total_pelamar`, `total_submit`, dan angka `[pelamar, submit]` tiap instansi.
2. Nama instansi harus sama persis dengan nama di SSCASN. Nama yang tidak dikenal muncul di laporan build.
3. Jalankan `python -I pipeline/build.py`. Build gagal kalau jumlah per instansi tidak sama dengan totalnya, jadi salah ketik ketahuan.

`fetch.py` juga mengambil jadwal seleksi dari `api/tahapan` ke `data/raw/tahapan.json`, terpisah dari data formasi. Kalau jadwal gagal diambil, file jadwal lama tetap dipakai. `build.py` menggabungkan jadwal ke tiap formasi lewat `rekrutmen_id` (status pendaftaran, linimasa, dan tautan pengumuman).

`fetch.py` keluar dengan kode 1 jika unduhan formasi gagal dan kode 2 jika data gagal validasi. Dalam dua kasus itu data lama tidak ditimpa. Validasinya: respons `error: false`, field wajib ada, tidak ada id ganda, jumlah kebutuhan valid, dan jumlah baris tidak turun lebih dari 20% sekaligus.

Jadwal otomatis ada di `.github/workflows/update-data.yml` (setiap 6 jam, dan bisa dijalankan manual).

## Kamus (`pipeline/kamus/`)

| File | Isi |
|---|---|
| `wilayah.json` | 38 provinsi dan 514 kab/kota, Kepmendagri 2025, dari github.com/cahyadsn/wilayah (MIT). Dibuat ulang dengan `tools/import_wilayah.py`. |
| `aturan_lokasi.json` | Singkatan provinsi (JATENG, METRO JAYA, …), daftar provinsi per wilayah/pulau, pola "penempatan ditentukan instansi", dan **kamus unit kerja** yang dikurasi manual. |
| `instansi.json` | Nama pendek dan file logo tiap instansi. |
| `mapel_guru.json` | Kata kunci jurusan untuk tiap mapel guru PPPK. |
| `sinonim_jurusan.json` | Kelompok nama prodi yang mirip, hanya untuk saran pencarian. |

## Cara pemetaan lokasi

Urutan aturan di `lokasi.py`, dari yang paling pasti:

1. Lokasi PPPK yang sudah berupa `Kab. X` / `Kota X` / `Prov. X`. Variasi ejaan ditoleransi, mis. "Palangka Raya" = "Palangkaraya".
2. Pola "ditentukan instansi", mis. kode satker Mahkamah Agung atau "Kantor Wilayah".
3. Unit tingkat wilayah/pulau, mis. "… Wilayah Kalimantan" atau "Regional Sumatera".
4. Kamus unit kerja (taman nasional, BPDAS, pelabuhan perikanan, …).
5. KPPG Kelas II dan Polres dengan nama kab/kota.
6. Nama atau singkatan provinsi di dalam teks.
7. Nama kab/kota di dalam nama unit. Hasilnya **hanya tingkat provinsi**, karena nama unit sering memuat nama tempat yang mirip nama kabupaten. Taman nasional tidak memakai aturan ini.
8. Sisanya dianggap kantor pusat.

Tes di `tests/test_pipeline.py` mengunci kasus salah tebak yang pernah ditemukan: TN Batang Gadis ≠ Kab. Batang, BPDAS Kapuas ≠ Kab. Kapuas, Waehapu Batu Merah ≠ Kota Batu, dan PPP Teluk Batang ≠ Kab. Batang.

## Menambah pemetaan unit

Buka `data/laporan/laporan-build.md` bagian **Unit kerja belum dipetakan**, pastikan lokasi unitnya, lalu tambahkan ke `aturan_lokasi.json` → `unit`:

```json
{"pola": "BALAI PEMANTAPAN KAWASAN HUTAN WILAYAH X", "level": "provinsi", "prov": ["91"]}
```

Gunakan `"level": "wilayah"` dengan beberapa kode provinsi untuk unit yang wilayah kerjanya lintas provinsi, atau `"kab_nama": "Kota Bukittinggi"` untuk unit di satu kab/kota.
