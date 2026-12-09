/* Halaman Dukung: nominal -> nama & pesan -> QRIS dinamis -> catat ke Google Sheet.
 * Dinding terima kasih diambil dari Apps Script (?aksi=dinding), hanya yang sudah diterima. */
(function () {
  "use strict";

  // URL aplikasi web Apps Script (berakhiran /exec). Kosong = pencatatan & dinding nonaktif.
  var ENDPOINT = "https://script.google.com/macros/s/AKfycbw_NS7n_ZU3NDbQFzmez0l8t0VQljA7mGMOyPqCCSDzGS-10tPBOWbPc_fWOz435zuenw/exec";
  // Payload QRIS statis (dibaca dari QR merchant). Jangan diubah tangan: ada CRC di akhir.
  var QRIS = "00020101021126610014COM.GO-JEK.WWW01189360091438645969950210G8645969950303UMI51440014ID.CO.QRIS.WWW0215ID10265362706670303UMI5204899953033605802ID5925MUHAMMAD ALI AKBAR AL - Q6007BANDUNG61054028862070703A0163047240";
  var PRESET = [5000, 10000, 25000, 50000, 100000];
  var MIN = 1000, MAX = 10000000;

  var $ = function (s) { return document.querySelector(s); };
  var rp = function (n) { return "Rp" + Math.round(n).toLocaleString("id-ID"); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  var st = { amt: 25000, unik: 0, kode: "", payload: "" };

  // Kartu ajakan (assets/ajakan.js) tidak perlu muncul lagi dalam waktu dekat untuk yang sudah
  // membuka halaman ini, apalagi yang sudah berdonasi.
  function tundaAjakan(hari) {
    try {
      var s = JSON.parse(localStorage.getItem("cf-ajak")) || {};
      s.next = Math.max(s.next || 0, Date.now() + hari * 864e5);
      localStorage.setItem("cf-ajak", JSON.stringify(s));
    } catch (e) {}
  }
  tundaAjakan(14);

  /* ---------- pilih nominal ---------- */
  var amts = $("#amts"), inp = $("#amt");
  amts.innerHTML = PRESET.map(function (v) {
    return '<button type="button" data-v="' + v + '" aria-pressed="false">' + (v >= 1000 ? v / 1000 + "rb" : v) + "</button>";
  }).join("");
  function mark() {
    amts.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.v === st.amt)); });
  }
  amts.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    st.amt = +b.dataset.v;
    inp.value = st.amt.toLocaleString("id-ID");
    hint(false); mark();
  });
  inp.addEventListener("input", function () {
    var d = inp.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 8);
    inp.value = d ? (+d).toLocaleString("id-ID") : "";
    st.amt = +d || 0;
    hint(false); mark();
  });
  function hint(err) {
    var h = $("#amtHint");
    h.classList.toggle("err", !!err);
    h.textContent = err ? "Nominal harus antara Rp1.000 dan Rp10.000.000." : "Minimal Rp1.000, maksimal Rp10.000.000.";
  }
  inp.value = st.amt.toLocaleString("id-ID");
  mark();

  /* ---------- dialog ---------- */
  var dlg = $("#dk");
  function step(n) {
    ["#s1", "#s2", "#s3"].forEach(function (s, i) { $(s).hidden = i !== n - 1; });
  }
  dlg.addEventListener("click", function (e) {
    if (e.target.closest("[data-close]") || e.target === dlg) dlg.close();
  });

  $("#pick").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!(st.amt >= MIN && st.amt <= MAX)) { hint(true); inp.focus(); return; }
    $("#s1Amt").textContent = rp(st.amt);
    step(1);
    dlg.showModal();
    $("#nama").focus();
  });

  var pesan = $("#pesan");
  pesan.addEventListener("input", function () { $("#cnt").textContent = pesan.value.length + "/280"; });

  function kodeBaru() {
    var a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "", r = new Uint8Array(4);
    (window.crypto || window.msCrypto).getRandomValues(r);
    for (var i = 0; i < 4; i++) s += a[r[i] % a.length];
    return "CF-" + s;
  }

  $("#s1").addEventListener("submit", function (e) {
    e.preventDefault();
    // kode & kode unik dibuat sekali per nominal, supaya "Ubah pesan" tidak mengganti QR
    if (!st.kode || st.kodeFor !== st.amt) {
      st.kode = kodeBaru();
      st.unik = 1 + Math.floor(Math.random() * 99);
      st.kodeFor = st.amt;
    }
    var total = st.amt + st.unik;
    st.payload = CFQRIS.dinamis(QRIS, total);
    $("#qr").innerHTML = CFQRIS.svg(st.payload, { label: "QRIS " + rp(total) });
    $("#qrStatic").innerHTML = CFQRIS.svg(QRIS, { label: "QRIS tanpa nominal" });
    $("#s2Kode").textContent = st.kode;
    $("#s2Total").textContent = rp(total);
    $("#s2Again").textContent = rp(total);
    $("#s2Manual").textContent = rp(total);
    $("#s2Unik").textContent = rp(st.amt) + " + kode unik " + st.unik + " agar dukunganmu mudah dicocokkan";
    step(2);
    $("#paid").focus();
  });

  $("#back").addEventListener("click", function () { step(1); });

  $("#dl").addEventListener("click", function () {
    var m = CFQRIS.matriks(st.payload), n = m.length, sc = 10, pad = 40, W = n * sc + pad * 2, H = W + 110;
    var c = document.createElement("canvas");
    c.width = W; c.height = H;
    var g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#000";
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (m[y][x]) g.fillRect(pad + x * sc, pad + y * sc, sc, sc);
    g.textAlign = "center";
    g.font = "800 40px system-ui, sans-serif";
    g.fillText(rp(st.amt + st.unik), W / 2, W + 34);
    g.fillStyle = "#555";
    g.font = "500 20px system-ui, sans-serif";
    g.fillText("Dukungan Cari Formasi · " + st.kode, W / 2, W + 72);
    var a = document.createElement("a");
    a.download = "qris-cari-formasi-" + st.kode + ".png";
    a.href = c.toDataURL("image/png");
    a.click();
  });

  $("#paid").addEventListener("click", function () {
    var btn = this, nama = $("#nama").value.trim();
    var data = {
      kode: st.kode, nominal: st.amt, unik: st.unik,
      nama: nama, pesan: pesan.value.trim(),
      tampil: $("#tampil").checked ? "ya" : "tidak",
      situs: $("#situs").value
    };
    function done(ok) {
      btn.disabled = false; btn.textContent = "Saya sudah bayar";
      $("#s3Title").textContent = "Terima kasih" + (nama ? ", " + nama.split(" ")[0] : "") + "!";
      $("#s3Text").innerHTML = ok
        ? (data.tampil === "ya" ? "Pesanmu akan muncul di dinding terima kasih setelah pembayarannya dicocokkan, biasanya dalam 1×24 jam." : "Dukunganmu sudah dicatat. Sesuai pilihanmu, namamu tidak ditampilkan di dinding.")
        : "Pembayaranmu tetap masuk, tetapi pesannya gagal tercatat. Kirim kode di bawah lewat DM Instagram <a href=\"https://www.instagram.com/ali.akbaralqahri/\" target=\"_blank\" rel=\"noopener\">@ali.akbaralqahri</a> supaya bisa dicatat manual.";
      $("#s3Kode").textContent = st.kode + " · " + rp(st.amt + st.unik);
      step(3);
      tundaAjakan(90);
      st.kode = ""; // dukungan berikutnya dapat kode baru
    }
    if (!ENDPOINT) { done(false); return; }
    btn.disabled = true; btn.textContent = "Mencatat…";
    fetch(ENDPOINT, { method: "POST", body: new URLSearchParams(data) })
      .then(function (r) { return r.json(); })
      .then(function (j) { done(!!(j && j.ok)); })
      .catch(function () { done(false); });
  });

  /* ---------- dinding terima kasih ---------- */
  function lalu(iso) {
    var d = (Date.now() - new Date(iso)) / 1000;
    if (d < 3600) return "baru saja";
    if (d < 86400) return Math.floor(d / 3600) + " jam lalu";
    if (d < 86400 * 30) return Math.floor(d / 86400) + " hari lalu";
    return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  }
  function warna(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h % 4;
  }
  function avatar(nama) {
    var anon = nama === "Anonim", ch = anon ? "♥" : Array.from(nama)[0].toUpperCase();
    return '<span class="dk-av c' + (anon ? 0 : warna(nama)) + '" aria-hidden="true">' + esc(ch) + "</span>";
  }
  function note(x) {
    var nama = x.nama || "Anonim";
    return '<li class="dk-note">' + avatar(nama) + '<div class="dk-nb"><p class="dk-who"><b>' + esc(nama) + "</b>" +
      (x.waktu ? '<time datetime="' + esc(x.waktu) + '">' + lalu(x.waktu) + "</time>" : "") +
      '</p><p class="dk-msg">' + esc(x.pesan) + "</p></div></li>";
  }
  function wall(j) {
    var notes = $("#notes"), also = $("#also"), list = (j && j.daftar) || [], n = (j && j.jumlah) || 0;
    var withMsg = list.filter(function (x) { return x.pesan; }), noMsg = list.filter(function (x) { return !x.pesan; });
    $("#wallLoad").hidden = true;
    $("#wallCnt").hidden = !n;
    $("#wallCnt").textContent = n.toLocaleString("id-ID") + " pendukung";
    notes.innerHTML = withMsg.map(note).join("");
    notes.hidden = !withMsg.length;
    also.innerHTML = noMsg.length ? "<span>" + (withMsg.length ? "Juga didukung oleh" : "Didukung oleh") + "</span>" +
      noMsg.map(function (x) { return '<b class="dk-chip">' + avatar(x.nama || "Anonim") + esc(x.nama || "Anonim") + "</b>"; }).join("") : "";
    also.hidden = !noMsg.length;
    $("#empty").hidden = !!list.length;
    if (!list.length && n) $("#emptyText").innerHTML = "<b>" + n.toLocaleString("id-ID") + " orang sudah mendukung</b> dan memilih tidak ditampilkan. Terima kasih!";
  }
  function wallMsg(t) {
    $("#wallLoad").textContent = t;
  }
  $("#emptyGo").addEventListener("click", function () { setTimeout(function () { inp.focus(); }, 300); });
  window.CFDukung = { wall: wall };
  if (!ENDPOINT) {
    wallMsg("Dinding terima kasih segera hadir.");
  } else {
    fetch(ENDPOINT + "?aksi=dinding")
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j || !j.ok) throw new Error("gagal"); wall(j); })
      .catch(function () { wallMsg("Dinding terima kasih sedang tidak bisa dimuat. Coba muat ulang halaman ini nanti."); });
  }
})();
