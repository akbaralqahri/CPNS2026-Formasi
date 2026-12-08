/* Statistik page: renders data/statistik.json (made by pipeline/statistik.py). */
(function () {
  "use strict";
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = x => Math.round(x).toLocaleString("id-ID");
  const r1 = x => x.toFixed(1).replace(".", ",");
  const pc = x => x < 1 ? "<1" : fmt(x);
  const BL = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  // ISO strings are already in WIB (+07:00): read the parts as written
  const tgl = (iso, year = true) => { const [y, m, d] = iso.slice(0, 10).split("-"); return `${+d} ${BL[+m - 1]}${year ? " " + y : ""}`; };
  const jam = iso => iso.slice(11, 16).replace(":", ".") + " WIB";
  const SHOW = 10;
  let S, jalur;

  const href = p => "./?" + new URLSearchParams(Object.assign({ jalur }, p)).toString();
  const logo = x => `<span class="lg">${x.logo ? `<img src="logo/${esc(x.logo)}.webp" alt="" loading="lazy">` : `<i>${esc((x.s || "").slice(0, 3))}</i>`}</span>`;
  // one ranked row; x: {s, v, ...}; o: {max, sub, val, link, withLogo, cls, tag, mark}
  function row(x, i, o, liCls) {
    const w = Math.max(1.5, x.v / o.max * 100).toFixed(1);
    const mark = o.mark != null ? `<u style="left:${(o.mark / o.max * 100).toFixed(1)}%"></u>` : "";
    const inner = `<span class="no">${i + 1}</span>${o.withLogo ? logo(x) : ""}<span class="nm"><b>${esc(x.s)}${o.tag ? o.tag(x) : ""}</b>${o.sub ? `<small>${o.sub(x)}</small>` : ""}</span><span class="tk"><i style="width:${w}%"></i>${mark}</span><span class="v">${o.val ? o.val(x) : fmt(x.v)}</span>`;
    const cls = `rr${o.withLogo ? " wl" : ""}${o.cls ? " " + o.cls(x) : ""}`;
    const link = o.link && o.link(x);
    const tip = link ? `Lihat formasi ${x.s}` : "";
    return `<li${liCls ? ` class="${liCls}"` : ""}>${link ? `<a class="${cls}" href="${esc(link)}" title="${esc(tip)}">${inner}</a>` : `<div class="${cls}">${inner}</div>`}</li>`;
  }
  // list with a "show all" toggle; in a two-column (.cm) list rows run top-to-bottom
  function list(el, btn, items, o) {
    const open = btn && btn.dataset.open === "1";
    const shown = btn && !open ? items.slice(0, SHOW) : items;
    const half = Math.ceil(shown.length / 2), cm = el.classList.contains("cm");
    if (cm) el.style.gridTemplateRows = `repeat(${half}, auto)`;
    el.innerHTML = shown.map((x, i) => row(x, x._i ?? i, o, cm && (i === 0 || i === half) ? "top" : "")).join("");
    if (btn) {
      btn.hidden = items.length <= SHOW;
      btn.textContent = open ? "Tampilkan lebih sedikit" : `Tampilkan semua ${items.length}`;
      btn.onclick = () => { btn.dataset.open = open ? "0" : "1"; list(el, btn, items, o); };
    }
  }
  function seg(el, opts, cur, on) {
    el.innerHTML = opts.map(([v, t]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${v === cur}">${esc(t)}</button>`).join("");
    el.onclick = e => { const b = e.target.closest("button"); if (!b) return; el.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); on(b.dataset.v); };
  }

  function figs() {
    const P = S.persaingan;
    const f = [["", fmt(S.kebutuhan), "kebutuhan (kursi)"], ["", fmt(S.formasi), "formasi"], ["", S.instansi_n, "instansi"]];
    if (P) f.push(["", fmt(P.pelamar), `pelamar per ${tgl(P.per, false)}`], ["hot", r1(P.rata), "pelamar per kursi"]);
    $("#sFigs").innerHTML = f.map(([c, b, s]) => `<div class="f ${c}"><b>${b}</b><span>${s}</span></div>`).join("");
    $("#sUpd").textContent = `Data formasi ${tgl(S.updated)}, ${jam(S.updated)}` + (P ? ` · pelamar BKN ${tgl(P.per)}, ${jam(P.per)}` : "");
  }

  function trendSvg(P) {
    const R = P.riwayat.filter(r => r.rata != null);
    const W = 520, H = 170, L = 16, Rr = 16, T = 26, B = 28;
    const max = Math.max(...R.map(r => r.rata)) * 1.12;
    const x = i => R.length === 1 ? W / 2 : L + i * (W - L - Rr) / (R.length - 1);
    const y = v => T + (H - T - B) * (1 - v / max);
    const pts = R.map((r, i) => [x(i), y(r.rata)]);
    const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const area = `${line} L${pts[pts.length - 1][0].toFixed(1)} ${H - B} L${pts[0][0].toFixed(1)} ${H - B} Z`;
    const anc = i => R.length > 1 && i === 0 ? "start" : R.length > 1 && i === R.length - 1 ? "end" : "middle";
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rata-rata pelamar per kursi: ${R.map(r => `${tgl(r.per)} ${r1(r.rata)}`).join(", ")}">
      <line class="gd" x1="0" x2="${W}" y1="${H - B}" y2="${H - B}"/>
      <path class="ar" d="${area}"/><path class="ln" d="${line}"/>
      ${pts.map((p, i) => `<g><title>${tgl(R[i].per)}, ${jam(R[i].per)}: ${r1(R[i].rata)} pelamar per kursi (${fmt(R[i].pelamar)} pelamar)</title>
        <circle class="pt" cx="${p[0]}" cy="${p[1]}" r="5"/>
        <text class="vl" x="${p[0]}" y="${p[1] - 11}" text-anchor="${anc(i)}">${r1(R[i].rata)}</text>
        <text class="xl" x="${p[0]}" y="${H - B + 18}" text-anchor="${anc(i)}">${tgl(R[i].per, false)}</text></g>`).join("")}
    </svg>`;
  }

  function persaingan() {
    const P = S.persaingan;
    if (!P) { $("#persaingan").hidden = true; document.querySelector('.st-nav a[href="#persaingan"]').hidden = true; return; }
    const lama = P.per_lama ? tgl(P.per_lama, false) : "";
    $("#pPers").textContent = `Berapa orang yang memperebutkan tiap kursi di ${P.instansi} instansi, menurut rilis pelamar BKN ${tgl(P.per, false)}.`;
    const growth = P.pelamar_lama ? `<span class="up">+${fmt((P.pelamar / P.pelamar_lama - 1) * 100)}%</span> sejak ${lama}` : "";
    $("#sumPers").innerHTML = `
      <div class="big"><b>${r1(P.rata)}</b><span>pelamar per kursi</span><p>${P.rata_lama ? `Naik dari ${r1(P.rata_lama)} pada ${lama}.` : ""} Rata-rata ${P.instansi} instansi.</p></div>
      <div class="tr-c"><p class="lab">Dari rilis ke rilis</p><div class="tr">${trendSvg(P)}</div></div>
      <div class="cnt">
        <div><b>${fmt(P.pelamar)}</b><span>pelamar ${growth}</span></div>
        <div><b>${fmt(P.submit)}</b><span>sudah submit (${fmt(P.submit / P.pelamar * 100)}%)</span><div class="meter"><i style="width:${(P.submit / P.pelamar * 100).toFixed(1)}%"></i></div></div>
      </div>`;
    $("#avgLbl").innerHTML = `<em style="left:${(P.rata / P.rows[0].v * 100).toFixed(1)}%"><i></i>rata-rata ${r1(P.rata)}</em>`;
    const o = {
      max: P.rows[0].v, mark: P.rata, withLogo: true, val: x => r1(x.v),
      sub: x => `${fmt(x.p)} pelamar · ${fmt(x.k)} kursi` + (x.vo != null && lama ? ` · ${lama}: ${r1(x.vo)}` : ""),
      tag: x => x.vo == null && lama ? `<span class="tag">BARU</span>` : "",
      cls: x => x.v < P.rata ? "lo" : "",
      link: x => href({ instansi: x.slug }),
    };
    const draw = mode => {
      const asc = mode === "longgar";
      const items = (asc ? [...P.rows].reverse() : P.rows).map((x, i) => Object.assign({}, x, { _i: i }));
      $("#mPers").dataset.open = "0";
      list($("#lPers"), $("#mPers"), items, o);
    };
    seg($("#segPers"), [["ketat", "Paling ketat"], ["longgar", "Paling longgar"]], "ketat", draw);
    draw("ketat");
  }

  function instansi() {
    const D = S.dominan, I = S.instansi;
    $("#pInst").textContent = `${fmt(S.kebutuhan)} kursi tersebar di ${S.instansi_n} instansi.` + (D ? ` ${D.s} sendiri membuka ${pc(D.pct)}% di antaranya.` : "");
    if (I.length) {
      const rest = S.kebutuhan - I[0].v;
      $("#shInst").innerHTML = `<div class="sl"><span><b>${esc(I[0].s)}</b> ${pc(I[0].pct)}%</span><span>${I.length - 1} instansi lain <b>${pc(rest / S.kebutuhan * 100)}%</b></span></div>
        <div class="sb" role="img" aria-label="Porsi kursi: ${esc(I[0].s)} ${pc(I[0].pct)}%, ${I.length - 1} instansi lain ${pc(rest / S.kebutuhan * 100)}%">${I.map(x => `<i style="flex:${x.v} 1 0" title="${esc(x.s)}: ${fmt(x.v)} kursi (${pc(x.pct)}%)"></i>`).join("")}</div>`;
    }
    list($("#lInst"), $("#mInst"), I, {
      max: I[0].v, withLogo: true,
      sub: x => `${fmt(x.f)} formasi · ${pc(x.pct)}% kursi`,
      link: x => href({ instansi: x.slug }),
    });
  }

  function dibuka() {
    const D = S.dominan;
    const draw = v => {
      const J = S.jurusan[v], B = S.jabatan[v];
      $("#fDib").textContent = v === "semua" && D ? `${D.s} membuka ${fmt(D.v)} kursi dan menerima banyak jurusan sekaligus, jadi jurusan dan jabatannya mendominasi peringkat. Pilih "Tanpa ${D.s}" untuk melihat peringkat tanpa pengaruh itu.` : `Peringkat tanpa formasi ${D ? D.s : "instansi terbesar"}.`;
      $("#mJur").dataset.open = "0"; $("#mJab").dataset.open = "0";
      list($("#lJur"), $("#mJur"), J, { max: J[0].v, sub: x => x.f ? `${fmt(x.f)} formasi` : "", link: x => href({ jurusan: "~" + x.q }) });
      list($("#lJab"), $("#mJab"), B, { max: B[0].v, sub: x => esc(x.inst.join(", ")) + (x.lain ? ` +${x.lain} lainnya` : ""), link: x => href({ jabatan: x.s }) });
    };
    seg($("#segDib"), [["semua", "Semua instansi"], ["tanpa_dominan", `Tanpa ${D ? D.s : "instansi terbesar"}`]], "semua", draw);
    draw("semua");
  }

  function jenjang() {
    const L = S.jenjang, m = Math.max(...L.map(l => l.kebutuhan));
    const draw = nama => {
      const l = L.find(x => x.nama === nama);
      $("#pLv").innerHTML = `<b>${fmt(l.formasi)}</b> formasi di <b>${l.instansi}</b> instansi menerima lulusan ${esc(l.nama)}, total <b>${fmt(l.kebutuhan)}</b> kursi.`;
      list($("#lLvJ"), null, l.jurusan, { max: l.jurusan[0].v, link: x => x.q ? href({ jurusan: "~" + x.q, jenjang: l.param }) : href({ jenjang: l.param }) });
      list($("#lLvI"), null, l.inst, { max: l.inst[0].v, withLogo: true, link: x => href({ instansi: x.slug, jenjang: l.param }) });
    };
    const start = L.find(l => l.nama === "S-1") ? "S-1" : L[0].nama;
    const el = $("#lLv");
    el.innerHTML = L.map(l => `<button type="button" data-v="${esc(l.nama)}" aria-pressed="${l.nama === start}"><span class="n">${esc(l.nama)}</span><b>${fmt(l.kebutuhan)}</b><small>kursi · ${fmt(l.formasi)} formasi</small><span class="tk"><i style="width:${Math.max(3, l.kebutuhan / m * 100).toFixed(1)}%"></i></span></button>`).join("");
    el.onclick = e => { const b = e.target.closest("button"); if (!b) return; el.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); draw(b.dataset.v); };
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
    figs(); persaingan(); instansi(); dibuka(); jenjang(); navSpy();
    if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }).catch(() => { $("#sUpd").textContent = "Data statistik gagal dimuat. Coba muat ulang halaman."; });
})();
