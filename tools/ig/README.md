# Infografis Instagram Story (1080×1920)

Lima slide dengan gaya visual situs, angkanya dihitung dari data terbaru.

1. Perbarui data situs dulu (`pipeline/fetch.py`, `pipeline/build.py`, dan rilis pelamar di `data/pelamar.json`).
2. `python -I tools/ig/data.py` menulis angka terbaru ke `tools/ig/data.js` (tanggal di slide diatur di file ini).
3. Jalankan server lokal di port 8790 (konfigurasi "site"), lalu render tiap slide dengan Chrome headless:

```bash
for i in 1 2 3 4 5; do "/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1080,1920 --virtual-time-budget=8000 --screenshot="infografis/<tanggal>/story-$i.png" "http://localhost:8790/tools/ig/story.html?s=$i"; done
```

## Set "Top rank per jenjang" (6 slide)

1. `python tools/ig/data_jenjang.py` menulis `tools/ig/data_jenjang.js` (hanya jalur Nasional).
2. Buka `http://localhost:8790/tools/ig/jenjang.html?s=1` sampai `?s=6`, atau render dengan Chrome headless seperti set utama, ukuran jendela 1080×1920.
3. Simpan ke `infografis/<tanggal>/jenjang/jenjang-1..6.png`.

Angka jurusan adalah kebutuhan formasi yang menerima jurusan itu. Satu formasi bisa menerima banyak jurusan dan banyak jenjang, jadi angkanya tidak dijumlahkan. CSS bersama kedua set ada di `story.css`.

## Set "Persaingan" (5 slide)

1. Setelah rilis pelamar baru masuk ke `data/pelamar.json` dan build dijalankan, jalankan `python -I tools/ig/data_saing.py`. Script ini menulis `tools/ig/data_saing.js` dan membandingkan dua rilis BKN terakhir.
2. Render `http://localhost:8790/tools/ig/persaingan.html?s=1` sampai `?s=4` dengan Chrome headless (1080×1920, path output absolut). Slide 5 adalah slide ajakan dari `story.html?s=5`.
3. Simpan ke `infografis/<tanggal>/persaingan/persaingan-1..5.png`. Teks tanggal ada di `data_saing.py` (`per`, `per_lama`).

## Tema

Semua set memakai tema terang secara bawaan. Tambahkan `&dark` di URL (misalnya `persaingan.html?s=1&dark`) untuk tema gelap. Slide ajakan memakai `tools/ig/og-light.png` (dari `og-light.html`) di tema terang dan `public/og.png` di tema gelap.
