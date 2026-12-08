/* Statistik page: renders data/statistik.json (made by pipeline/statistik.py). */
(function () {
  "use strict";
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = x => Math.round(x).toLocaleString("id-ID");
  const r1 = x => x.toFixed(1).replace(".", ",");
  const BL = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  // ISO strings are already in WIB (+07:00): read the parts as written
  const tgl = (iso, year = true) => { const [y, m, d] = iso.slice(0, 10).split("-"); return `${+d} ${BL[+m - 1]}${year ? " " + y : ""}`; };
  const jam = iso => iso.slice(11, 16).replace(":", ".") + " WIB";
  const SHOW = 10;
  let S, jalur;

  const href = p => "./?" + new URLSearchParams(Object.assign({ jalur }, p)).toString();
  const logo = x => `<span class="lg">${x.logo ? `<img src="logo/${esc(x.logo)}.webp" alt="" loading="lazy">` : `<i>${esc((x.s || "").slice(0, 3))}</i>`}</span>`;
  // one ranked row; x: {s, v, ...}; o: {max, sub, val, unit, link, withLogo, cls, tag}
  function row(x, i, o) {
    const inner = `<span class="no">${i + 1}</span>${o.withLogo ? logo(x) : ""}<span class="nm"><b>${esc(x.s)}${o.tag ? o.tag(x) : ""}</b>${o.sub ? `<small>${o.sub(x)}</small>` : ""}<span class="tk"><i style="width:${Math.max(2, x.v / o.max * 100).toFixed(1)}%"></i></span></span><span class="v">${o.val ? o.val(x) : fmt(x.v)}<small>${o.unit}</small></span>`;
    const cls = `rr${o.withLogo ? "" : " nl"}${o.cls ? " " + o.cls(x) : ""}`;
    const link = o.link && o.link(x);
    return `<li>${link ? `<a class="${cls}" href="${esc(link)}" title="Lihat formasinya">${inner}</a>` : `<div class="${cls}">${inner}</div>`}</li>`;
  }
  // list with a "show all" toggle
  function list(el, btn, items, o, extra) {
    const open = btn && btn.dataset.open === "1";
    const shown = btn && !open ? items.slice(0, SHOW) : items;
    el.innerHTML = (extra ? extra(shown, o) : shown.map((x, i) => row(x, i, o)).join(""));
    if (btn) {
      btn.hidden = items.length <= SHOW;
      btn.textContent = open ? "Tampilkan lebih sedikit" : `Tampilkan semua (${items.length})`;
      btn.onclick = () => { btn.dataset.open = open ? "0" : "1"; list(el, btn, items, o, extra); };
    }
  }
  function seg(el, opts, cur, on) {
    el.innerHTML = opts.map(([v, t]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${v === cur}">${esc(t)}</button>`).join("");
    el.onclick = e => { const b = e.target.closest("button"); if (!b) return; el.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); on(b.dataset.v); };
  }

  function figs() {
    const P = S.persaingan;
    const f = [["acc", fmt(S.kebutuhan), "kebutuhan (kursi)"], ["", fmt(S.formasi), "formasi"], ["", S.instansi_n, "instansi"]];
    if (P) f.push(["", fmt(P.pelamar), `pelamar per ${tgl(P.per, false)}`], ["hot", r1(P.rata), "pelamar per kursi"]);
    $("#sFigs").innerHTML = f.map(([c, b, s]) => `<div class="f ${c}"><b>${b}</b><span>${s}</span></div>`).join("");
    $("#sUpd").textContent = `Data formasi ${tgl(S.updated)}, ${jam(S.updated)}` + (P ? ` · pelamar BKN ${tgl(P.per)}, ${jam(P.per)}` : "");
  }

  function trend(P) {
    const R = P.riwayat.filter(r => r.rata != null);
    const W = 520, H = 210, L = 24, Rr = 24, T = 30, B = 34;
    const max = Math.max(...R.map(r => r.rata)) * 1.15;
    const x = i => R.length === 1 ? W / 2 : L + i * (W - L - Rr) / (R.length - 1);
    const y = v => T + (H - T - B) * (1 - v / max);
    const pts = R.map((r, i) => [x(i), y(r.rata)]);
    const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const area = `${line} L${pts[pts.length - 1][0].toFixed(1)} ${H - B} L${pts[0][0].toFixed(1)} ${H - B} Z`;
    const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rata-rata pelamar per kursi: ${R.map(r => `${tgl(r.per)} ${r1(r.rata)}`).join(", ")}">
      <line class="gd" x1="0" x2="${W}" y1="${H - B}" y2="${H - B}"/>
      <path class="ar" d="${area}"/><path class="ln" d="${line}"/>
      ${pts.map((p, i) => `<g><title>${tgl(R[i].per)}, ${jam(R[i].per)}: ${r1(R[i].rata)} pelamar per kursi (${fmt(R[i].pelamar)} pelamar)</title>
        <circle class="pt" cx="${p[0]}" cy="${p[1]}" r="5.5"/>
        <text class="vl" x="${p[0]}" y="${p[1] - 12}" text-anchor="${i === 0 && R.length > 1 ? "start" : i === R.length - 1 && R.length > 1 ? "end" : "middle"}">${r1(R[i].rata)}</text>
        <text class="xl" x="${p[0]}" y="${H - B + 20}" text-anchor="${i === 0 && R.length > 1 ? "start" : i === R.length - 1 && R.length > 1 ? "end" : "middle"}">${tgl(R[i].per, false)}</text></g>`).join("")}
    </svg>`;
    const pct = (a, b) => b ? `+${fmt((a / b - 1) * 100)}%` : "";
    $("#cTrend").innerHTML = `<div class="tr">${svg}</div><div class="tr-row">
      <div><b>${fmt(P.pelamar)}</b><span>pelamar ${P.pelamar_lama ? `· <span class="up">${pct(P.pelamar, P.pelamar_lama)}</span> sejak ${tgl(P.per_lama, false)}` : ""}</span></div>
      <div><b class="gd2">${fmt(P.submit)}</b><span>sudah submit (${fmt(P.submit / P.pelamar * 100)}%)</span></div></div>`;
    $("#fTrend").textContent = `Tiap titik adalah satu rilis BKN. Dihitung dengan kebutuhan instansi saat ini, dari ${P.instansi} instansi yang datanya dirilis.`;
  }

  function persaingan() {
    const P = S.persaingan;
    if (!P) { $("#persaingan").hidden = true; document.querySelector('.st-nav a[href="#persaingan"]').hidden = true; return; }
    $("#pPers").textContent = `${fmt(P.pelamar)} pelamar memilih formasi di ${P.instansi} instansi, rata-rata ${r1(P.rata)} orang untuk tiap kursi.`
      + (P.rata_lama ? ` Naik dari ${r1(P.rata_lama)} pada ${tgl(P.per_lama, false)}.` : "");
    trend(P);
    const max = P.rows[0].v;
    const o = {
      max, withLogo: true, unit: "per kursi", val: x => r1(x.v),
      sub: x => `${fmt(x.p)} pelamar · ${fmt(x.k)} kursi` + (x.vo != null && P.per_lama ? ` · ${tgl(P.per_lama, false)}: ${r1(x.vo)}` : ""),
      tag: x => x.vo == null && P.per_lama ? `<span class="tag">BARU</span>` : "",
      cls: x => x.v < P.rata ? "lo" : "",
      link: x => href({ instansi: x.slug }),
    };
    const withAvg = (shown, o, asc) => {
      let out = "", done = false;
      shown.forEach((x, i) => {
        const past = asc ? x.v > P.rata : x.v < P.rata;
        if (!done && past) { out += `<li class="avg"><span></span><span>Rata-rata semua instansi</span><b>${r1(P.rata)}</b></li>`; done = true; }
        out += row(x, x._i, o);
      });
      return out;
    };
    const draw = mode => {
      const asc = mode === "longgar";
      const items = (asc ? [...P.rows].reverse() : P.rows).map((x, i) => Object.assign({}, x, { _i: i }));
      list($("#lPers"), $("#mPers"), items, o, (shown, o) => withAvg(shown, o, asc));
    };
    $("#lPers").classList.add("hot");
    seg($("#segPers"), [["ketat", "Paling ketat"], ["longgar", "Paling longgar"]], "ketat", draw);
    draw("ketat");
  }

  function instansi() {
    const D = S.dominan;
    $("#pInst").textContent = `${fmt(S.kebutuhan)} kebutuhan di ${S.instansi_n} instansi.` + (D ? ` ${D.s} sendiri memegang ${fmt(D.pct)}% dari semuanya.` : "");
    list($("#lInst"), $("#mInst"), S.instansi, {
      max: S.instansi[0].v, withLogo: true, unit: "kebutuhan",
      sub: x => `${fmt(x.f)} formasi · ${x.pct < 1 ? "<1" : fmt(x.pct)}% dari semua kursi`,
      link: x => href({ instansi: x.slug }),
    });
  }

  function jurusan() {
    const D = S.dominan, J = S.jurusan;
    const draw = v => {
      const items = J[v];
      $("#tJur").textContent = v === "semua" ? "Semua instansi" : `Di luar ${D.s}`;
      $("#fJur").textContent = v === "semua" && D ? `${D.s} menerima banyak jurusan sekaligus untuk ${fmt(D.v)} kebutuhannya, jadi jurusan yang diterima ${D.s} ikut terangkat. Pilih "Tanpa ${D.s}" untuk melihat peringkat tanpa pengaruh itu.` : "";
      $("#mJur").dataset.open = "0";
      list($("#lJur"), $("#mJur"), items, {
        max: items[0].v, unit: "kebutuhan",
        sub: x => x.f ? `${fmt(x.f)} formasi` : "",
        link: x => href({ jurusan: "~" + x.q }),
      });
    };
    seg($("#segJur"), [["semua", "Semua instansi"], ["tanpa_dominan", `Tanpa ${D ? D.s : "instansi terbesar"}`]], "semua", draw);
    draw("semua");
  }

  function jabatan() {
    const D = S.dominan, J = S.jabatan;
    const draw = v => {
      const items = J[v];
      $("#tJab").textContent = v === "semua" ? "Semua instansi" : `Di luar ${D.s}`;
      $("#mJab").dataset.open = "0";
      list($("#lJab"), $("#mJab"), items, {
        max: items[0].v, unit: "kebutuhan",
        sub: x => esc(x.inst.join(", ")) + (x.lain ? ` +${x.lain} instansi lain` : ""),
        link: x => href({ jabatan: x.s }),
      });
    };
    seg($("#segJab"), [["semua", "Semua instansi"], ["tanpa_dominan", `Tanpa ${D ? D.s : "instansi terbesar"}`]], "semua", draw);
    draw("semua");
  }

  function jenjang() {
    const L = S.jenjang, m = Math.max(...L.map(l => l.kebutuhan));
    $("#lLv").innerHTML = L.map(l => `<li><b>${esc(l.nama)}</b><span class="tk"><i style="width:${Math.max(3, l.kebutuhan / m * 100).toFixed(1)}%"></i></span><span class="v">${fmt(l.kebutuhan)}<small>${fmt(l.formasi)} formasi</small></span></li>`).join("");
    const draw = nama => {
      const l = L.find(x => x.nama === nama);
      $("#pLv").innerHTML = `<b>${fmt(l.formasi)}</b> formasi di <b>${l.instansi}</b> instansi menerima lulusan ${esc(l.nama)}, total <b>${fmt(l.kebutuhan)}</b> kebutuhan.`;
      $("#lLvJ").innerHTML = l.jurusan.map((x, i) => row(x, i, { max: l.jurusan[0].v, unit: "kebutuhan", link: x => x.q ? href({ jurusan: "~" + x.q, jenjang: l.param }) : href({ jenjang: l.param }) })).join("");
      $("#lLvI").innerHTML = l.inst.map((x, i) => row(x, i, { max: l.inst[0].v, unit: "kebutuhan", withLogo: true, link: x => href({ instansi: x.slug, jenjang: l.param }) })).join("");
    };
    const start = L.find(l => l.nama === "S-1") ? "S-1" : L[0].nama;
    seg($("#segLv"), L.map(l => [l.nama, l.nama]), start, draw);
    draw(start);
  }

  // highlight the section in view
  function navSpy() {
    const links = [...document.querySelectorAll(".st-nav a")];
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) links.forEach(a => a.setAttribute("aria-current", a.getAttribute("href") === "#" + e.target.id));
    }), { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll(".sx").forEach(s => io.observe(s));
  }

  fetch("data/statistik.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
    S = d; jalur = d.jalur_slug;
    figs(); persaingan(); instansi(); jurusan(); jabatan(); jenjang(); navSpy();
    if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }).catch(() => { $("#sUpd").textContent = "Data statistik gagal dimuat. Coba muat ulang halaman."; });
})();
