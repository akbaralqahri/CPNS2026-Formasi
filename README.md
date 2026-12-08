# Cari Formasi CASN 2026

Situs tidak resmi untuk mencari formasi CASN 2026 berdasarkan jurusan. Ketik program studi, lalu lihat semua formasi yang bisa dilamar dari CASN Nasional, Sekolah Rakyat, dan Guru Agama Sekolah Rakyat, lengkap dengan lokasi, gaji, dan syarat dokumen.

Situs: https://akbaralqahri.github.io/CPNS2026-Formasi/

Data diambil dari daftar formasi publik [SSCASN](https://sscasn.bkn.go.id/daftar-formasi/). Situs ini tidak berafiliasi dengan BKN.

## Struktur

| Folder | Isi |
|---|---|
| `public/` | Situs yang di-deploy: `index.html`, `statistik.html`, `tentang.html`, `assets/`, `logo/`, `data/` |
| `pipeline/` | Pengambil dan pengolah data (Python 3.12, tanpa dependensi). Lihat [pipeline/README.md](pipeline/README.md) |
| `data/` | Data mentah terbaru dan laporan build |
| `tools/` | `gen_palettes.py` (warna tema) dan `shots.html` (bingkai HP untuk screenshot) |
| `preview/` | Arsip preview desain sebelum M1 |
| `PRD.md` | Dokumen kebutuhan produk |

## Menjalankan lokal

```powershell
python -I pipeline/fetch.py
```

```powershell
python -I pipeline/build.py
```

```powershell
python -m http.server 8790 --directory public
```

Lalu buka http://localhost:8790.

## Otomatisasi

- `.github/workflows/update-data.yml`: setiap 6 jam menjalankan tes, mengambil data, mengolahnya, lalu meng-commit perubahan.
- Hosting: Vercel, terhubung ke repo ini dengan Root Directory `public`. Setiap commit ke `main` (termasuk commit data dari bot) otomatis di-deploy ulang.

## Mengubah warna tema

Situs memakai satu tema, Sunset Signal, dengan mode terang dan gelap. Warnanya ada di `tools/gen_palettes.py`. Setelah mengubahnya, jalankan:

```powershell
python -I tools/gen_palettes.py public/assets/style.css
```

---

© 2026 Cari Formasi · Dibuat oleh @ali.akbaralqahri
