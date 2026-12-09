/* QRIS dinamis + pembuat QR code, tanpa library luar.
 *
 * - CFQRIS.dinamis(payload, nominal): ubah payload QRIS statis menjadi dinamis
 *   (tag 01 "11" -> "12", sisipkan tag 54 nominal, hitung ulang CRC tag 63).
 * - CFQRIS.matriks(teks): matriks QR (byte mode, koreksi galat M, versi otomatis).
 * - CFQRIS.svg(teks): string <svg> siap ditempel.
 *
 * Pembuat QR mengikuti ISO/IEC 18004 dengan alur yang sama seperti pustaka
 * QR "Nayuki" (pembagian blok, Reed-Solomon GF(256), pemilihan mask terbaik).
 */
(function (root) {
  "use strict";

  /* ---------------- QRIS (EMVCo MPM) ---------------- */

  function crc16(s) {
    var crc = 0xffff;
    for (var i = 0; i < s.length; i++) {
      crc ^= s.charCodeAt(i) << 8;
      for (var j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
    return ("000" + crc.toString(16).toUpperCase()).slice(-4);
  }

  function parse(p) {
    var out = [], i = 0;
    while (i < p.length) {
      var tag = p.substr(i, 2), len = parseInt(p.substr(i + 2, 2), 10);
      if (!/^\d\d$/.test(tag) || isNaN(len)) throw new Error("Payload QRIS tidak valid");
      out.push({ tag: tag, val: p.substr(i + 4, len) });
      i += 4 + len;
    }
    return out;
  }

  function tlv(tag, val) { return tag + ("0" + val.length).slice(-2) + val; }

  function valid(p) {
    return p.length > 8 && p.slice(-8, -4) === "6304" && crc16(p.slice(0, -4)) === p.slice(-4);
  }

  function dinamis(payload, nominal) {
    if (!valid(payload)) throw new Error("CRC QRIS statis tidak cocok");
    var amt = String(Math.round(nominal));
    var items = parse(payload).filter(function (t) { return t.tag !== "63" && t.tag !== "54" && t.tag !== "55" && t.tag !== "56" && t.tag !== "57"; });
    items.forEach(function (t) { if (t.tag === "01") t.val = "12"; });
    items.push({ tag: "54", val: amt });
    items.sort(function (a, b) { return +a.tag - +b.tag; });
    var body = items.map(function (t) { return tlv(t.tag, t.val); }).join("") + "6304";
    return body + crc16(body);
  }

  /* ---------------- QR code ---------------- */

  // Level M: codeword koreksi per blok dan jumlah blok, indeks = versi (1..40).
  var ECC_PER_BLOCK = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
  var NUM_BLOCKS = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];
  var ECL_BITS = 0; // M = 00

  function rawModules(ver) {
    var r = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      var na = Math.floor(ver / 7) + 2;
      r -= (25 * na - 10) * na - 55;
      if (ver >= 7) r -= 36;
    }
    return r;
  }
  function dataCodewords(ver) { return Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ver] * NUM_BLOCKS[ver]; }

  function alignPos(ver) {
    if (ver === 1) return [];
    var n = Math.floor(ver / 7) + 2;
    var step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2;
    var res = [6];
    for (var pos = ver * 4 + 10; res.length < n; pos -= step) res.splice(1, 0, pos);
    return res;
  }

  // GF(256) dengan polinom 0x11D
  function gfMul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z & 0xff;
  }
  function rsDivisor(deg) {
    var r = [];
    for (var i = 0; i < deg - 1; i++) r.push(0);
    r.push(1);
    var root = 1;
    for (i = 0; i < deg; i++) {
      for (var j = 0; j < r.length; j++) {
        r[j] = gfMul(r[j], root);
        if (j + 1 < r.length) r[j] ^= r[j + 1];
      }
      root = gfMul(root, 0x02);
    }
    return r;
  }
  function rsRemainder(data, div) {
    var r = div.map(function () { return 0; });
    data.forEach(function (b) {
      var f = b ^ r.shift();
      r.push(0);
      div.forEach(function (c, i) { r[i] ^= gfMul(c, f); });
    });
    return r;
  }

  function utf8(s) {
    var out = [], e = unescape(encodeURIComponent(s));
    for (var i = 0; i < e.length; i++) out.push(e.charCodeAt(i));
    return out;
  }

  function encodeCodewords(bytes) {
    var ver, cap;
    for (ver = 1; ver <= 40; ver++) {
      cap = dataCodewords(ver) * 8;
      var need = 4 + (ver < 10 ? 8 : 16) + bytes.length * 8;
      if (need <= cap) break;
    }
    if (ver > 40) throw new Error("Teks terlalu panjang untuk QR");
    var bits = [];
    function put(v, n) { for (var i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); }
    put(4, 4); // byte mode
    put(bytes.length, ver < 10 ? 8 : 16);
    bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, cap - bits.length));
    put(0, (8 - (bits.length % 8)) % 8);
    for (var pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8);
    var data = [];
    for (var i = 0; i < bits.length; i += 8) {
      var v = 0;
      for (var k = 0; k < 8; k++) v = (v << 1) | bits[i + k];
      data.push(v);
    }
    // pecah ke blok + Reed-Solomon, lalu selang-seling
    var nb = NUM_BLOCKS[ver], ecl = ECC_PER_BLOCK[ver], raw = Math.floor(rawModules(ver) / 8);
    var nShort = nb - (raw % nb), shortLen = Math.floor(raw / nb);
    var div = rsDivisor(ecl), blocks = [];
    for (var b = 0, off = 0; b < nb; b++) {
      var dat = data.slice(off, off + shortLen - ecl + (b < nShort ? 0 : 1));
      off += dat.length;
      var ecc = rsRemainder(dat, div);
      if (b < nShort) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    var res = [];
    for (i = 0; i < blocks[0].length; i++) {
      blocks.forEach(function (blk, j) {
        if (i !== shortLen - ecl || j >= nShort) res.push(blk[i]);
      });
    }
    return { ver: ver, cw: res };
  }

  function matriks(text) {
    var enc = encodeCodewords(utf8(text)), ver = enc.ver, size = ver * 4 + 17;
    var m = [], fn = [];
    for (var y = 0; y < size; y++) { m.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    function set(x, y, d) { m[y][x] = d; fn[y][x] = true; }

    // pola penentu posisi + pemisah
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
      }
    }
    // garis timing
    for (var i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    // pola penyelaras
    var ap = alignPos(ver), na = ap.length;
    for (i = 0; i < na; i++) for (var j = 0; j < na; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++)
        set(ap[i] + dx, ap[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    function formatBits(mask) {
      var data = (ECL_BITS << 3) | mask, rem = data;
      for (var k = 0; k < 10; k++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      return ((data << 10) | rem) ^ 0x5412;
    }
    function drawFormat(mask) {
      var bits = formatBits(mask);
      function bit(k) { return ((bits >>> k) & 1) !== 0; }
      for (var k = 0; k <= 5; k++) set(8, k, bit(k));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (k = 9; k < 15; k++) set(14 - k, 8, bit(k));
      for (k = 0; k < 8; k++) set(size - 1 - k, 8, bit(k));
      for (k = 8; k < 15; k++) set(8, size - 15 + k, bit(k));
      set(8, size - 8, true); // modul gelap
    }
    drawFormat(0); // cadangkan area format
    if (ver >= 7) {
      var rem = ver;
      for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      var vb = (ver << 12) | rem;
      for (i = 0; i < 18; i++) {
        var bt = ((vb >>> i) & 1) !== 0, a = size - 11 + (i % 3), b2 = Math.floor(i / 3);
        set(a, b2, bt); set(b2, a, bt);
      }
    }
    // isi data zig-zag
    var cw = enc.cw, bi = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) for (j = 0; j < 2; j++) {
        var x = right - j, upward = ((right + 1) & 2) === 0, yy = upward ? size - 1 - vert : vert;
        if (!fn[yy][x] && bi < cw.length * 8) {
          m[yy][x] = ((cw[bi >>> 3] >>> (7 - (bi & 7))) & 1) !== 0;
          bi++;
        }
      }
    }
    function applyMask(k) {
      for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
        var inv;
        switch (k) {
          case 0: inv = (x + y) % 2 === 0; break;
          case 1: inv = y % 2 === 0; break;
          case 2: inv = x % 3 === 0; break;
          case 3: inv = (x + y) % 3 === 0; break;
          case 4: inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
          case 5: inv = ((x * y) % 2) + ((x * y) % 3) === 0; break;
          case 6: inv = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; break;
          default: inv = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
        }
        if (!fn[y][x] && inv) m[y][x] = !m[y][x];
      }
    }
    function penalty() {
      var p = 0, x, y, run, k, dark = 0;
      function lines(get) {
        for (var a = 0; a < size; a++) {
          run = 1;
          for (var b = 1; b <= size; b++) {
            if (b < size && get(a, b) === get(a, b - 1)) run++;
            else { if (run >= 5) p += run - 2; run = 1; }
          }
          for (b = 0; b + 7 <= size; b++) {
            var s = "";
            for (k = 0; k < 7; k++) s += get(a, b + k) ? "1" : "0";
            if (s === "1011101") {
              var before = b >= 4 && !get(a, b - 1) && !get(a, b - 2) && !get(a, b - 3) && !get(a, b - 4);
              var after = b + 11 <= size && !get(a, b + 7) && !get(a, b + 8) && !get(a, b + 9) && !get(a, b + 10);
              var edgeB = b < 4, edgeA = b + 11 > size;
              if (before || after || edgeB || edgeA) p += 40;
            }
          }
        }
      }
      lines(function (a, b) { return m[a][b]; });
      lines(function (a, b) { return m[b][a]; });
      for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) {
        var c = m[y][x];
        if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3;
      }
      for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (m[y][x]) dark++;
      var total = size * size;
      p += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
      return p;
    }
    var best = 0, bestP = Infinity;
    for (var k = 0; k < 8; k++) {
      applyMask(k); drawFormat(k);
      var pp = penalty();
      if (pp < bestP) { bestP = pp; best = k; }
      applyMask(k);
    }
    applyMask(best); drawFormat(best);
    return m;
  }

  function svg(text, opt) {
    opt = opt || {};
    var m = matriks(text), q = 4, n = m.length + q * 2, d = "";
    for (var y = 0; y < m.length; y++) for (var x = 0; x < m.length; x++)
      if (m[y][x]) d += "M" + (x + q) + " " + (y + q) + "h1v1h-1z";
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + " " + n + '" shape-rendering="crispEdges"' +
      (opt.label ? ' role="img" aria-label="' + opt.label + '"' : ' aria-hidden="true"') +
      '><rect width="' + n + '" height="' + n + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }

  var api = { crc16: crc16, valid: valid, dinamis: dinamis, matriks: matriks, svg: svg };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CFQRIS = api;
})(this);
