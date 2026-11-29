(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const fmt = n => n.toLocaleString("id-ID");
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ico = (id, cls = "i") => `<svg class="${cls}"><use href="#i-${id}"/></svg>`;
  const SSCASN = "https://sscasn.bkn.go.id/daftar-formasi/";
  const EV_SHORT = { "Seleksi CASN Nasional 2026": "CASN Nasional", "Seleksi CASN Sekolah Rakyat 2026": "Sekolah Rakyat", "Seleksi CASN Guru Agama Sekolah Rakyat 2026": "Guru Agama SR" };
  const INST = {
    "Badan Gizi Nasional": ["BGN", "BGN", "bgn"], "Badan Pemeriksa Keuangan": ["BPK", "BPK", "bpk"], "Badan Pengawasan Keuangan dan Pembangunan": ["BPKP", "BPKP", "bpkp"],
    "Badan Siber dan Sandi Negara": ["BSSN", "BSSN", "bssn"], "Kejaksaan Republik Indonesia": ["JKS", "Kejaksaan", "kejaksaan"], "Kementerian Hak Asasi Manusia": ["HAM", "Kemen HAM", "kemenham"],
    "Kementerian Hukum": ["KUM", "Kemenkum", "kemenkum"], "Kementerian Kehutanan": ["HUT", "Kemenhut", "kemenhut"], "Kementerian Kelautan dan Perikanan": ["KKP", "KKP", "kkp"],
    "Kementerian Koperasi": ["KOP", "Kemenkop", "kemenkop"], "Kepolisian Negara": ["POL", "Polri", "polri"], "Mahkamah Agung RI": ["MA", "Mahkamah Agung", "ma"], "Kementerian Sosial": ["SOS", "Kemensos", "kemensos"],
  };
  // Instansi names/logos come from the data file (pipeline/kamus/instansi.json); INST is only a fallback.
  const info = n => (D && D.instansi_info && D.instansi_info[n]) || {};
  const short = n => info(n).singkat || (INST[n] || [n.slice(0, 3).toUpperCase(), n])[1];
  const mono = n => (INST[n] || [n.slice(0, 3).toUpperCase()])[0];
  const logoFile = n => info(n).logo || INST[n]?.[2];
  const logo = n => logoFile(n) ? `<span class="logo"><img src="logo/${esc(logoFile(n))}.webp" alt="" loading="lazy" decoding="async"></span>` : `<span class="logo txt">${esc(mono(n))}</span>`;

  // ---------- appearance: palette + light/dark ----------
  const SWATCH = {"tosca": {"light": {"bg": "#F2F5F4", "surface": "#FFFFFF", "accent": "#0B6B5D", "soft": "#D9EEE8", "a2": "#0B8A6F", "a3": "#0B6B5D"}, "dark": {"bg": "#0D1413", "surface": "#141E1C", "accent": "#4CB9A4", "soft": "#163632", "a2": "#34A089", "a3": "#4CB9A4"}}, "biru": {"light": {"bg": "#F2F5FA", "surface": "#FFFFFF", "accent": "#1F4FA3", "soft": "#DCE6F8", "a2": "#2E64C8", "a3": "#1F4FA3"}, "dark": {"bg": "#0B111D", "surface": "#121A29", "accent": "#7FA8F2", "soft": "#1A2A4C", "a2": "#5B8DEB", "a3": "#7FA8F2"}}, "merah": {"light": {"bg": "#F8F4F4", "surface": "#FFFFFF", "accent": "#A5182C", "soft": "#F7DFE2", "a2": "#C42B3F", "a3": "#A5182C"}, "dark": {"bg": "#140D0E", "surface": "#1D1415", "accent": "#F2828F", "soft": "#3E1B21", "a2": "#E0596A", "a3": "#F2828F"}}, "ungu": {"light": {"bg": "#F5F3FA", "surface": "#FFFFFF", "accent": "#5232A8", "soft": "#E8E1F8", "a2": "#6A48C9", "a3": "#5232A8"}, "dark": {"bg": "#100D18", "surface": "#181423", "accent": "#B09CF5", "soft": "#2C2350", "a2": "#9277E8", "a3": "#B09CF5"}}, "sunset": {"light": {"bg": "#FBF6F2", "surface": "#FFFFFF", "accent": "#A8620C", "soft": "#FAEBD3", "a2": "#D24A2A", "a3": "#0E8C7A"}, "dark": {"bg": "#120B0A", "surface": "#1E1614", "accent": "#F6C453", "soft": "#3A2D1C", "a2": "#FF7A59", "a3": "#5EEAD4"}}, "royal": {"light": {"bg": "#F8F5FB", "surface": "#FFFFFF", "accent": "#9C6A12", "soft": "#F6ECD6", "a2": "#6A45D3", "a3": "#C93582"}, "dark": {"bg": "#10091C", "surface": "#1A1220", "accent": "#F5C96A", "soft": "#362A2A", "a2": "#A78BFA", "a3": "#F472B6"}}, "aurora": {"light": {"bg": "#F3F6FA", "surface": "#FFFFFF", "accent": "#9A6E0E", "soft": "#F5EBD2", "a2": "#1F6AC8", "a3": "#0B8A7C"}, "dark": {"bg": "#06101C", "surface": "#111A25", "accent": "#E2B84B", "soft": "#2C2F2A", "a2": "#4DA3FF", "a3": "#2DD4BF"}}, "ocean": {"light": {"bg": "#F1F8FA", "surface": "#FFFFFF", "accent": "#0A7C92", "soft": "#D6EEF3", "a2": "#2C67CC", "a3": "#4F8A0E"}, "dark": {"bg": "#04131A", "surface": "#0D1D24", "accent": "#22D3EE", "soft": "#10353E", "a2": "#60A5FA", "a3": "#A3E635"}}};
  const PAL_INFO = {
    tosca: ["Tosca", "Hijau tosca yang tenang, nyaman dibaca lama"], biru: ["Biru Samudra", "Biru formal yang akrab dengan situs instansi"],
    merah: ["Merah Putih", "Aksen merah, terasa nasional dan tegas"], ungu: ["Ungu Nila", "Ungu lembut, kesan lebih modern"],
    sunset: ["Sunset Signal", "Emas, koral, dan tosca di langit senja", true], royal: ["Royal Nebula", "Emas, ungu, dan merah muda ala nebula", true],
    aurora: ["Aurora Gold", "Emas, biru, dan tosca di langit malam", true], ocean: ["Ocean Circuit", "Sian, biru, dan hijau limau", true],
  };
  const isSpace = k => !!PAL_INFO[k][2];
  const MODES = [["auto", "auto", "Otomatis"], ["light", "sun", "Terang"], ["dark", "moon", "Gelap"]];
  const root = document.documentElement, hostTheme = "__cfHostTheme" in window ? window.__cfHostTheme : root.getAttribute("data-theme");
  const load = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const DEFAULT_PAL = "sunset";
  const ap = { pal: PAL_INFO[load("cf-palette")] ? load("cf-palette") : DEFAULT_PAL, mode: ["auto", "light", "dark"].includes(load("cf-theme")) ? load("cf-theme") : "auto" };
  function applyAppearance() {
    if (ap.pal === "tosca") root.removeAttribute("data-palette"); else root.setAttribute("data-palette", ap.pal);
    if (isSpace(ap.pal)) root.setAttribute("data-style", "space"); else root.removeAttribute("data-style");
    if (ap.mode === "auto") { if (hostTheme) root.setAttribute("data-theme", hostTheme); else root.removeAttribute("data-theme"); }
    else root.setAttribute("data-theme", ap.mode);
    $("#palName").textContent = PAL_INFO[ap.pal][0];
    const modeBtns = full => MODES.map(([v, ic, label]) => `<button type="button" data-mode="${v}" aria-pressed="${ap.mode === v}" title="${label}">${ico(ic)}<span${full ? "" : ' class="sr"'}>${label}</span></button>`).join("");
    $("#themeSeg").innerHTML = modeBtns(false);
    $("#modesPop").innerHTML = modeBtns(true);
    const opt = k => {
      const s = SWATCH[k] || {};
      const bar = c => isSpace(k) ? `linear-gradient(90deg,${c.accent},${c.a2},${c.a3})` : c.accent;
      const mini = (m, label) => { const c = s[m] || {}; return `<span class="mini" style="background:${c.bg}"><span class="card-s" style="background:${c.surface}"><i style="background:${bar(c)};width:75%"></i><i style="background:${c.soft};width:100%"></i></span><em style="color:${c.accent}">${label}</em></span>`; };
      return `<button type="button" class="palopt" data-pal="${k}" aria-pressed="${ap.pal === k}"><span><b>${PAL_INFO[k][0]}</b><small>${PAL_INFO[k][1]}</small></span><span class="minis">${mini("light", "Terang")}${mini("dark", "Gelap")}</span></button>`;
    };
    const keys = Object.keys(PAL_INFO);
    $("#palList").innerHTML = `<p class="palgroup">Tema portofolio</p>` + keys.filter(isSpace).map(opt).join("")
      + `<p class="palgroup">Palet standar</p>` + keys.filter(k => !isSpace(k)).map(opt).join("");
  }
  const qs = new URLSearchParams(location.search); // ?palette=biru&mode=dark (local review only)
  if (PAL_INFO[qs.get("palette")]) ap.pal = qs.get("palette");
  if (["auto", "light", "dark"].includes(qs.get("mode"))) ap.mode = qs.get("mode");
  applyAppearance();
  const pop = $("#palPop"), palBtn = $("#palBtn");
  const setPop = open => { pop.hidden = !open; palBtn.setAttribute("aria-expanded", String(open)); };
  palBtn.addEventListener("click", e => { e.stopPropagation(); setPop(pop.hidden); });
  document.addEventListener("click", e => {
    const m = e.target.closest("[data-mode]"); if (m) { ap.mode = m.dataset.mode; save("cf-theme", ap.mode); applyAppearance(); return; }
    const p = e.target.closest("[data-pal]"); if (p) { ap.pal = p.dataset.pal; save("cf-palette", ap.pal); applyAppearance(); return; }
    if (!pop.hidden && !e.target.closest(".pal")) setPop(false);
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !pop.hidden) { setPop(false); palBtn.focus(); } });
  const LVL = ["Kab/Kota", "Provinsi", "Wilayah", "Kantor pusat", "Ditentukan instansi", "Belum dipetakan"];
  const MAPEL_KW = {
    "BAHASA INDONESIA": ["BAHASA INDONESIA", "SASTRA INDONESIA"], "BAHASA INGGRIS": ["BAHASA INGGRIS", "SASTRA INGGRIS"],
    "BIMBINGAN KONSELING": ["BIMBINGAN DAN KONSELING", "BIMBINGAN KONSELING", "KONSELING"], "KELAS-SD": ["PGSD", "GURU SEKOLAH DASAR", "PENDIDIKAN GURU SD"],
    "IPA": ["IPA", "ILMU PENGETAHUAN ALAM"], "IPS": ["IPS", "ILMU PENGETAHUAN SOSIAL"], "PENJASORKES": ["OLAHRAGA", "JASMANI", "PENJASKESREK", "PENJASORKES"],
    "PPKN": ["PANCASILA", "KEWARGANEGARAAN", "PKN"], "TIK": ["INFORMATIKA", "ILMU KOMPUTER", "PENDIDIKAN KOMPUTER", "TEKNOLOGI INFORMASI", "TIK"], "SENI BUDAYA": ["SENI"],
    "AGAMA ISLAM": ["AGAMA ISLAM", "PAI", "TARBIYAH"], "AGAMA KRISTEN": ["AGAMA KRISTEN", "TEOLOGI", "KRISTEN"], "AGAMA KATOLIK": ["KATOLIK", "KATEKETIK"],
    "AGAMA HINDU": ["HINDU"], "AGAMA BUDHA": ["BUDDHA", "BUDHA"], "AGAMA KHONGHUCU": ["KHONGHUCU", "KONGHUCU"],
  };
  const KEEP = new Set(["SD", "SDM", "TIK", "PPKN", "IPA", "IPS", "BK", "TI", "II", "III", "IV", "APBN", "PNBP", "BMN", "K3"]);
  const LOWER = new Set(["dan", "di", "atau", "dengan", "pada", "untuk", "yang"]);
  const jabCache = new Map();
  function niceJab(s) {
    if (jabCache.has(s)) return jabCache.get(s);
    const out = s.split(" - ").map(part => part !== part.toUpperCase() ? part : part.toLowerCase().split(/(\s+|\(|\)|\/)/).map((w, i) => {
      const U = w.toUpperCase();
      if (KEEP.has(U)) return U;
      if (i > 0 && LOWER.has(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join("")).join(" – ").replace(/^Guru Ahli Pertama – Guru /, "Guru ").replace(/ Dan Budi Pekerti$/, " dan Budi Pekerti");
    jabCache.set(s, out); return out;
  }
  const PAGE = 30;
  const mqWide = matchMedia("(min-width: 1080px)");

  let D, R = [], C = {}, byId = new Map();
  const st = { chips: [{ type: "text", v: "AKUNTANSI" }], example: true, jenjang: "", usia: null, event: -1, prov: "", kab: "", inst: new Set(), peng: "", jf: "", dis: false, belum: true, tutup: false, sort: "kb", ov: "inst", shown: PAGE, sel: null, pendAll: false };
  const saved = new Set(), cmp = new Set();
  const CMP_MAX = 4;
  try { JSON.parse(localStorage.getItem("cf-saved") || "[]").forEach(x => saved.add(x)); } catch (e) {}
  try { JSON.parse(localStorage.getItem("cf-cmp") || "[]").slice(0, CMP_MAX).forEach(x => cmp.add(x)); } catch (e) {}
  const persist = () => { try { localStorage.setItem("cf-saved", JSON.stringify([...saved])); } catch (e) {} };
  const persistCmp = () => { try { localStorage.setItem("cf-cmp", JSON.stringify([...cmp])); } catch (e) {} };

  // ---------- registration status (from SSCASN schedule) ----------
  const NOW = new Date();
  const dShort = d => d.toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });
  const dLong = d => d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
  // whole calendar days left in WIB: 29 Nov -> 21 Des = 22
  const ymd = d => d.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const daysLeft = b => Math.round((Date.parse(ymd(b)) - Date.parse(ymd(NOW))) / 864e5);
  function regStatus(rk) {
    if (!rk || !rk.daftar_akhir) return { s: "?" };
    const a = rk.daftar_mulai ? new Date(rk.daftar_mulai) : null, b = new Date(rk.daftar_akhir);
    if (NOW > b) return { s: "tutup", a, b };
    if (a && NOW < a) return { s: "belum", a, b };
    return { s: "buka", a, b, sisa: daysLeft(b) };
  }
  function statusTag(r) {
    const x = r.reg;
    if (x.s === "buka") return `<span class="tag open">${ico("cal")}Buka s.d. ${dShort(x.b)}</span>`;
    if (x.s === "tutup") return `<span class="tag closed">Pendaftaran ditutup ${dShort(x.b)}</span>`;
    if (x.s === "belum") return `<span class="tag soon">Dibuka ${dShort(x.a)}</span>`;
    return "";
  }

  // ---------- toast ----------
  let toastT;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600); }

  fetch("data/formasi.json").then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).then(init).catch(e => {
    $("#results").innerHTML = `<div class="empty"><b>Data formasi gagal dimuat</b>${esc(e.message)}. Muat ulang halaman untuk mencoba lagi.</div>`;
  });

  function init(data) {
    D = data;
    const ci = Object.fromEntries(D.cols.map((c, i) => [c, i]));
    R = D.rows.map(a => {
      const o = {}; for (const k in ci) o[k] = a[ci[k]];
      o.jabName = niceJab(D.jab[o.jab]); o.instName = D.inst[o.inst];
      o.isGuru = D.peng[o.peng] === "PPPK Guru";
      if (o.isGuru) {
        const mp = D.mapel && D.mapel[String(o.jab)];
        if (mp) { o.mapel = mp.mapel; o.mapelKw = mp.kata_kunci; }
        else { const m = o.jabName.toUpperCase().match(/.*\bGURU (.+?)( DAN BUDI PEKERTI)?$/); o.mapel = m ? m[1].trim() : ""; o.mapelKw = MAPEL_KW[o.mapel] || [o.mapel]; }
      }
      o.rk = D.rekrutmen && o.rek >= 0 ? D.rekrutmen[o.rek] : null;
      o.reg = regStatus(o.rk);
      byId.set(o.id, o); return o;
    });
    [...cmp].forEach(id => { if (!byId.has(id)) cmp.delete(id); });
    renderDeadline();
    const d = new Date(D.updated);
    $("#updated").textContent = "diperbarui " + d.toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }) + " WIB";
    $("#heroData").textContent = `${fmt(R.length)} formasi · ${fmt(R.reduce((s, r) => s + r.jumlah, 0))} kebutuhan · ${D.events.length} jalur seleksi · ${D.inst.length} instansi`;
    const psetCount = new Array(D.psets.length).fill(0); R.forEach(r => psetCount[r.pset]++);
    C.pnameCount = new Array(D.pnames.length).fill(0); D.psets.forEach((ps, i) => ps.forEach(p => C.pnameCount[p] += psetCount[i]));
    C.pnameUpper = D.pnames.map(s => s.toUpperCase());
    const pc = new Array(D.provs.length).fill(0); R.forEach(r => r.prov.forEach(p => pc[p]++));
    $("#prov").insertAdjacentHTML("beforeend", D.provs.map((p, i) => pc[i] ? `<option value="${i}">${esc(p)}</option>` : "").join(""));
    $("#peng").insertAdjacentHTML("beforeend", D.peng.map((p, i) => `<option value="${i}">${esc(p)}</option>`).join(""));
    $("#jf").insertAdjacentHTML("beforeend", D.jf.map((p, i) => `<option value="${i}">${esc(p.charAt(0) + p.slice(1).toLowerCase())}</option>`).join(""));
    readUrl();
    bind(); syncControls(); renderChips(); render(); renderCmpBar();
    if (qs.get("open") && R.length) { const c = document.querySelector(".card"); if (c) openSheet(c.dataset.id); }
    if (qs.get("pop")) setPop(true);
    if (qs.get("scroll")) document.querySelector(qs.get("scroll"))?.scrollIntoView();
  }

  // ---------- matching ----------
  function eduMatcher() {
    if (!st.chips.length) return null;
    const psetHit = new Map(), texts = [];
    st.chips.forEach(ch => {
      if (ch.type === "name") {
        texts.push(C.pnameUpper[ch.v]);
        D.psets.forEach((ps, i) => { if (!psetHit.has(i) && ps.includes(ch.v)) psetHit.set(i, D.pnames[ch.v]); });
      } else {
        texts.push(ch.v);
        const names = new Set(); C.pnameUpper.forEach((n, i) => { if (n.includes(ch.v)) names.add(i); });
        D.psets.forEach((ps, i) => { if (!psetHit.has(i)) { const f = ps.find(p => names.has(p)); if (f !== undefined) psetHit.set(i, D.pnames[f]); } });
      }
    });
    return r => {
      if (psetHit.has(r.pset)) return { kind: "jurusan", label: psetHit.get(r.pset) };
      if (r.isGuru) for (const t of texts) for (const kw of r.mapelKw) if (kw && (hasWord(t, kw) || (t.length >= 4 && hasWord(kw, t)))) return { kind: "mapel" };
      return null;
    };
  }
  const wordRe = new Map();
  function hasWord(hay, needle) {
    let re = wordRe.get(needle);
    if (!re) { re = new RegExp("(^|[^A-Z])" + needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "($|[^A-Z])"); wordRe.set(needle, re); }
    return re.test(hay);
  }
  const jenjangOk = r => !st.jenjang || (r.grp >= 0 ? D.grps[r.grp] : (r.isGuru ? "Diploma IV | S-1/Sarjana" : "")).includes(st.jenjang);
  function locGroup(r) { // 0 pasti, 1 mungkin, 2 ditentukan instansi, null = keluar
    if (st.prov === "") return r.lvl === 4 ? 2 : 0;
    const p = +st.prov;
    if (st.kab !== "") {
      if (r.lvl === 0 && r.kab === +st.kab) return 0;
      if ((r.lvl === 1 || r.lvl === 2) && r.prov.includes(p)) return 1;
      return r.lvl === 4 ? 2 : null;
    }
    if (r.lvl <= 1 && r.prov.includes(p)) return 0;
    if ((r.lvl === 2 || r.lvl === 3) && r.prov.includes(p)) return 1;
    return r.lvl === 4 ? 2 : null;
  }
  function filterAll() {
    if (st.event === -2) { C.hiddenClosed = 0; return R.filter(r => saved.has(r.id)).map(r => (r._m = { kind: null }, r._g = 0, r)); }
    const em = eduMatcher(), out = [];
    let hidden = 0;
    for (const r of R) {
      const m = em ? em(r) : { kind: null };
      if (!m || !jenjangOk(r)) continue;
      if (st.usia && (st.usia < r.umin || st.usia > r.umax)) continue;
      if (st.dis && !r.dis && D.jf[r.jf] !== "PENYANDANG DISABILITAS") continue;
      if (!st.belum && r.lvl === 4) continue;
      if (st.peng !== "" && r.peng !== +st.peng) continue;
      if (st.jf !== "" && r.jf !== +st.jf) continue;
      const g = locGroup(r); if (g === null) continue;
      if (!st.tutup && r.reg.s === "tutup") { hidden++; continue; }
      r._m = m; r._g = g; out.push(r);
    }
    C.hiddenClosed = hidden;
    return out;
  }

  // ---------- render ----------
  function render() {
    const base = filterAll();
    const evCount = {}; base.forEach(r => evCount[r.event] = (evCount[r.event] || 0) + 1);
    $("#tabs").innerHTML = [`<button type="button" data-ev="-1" aria-pressed="${st.event === -1}">Semua jalur <span class="n">${fmt(st.event === -2 ? 0 : base.length)}</span></button>`]
      .concat(D.events.map((e, i) => `<button type="button" data-ev="${i}" aria-pressed="${st.event === i}">${esc(EV_SHORT[e] || e)} <span class="n">${st.event === -2 ? "" : fmt(evCount[i] || 0)}</span></button>`))
      .concat(`<button type="button" data-ev="-2" aria-pressed="${st.event === -2}">${ico("star")}Tersimpan <span class="n">${saved.size}</span></button>`).join("");
    $("#savedN").textContent = saved.size;
    const inEv = base.filter(r => st.event < 0 || r.event === st.event);
    // instansi chips (count ignores the instansi filter itself)
    const ic = {}; inEv.forEach(r => ic[r.inst] = (ic[r.inst] || 0) + 1);
    const order = D.inst.map((n, i) => i).sort((a, b) => (ic[b] || 0) - (ic[a] || 0) || D.inst[a].localeCompare(D.inst[b]));
    $("#insts").innerHTML = order.map(i => `<button type="button" class="ichip" data-inst="${i}" aria-pressed="${st.inst.has(i)}" ${!ic[i] && !st.inst.has(i) ? "disabled" : ""} title="${esc(D.inst[i])}">${logo(D.inst[i])}${esc(short(D.inst[i]))}<span class="c">${fmt(ic[i] || 0)}</span></button>`).join("");
    renderKab(inEv);
    const rows = inEv.filter(r => !st.inst.size || st.inst.has(r.inst));
    const sorter = { kb: (a, b) => b.jumlah - a.jumlah || b.gmax - a.gmax, gaji: (a, b) => b.gmax - a.gmax || b.jumlah - a.jumlah, az: (a, b) => a.jabName.localeCompare(b.jabName, "id") }[st.sort];
    const groups = [[], [], []]; rows.forEach(r => groups[r._g].push(r)); groups.forEach(g => g.sort(sorter));
    const flat = groups.flat();
    renderOverview(flat, inEv, base);
    ["prov", "kab", "peng", "jf"].forEach(k => $("#" + k).classList.toggle("set", st[k] !== ""));
    const nAct = ["prov", "kab", "peng", "jf"].filter(k => st[k] !== "").length + st.dis + !st.belum + st.tutup;
    $("#factive").textContent = nAct ? `${nAct} aktif` : "";
    writeUrl();
    const closedNote = C.hiddenClosed ? `<p class="footnote closednote">${fmt(C.hiddenClosed)} formasi lain yang cocok tidak ditampilkan karena pendaftarannya sudah ditutup. <button type="button" class="linkbtn" data-showclosed>Tampilkan juga</button></p>` : "";

    if (!flat.length) {
      $("#results").innerHTML = (st.event === -2
        ? `<div class="empty"><b>Belum ada formasi tersimpan</b>Tekan ikon bintang di kartu formasi untuk menyimpannya di sini.</div>`
        : `<div class="empty"><b>Tidak ada formasi yang cocok</b>Coba hapus beberapa filter, atau ketik nama jurusan yang lebih umum.</div>`) + closedNote;
      st.sel = null; renderDetail(); return;
    }
    const pn = st.prov !== "" ? D.provs[+st.prov] : "";
    const kn = st.kab !== "" ? D.kabs[+st.kab] : "";
    const heads = st.prov !== ""
      ? [[`Pasti di ${kn || pn}`, "Lokasi penempatan tercatat di sini."],
         [`Mungkin ditempatkan di ${pn}`, "Formasi tingkat provinsi, wilayah, atau kantor pusat yang mencakup daerah ini. Penempatan pastinya ditentukan instansi."],
         ["Penempatan ditentukan instansi", "Lokasi belum disebut di data SSCASN."]]
      : [null, null, ["Penempatan ditentukan instansi", "Lokasi belum disebut di data SSCASN."]];
    let budget = st.shown, html = "";
    groups.forEach((g, gi) => {
      if (!g.length || budget <= 0) return;
      if (heads[gi] && (gi > 0 || st.prov !== "")) html += `<div class="group-h"><h2>${esc(heads[gi][0])} <span>${fmt(g.length)} formasi</span></h2><p>${esc(heads[gi][1])}</p></div>`;
      html += `<div class="list">${g.slice(0, budget).map(card).join("")}</div>`;
      budget -= g.length;
    });
    if (flat.length > st.shown) html += `<button type="button" class="more" id="more">Tampilkan ${fmt(Math.min(PAGE, flat.length - st.shown))} formasi lagi <span class="num">(${fmt(st.shown)}/${fmt(flat.length)})</span></button>`;
    html += closedNote;
    if (st.prov !== "") html += `<p class="footnote">Sebagian kecil formasi lokasinya belum terpetakan sehingga tidak ikut saat menyaring provinsi.</p>`;
    $("#results").innerHTML = html;
    if (mqWide.matches && (!st.sel || !flat.some(r => r.id === st.sel))) st.sel = flat[0].id;
    markSelected(); renderDetail();
  }

  function renderOverview(flat, inEv, base) {
    const kb = flat.reduce((s, r) => s + r.jumlah, 0);
    const byInst = {}; flat.forEach(r => byInst[r.inst] = (byInst[r.inst] || 0) + r.jumlah);
    $("#fFormasi").textContent = fmt(flat.length);
    $("#fKeb").textContent = fmt(kb);
    $("#fInst").textContent = fmt(Object.keys(byInst).length);
    const gmax = flat.reduce((s, r) => Math.max(s, r.gmax), 0);
    $("#fGaji").textContent = gmax ? "Rp" + (gmax / 1e6).toFixed(1).replace(".", ",") + " jt" : "–";
    const pasti = flat.reduce((s, r) => s + (r.lvl <= 1 ? r.jumlah : 0), 0);
    $("#fPasti").textContent = kb ? Math.round(pasti / kb * 100) + "%" : "–";
    $("#fKhusus").textContent = fmt(flat.filter(r => D.jf[r.jf] !== "UMUM").length);
    let desc;
    if (st.event === -2) desc = "Formasi yang kamu simpan di perangkat ini.";
    else if (!st.chips.length) desc = "Semua jurusan" + (st.jenjang ? ` · jenjang ${esc($("#jenjang").selectedOptions[0].text)}` : "");
    else desc = "Untuk " + st.chips.map(c => `<b>${esc(c.type === "name" ? D.pnames[c.v] : "“" + c.v.toLowerCase() + "”")}</b>`).join(", ")
      + (st.jenjang ? ` · ${esc($("#jenjang").selectedOptions[0].text)}` : "") + (st.usia ? ` · usia ${st.usia}` : "") + (st.prov !== "" ? ` · ${esc(D.provs[+st.prov])}` : "");
    $("#qdesc").innerHTML = (st.example ? `<span class="ex">Contoh</span>` : "") + `<span class="qd">${desc}</span>`
      + (st.event === -2 ? "" : `<button type="button" class="sharebtn" data-share>${ico("share")}Bagikan pencarian</button>`);

    // bars (F6): kebutuhan per instansi / provinsi / jalur. Each bar is a filter shortcut.
    const MODES_OV = {
      inst: { title: "Kebutuhan per instansi", hint: "Klik batang untuk menyaring instansi.", rows: inEv, key: r => [r.inst],
              attr: i => `data-inst="${i}" aria-pressed="${st.inst.has(i)}"`, name: i => `${logo(D.inst[i])}<span>${esc(short(D.inst[i]))}</span>`, full: i => D.inst[i], other: "instansi lain" },
      prov: { title: "Kebutuhan per provinsi", hint: "Hanya formasi yang lokasinya pasti (kab/kota atau provinsi). Klik untuk menyaring.", rows: flat,
              key: r => (r.lvl <= 1 && r.prov.length === 1 ? r.prov : []),
              attr: i => `data-prov="${i}" aria-pressed="${st.prov === String(i)}"`, name: i => `<span>${esc(D.provs[i])}</span>`, full: i => D.provs[i], other: "provinsi lain" },
      ev: { title: "Kebutuhan per jalur", hint: "Klik untuk membuka jalur seleksi itu.", rows: base, key: r => [r.event],
            attr: i => `data-ev="${i}" aria-pressed="${st.event === i}"`, name: i => `<span>${esc(EV_SHORT[D.events[i]] || D.events[i])}</span>`, full: i => D.events[i], other: "jalur lain" },
    };
    const M = MODES_OV[st.ov];
    $("#barsTitle").textContent = M.title;
    $("#barsHint").textContent = M.hint;
    document.querySelectorAll("#barsMode [data-ov]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.ov === st.ov)));
    const all = {}; (st.event === -2 ? flat : M.rows).forEach(r => M.key(r).forEach(k => all[k] = (all[k] || 0) + r.jumlah));
    const ent = Object.entries(all).map(([i, v]) => [+i, v]).sort((a, b) => b[1] - a[1]);
    const top = ent.slice(0, 6), rest = ent.slice(6);
    const max = ent.length ? ent[0][1] : 1;
    let h = top.map(([i, v]) => `<button type="button" class="bar" ${M.attr(i)} title="${esc(M.full(i))}: ${fmt(v)} kebutuhan"><span class="n">${M.name(i)}</span><span class="t"><i style="width:${Math.max(0.6, v / max * 100)}%"></i></span><span class="v">${fmt(v)}</span></button>`).join("");
    if (rest.length) { const rv = rest.reduce((s, [, v]) => s + v, 0); h += `<div class="bar other" title="${rest.length} ${M.other}"><span class="n">${rest.length} ${M.other}</span><span class="t"><i style="width:${Math.max(0.6, rv / max * 100)}%"></i></span><span class="v">${fmt(rv)}</span></div>`; }
    $("#bars").innerHTML = h || `<p class="footnote" style="margin:0">Belum ada data untuk ringkasan ini.</p>`;
  }

  // ---------- deadline banner ----------
  function renderDeadline() {
    const el = $("#deadline");
    const evs = D.events.map((e, i) => {
      const rks = (D.rekrutmen || []).filter(r => r.event === e);
      const b = rks.map(r => r.daftar_akhir && new Date(r.daftar_akhir)).filter(Boolean).sort((x, y) => y - x)[0];
      const a = rks.map(r => r.daftar_mulai && new Date(r.daftar_mulai)).filter(Boolean).sort((x, y) => x - y)[0];
      return { e, i, a, b };
    }).filter(x => x.b);
    if (!evs.length) { el.hidden = true; return; }
    const open = evs.filter(x => NOW <= x.b && (!x.a || NOW >= x.a));
    const closed = evs.filter(x => NOW > x.b);
    let html = "";
    if (open.length) html += open.map(x => { const sisa = daysLeft(x.b); return `${ico("cal")}<span>Pendaftaran <b>${esc(EV_SHORT[x.e] || x.e)}</b> dibuka sampai <b>${dLong(x.b)}</b> · <span class="${sisa <= 7 ? "urgent" : ""}">${sisa <= 0 ? "hari terakhir" : sisa + " hari lagi"}</span></span>`; }).join("<br>");
    else html += `${ico("cal")}<span>Saat ini tidak ada jalur yang sedang membuka pendaftaran.</span>`;
    if (closed.length) html += `<small>Sudah ditutup: ${closed.map(x => `${esc(EV_SHORT[x.e] || x.e)} (${dShort(x.b)})`).join(", ")}. Formasinya disembunyikan secara bawaan.</small>`;
    el.innerHTML = html; el.hidden = false;
  }

  // ---------- shareable URL (F7) ----------
  const evSlug = e => /guru agama/i.test(e) ? "guru-agama" : /sekolah rakyat/i.test(e) ? "sekolah-rakyat" : /nasional/i.test(e) ? "nasional" : e.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const instSlug = i => info(D.inst[i]).logo || String(i);
  function readUrl() {
    const p = new URLSearchParams(location.search);
    const keys = ["jurusan", "jenjang", "usia", "jalur", "prov", "kab", "instansi", "pengadaan", "formasi", "disabilitas", "tanpalokasi", "tutup", "urut"];
    if (!keys.some(k => p.has(k))) return;
    st.example = false;
    st.chips = [];
    (p.get("jurusan") || "").split("|").map(s => s.trim()).filter(Boolean).forEach(s => {
      if (s.startsWith("~")) st.chips.push({ type: "text", v: s.slice(1).toUpperCase() });
      else { const i = C.pnameUpper.indexOf(s.toUpperCase()); if (i >= 0) st.chips.push({ type: "name", v: i }); else st.chips.push({ type: "text", v: s.toUpperCase() }); }
    });
    if (p.get("jenjang")) st.jenjang = p.get("jenjang");
    const u = parseInt(p.get("usia"), 10); if (u >= 15 && u <= 70) st.usia = u;
    const j = p.get("jalur");
    if (j === "tersimpan") st.event = -2; else if (j) { const i = D.events.findIndex(e => evSlug(e) === j); if (i >= 0) st.event = i; }
    if (p.get("prov")) { const i = (D.prov_kode || []).indexOf(p.get("prov")); if (i >= 0) st.prov = String(i); }
    if (p.get("kab") && st.prov !== "") { const i = D.kabs.indexOf(p.get("kab")); if (i >= 0) st.kab = String(i); }
    (p.get("instansi") || "").split(",").filter(Boolean).forEach(s => { const i = D.inst.findIndex((n, k) => instSlug(k) === s); if (i >= 0) st.inst.add(i); });
    if (p.get("pengadaan")) { const i = D.peng.indexOf(p.get("pengadaan")); if (i >= 0) st.peng = String(i); }
    if (p.get("formasi")) { const i = D.jf.indexOf(p.get("formasi").toUpperCase()); if (i >= 0) st.jf = String(i); }
    st.dis = p.get("disabilitas") === "1";
    st.belum = p.get("tanpalokasi") !== "0";
    st.tutup = p.get("tutup") === "1";
    if (["gaji", "az"].includes(p.get("urut"))) st.sort = p.get("urut");
  }
  function buildQuery() {
    if (st.example && st.event === -1 && st.prov === "" && !st.inst.size && !st.jenjang && !st.usia && st.peng === "" && st.jf === "" && !st.dis && st.belum && !st.tutup && st.sort === "kb") return "";
    const p = new URLSearchParams();
    if (st.chips.length) p.set("jurusan", st.chips.map(c => c.type === "name" ? D.pnames[c.v] : "~" + c.v.toLowerCase()).join("|"));
    if (st.jenjang) p.set("jenjang", st.jenjang);
    if (st.usia) p.set("usia", st.usia);
    if (st.event === -2) p.set("jalur", "tersimpan"); else if (st.event >= 0) p.set("jalur", evSlug(D.events[st.event]));
    if (st.prov !== "") p.set("prov", D.prov_kode ? D.prov_kode[+st.prov] : st.prov);
    if (st.kab !== "") p.set("kab", D.kabs[+st.kab]);
    if (st.inst.size) p.set("instansi", [...st.inst].map(instSlug).join(","));
    if (st.peng !== "") p.set("pengadaan", D.peng[+st.peng]);
    if (st.jf !== "") p.set("formasi", D.jf[+st.jf].toLowerCase());
    if (st.dis) p.set("disabilitas", "1");
    if (!st.belum) p.set("tanpalokasi", "0");
    if (st.tutup) p.set("tutup", "1");
    if (st.sort !== "kb") p.set("urut", st.sort);
    return p.toString();
  }
  function writeUrl() {
    const q = buildQuery();
    const url = location.pathname + (q ? "?" + q : "") + location.hash;
    if (url !== location.pathname + location.search + location.hash) { try { history.replaceState(null, "", url); } catch (e) {} }
  }
  function syncControls() {
    $("#jenjang").value = st.jenjang;
    $("#usia").value = st.usia || "";
    $("#prov").value = st.prov;
    $("#peng").value = st.peng;
    $("#jf").value = st.jf;
    $("#sort").value = st.sort;
    $("#fDis").checked = st.dis;
    $("#fBelum").checked = st.belum;
    $("#fTutup").checked = st.tutup;
  }
  async function share() {
    writeUrl();
    const url = location.href;
    const title = "Cari Formasi CASN 2026";
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title, text: "Formasi CASN 2026 yang cocok dengan pencarianku", url }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); toast("Tautan pencarian disalin"); }
    catch (e) { prompt("Salin tautan ini:", url); }
  }

  // ---------- compare (F9) ----------
  function toggleCmp(id) {
    if (cmp.has(id)) cmp.delete(id);
    else if (cmp.size >= CMP_MAX) { toast(`Maksimal ${CMP_MAX} formasi untuk dibandingkan`); return; }
    else cmp.add(id);
    persistCmp();
    document.querySelectorAll(`[data-cmp="${id}"]`).forEach(b => b.setAttribute("aria-pressed", String(cmp.has(id))));
    renderCmpBar();
  }
  function renderCmpBar() {
    const bar = $("#cmpbar");
    bar.hidden = cmp.size === 0;
    document.body.classList.toggle("has-cmpbar", cmp.size > 0);
    $("#cmpText").innerHTML = `<b>${cmp.size}</b> formasi dipilih untuk dibandingkan${cmp.size < 2 ? " · pilih minimal 2" : ""}`;
    $("#cmpOpen").disabled = cmp.size < 2;
  }
  function openCmp() {
    const items = [...cmp].map(id => byId.get(id)).filter(Boolean);
    if (items.length < 2) return;
    const rowsDef = [
      ["Jalur", r => esc(EV_SHORT[D.events[r.event]] || D.events[r.event])],
      ["Pendaftaran", r => statusTag(r) || "–"],
      ["Pengadaan", r => esc(D.peng[r.peng])],
      ["Lokasi", r => `<span class="lvl l${r.lvl}">${LVL[r.lvl]}</span> ${esc(locTxt(r))}`],
      ["Kebutuhan", r => `<b class="num">${fmt(r.jumlah)}</b>`],
      ["Penghasilan / bulan", r => gajiTxt(r, true) || "Tidak dicantumkan"],
      ["Batas usia", r => `${r.umin}–${r.umax} tahun`],
      ["Jenjang", r => esc(r.grp >= 0 ? D.grps[r.grp].replace(/\s*\|\s*/g, " · ") : "Lihat pengumuman")],
      ["Jenis formasi", r => esc(D.jf[r.jf].charAt(0) + D.jf[r.jf].slice(1).toLowerCase())],
      ["Jurusan diterima", r => { const n = D.psets[r.pset].length; return n ? `${n} nama pendidikan` : (r.isGuru ? `Sesuai mapel ${esc((r.mapel || "").toLowerCase())}` : "Tidak dicantumkan"); }],
      ["Dokumen wajib", r => `${(D.rsets[r.req] || []).filter(x => x[1]).length} dokumen`],
      ["Butuh STR", r => r.str ? "Ya" : "Tidak"],
      ["Ramah disabilitas", r => r.dis ? "Ya" : "Tidak"],
      ["Pengumuman", r => r.rk && r.rk.link_pengumuman ? `<a href="${esc(r.rk.link_pengumuman)}" target="_blank" rel="noopener">Buka ${ico("ext")}</a>` : "–"],
    ];
    const head = items.map(r => `<th scope="col"><div class="cmph">${logo(r.instName)}<div><b>${esc(r.jabName)}</b><small>${esc(short(r.instName))}</small></div><button type="button" class="x" data-uncmp="${r.id}" aria-label="Keluarkan dari perbandingan">${ico("x")}</button></div></th>`).join("");
    const body = rowsDef.map(([label, f]) => `<tr><th scope="row">${label}</th>${items.map(r => `<td>${f(r)}</td>`).join("")}</tr>`).join("");
    const dlg = $("#cmpdlg");
    dlg.innerHTML = `<div class="detail cmpwrap"><div class="d-h cmp-h"><div><h2 id="cmpTitle">Bandingkan formasi</h2><p>${items.length} formasi berdampingan</p></div><span></span><div class="acts"><button type="button" class="x" data-close aria-label="Tutup">${ico("x")}</button></div></div>
      <div class="d-b"><div class="cmpscroll"><table class="cmptable"><thead><tr><th scope="col" class="corner"></th>${head}</tr></thead><tbody>${body}</tbody></table></div></div></div>`;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }

  function gajiTxt(r, long) {
    if (!r.gmin) return null;
    return long ? `Rp${fmt(r.gmin)} – Rp${fmt(r.gmax)}` : `${(r.gmin / 1e6).toFixed(1).replace(".", ",")}–${(r.gmax / 1e6).toFixed(1).replace(".", ",")} jt`;
  }
  const locTxt = r => D.labels[r.label] + (r.lvl <= 1 && r.prov.length && !D.labels[r.label].includes(D.provs[r.prov[0]]) ? ", " + D.provs[r.prov[0]] : "");

  function card(r) {
    const jf = D.jf[r.jf], g = gajiTxt(r);
    const tags = [];
    const stTag = statusTag(r); if (stTag) tags.push(stTag);
    if (r._m.kind === "jurusan") tags.push(`<span class="tag match">Cocok: ${esc(r._m.label)}</span>`);
    if (r._m.kind === "mapel") tags.push(`<span class="tag mapel">Dicocokkan dari mapel</span>`);
    tags.push(`<span class="tag">${esc(EV_SHORT[D.events[r.event]])}</span>`, `<span class="tag">${esc(D.peng[r.peng])}</span>`);
    if (jf !== "UMUM") tags.push(`<span class="tag khusus">${esc(jf.charAt(0) + jf.slice(1).toLowerCase())}</span>`);
    if (r.str) tags.push(`<span class="tag">Butuh STR</span>`);
    return `<article class="card" data-id="${r.id}" tabindex="0" aria-current="false">
      ${logo(r.instName)}
      <div><h3>${esc(r.jabName)}</h3><div class="sub">${esc(r.instName)}</div></div>
      <div class="loc">${ico("pin")}<span><span class="lvl l${r.lvl}">${LVL[r.lvl]}</span> ${esc(locTxt(r))}</span></div>
      <div class="fig2"><b>${fmt(r.jumlah)}</b><small>kebutuhan</small><span class="g ${g ? "" : "na"}">${g ? "Rp" + g : "Gaji tidak dicantumkan"}</span></div>
      <div class="tags">${tags.join("")}<span class="acts2"><button type="button" class="cmpbtn" data-cmp="${r.id}" aria-pressed="${cmp.has(r.id)}" aria-label="Bandingkan formasi ini">${ico("cmp")}<span>Bandingkan</span></button><button type="button" class="star" data-star="${r.id}" aria-pressed="${saved.has(r.id)}" aria-label="${saved.has(r.id) ? "Hapus dari tersimpan" : "Simpan formasi"}">${ico("star")}<span>${saved.has(r.id) ? "Tersimpan" : "Simpan"}</span></button></span></div>
    </article>`;
  }
  function markSelected() {
    document.querySelectorAll(".card").forEach(c => c.setAttribute("aria-current", String(mqWide.matches && c.dataset.id === st.sel)));
  }

  function detailHTML(r, inSheet) {
    const m = r._m || {};
    const chipTexts = st.chips.map(c => c.type === "name" ? C.pnameUpper[c.v] : c.v);
    const pend = D.psets[r.pset].map(i => D.pnames[i]);
    const isHit = n => chipTexts.some(t => n.toUpperCase().includes(t));
    pend.sort((a, b) => isHit(b) - isHit(a));
    const LIM = 14, showAll = st.pendAll || pend.length <= LIM;
    const pendHtml = pend.length
      ? `<div class="pend">${(showAll ? pend : pend.slice(0, LIM)).map(n => `<span class="${isHit(n) ? "hit" : ""}">${esc(n)}</span>`).join("")}</div>${showAll ? "" : `<button type="button" class="linkbtn" data-pendall>Tampilkan semua ${pend.length} jurusan</button>`}`
      : `<p>Tidak dicantumkan di data SSCASN.${r.isGuru ? ` Untuk formasi guru, kualifikasi pendidikan mengikuti mapel <b>${esc(r.mapel.toLowerCase())}</b>. Cek pengumuman Kementerian Sosial.` : ""}</p>`;
    const reqs = (D.rsets[r.req] || []).map(([i, mand]) => `<li>${esc(D.reqs[i])}${mand ? "<em>Wajib</em>" : ""}</li>`).join("");
    const why = m.kind === "jurusan" ? `<div class="why">${ico("check")}<span>Muncul karena jurusan <b>${esc(m.label)}</b> tercantum di kualifikasi pendidikan formasi ini.</span></div>`
      : m.kind === "mapel" ? `<div class="why mapel">${ico("info")}<span>Muncul karena nama mapelnya cocok dengan pencarianmu. Pastikan jurusanmu memenuhi kualifikasi di pengumuman resmi.</span></div>` : "";
    const g = gajiTxt(r, true);
    return `<div class="d-h">${logo(r.instName)}
        <div><h2 id="dTitle">${esc(r.jabName)}</h2><p>${esc(r.instName)} · ${esc(EV_SHORT[D.events[r.event]])}</p></div>
        <div class="acts"><button type="button" class="star" data-star="${r.id}" aria-pressed="${saved.has(r.id)}" aria-label="${saved.has(r.id) ? "Hapus dari tersimpan" : "Simpan formasi"}">${ico("star")}</button>${inSheet ? `<button type="button" class="x" data-close aria-label="Tutup">${ico("x")}</button>` : ""}</div></div>
      <div class="d-b">
        ${why}
        <dl class="kv">
          <div><dt>Kebutuhan</dt><dd class="big">${fmt(r.jumlah)}</dd></div>
          <div><dt>Penghasilan / bulan</dt><dd>${g || "Tidak dicantumkan"}</dd></div>
          <div><dt>Batas usia</dt><dd>${r.umin}–${r.umax} tahun</dd></div>
          <div><dt>Pengadaan</dt><dd>${esc(D.peng[r.peng])}</dd></div>
          <div><dt>Jenis formasi</dt><dd>${esc(D.jf[r.jf].charAt(0) + D.jf[r.jf].slice(1).toLowerCase())}</dd></div>
          <div><dt>Jenjang</dt><dd>${esc(r.grp >= 0 ? D.grps[r.grp].replace(/\s*\|\s*/g, " · ") : "Lihat pengumuman")}</dd></div>
        </dl>
        <div class="sec"><h3>Lokasi penempatan</h3>
          <p class="locline"><span class="lvl l${r.lvl}">${LVL[r.lvl]}</span>${esc(locTxt(r))}</p>
          ${r.lvl === 2 ? `<p>Mencakup ${r.prov.map(p => esc(D.provs[p])).join(", ")}. Penempatan pastinya ditentukan instansi.</p>` : ""}
          ${r.lvl === 4 ? `<p>Lokasi belum disebut di data SSCASN. Biasanya ditetapkan instansi setelah kelulusan.</p>` : ""}
          <p class="rawloc">SSCASN: ${esc(D.lok[r.lok])}</p></div>
        <div class="sec"><h3>Jurusan yang diterima · ${pend.length}</h3>${pendHtml}</div>
        ${r.job >= 0 ? `<div class="sec"><h3>Uraian tugas</h3><p>${esc(D.jobs[r.job])}</p></div>` : ""}
        <div class="sec"><h3>Dokumen yang diunggah</h3><ol class="reqs">${reqs || "<li>Lihat pengumuman instansi</li>"}</ol></div>
        ${r.str || r.dis ? `<div class="sec"><h3>Keterangan</h3>${r.str ? "<p>Wajib memiliki STR (Surat Tanda Registrasi).</p>" : ""}${r.dis ? "<p>Dapat dilamar penyandang disabilitas.</p>" : ""}</div>` : ""}
        ${jadwalHTML(r)}
      </div>
      <div class="d-f"><small>Syarat khusus seperti IPK dan akreditasi ada di pengumuman resmi instansi.</small>
        <span class="ctas">${r.rk && r.rk.link_pengumuman ? `<a class="cta ghost" href="${esc(r.rk.link_pengumuman)}" target="_blank" rel="noopener">Pengumuman ${ico("ext")}</a>` : ""}
        <a class="cta" href="${SSCASN}" target="_blank" rel="noopener">${r.reg.s === "tutup" ? "Lihat di SSCASN" : "Daftar di SSCASN"} ${ico("ext")}</a></span></div>`;
  }
  function jadwalHTML(r) {
    const rk = r.rk;
    if (!rk) return "";
    const x = r.reg;
    const head = x.s === "buka" ? `<p class="regline open">${ico("cal")}Pendaftaran dibuka sampai <b>${dLong(x.b)}</b> · ${x.sisa <= 0 ? "hari terakhir" : x.sisa + " hari lagi"}</p>`
      : x.s === "tutup" ? `<p class="regline closed">${ico("cal")}Pendaftaran sudah ditutup pada ${dLong(x.b)}.</p>`
      : x.s === "belum" ? `<p class="regline soon">${ico("cal")}Pendaftaran dibuka ${dLong(x.a)} sampai ${dLong(x.b)}.</p>` : "";
    const items = (rk.tahapan || []).filter(t => t[1] || t[2]).map(([nama, a, b, link]) => {
      const A = a ? new Date(a) : null, B = b ? new Date(b) : null;
      const cls = B && NOW > B ? "past" : A && NOW >= A ? "now" : "";
      const span = A && B && dShort(A) !== dShort(B) ? `${dShort(A)} – ${dShort(B)}` : dShort(B || A);
      return `<li class="${cls}"><span class="tn">${esc(nama)}${link ? ` <a href="${esc(link)}" target="_blank" rel="noopener" aria-label="Tautan ${esc(nama)}">${ico("ext")}</a>` : ""}</span><span class="td">${span}</span></li>`;
    }).join("");
    return `<div class="sec"><h3>Jadwal seleksi ${esc(short(r.instName))}</h3>${head}${items ? `<ol class="timeline">${items}</ol>` : ""}
      ${rk.link_pengumuman ? `<p><a href="${esc(rk.link_pengumuman)}" target="_blank" rel="noopener">Baca pengumuman resmi ${esc(short(r.instName))} ${ico("ext")}</a></p>` : `<p class="hint">Tautan pengumuman tidak dicantumkan di SSCASN. Cari di situs resmi instansi.</p>`}</div>`;
  }
  function renderDetail() {
    const el = $("#detail");
    const r = st.sel && byId.get(st.sel);
    el.innerHTML = r ? detailHTML(r, false) : `<div class="d-empty">Pilih formasi untuk melihat detailnya.</div>`;
    const b = el.querySelector(".d-b"); if (b) b.scrollTop = 0;
  }
  function openSheet(id) {
    const r = byId.get(id); if (!r) return;
    const dlg = $("#sheet");
    dlg.innerHTML = `<div class="detail">${detailHTML(r, true)}</div>`;
    dlg.dataset.id = id;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }
  const closeSheet = () => { const d = $("#sheet"); d.close ? d.close() : d.removeAttribute("open"); };

  function renderKab(rows) {
    const sel = $("#kab");
    if (st.prov === "") { sel.disabled = true; sel.innerHTML = `<option value="">Kab/kota: pilih provinsi</option>`; return; }
    const p = +st.prov, cnt = {}, inRows = new Set(rows);
    R.forEach(r => { if (r.lvl === 0 && r.kab >= 0 && r.prov.includes(p)) cnt[r.kab] = (cnt[r.kab] || 0) + (inRows.has(r) ? 1 : 0); });
    const ks = Object.keys(cnt).map(Number).sort((a, b) => D.kabs[a].localeCompare(D.kabs[b], "id"));
    sel.disabled = !ks.length;
    sel.innerHTML = `<option value="">${ks.length ? "Semua kab/kota" : "Tidak ada data kab/kota"}</option>` + ks.map(k => `<option value="${k}" ${String(k) === st.kab ? "selected" : ""}>${esc(D.kabs[k])} (${cnt[k]})</option>`).join("");
  }

  // ---------- chips & suggestions ----------
  function renderChips() {
    $("#chips").innerHTML = st.chips.map((c, i) => c.type === "name"
      ? `<span class="chip">${esc(D.pnames[c.v])}<button type="button" aria-label="Hapus ${esc(D.pnames[c.v])}" data-rm="${i}">${ico("x")}</button></span>`
      : `<span class="chip">“${esc(c.v.toLowerCase())}” <small>semua varian</small><button type="button" aria-label="Hapus ${esc(c.v.toLowerCase())}" data-rm="${i}">${ico("x")}</button></span>`).join("");
    $("#q").placeholder = st.chips.length ? "Tambah jurusan lain…" : "Ketik jurusan, mis. Akuntansi";
  }
  let sugg = [], hi = 0;
  function suggest() {
    const q = $("#q").value.trim().toUpperCase(), ul = $("#suggest");
    if (q.length < 2) { ul.hidden = true; $("#q").setAttribute("aria-expanded", "false"); return; }
    const toks = q.split(/\s+/), hits = [];
    C.pnameUpper.forEach((n, i) => { if (toks.every(t => n.includes(t))) hits.push(i); });
    hits.sort((a, b) => C.pnameCount[b] - C.pnameCount[a]);
    // "Mungkin juga cocok": prodi names from the same synonym group (PRD §8.1). Suggestions only, never auto-included.
    const hitSet = new Set(hits), alt = [];
    (D.sinonim || []).forEach(group => {
      if (!group.some(g => g.includes(q) || (q.length >= 4 && q.includes(g)))) return;
      C.pnameUpper.forEach((n, i) => { if (!hitSet.has(i) && group.some(g => hasWord(n, g)) && !alt.includes(i)) alt.push(i); });
    });
    alt.sort((a, b) => C.pnameCount[b] - C.pnameCount[a]);
    sugg = [{ type: "text", v: q }].concat(hits.slice(0, 9).map(i => ({ type: "name", v: i })), alt.slice(0, 4).map(i => ({ type: "name", v: i, alt: true })));
    hi = 0;
    const firstAlt = sugg.findIndex(s => s.alt);
    ul.innerHTML = sugg.map((s, k) => (k === 1 && hits.length ? `<li class="sep" role="presentation"></li>` : "")
      + (k === firstAlt ? `<li class="grp" role="presentation">Mungkin juga cocok (cek kelinieran di pengumuman)</li>` : "")
      + (s.type === "text"
      ? `<li role="option" class="all ${k === hi ? "on" : ""}" data-k="${k}"><span>Semua jurusan yang mengandung “${esc(q.toLowerCase())}”</span><span class="c">${hits.length} nama</span></li>`
      : `<li role="option" class="${k === hi ? "on" : ""}" data-k="${k}"><span>${esc(D.pnames[s.v])}</span><span class="c">${fmt(C.pnameCount[s.v])} formasi</span></li>`)).join("");
    ul.hidden = false; $("#q").setAttribute("aria-expanded", "true");
  }
  function setChips(fn) { if (st.example) { st.chips = []; st.example = false; } fn(); st.shown = PAGE; st.sel = null; if (st.event === -2) st.event = -1; renderChips(); render(); }
  function pick(k) {
    const s = sugg[k]; if (!s) return;
    setChips(() => { if (!st.chips.some(c => c.type === s.type && c.v === s.v)) st.chips.push({ type: s.type, v: s.v }); });
    $("#q").value = ""; $("#suggest").hidden = true; $("#q").setAttribute("aria-expanded", "false");
  }
  function toggleSave(id) {
    saved.has(id) ? saved.delete(id) : saved.add(id); persist();
    document.querySelectorAll(`[data-star="${id}"]`).forEach(b => { b.setAttribute("aria-pressed", saved.has(id)); b.setAttribute("aria-label", saved.has(id) ? "Hapus dari tersimpan" : "Simpan formasi"); const sp = b.querySelector("span"); if (sp) sp.textContent = saved.has(id) ? "Tersimpan" : "Simpan"; });
    $("#savedN").textContent = saved.size;
    const t = document.querySelector('#tabs [data-ev="-2"] .n'); if (t) t.textContent = saved.size;
    if (st.event === -2) render();
  }
  const rerender = () => { st.shown = PAGE; render(); };

  function bind() {
    const q = $("#q");
    q.addEventListener("input", suggest);
    q.addEventListener("keydown", e => {
      const ul = $("#suggest");
      if (e.key === "ArrowDown" && !ul.hidden) { hi = Math.min(hi + 1, sugg.length - 1); e.preventDefault(); }
      else if (e.key === "ArrowUp" && !ul.hidden) { hi = Math.max(hi - 1, 0); e.preventDefault(); }
      else if (e.key === "Enter") { if (!ul.hidden) pick(hi); e.preventDefault(); return; }
      else if (e.key === "Escape") { ul.hidden = true; return; }
      else if (e.key === "Backspace" && !q.value && st.chips.length) { setChips(() => st.chips.pop()); return; }
      else return;
      ul.querySelectorAll("li[data-k]").forEach(li => li.classList.toggle("on", +li.dataset.k === hi));
      ul.querySelector(`li[data-k="${hi}"]`)?.scrollIntoView({ block: "nearest" });
    });
    $("#suggest").addEventListener("mousedown", e => { const li = e.target.closest("li[data-k]"); if (li) { e.preventDefault(); pick(+li.dataset.k); } });
    q.addEventListener("blur", () => setTimeout(() => { $("#suggest").hidden = true; }, 120));
    $("#qinput").addEventListener("click", e => {
      const b = e.target.closest("[data-rm]");
      if (b) setChips(() => st.chips.splice(+b.dataset.rm, 1)); else q.focus();
    });
    document.querySelectorAll("[data-try]").forEach(b => b.addEventListener("click", () => setChips(() => { st.chips = [{ type: "text", v: b.dataset.try }]; })));
    $("#jenjang").addEventListener("change", e => { st.jenjang = e.target.value; st.example = false; rerender(); });
    $("#usia").addEventListener("input", e => { const v = parseInt(e.target.value, 10); st.usia = v >= 15 && v <= 70 ? v : null; rerender(); });
    $("#tabs").addEventListener("click", e => { const b = e.target.closest("[data-ev]"); if (b) { st.event = +b.dataset.ev; st.sel = null; rerender(); } });
    const instToggle = e => { const b = e.target.closest("[data-inst]"); if (!b || b.disabled) return; const i = +b.dataset.inst; st.inst.has(i) ? st.inst.delete(i) : st.inst.add(i); st.sel = null; rerender(); };
    $("#insts").addEventListener("click", instToggle);
    $("#bars").addEventListener("click", e => {
      const pv = e.target.closest("[data-prov]");
      if (pv) { st.prov = st.prov === pv.dataset.prov ? "" : pv.dataset.prov; st.kab = ""; $("#prov").value = st.prov; st.sel = null; rerender(); return; }
      const ev = e.target.closest("[data-ev]");
      if (ev) { st.event = st.event === +ev.dataset.ev ? -1 : +ev.dataset.ev; st.sel = null; rerender(); return; }
      instToggle(e);
    });
    $("#barsMode").addEventListener("click", e => { const b = e.target.closest("[data-ov]"); if (b) { st.ov = b.dataset.ov; render(); } });
    $("#qdesc").addEventListener("click", e => { if (e.target.closest("[data-share]")) share(); });
    $("#fTutup").addEventListener("change", e => { st.tutup = e.target.checked; rerender(); });
    $("#cmpOpen").addEventListener("click", openCmp);
    $("#cmpClear").addEventListener("click", () => { cmp.clear(); persistCmp(); document.querySelectorAll("[data-cmp]").forEach(b => b.setAttribute("aria-pressed", "false")); renderCmpBar(); });
    $("#cmpdlg").addEventListener("click", e => {
      const dlg = $("#cmpdlg");
      const u = e.target.closest("[data-uncmp]");
      if (u) { toggleCmp(u.dataset.uncmp); if (cmp.size >= 2) openCmp(); else dlg.close ? dlg.close() : dlg.removeAttribute("open"); return; }
      if (e.target.closest("[data-close]") || e.target === dlg) dlg.close ? dlg.close() : dlg.removeAttribute("open");
    });
    $("#savedTop").addEventListener("click", () => { st.event = -2; st.sel = null; rerender(); $("#tabs").scrollIntoView({ behavior: "smooth", block: "start" }); });
    $("#prov").addEventListener("change", e => { st.prov = e.target.value; st.kab = ""; st.sel = null; rerender(); });
    $("#kab").addEventListener("change", e => { st.kab = e.target.value; st.sel = null; rerender(); });
    $("#peng").addEventListener("change", e => { st.peng = e.target.value; rerender(); });
    $("#jf").addEventListener("change", e => { st.jf = e.target.value; rerender(); });
    $("#fDis").addEventListener("change", e => { st.dis = e.target.checked; rerender(); });
    $("#fBelum").addEventListener("change", e => { st.belum = e.target.checked; rerender(); });
    $("#sort").addEventListener("change", e => { st.sort = e.target.value; render(); });
    $("#reset").addEventListener("click", () => {
      Object.assign(st, { prov: "", kab: "", peng: "", jf: "", dis: false, belum: true, tutup: false, sel: null });
      st.inst.clear(); syncControls(); rerender();
    });
    $("#results").addEventListener("click", e => {
      if (e.target.closest("#more")) { st.shown += PAGE; render(); return; }
      if (e.target.closest("[data-showclosed]")) { st.tutup = true; $("#fTutup").checked = true; rerender(); return; }
      const cb = e.target.closest("[data-cmp]"); if (cb) { toggleCmp(cb.dataset.cmp); return; }
      const s = e.target.closest("[data-star]"); if (s) { toggleSave(s.dataset.star); return; }
      const c = e.target.closest(".card"); if (!c) return;
      if (mqWide.matches) { st.sel = c.dataset.id; st.pendAll = false; markSelected(); renderDetail(); }
      else { st.pendAll = false; openSheet(c.dataset.id); }
    });
    $("#results").addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("card")) { e.preventDefault(); e.target.click(); } });
    const detailClicks = (e, inSheet) => {
      const s = e.target.closest("[data-star]"); if (s) { toggleSave(s.dataset.star); return; }
      if (e.target.closest("[data-pendall]")) { st.pendAll = true; inSheet ? openSheet($("#sheet").dataset.id) : renderDetail(); return; }
      if (inSheet && (e.target.closest("[data-close]") || e.target === $("#sheet"))) closeSheet();
    };
    $("#detail").addEventListener("click", e => detailClicks(e, false));
    $("#sheet").addEventListener("click", e => detailClicks(e, true));
    mqWide.addEventListener?.("change", () => { if (mqWide.matches) closeSheet(); render(); });
    const mqPhone = matchMedia("(max-width: 760px)");
    const syncF = () => { $("#fwrap").open = !mqPhone.matches; };
    syncF(); mqPhone.addEventListener?.("change", syncF);
  }
})();
