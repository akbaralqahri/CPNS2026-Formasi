/* Bagian bersama semua halaman:
 *   1. Menu bar bawah di HP (nav.tabbar): angka formasi tersimpan, tombol Cari/Tersimpan di halaman utama.
 *   2. Popup dukungan "Gratis, cukup bayar dengan doa" saat masuk, bergaya sama dengan popup disclaimer.
 *
 * Aturan popup dukungan (localStorage "cf-dukung"):
 *   - kunjungan pertama di halaman utama: tidak muncul, karena ajakan dukungan sudah ada di popup disclaimer;
 *   - kunjungan pertama di halaman lain: tidak muncul (belum merasakan manfaat situs);
 *   - kunjungan berikutnya: muncul saat masuk, setelah popup lain tertutup;
 *   - setelah muncul: istirahat 7 hari; "Bayar dengan doa": 14 hari; "Donasi lewat QRIS": 30 hari;
 *     membuka halaman Dukung: 3 hari; sudah menekan "Saya sudah bayar": 90 hari (lihat dukung.js);
 *   - ?ajak=1 di URL: tampil langsung, untuk pratinjau.
 */
(function () {
  "use strict";
  var KEY = "cf-dukung", HARI = 864e5, DISCLAIMER = "cf-disclaimer-v1";
  var $ = function (s) { return document.querySelector(s); };

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function baca() { try { return JSON.parse(get(KEY)) || {}; } catch (e) { return {}; } }
  function simpan(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function tunda(hari) {
    var s = baca();
    s.next = Math.max(s.next || 0, Date.now() + hari * HARI);
    simpan(s);
  }

  /* ---------- 1. menu bar bawah ---------- */
  var isHome = !!$("#savedTop");
  var nEl = $("#tabSavedN");
  function setN(n) { if (nEl) { nEl.textContent = n > 99 ? "99+" : String(n); nEl.hidden = !n; } }
  var topN = $("#savedN");
  if (topN) {
    new MutationObserver(function () { setN(+topN.textContent || 0); }).observe(topN, { childList: true, characterData: true, subtree: true });
  } else {
    try { setN(JSON.parse(get("cf-saved") || "[]").length); } catch (e) {}
  }
  function aktif(tab) {
    document.querySelectorAll(".tabbar a").forEach(function (a) {
      if (a.dataset.tab === tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }
  if (isHome) {
    if (/[?&]jalur=tersimpan\b/.test(location.search)) aktif("tersimpan");
    document.addEventListener("click", function (e) {
      var a = e.target.closest(".tabbar a");
      if (!a) return;
      if (a.dataset.tab === "tersimpan") {
        e.preventDefault();
        $("#savedTop").click();
        aktif("tersimpan");
      } else if (a.dataset.tab === "cari" && !/[?&]jalur=tersimpan\b/.test(location.search)) {
        e.preventDefault(); // sudah di halaman pencarian: cukup kembali ke atas
        window.scrollTo({ top: 0, behavior: "smooth" });
        aktif("cari");
      }
    });
  }

  /* ---------- 2. popup dukungan ---------- */
  // Tautan dukungan di popup disclaimer / tempat lain: anggap sudah diajak.
  document.addEventListener("click", function (e) { if (e.target.closest("[data-dukung]")) tunda(30); });

  if (/(^|\/)dukung(\.html)?$/.test(location.pathname)) { tunda(3); return; }

  var paksa = /[?&]ajak=1(?:&|$)/.test(location.search);
  var s = baca();
  try {
    if (!sessionStorage.getItem("cf-sesi")) {
      sessionStorage.setItem("cf-sesi", "1");
      s.v = (s.v || 0) + 1;
      simpan(s);
    }
  } catch (e) {}

  if (!paksa) {
    var disclaimerBaru = !!$("#welcome") && get(DISCLAIMER) !== "1";
    if (disclaimerBaru) { tunda(7); return; }               // ajakan sudah ada di popup disclaimer
    if (get(DISCLAIMER) !== "1" && (s.v || 0) < 2) return;   // kunjungan pertama di halaman lain
    if ((s.next || 0) > Date.now()) return;                  // masih masa istirahat
  }

  var t0 = Date.now();
  setTimeout(function coba() {
    var tunggu = Date.now() - t0;
    // Halaman utama: tunggu data tampil dulu, supaya popup profil (kalau ada) muncul lebih dulu.
    var siap = !isHome || $(".card") || tunggu > 8000;
    if (!siap || document.querySelector("dialog[open]")) {
      if (tunggu < 60000) setTimeout(coba, 700);
      return;
    }
    tampil();
  }, paksa ? 500 : 1200);

  function tampil() {
    tunda(7);
    var d = document.createElement("dialog");
    d.className = "welcome ajakdlg";
    d.setAttribute("aria-labelledby", "ajT");
    d.innerHTML =
      '<div class="wbox">' +
        '<button type="button" class="ajak-x" data-tutup aria-label="Tutup">✕</button>' +
        '<div class="wh"><span class="mark" aria-hidden="true">♥</span><div>' +
          '<p class="weyebrow">Dukung Cari Formasi</p>' +
          '<h2 id="ajT">Gratis, cukup bayar dengan doa</h2>' +
        "</div></div>" +
        '<p class="wlead">Cari Formasi dibuat dan dirawat sendiri, tanpa iklan dan tanpa biaya. Kalau situs ini membantumu, doakan pembuatnya sehat dan situs ini terus terawat sampai seleksi selesai.</p>' +
        '<p class="ajak-rz"><b>Ada rezeki lebih?</b> Kamu juga bisa berdonasi lewat QRIS dengan nominal bebas. Sifatnya sukarela dan tidak membuka fitur apa pun.</p>' +
        '<div class="ajak-f">' +
          '<button type="button" class="ajak-doa">Bayar dengan doa</button>' +
          '<a class="cta ajak-qris" href="dukung.html">♥ Donasi lewat QRIS</a>' +
        "</div>" +
      "</div>";
    document.body.appendChild(d);
    d.addEventListener("click", function (e) { if (e.target === d || e.target.closest("[data-tutup]")) d.close(); });
    d.addEventListener("close", function () { setTimeout(function () { d.remove(); }, 50); });
    d.querySelector(".ajak-qris").addEventListener("click", function () { tunda(30); });
    d.querySelector(".ajak-doa").addEventListener("click", function () {
      tunda(14);
      d.innerHTML =
        '<div class="wbox ajak-ty" role="status">' +
          '<span class="ajak-hati" aria-hidden="true">♥</span>' +
          "<h2>Terima kasih atas doanya!</h2>" +
          '<p class="wlead">Semoga kamu juga lolos di formasi incaranmu.</p>' +
          '<button type="button" class="cta" data-tutup>Lanjut</button>' +
        "</div>";
      d.querySelector("[data-tutup]").focus();
      setTimeout(function () { if (d.open) d.close(); }, 4000);
    });
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
    d.querySelector(".ajak-doa").focus();
  }
})();
