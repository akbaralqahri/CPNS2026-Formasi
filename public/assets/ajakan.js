/* Kartu ajakan dukungan: "Gratis, cukup bayar dengan doa".
 *
 * Kartu kecil di pojok bawah, bukan dialog yang menutup layar, supaya tidak mengganggu pencarian.
 * Aturan tampil (disimpan di localStorage "cf-ajak"):
 *   - baru muncul setelah ±90 detik pemakaian aktif (tab terlihat), dihitung lintas kunjungan;
 *   - menunggu sampai tidak ada dialog lain yang terbuka dan bilah bandingkan tidak tampil;
 *   - setelah muncul: istirahat 7 hari; "Bayar dengan doa": 21 hari; "Donasi lewat QRIS": 30 hari;
 *   - membuka halaman Dukung: 14 hari; sudah menekan "Saya sudah bayar": 90 hari (lihat dukung.js).
 * Tambahkan ?ajak=1 di URL untuk melihat kartunya langsung.
 */
(function () {
  "use strict";
  var KEY = "cf-ajak", AMBANG = 90, LANGKAH = 5, HARI = 864e5;

  function baca() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function simpan(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function tunda(hari) {
    var s = baca();
    s.next = Math.max(s.next || 0, Date.now() + hari * HARI);
    simpan(s);
  }

  var el = null;

  function tutup() {
    if (!el) return;
    var k = el;
    el = null;
    k.classList.remove("on");
    document.removeEventListener("keydown", onKey);
    setTimeout(function () { k.remove(); }, 260);
  }
  function onKey(e) { if (e.key === "Escape") tutup(); }

  function tampil() {
    if (el) return;
    var s = baca();
    s.t = 0; // hitungan berikutnya mulai dari nol lagi
    simpan(s);
    tunda(7);

    el = document.createElement("aside");
    el.className = "ajak";
    el.setAttribute("aria-labelledby", "ajakT");
    el.innerHTML =
      '<button type="button" class="ajak-x" aria-label="Tutup">✕</button>' +
      '<div class="ajak-body">' +
        '<p class="ajak-k"><span class="ajak-i" aria-hidden="true">♥</span>Dukung Cari Formasi</p>' +
        '<h2 id="ajakT">Gratis, cukup bayar dengan doa</h2>' +
        "<p>Situs ini dibuat dan dirawat sendiri, tanpa iklan. Kalau membantumu, doakan pembuatnya sehat dan situs ini terus terawat sampai seleksi selesai.</p>" +
        '<p class="ajak-s">Ada rezeki lebih? Kamu juga bisa berdonasi lewat QRIS, nominal bebas.</p>' +
        '<div class="ajak-f">' +
          '<button type="button" class="ajak-doa">Bayar dengan doa</button>' +
          '<a class="cta ajak-qris" href="dukung.html">Donasi lewat QRIS</a>' +
        "</div>" +
      "</div>";
    document.body.appendChild(el);
    el.querySelector(".ajak-x").addEventListener("click", tutup);
    el.querySelector(".ajak-qris").addEventListener("click", function () { tunda(30); });
    el.querySelector(".ajak-doa").addEventListener("click", function () {
      tunda(21);
      var body = el.querySelector(".ajak-body");
      body.innerHTML = '<p class="ajak-ty"><span class="ajak-i" aria-hidden="true">♥</span><span><b>Terima kasih atas doanya!</b> Semoga kamu juga lolos di formasi incaranmu.</span></p>';
      body.setAttribute("role", "status");
      setTimeout(tutup, 3500);
    });
    document.addEventListener("keydown", onKey);
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (el) el.classList.add("on"); }); });
  }

  function sibuk() {
    return !!document.querySelector("dialog[open]") || document.body.classList.contains("has-cmpbar");
  }

  if (/[?&]ajak=1(?:&|$)/.test(location.search)) {
    setTimeout(function tryShow() { if (sibuk()) setTimeout(tryShow, 1000); else tampil(); }, 800);
    return;
  }
  if ((baca().next || 0) > Date.now()) return; // masih masa istirahat: tidak perlu menghitung

  var timer = setInterval(function () {
    if (document.visibilityState !== "visible") return;
    var s = baca();
    if ((s.next || 0) > Date.now()) { clearInterval(timer); return; } // ditunda dari tab/halaman lain
    s.t = (s.t || 0) + LANGKAH;
    simpan(s);
    if (s.t >= AMBANG && !sibuk()) {
      clearInterval(timer);
      tampil();
    }
  }, LANGKAH * 1000);
})();
