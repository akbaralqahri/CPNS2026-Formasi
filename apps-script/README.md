# Spreadsheet dukungan (Google Apps Script)

Halaman `public/dukung.html` mengirim setiap dukungan ke Google Sheet lewat skrip di folder ini, lalu mengambil kembali daftar pendukung yang sudah kamu tandai **diterima** untuk ditampilkan di dinding terima kasih.

## Pasang (sekali saja, ±5 menit)

1. Buat Google Sheet baru, misalnya **Dukungan Cari Formasi**.
2. Di Sheet itu buka **Ekstensi → Apps Script**.
3. Hapus isi `Kode.gs` bawaan, lalu tempel seluruh isi file [`Kode.gs`](Kode.gs) dari folder ini. Simpan (Ctrl+S).
4. Di toolbar, pilih fungsi **setup** lalu klik **Jalankan**. Izinkan akses ke spreadsheet saat diminta (muncul "Google hasn't verified this app": klik *Advanced → Go to … (unsafe)*, karena skripnya milikmu sendiri). Sheet **Dukungan** akan dibuat lengkap dengan judul kolom.
5. Klik **Terapkan → Deployment baru**:
   - Jenis: **Aplikasi web**
   - Jalankan sebagai: **Saya**
   - Yang memiliki akses: **Siapa saja**
6. Klik **Terapkan**, lalu salin **URL aplikasi web** (berakhiran `/exec`).
7. Kirim URL itu untuk dipasang di `public/assets/dukung.js` (konstanta `ENDPOINT`).

> Kalau nanti `Kode.gs` diubah, pilih **Terapkan → Kelola deployment → edit (ikon pensil) → Versi: Versi baru → Terapkan**. URL-nya tetap sama.

## Sehari-hari: mencocokkan dukungan

1. Buka mutasi di aplikasi merchant QRIS (GoBiz).
2. Setiap baris baru di Sheet berstatus **belum dicek**. Cocokkan kolom **Total bayar**: nominalnya sengaja diberi kode unik 1–99 rupiah (mis. Rp25.037), jadi mudah dicari di mutasi.
3. Ubah **Status** menjadi **diterima** (tampil di situs jika kolom *Tampilkan* = `ya`) atau **ditolak**.
4. Dinding di situs ikut diperbarui maksimal 5 menit kemudian (langsung, jika perubahan dilakukan dengan mengedit sel).

Status dibaca longgar: `diterima`, `Diterima`, atau `terima` sama saja. Untuk memastikan Status terbaca, buka `URL-exec?aksi=cek`: hasilnya jumlah baris per status (tanpa data pribadi), misalnya `{"belum dicek":0,"diterima":1,"ditolak":0,"lain":0}`. Kalau ada yang masuk `lain`, berarti isi kolom Status tidak dikenali.

## Yang tampil di situs

- Hanya baris berstatus **diterima** dan **Tampilkan = ya**.
- Nama disamarkan: `Muhammad Ali` → `M***d A*i`. Nama asli tidak pernah dikirim ke situs.
- Pesan disensor otomatis: tautan, email, nomor HP, dan kata kasar. Kamu tetap bisa mengedit kolom **Pesan** sebelum menandai diterima.
- Nominal **tidak** ditampilkan, hanya jumlah pendukung.

## Keamanan

- URL `/exec` memang publik. Skrip menolak data yang tidak valid, membatasi kiriman 20 per menit, mengabaikan kiriman bot (kolom jebakan), dan menolak kode ganda.
- Isian yang diawali `= + - @` disimpan sebagai teks supaya tidak dijalankan sebagai rumus.
- Data di Sheet bisa diisi siapa saja yang menekan "Sudah bayar" tanpa benar-benar membayar. Itulah sebabnya ada kolom Status: tidak ada yang tampil sebelum kamu cek.
