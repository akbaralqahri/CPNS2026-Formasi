/**
 * Cari Formasi · penerima data dukungan (Google Apps Script, ditempel di Google Sheet).
 *
 * - POST  : halaman dukung.html mengirim satu dukungan -> ditambahkan sebagai baris baru.
 * - GET   : ?aksi=dinding -> daftar pendukung yang SUDAH DITERIMA, nama disamarkan.
 *
 * Kolom "Status" kamu isi sendiri setelah mencocokkan mutasi QRIS:
 *   belum dicek  -> bawaan, tidak tampil di situs
 *   diterima     -> tampil di dinding (jika pendukung mengizinkan)
 *   ditolak      -> tidak tampil (mis. tidak ada pembayaran yang cocok)
 *
 * Cara pasang: lihat apps-script/README.md.
 */

var SHEET = "Dukungan";
var HEADERS = ["Waktu", "Kode", "Nama", "Pesan", "Nominal", "Kode unik", "Total bayar", "Tampilkan", "Status", "Catatan"];
var COL = { waktu: 1, kode: 2, nama: 3, pesan: 4, nominal: 5, unik: 6, total: 7, tampil: 8, status: 9 };
var MAKS_PER_MENIT = 20;      // batas kiriman global per menit (penahan spam)
var CACHE_DINDING = 300;      // detik; dihapus otomatis saat sheet diedit

/** Jalankan SEKALI dari editor: membuat sheet, judul kolom, dan pilihan Status. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight("bold");
  sh.setFrozenRows(1);
  var n = sh.getMaxRows() - 1;
  sh.getRange(2, COL.status, n, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(["belum dicek", "diterima", "ditolak"], true).build());
  sh.getRange(2, COL.tampil, n, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(["ya", "tidak"], true).build());
  sh.getRange(2, COL.waktu, n, 1).setNumberFormat("dd/mm/yyyy hh:mm");
  sh.getRange(2, COL.nominal, n, 3).setNumberFormat("#,##0");
  sh.setColumnWidth(COL.pesan, 360);
}

function doPost(e) {
  var p = (e && e.parameter) || {};
  if (p.situs) return json({ ok: true }); // kolom jebakan bot terisi: pura-pura berhasil

  var cache = CacheService.getScriptCache();
  var hit = Number(cache.get("rl") || 0);
  if (hit >= MAKS_PER_MENIT) return json({ ok: false, error: "Sedang ramai, coba lagi sebentar." });
  cache.put("rl", String(hit + 1), 60);

  var kode = String(p.kode || "");
  var nominal = parseInt(p.nominal, 10);
  var unik = parseInt(p.unik, 10);
  if (!/^CF-[A-Z0-9]{4}$/.test(kode)) return json({ ok: false, error: "Kode tidak valid." });
  if (!(nominal >= 1000 && nominal <= 10000000)) return json({ ok: false, error: "Nominal tidak valid." });
  if (!(unik >= 0 && unik <= 99)) return json({ ok: false, error: "Kode unik tidak valid." });

  var nama = bersihkan(p.nama, 40) || "Anonim";
  var pesan = bersihkan(p.pesan, 280);
  var tampil = p.tampil === "ya" ? "ya" : "tidak";

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET);
    var ada = sh.getLastRow() > 1 && sh.getRange(2, COL.kode, sh.getLastRow() - 1, 1).getValues()
      .some(function (r) { return r[0] === kode; });
    if (!ada) sh.appendRow([new Date(), kode, aman(nama), aman(pesan), nominal, unik, nominal + unik, tampil, "belum dicek", ""]);
  } finally {
    lock.releaseLock();
  }
  return json({ ok: true, kode: kode });
}

function doGet(e) {
  var aksi = e && e.parameter && e.parameter.aksi;
  if (aksi !== "dinding") return json({ ok: true, info: "Cari Formasi · dukungan" });
  var cache = CacheService.getScriptCache();
  var c = cache.get("dinding");
  if (c) return ContentService.createTextOutput(c).setMimeType(ContentService.MimeType.JSON);

  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET);
  var rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, HEADERS.length).getValues() : [];
  var diterima = rows.filter(function (r) { return String(r[COL.status - 1]).trim() === "diterima"; });
  var daftar = diterima
    .filter(function (r) { return String(r[COL.tampil - 1]).trim() === "ya"; })
    .sort(function (a, b) { return new Date(b[0]) - new Date(a[0]); })
    .slice(0, 120)
    .map(function (r) {
      return { nama: samarkan(String(r[COL.nama - 1])), pesan: sensor(String(r[COL.pesan - 1])), waktu: new Date(r[0]).toISOString() };
    });
  var out = JSON.stringify({ ok: true, jumlah: diterima.length, daftar: daftar, diperbarui: new Date().toISOString() });
  cache.put("dinding", out, CACHE_DINDING);
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
}

/** Simple trigger: setiap kali kamu mengubah Status, dinding di situs langsung ikut diperbarui. */
function onEdit() {
  CacheService.getScriptCache().remove("dinding");
}

/* ---------- bantuan ---------- */

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function bersihkan(s, maks) {
  return String(s || "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, maks);
}

// Cegah isian dibaca sebagai rumus oleh Google Sheets.
function aman(s) {
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

// "Muhammad Ali Akbar" -> "M***d A*i A***r"
function samarkan(nama) {
  nama = nama.replace(/^'/, "").trim();
  if (!nama || /^anonim$/i.test(nama)) return "Anonim";
  return nama.split(/\s+/).slice(0, 3).map(function (w) {
    var ch = Array.from(w);
    if (ch.length <= 1) return w;
    if (ch.length === 2) return ch[0] + "*";
    if (ch.length === 3) return ch[0] + "*" + ch[2];
    return ch[0] + "***" + ch[ch.length - 1];
  }).join(" ");
}

var KASAR = ["anjing", "anjir", "bangsat", "bajingan", "babi", "kontol", "memek", "ngentot", "entot", "goblok", "goblog", "tolol", "asu", "jancok", "jancuk", "kampret", "tai", "pepek", "pantek", "bego", "idiot", "fuck", "shit"];

// Sembunyikan tautan, email, nomor HP, dan kata kasar.
function sensor(pesan) {
  var s = pesan.replace(/^'/, "");
  s = s.replace(/\b[\w.+-]+@[\w-]+\.[\w.]+\b/g, "[disensor]");
  s = s.replace(/\b(?:https?:\/\/|www\.)\S+/gi, "[disensor]");
  s = s.replace(/\b[\w-]+\.(?:com|id|net|org|co|io|xyz|me|site|link|ly)\b\S*/gi, "[disensor]");
  s = s.replace(/(?:\+?62|0)[\d\s-]{8,}\d/g, "[disensor]");
  KASAR.forEach(function (k) {
    s = s.replace(new RegExp("\\b" + k + "(?:nya|lah|an|in)?\\b", "gi"), function (m) { return m[0] + "*".repeat(m.length - 1); });
  });
  return s;
}
