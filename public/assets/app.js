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
  // Text badge when an instansi has no logo yet: "Kemenkeu" -> "KEU", so new ministries don't all read "KEM".
  const mono = n => INST[n]?.[0] || (info(n).singkat || n).replace(/^Kemen(?=\w)/i, "").slice(0, 3).toUpperCase();
  const logoFile = n => info(n).logo || INST[n]?.[2];
  const logo = n => logoFile(n) ? `<span class="logo"><img src="logo/${esc(logoFile(n))}.webp" alt="" loading="lazy" decoding="async"></span>` : `<span class="logo txt">${esc(mono(n))}</span>`;

  // ---------- appearance: single theme (Sunset Signal) + light/dark/auto ----------
  const MODES = [["auto", "auto", "Otomatis"], ["light", "sun", "Terang"], ["dark", "moon", "Gelap"]];
  const root = document.documentElement, hostTheme = "__cfHostTheme" in window ? window.__cfHostTheme : root.getAttribute("data-theme");
  const load = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const ap = { mode: ["auto", "light", "dark"].includes(load("cf-theme")) ? load("cf-theme") : "auto" };
  function applyAppearance() {
    if (ap.mode === "auto") { if (hostTheme) root.setAttribute("data-theme", hostTheme); else root.removeAttribute("data-theme"); }
    else root.setAttribute("data-theme", ap.mode);
    $("#themeSeg").innerHTML = MODES.map(([v, ic, label]) => `<button type="button" data-mode="${v}" aria-pressed="${ap.mode === v}" title="Mode ${label.toLowerCase()}">${ico(ic)}<span class="sr">Mode ${label.toLowerCase()}</span></button>`).join("");
  }
  const qs = new URLSearchParams(location.search); // ?mode=dark (local review)
  if (["auto", "light", "dark"].includes(qs.get("mode"))) ap.mode = qs.get("mode");
  applyAppearance();
  document.addEventListener("click", e => {
    const m = e.target.closest("[data-mode]"); if (m) { ap.mode = m.dataset.mode; save("cf-theme", ap.mode); applyAppearance(); }
  });

  // ---------- first-visit disclaimer (shown once per browser; reopen from the footer) ----------
  const WELCOME_KEY = "cf-disclaimer-v1";
  const welcome = $("#welcome");
  function openWelcome() {
    if (!welcome || welcome.open) return;
    if (welcome.showModal) welcome.showModal(); else welcome.setAttribute("open", "");
    $("#wOk").focus();
  }
  function closeWelcome() {
    save(WELCOME_KEY, "1");
    if (welcome.close) welcome.close(); else welcome.removeAttribute("open");
    maybeAskProfil();
  }
  if (welcome) {
    $("#wOk").addEventListener("click", closeWelcome);
    welcome.addEventListener("cancel", () => { save(WELCOME_KEY, "1"); setTimeout(maybeAskProfil, 0); }); // Esc also counts as "read"
    welcome.addEventListener("click", e => { if (e.target === welcome) closeWelcome(); });
    $("#openWelcome")?.addEventListener("click", openWelcome);
    if (load(WELCOME_KEY) !== "1" && qs.get("intro") !== "0") openWelcome();
  }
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
  const st = { chips: [{ type: "text", v: "AKUNTANSI" }], example: true, jenjang: "", usia: null, event: -1, prov: "", kab: "", inst: new Set(), peng: "", jf: "", jab: "", jenisJabatan: "", dok: "", dis: false, belum: true, tutup: false, sort: "kb", ov: "inst", bdir: "desc", ball: false, shown: PAGE, sel: null, pendAll: false };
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
    $("#results").removeAttribute("aria-busy");
    renderDeadline();
    const d = new Date(D.updated);
    const P = D.pelamar;
    $("#heroData").textContent = `${fmt(R.length)} formasi · ${fmt(R.reduce((s, r) => s + r.jumlah, 0))} kebutuhan` + (P && P.total[0] ? ` · ${fmt(P.total[0])} pelamar` : "");
    // applicants per instansi (BKN release) against that instansi's total kebutuhan in the same seleksi
    $("#heroData").textContent += " · data " + d.toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).replace(":", ".") + " WIB";
    C.pelEv = P ? D.events.indexOf(P.seleksi) : -1;
    C.instKb = new Array(D.inst.length).fill(0);
    if (C.pelEv >= 0) R.forEach(r => { if (r.event === C.pelEv) C.instKb[r.inst] += r.jumlah; });
    const psetCount = new Array(D.psets.length).fill(0); R.forEach(r => psetCount[r.pset]++);
    C.pnameCount = new Array(D.pnames.length).fill(0); D.psets.forEach((ps, i) => ps.forEach(p => C.pnameCount[p] += psetCount[i]));
    C.pnameUpper = D.pnames.map(s => s.toUpperCase());
    const pc = new Array(D.provs.length).fill(0); R.forEach(r => r.prov.forEach(p => pc[p]++));
    $("#prov").insertAdjacentHTML("beforeend", D.provs.map((p, i) => pc[i] ? `<option value="${i}">${esc(p)}</option>` : "").join(""));
    $("#peng").insertAdjacentHTML("beforeend", D.peng.map((p, i) => `<option value="${i}">${esc(p)}</option>`).join(""));
    $("#jf").insertAdjacentHTML("beforeend", D.jf.map((p, i) => `<option value="${i}">${esc(p.charAt(0) + p.slice(1).toLowerCase())}</option>`).join(""));
    $("#jenisJabatan").disabled = !D.jenis_jabatan?.length;
    // jabatan names A-Z, with how many kebutuhan each has
    const jk = new Array(D.jab.length).fill(0); R.forEach(r => jk[r.jab] += r.jumlah);
    $("#jab").insertAdjacentHTML("beforeend", D.jab.map((n, i) => [niceJab(n), i]).filter(x => jk[x[1]]).sort((a, b) => a[0].localeCompare(b[0], "id"))
      .map(([n, i]) => `<option value="${i}">${esc(n)} · ${fmt(jk[i])}</option>`).join(""));
    // special documents: classify each mandatory requirement once, then tag every row with a bitmask
    const reqBits = D.reqs.map(t => DOKS.reduce((m, d, b) => d.re && d.re.test(t) ? m | (1 << b) : m, 0));
    const dc = DOKS.map(() => [0, new Set()]);
    R.forEach(r => {
      let m = 0; (D.rsets[r.req] || []).forEach(([i, mand]) => { if (mand) m |= reqBits[i]; });
      DOKS.forEach((d, b) => { if (d.row && d.row(r)) m |= 1 << b; });
      r.dok = m; DOKS.forEach((d, b) => { if (m & (1 << b)) { dc[b][0]++; dc[b][1].add(r.inst); } });
    });
    $("#dok").insertAdjacentHTML("beforeend", DOKS.map((d, b) => dc[b][0] ? `<option value="${d.k}">${esc(d.l)} · ${fmt(dc[b][0])} formasi, ${dc[b][1].size} instansi</option>` : "").join("")
      + `<option value="tanpa">Tanpa dokumen khusus apa pun</option>`);
    const fromUrl = readUrl();
    const prof = loadProfil();
    if (!fromUrl && prof) applyProfil(prof);
    C.fromUrl = fromUrl;
    if (["inst", "prov", "ev", "saing"].includes(qs.get("ov"))) st.ov = qs.get("ov"); // review hook
    bind(); bindProfil(); bindInfo(); syncControls(); renderChips(); render(); renderCmpBar();
    if (pendingProfil || (load(WELCOME_KEY) === "1" && !(welcome && welcome.open))) maybeAskProfil();
    if (qs.get("profil") === "1") openProfil(); // review hook, like ?mode= and ?intro=0
    if (qs.get("open") && R.length) { const c = document.querySelector(".card"); if (c) openSheet(c.dataset.id); }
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
      if (st.jab !== "" && r.jab !== +st.jab) continue;
      if (!dokOk(r)) continue;
      if (st.jenisJabatan && D.jenis_jabatan[r.jenis_jabatan] !== st.jenisJabatan) continue;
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
      .concat(D.events.map((e, i) => `<button type="button" data-ev="${i}" aria-pressed="${st.event === i}" ${!evCount[i] && st.event !== i ? "data-zero" : ""}>${esc(EV_SHORT[e] || e)} <span class="n">${st.event === -2 ? "" : fmt(evCount[i] || 0)}</span></button>`))
      .concat(`<button type="button" data-ev="-2" aria-pressed="${st.event === -2}">${ico("star")}Tersimpan <span class="n">${saved.size}</span></button>`).join("");
    $("#savedN").textContent = saved.size;
    const inEv = base.filter(r => st.event < 0 || r.event === st.event);
    // instansi chips (count ignores the instansi filter itself)
    const ic = {}; inEv.forEach(r => ic[r.inst] = (ic[r.inst] || 0) + 1);
    const order = D.inst.map((n, i) => i).sort((a, b) => (ic[b] || 0) - (ic[a] || 0) || D.inst[a].localeCompare(D.inst[b]));
    $("#insts").innerHTML = order.map(i => `<button type="button" class="ichip" data-inst="${i}" aria-pressed="${st.inst.has(i)}" ${!ic[i] && !st.inst.has(i) ? "disabled" : ""} title="${esc(D.inst[i])}">${logo(D.inst[i])}${esc(short(D.inst[i]))}<span class="c">${fmt(ic[i] || 0)}</span></button>`).join("");
    renderKab(inEv);
    const rows = inEv.filter(r => !st.inst.size || st.inst.has(r.inst));
    const rec = r => r.baru >= 0 ? r.baru : 1e6; // 0 = newest update
    const sorter = { baru: (a, b) => rec(a) - rec(b) || b.jumlah - a.jumlah, kb: (a, b) => b.jumlah - a.jumlah || b.gmax - a.gmax, gaji: (a, b) => b.gmax - a.gmax || b.jumlah - a.jumlah, az: (a, b) => a.jabName.localeCompare(b.jabName, "id") }[st.sort];
    const groups = [[], [], []]; rows.forEach(r => groups[r._g].push(r)); groups.forEach(g => g.sort(sorter));
    const flat = groups.flat();
    renderOverview(flat, inEv, base);
    const selects = ["prov", "kab", "peng", "jf", "jab", "dok", "jenisJabatan"];
    selects.forEach(k => $("#" + k).classList.toggle("set", st[k] !== ""));
    const nAct = selects.filter(k => st[k] !== "").length + st.dis + !st.belum + st.tutup;
    $("#factive").textContent = nAct ? `${nAct} aktif` : "";
    writeUrl();
    renderProfbar();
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
    const res = $("#results");
    res.classList.toggle("anim", !!C.anim); C.anim = false;
    res.innerHTML = html;
    if (mqWide.matches && (!st.sel || !flat.some(r => r.id === st.sel))) st.sel = flat[0].id;
    markSelected(); renderDetail();
  }

  function renderOverview(flat, inEv, base) {
    const kb = flat.reduce((s, r) => s + r.jumlah, 0);
    const byInst = {}; flat.forEach(r => byInst[r.inst] = (byInst[r.inst] || 0) + r.jumlah);
    $("#fFormasi").textContent = fmt(flat.length);
    $("#fKeb").textContent = fmt(kb);
    $("#fInst").textContent = fmt(Object.keys(byInst).length);
    // average competition of the instansi in these results (applicants / kebutuhan, instansi level)
    const insts = new Set(flat.filter(r => r.event === C.pelEv && pel(r.inst)).map(r => r.inst));
    let sp = 0, sk = 0; insts.forEach(i => { sp += pel(i)[0]; sk += C.instKb[i]; });
    $("#fSaing").textContent = sk ? fmtRatio(sp / sk) : "–";
    const tg = $("#fSaingT");
    if (C.pelNas === undefined) C.pelNas = pelNas();
    if (sk && C.pelNas) {
      const q = sp / sk / C.pelNas, cls = q > 1.25 ? "ketat" : q < 0.8 ? "longgar" : "sedang";
      tg.textContent = cls === "ketat" ? "lebih ketat dari rata-rata" : cls === "longgar" ? "lebih longgar dari rata-rata" : "setara rata-rata";
      tg.className = "fs-tag " + cls; tg.title = `Rata-rata semua instansi: ${fmtRatio(C.pelNas)} pelamar per kursi (data BKN per ${dWhen(D.pelamar.per)})`; tg.hidden = false;
    } else tg.hidden = true;
    // extra info for the left column: competition meter + kebutuhan per jenjang
    let ex = "";
    if (sk && C.pelNas) {
      const q = sp / sk / C.pelNas, pos = Math.min(96, Math.max(4, (0.5 + Math.log2(q) / 4) * 100)), cls = q > 1.25 ? 2 : q < 0.8 ? 0 : 1;
      ex += `<div class="fx"><p class="fx-h">Tingkat persaingan</p><div class="meter" title="${esc(tg.title)}"><i></i><i></i><i></i><b style="left:${pos.toFixed(1)}%"></b></div>`
        + `<p class="fx-l"><span>${["Longgar", "Sedang", "Ketat"].map((s, k) => k === cls ? `<b>${s}</b>` : s).join(" · ")}</span><span>rata-rata semua instansi ${fmtRatio(C.pelNas)}</span></p></div>`;
    }
    const jj = {}; flat.forEach(r => { const g = r.grp >= 0 ? D.grps[r.grp] : ""; new Set(g.split(" | ").filter(Boolean).map(jShort)).forEach(s => jj[s] = (jj[s] || 0) + r.jumlah); });
    const je = Object.entries(jj).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (je.length) {
      const jm = je[0][1];
      ex += `<div class="fx"><p class="fx-h">Kebutuhan per jenjang <span title="Satu formasi bisa menerima beberapa jenjang, jadi angkanya tidak dijumlahkan">(bisa tumpang tindih)</span></p><div class="jbars">${je.map(([s, v]) => `<div><span>${esc(s)}</span><span class="t"><i style="width:${Math.max(3, v / jm * 100)}%"></i></span><b>${fmt(v)}</b></div>`).join("")}</div></div>`;
    }
    $("#fextra").innerHTML = ex;
    let desc;
    if (st.event === -2) desc = "Formasi yang kamu simpan di perangkat ini.";
    else if (!st.chips.length) desc = "Semua jurusan" + (st.jenjang ? ` · jenjang ${esc($("#jenjang").selectedOptions[0].text)}` : "");
    else desc = "Untuk " + st.chips.map(c => `<b>${esc(c.type === "name" ? D.pnames[c.v] : "“" + c.v.toLowerCase() + "”")}</b>`).join(", ")
      + (st.jenjang ? ` · ${esc($("#jenjang").selectedOptions[0].text)}` : "") + (st.usia ? ` · usia ${st.usia}` : "") + (st.prov !== "" ? ` · ${esc(D.provs[+st.prov])}` : "");
    if (st.jab !== "" && st.event !== -2) desc += ` · jabatan <b>${esc(niceJab(D.jab[+st.jab]))}</b>`;
    $("#qdesc").innerHTML = (st.example ? `<span class="ex">Contoh</span>` : "") + `<span class="qd">${desc}</span>`
      + (st.event === -2 ? "" : `<button type="button" class="sharebtn" data-share>${ico("share")}Bagikan pencarian</button>`)
      + (st.inst.size === 1 ? `<button type="button" class="sharebtn" data-instprof="${[...st.inst][0]}">${ico("info")}Profil ${esc(short(D.inst[[...st.inst][0]]))}</button>` : "")
      + `<button type="button" class="sharebtn showbars" data-showbars>${document.body.classList.contains("bars-open") ? "Sembunyikan grafik" : "Lihat grafik"}</button>`;

    // bars (F6): kebutuhan per instansi / provinsi / jalur. Each bar is a filter shortcut.
    const MODES_OV = {
      inst: { title: "Kebutuhan per instansi", hint: "Klik batang untuk menyaring instansi.", rows: inEv, key: r => [r.inst],
              attr: i => `data-inst="${i}" aria-pressed="${st.inst.has(i)}"`, name: i => `${logo(D.inst[i])}<span>${esc(short(D.inst[i]))}</span>`, full: i => D.inst[i], other: "instansi lain" },
      prov: { title: "Kebutuhan per provinsi", hint: "Hanya formasi yang lokasinya pasti (kab/kota atau provinsi). Klik untuk menyaring.", rows: flat,
              key: r => (r.lvl <= 1 && r.prov.length === 1 ? r.prov : []),
              attr: i => `data-prov="${i}" aria-pressed="${st.prov === String(i)}"`, name: i => `<span>${esc(D.provs[i])}</span>`, full: i => D.provs[i], other: "provinsi lain" },
      ev: { title: "Kebutuhan per jalur", hint: "Klik untuk membuka jalur seleksi itu.", rows: base, key: r => [r.event],
            attr: i => `data-ev="${i}" aria-pressed="${st.event === i}"`, name: i => `<span>${esc(EV_SHORT[D.events[i]] || D.events[i])}</span>`, full: i => D.events[i], other: "jalur lain" },
      saing: { title: "Persaingan per instansi", hint: D.pelamar ? `Pelamar per kebutuhan di ${EV_SHORT[D.pelamar.seleksi] || D.pelamar.seleksi}, data BKN per ${dWhen(D.pelamar.per)}. Angka 11 berarti sekitar 11 pelamar berebut 1 kursi. Dihitung per instansi, bukan per formasi.` : "Data pelamar belum tersedia.",
               attr: i => `data-inst="${i}" aria-pressed="${st.inst.has(i)}"`, name: i => `${logo(D.inst[i])}<span>${esc(short(D.inst[i]))}</span>`, full: i => D.inst[i], other: "instansi lain",
               calc: () => { const seen = new Set(); inEv.forEach(r => seen.add(r.inst)); return [...seen].map(i => [i, ratio(i)]).filter(([, v]) => v !== null); },
               fv: v => fmtRatio(v), tip: (i, v) => `${D.inst[i]}: ${fmt(pel(i)[0])} pelamar untuk ${fmt(C.instKb[i])} kebutuhan` },
    };
    const M = MODES_OV[st.ov];
    $("#barsTitle").textContent = M.title;
    $("#barsHint").textContent = M.hint;
    document.querySelectorAll("#barsMode [data-ov]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.ov === st.ov)));
    let ent;
    if (M.calc) ent = M.calc().sort((a, b) => b[1] - a[1]);
    else {
      const all = {}; (st.event === -2 ? flat : M.rows).forEach(r => M.key(r).forEach(k => all[k] = (all[k] || 0) + r.jumlah));
      ent = Object.entries(all).map(([i, v]) => [+i, v]).sort((a, b) => b[1] - a[1]);
    }
    const max = ent.length ? ent[0][1] : 1;
    const asc = st.bdir === "asc", lim = M.calc ? 8 : 6;
    if (asc) ent = ent.slice().reverse();
    const top = st.ball ? ent : ent.slice(0, lim), rest = st.ball ? [] : ent.slice(lim);
    const lab = M.calc ? ["Paling ketat", "Paling longgar"] : ["Terbanyak", "Tersedikit"];
    const dirTxt = M.calc ? (asc ? "Makin atas makin longgar" : "Makin atas makin ketat") : (asc ? "Dari kebutuhan paling sedikit" : "Dari kebutuhan paling banyak");
    const tools = ent.length > 1 ? `<div class="bars-tools"><div class="miniseg sm" role="group" aria-label="Urutan"><button type="button" data-bdir="desc" aria-pressed="${!asc}">${lab[0]}</button><button type="button" data-bdir="asc" aria-pressed="${asc}">${lab[1]}</button></div><span class="bars-dir">${dirTxt}</span><span class="bars-unit">${M.calc ? "pelamar per kursi" : "kebutuhan"}</span></div>` : "";
    const fv = M.fv || fmt, tip = M.tip || ((i, v) => `${M.full(i)}: ${fmt(v)} kebutuhan`);
    let h = top.map(([i, v]) => `<button type="button" class="bar" ${M.attr(i)} title="${esc(tip(i, v))}"><span class="n">${M.name(i)}</span><span class="t"><i style="width:${Math.max(0.6, v / max * 100)}%"></i></span><span class="v">${fv(v)}</span></button>`).join("");
    if (rest.length && !M.calc && !asc) { const rv = rest.reduce((s, [, v]) => s + v, 0); h += `<div class="bar other" title="${rest.length} ${M.other}"><span class="n">${rest.length} ${M.other}</span><span class="t"><i style="width:${Math.min(100, Math.max(0.6, rv / max * 100))}%"></i></span><span class="v">${fmt(rv)}</span></div>`; }
    if (ent.length > lim) h += `<button type="button" class="bars-more" data-ball>${st.ball ? "Ringkas lagi" : `Tampilkan semua ${ent.length} ${M.other.replace(" lain", "")}`}</button>`;
    $("#bars").innerHTML = h ? tools + h : `<p class="footnote" style="margin:0">Belum ada data untuk ringkasan ini.</p>`;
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
    if (open.length) html += open.map(x => { const sisa = daysLeft(x.b); return `${ico("cal")}<span><b>${esc(EV_SHORT[x.e] || x.e)}</b> ditutup ${dLong(x.b)} · <span class="${sisa <= 7 ? "urgent" : ""}">${sisa <= 0 ? "hari terakhir" : sisa + " hari lagi"}</span></span>`; }).join("<br>");
    else html += `${ico("cal")}<span>Saat ini tidak ada jalur yang sedang membuka pendaftaran.</span>`;
    if (closed.length) el.title = `Sudah ditutup: ${closed.map(x => `${EV_SHORT[x.e] || x.e} (${dShort(x.b)})`).join(", ")}. Formasinya disembunyikan secara bawaan.`;
    el.innerHTML = html; el.hidden = false;
  }

  // ---------- shareable URL (F7) ----------
  const evSlug = e => /guru agama/i.test(e) ? "guru-agama" : /sekolah rakyat/i.test(e) ? "sekolah-rakyat" : /nasional/i.test(e) ? "nasional" : e.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const instSlug = i => info(D.inst[i]).logo || String(i);
  function readUrl() {
    const p = new URLSearchParams(location.search);
    const keys = ["jurusan", "jenjang", "usia", "jalur", "prov", "kab", "instansi", "pengadaan", "formasi", "jabatan", "dokumen", "jenis_jabatan", "disabilitas", "tanpalokasi", "tutup", "urut"];
    if (!keys.some(k => p.has(k))) return false;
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
    if (p.get("jabatan")) { const v = p.get("jabatan").toUpperCase(); const i = D.jab.findIndex(n => n.toUpperCase() === v); if (i >= 0) st.jab = String(i); }
    if (p.get("dokumen") && (p.get("dokumen") === "tanpa" || DOKS.some(d => d.k === p.get("dokumen")))) st.dok = p.get("dokumen");
    const jenisJabatan = p.get("jenis_jabatan");
    if (D.jenis_jabatan?.length && ["fungsional", "pelaksana"].includes(jenisJabatan)) st.jenisJabatan = jenisJabatan;
    st.dis = p.get("disabilitas") === "1";
    st.belum = p.get("tanpalokasi") !== "0";
    st.tutup = p.get("tutup") === "1";
    if (["gaji", "az", "baru"].includes(p.get("urut"))) st.sort = p.get("urut");
    return true;
  }
  function buildQuery() {
    if (st.example && st.event === -1 && st.prov === "" && !st.inst.size && !st.jenjang && !st.usia && st.peng === "" && st.jf === "" && st.jab === "" && !st.dok && !st.jenisJabatan && !st.dis && st.belum && !st.tutup && st.sort === "kb") return "";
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
    if (st.jab !== "") p.set("jabatan", D.jab[+st.jab]);
    if (st.dok) p.set("dokumen", st.dok);
    if (st.jenisJabatan) p.set("jenis_jabatan", st.jenisJabatan);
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
    $("#jab").value = st.jab;
    $("#dok").value = st.dok;
    $("#jenisJabatan").value = st.jenisJabatan;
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
      ["Pelamar per kebutuhan (instansi)", r => r.event === C.pelEv && ratio(r.inst) !== null ? `<b>${fmtRatio(ratio(r.inst))}</b> <small>per ${dWhen(D.pelamar.per)}</small>` : "–"],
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

  // ---------- competition: BKN applicants per instansi / kebutuhan of that instansi ----------
  const pel = i => (D.pelamar && D.pelamar.inst[String(i)]) || null;
  const ratio = i => { const p = pel(i); return p && C.instKb[i] ? p[0] / C.instKb[i] : null; };
  const DOKS = [
    { k: "inggris", l: "Sertifikat bahasa Inggris (TOEFL, IELTS, TOEIC)", re: /TOEFL|IELTS|TOEIC|BAHASA INGGRIS/i },
    { k: "asing", l: "Sertifikat bahasa asing lain", re: /SERTIFIKAT BAHASA (SPANYOL|PRANCIS|PERANCIS|ARAB|JEPANG|MANDARIN|JERMAN|RUSIA|KOREA)/i },
    { k: "str", l: "STR (Surat Tanda Registrasi)", row: r => r.str },
    { k: "keahlian", l: "Sertifikat keahlian (kompetensi, BST, ANKAPIN, bela diri)", re: /SERTIFIKAT (KOMPETENSI|KETERAMPILAN|KEAHLIAN|BST|ANKAPIN|ATKAPIN|BELA DIRI)|BASIC SAFETY/i },
    { k: "cumlaude", l: "Bukti cum laude dan akreditasi A/Unggul", re: /CUM LAUDE/i },
    { k: "sehat", l: "Surat sehat, tinggi badan, atau tidak buta warna", re: /SURAT KETERANGAN SEHAT|TINGGI BADAN|BUTA WARNA/i },
    { k: "menikah", l: "Surat belum menikah", re: /BELUM (PERNAH )?MENIKAH|TIDAK PERNAH MENIKAH/i },
    { k: "skck", l: "SKCK", re: /SKCK|CATATAN KEPOLISIAN/i },
    { k: "papua", l: "Surat keterangan asli Papua", re: /ASLI PAPUA/i },
  ];
  const jShort = s => /^SLTA/.test(s) ? "SMA/SMK" : s.replace(/\/.*/, "").replace(/^Diploma /, "D-").trim();
  const dokOk = r => { if (!st.dok) return true; if (st.dok === "tanpa") return !r.dok; const b = DOKS.findIndex(d => d.k === st.dok); return b < 0 || !!(r.dok & (1 << b)); };
  const pelNas = () => { let p = 0, k = 0; Object.keys((D.pelamar && D.pelamar.inst) || {}).forEach(i => { if (C.instKb[i]) { p += pel(i)[0]; k += C.instKb[i]; } }); return k ? p / k : null; };
  const fmtRatio = v => v === null ? "–" : (v < 10 ? v.toFixed(1).replace(".", ",") : fmt(Math.round(v)));
  const dWhen = s => { const d = new Date(s); return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" }) + " " + d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).replace(":", ".") + " WIB"; };
  function saingHTML(r) {
    const p = pel(r.inst), v = ratio(r.inst);
    if (!p || v === null || r.event !== C.pelEv) return "";
    const s = short(r.instName);
    return `<div class="sec"><h3>Persaingan di ${esc(s)}</h3><div class="saing">
      <span class="big">${fmtRatio(v)} <small>pelamar per kebutuhan</small></span>
      <span>${fmt(p[0])} pelamar untuk ${fmt(C.instKb[r.inst])} kebutuhan di seluruh formasi ${esc(s)}. ${fmt(p[1])} di antaranya sudah menyelesaikan pendaftaran.</span>
      <span class="meta">Data BKN per ${dWhen(D.pelamar.per)}. Dihitung per instansi, bukan per formasi, dan terus bertambah sampai pendaftaran ditutup.</span></div></div>`;
  }

  function gajiTxt(r, long) {
    if (!r.gmin) return null;
    return long ? `Rp${fmt(r.gmin)} – Rp${fmt(r.gmax)}` : `${(r.gmin / 1e6).toFixed(1).replace(".", ",")}–${(r.gmax / 1e6).toFixed(1).replace(".", ",")} jt`;
  }
  const locTxt = r => D.labels[r.label] + (r.lvl <= 1 && r.prov.length && !D.labels[r.label].includes(D.provs[r.prov[0]]) ? ", " + D.provs[r.prov[0]] : "");

  const niceEdu = s => s.replace(/[A-Z][A-Z'.&]*/g, w => /^(S|D)-?[0-9IV]+$|^[IVX]+$|^(IPA|IPS|PGSD|PAUD|PPKN|TIK|SD|SMA|SMK|SLTA|DKV|K3)$/.test(w) || w.length <= 2 && /^[A-Z]+$/.test(w) && w !== "DI" ? w : w.charAt(0) + w.slice(1).toLowerCase()).replace(/\b(Dan|Atau|Di|Ke)\b/g, m => m.toLowerCase());
  function saingTag(r) {
    const v = r.event === C.pelEv ? ratio(r.inst) : null;
    if (v === null) return "";
    const lv = v < 5 ? ["low", "Persaingan rendah"] : v < 20 ? ["mid", "Persaingan sedang"] : ["high", "Persaingan tinggi"];
    return `<span class="tag saing ${lv[0]}" title="${esc(short(r.instName))}: ${fmt(pel(r.inst)[0])} pelamar untuk ${fmt(C.instKb[r.inst])} kebutuhan, data BKN per ${dWhen(D.pelamar.per)}">${lv[1]} · ${fmtRatio(v)}/kursi</span>`;
  }
  function card(r) {
    const jf = D.jf[r.jf], g = gajiTxt(r);
    const tags = [];
    if (r.baru >= 0 && C.baru && C.baru.has(r.baru)) tags.push(`<span class="tag baru" title="Ditambahkan ${dShort(new Date(D.perubahan[r.baru].per))}">Baru</span>`);
    const stTag = statusTag(r); if (stTag) tags.push(stTag);
    if (r._m.kind === "jurusan") tags.push(`<span class="tag match">Cocok: ${esc(niceEdu(r._m.label))}</span>`);
    if (r._m.kind === "mapel") tags.push(`<span class="tag mapel">Dicocokkan dari mapel</span>`);
    const sg = saingTag(r); if (sg) tags.push(sg);
    if (D.peng[r.peng] !== "CPNS") tags.push(`<span class="tag">${esc(D.peng[r.peng])}</span>`);
    if (jf !== "UMUM") tags.push(`<span class="tag khusus">${esc(jf.charAt(0) + jf.slice(1).toLowerCase())}</span>`);
    if (r.str) tags.push(`<span class="tag">Butuh STR</span>`);
    if (r.dok & 1) tags.push(`<span class="tag">Wajib TOEFL/IELTS</span>`);
    return `<article class="card c2" data-id="${r.id}" tabindex="0" aria-current="false">
      ${logo(r.instName)}
      <div class="c2m"><h3>${esc(r.jabName)}</h3>
        <div class="c2s"><b>${esc(short(r.instName))}</b><span class="dot l${r.lvl}" aria-hidden="true"></span><span>${esc(locTxt(r))}</span></div></div>
      <div class="c2n"><b>${fmt(r.jumlah)}</b><small>kebutuhan</small>${g ? `<span class="g">Rp${g}</span>` : ""}</div>
      <div class="c2t">${tags.join("")}</div>
      <div class="c2a"><button type="button" class="ibtn" data-cmp="${r.id}" aria-pressed="${cmp.has(r.id)}" aria-label="Bandingkan formasi ini" title="Bandingkan">${ico("cmp")}</button><button type="button" class="ibtn star" data-star="${r.id}" aria-pressed="${saved.has(r.id)}" aria-label="${saved.has(r.id) ? "Hapus dari tersimpan" : "Simpan formasi"}" title="Simpan">${ico("star")}</button></div>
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
      ? `<div class="pend">${(showAll ? pend : pend.slice(0, LIM)).map(n => `<span class="${isHit(n) ? "hit" : ""}">${esc(niceEdu(n))}</span>`).join("")}</div>${showAll ? "" : `<button type="button" class="linkbtn" data-pendall>Tampilkan semua ${pend.length} jurusan</button>`}`
      : `<p>Tidak dicantumkan di data SSCASN.${r.isGuru ? ` Untuk formasi guru, kualifikasi pendidikan mengikuti mapel <b>${esc(r.mapel.toLowerCase())}</b>. Cek pengumuman Kementerian Sosial.` : ""}</p>`;
    const reqs = (D.rsets[r.req] || []).map(([i, mand]) => `<li>${esc(D.reqs[i])}${mand ? "<em>Wajib</em>" : ""}</li>`).join("");
    const why = m.kind === "jurusan" ? `<div class="why">${ico("check")}<span>Muncul karena jurusan <b>${esc(niceEdu(m.label))}</b> tercantum di kualifikasi pendidikan formasi ini.</span></div>`
      : m.kind === "mapel" ? `<div class="why mapel">${ico("info")}<span>Muncul karena nama mapelnya cocok dengan pencarianmu. Pastikan jurusanmu memenuhi kualifikasi di pengumuman resmi.</span></div>` : "";
    const g = gajiTxt(r, true);
    return detailTabs(r, inSheet, { why, pend, pendHtml, reqs, g });
  }
  function detailTabs(r, inSheet, x) {
    const nReq = (D.rsets[r.req] || []).length;
    const tabs = [["ringkas", "Ringkasan"], ["jurusan", `Jurusan · ${x.pend.length}`], ["dokumen", `Dokumen · ${nReq}`], ["jadwal", "Jadwal"]];
    const cur = tabs.some(t => t[0] === st.dtab) ? st.dtab : "ringkas";
    const panel = {
      ringkas: `${x.why}
        <dl class="kv kv2">
          <div><dt>Kebutuhan</dt><dd class="big">${fmt(r.jumlah)}</dd></div>
          <div><dt>Penghasilan / bulan</dt><dd>${x.g ? x.g.replace(/ – /, "–<br>") : "Tidak dicantumkan"}</dd></div>
          <div><dt>Batas usia</dt><dd>${r.umin}–${r.umax} tahun</dd></div>
        </dl>
        ${saingHTML(r)}
        <div class="sec"><h3>Lokasi penempatan</h3><p class="locline"><span class="lvl l${r.lvl}">${LVL[r.lvl]}</span>${esc(locTxt(r))}</p>
          ${r.lvl === 2 ? `<p>Mencakup ${r.prov.map(p => esc(D.provs[p])).join(", ")}. Penempatan pastinya ditentukan instansi.</p>` : ""}
          ${r.lvl === 4 ? `<p>Lokasi belum disebut di data SSCASN. Biasanya ditetapkan instansi setelah kelulusan.</p>` : ""}
          <p class="rawloc">SSCASN: ${esc(D.lok[r.lok])}</p></div>
        <div class="sec"><h3>Formasi</h3><p>${esc(D.peng[r.peng])} · ${esc(D.jf[r.jf].charAt(0) + D.jf[r.jf].slice(1).toLowerCase())} · ${esc(r.grp >= 0 ? D.grps[r.grp].replace(/\s*\|\s*/g, " / ") : "jenjang di pengumuman")}${r.str ? " · wajib STR" : ""}${r.dis ? " · ramah disabilitas" : ""}</p></div>
        ${r.job >= 0 ? `<div class="sec"><h3>Uraian tugas</h3><p>${esc(D.jobs[r.job])}</p></div>` : ""}`,
      jurusan: `<div class="sec"><h3>Jurusan yang diterima · ${x.pend.length}</h3>${x.pendHtml}</div>`,
      dokumen: `<div class="sec"><h3>Dokumen yang diunggah</h3><ol class="reqs">${x.reqs || "<li>Lihat pengumuman instansi</li>"}</ol></div>`,
      jadwal: jadwalHTML(r) || `<p class="hint">Jadwal belum tercantum di SSCASN.</p>`,
    };
    return `<div class="d-h">${logo(r.instName)}
        <div><h2 id="dTitle">${esc(r.jabName)}</h2><p><button type="button" class="instlink" data-instprof="${r.inst}">${esc(short(r.instName))} · lihat profil instansi</button> · ${esc(EV_SHORT[D.events[r.event]])}</p></div>
        <div class="acts"><button type="button" class="star" data-star="${r.id}" aria-pressed="${saved.has(r.id)}" aria-label="${saved.has(r.id) ? "Hapus dari tersimpan" : "Simpan formasi"}">${ico("star")}</button>${inSheet ? `<button type="button" class="x" data-close aria-label="Tutup">${ico("x")}</button>` : ""}</div></div>
      <div class="dtabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-dtab="${k}" aria-selected="${k === cur}">${l}</button>`).join("")}</div>
      <div class="d-b">${panel[cur]}</div>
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
  const rerender = () => { st.shown = PAGE; C.anim = true; render(); };

  // ---------- search profile: first-visit questions that become the default filters ----------
  const PROF_KEY = "cf-profil", PROF_SKIP = "cf-profil-lewati";
  let pendingProfil = false, pdraft = null, psugg = [], phi = 0;
  const profDlg = $("#profil");
  function loadProfil() {
    try { const p = JSON.parse(load(PROF_KEY) || "null"); return p && typeof p === "object" ? p : null; } catch (e) { return null; }
  }
  const chipToStr = c => c.type === "name" ? D.pnames[c.v] : "~" + c.v.toLowerCase();
  function strToChip(s) {
    if (s.startsWith("~")) return { type: "text", v: s.slice(1).toUpperCase() };
    const i = C.pnameUpper.indexOf(s.toUpperCase());
    return i >= 0 ? { type: "name", v: i } : { type: "text", v: s.toUpperCase() };
  }
  function applyProfil(p) {
    st.chips = (p.jurusan || []).map(strToChip);
    st.example = false;
    st.jenjang = p.jenjang || "";
    st.usia = p.usia >= 15 && p.usia <= 70 ? p.usia : null;
    const pi = p.prov ? (D.prov_kode || []).indexOf(p.prov) : -1;
    st.prov = pi >= 0 ? String(pi) : ""; st.kab = "";
    st.inst.clear(); // a profile is a fresh starting point, not stacked on an earlier instansi pick
    st.shown = PAGE; st.sel = null; if (st.event === -2) st.event = -1;
  }
  const curProfil = () => ({ jurusan: st.example ? [] : st.chips.map(chipToStr), jenjang: st.jenjang, usia: st.usia, prov: st.prov !== "" ? D.prov_kode[+st.prov] : "" });
  const sameProfil = (a, b) => JSON.stringify([a.jurusan || [], a.jenjang || "", a.usia || null, a.prov || ""]) === JSON.stringify([b.jurusan || [], b.jenjang || "", b.usia || null, b.prov || ""]);
  function profSummary(p) {
    const parts = [];
    if ((p.jurusan || []).length) parts.push(`<b>${esc(p.jurusan.map(s => s.startsWith("~") ? "“" + s.slice(1) + "”" : s).join(", "))}</b>`);
    else parts.push("semua jurusan");
    if (p.jenjang) { const o = [...$("#jenjang").options].find(x => x.value === p.jenjang); parts.push(esc(o ? o.text : p.jenjang)); }
    if (p.usia) parts.push(`${p.usia} th`);
    const pi = p.prov ? (D.prov_kode || []).indexOf(p.prov) : -1;
    parts.push(pi >= 0 ? esc(D.provs[pi]) : "di mana saja");
    return parts.join(" · ");
  }
  function renderProfbar() {
    const el = $("#profbar"); if (!el || !D) return;
    const p = loadProfil();
    if (!p) { el.innerHTML = `<button type="button" class="pbtn" data-profil>${ico("user")}Atur profil pencarian</button><span>Hasil langsung disaring sesuai jurusan, usia, dan lokasimu.</span>`; return; }
    const differs = !sameProfil(p, curProfil());
    el.innerHTML = `<span class="pv">${ico("user")}<span>Profilmu: ${profSummary(p)}</span></span><button type="button" class="pbtn" data-profil>Ubah profil</button>`
      + (differs ? `<button type="button" class="linkbtn" data-profil-apply>Kembali ke filter profil</button>` : "");
  }
  function maybeAskProfil() {
    if (qs.get("intro") === "0" || loadProfil() || load(PROF_SKIP) === "1") return;
    if (!D) { pendingProfil = true; return; }
    if (C.fromUrl) return; // a shared link opens straight on its results
    pendingProfil = false;
    openProfil();
  }
  function openProfil() {
    if (!profDlg || profDlg.open || !D) return;
    const p = loadProfil() || curProfil();
    pdraft = { jurusan: [...(p.jurusan || [])], jenjang: p.jenjang || "", usia: p.usia || null, prov: p.prov || "" };
    $("#pusia").value = pdraft.usia || "";
    $("#pprov").value = pdraft.prov;
    $("#pq").value = "";
    renderPDraft();
    if (profDlg.showModal) profDlg.showModal(); else profDlg.setAttribute("open", "");
    (mqWide.matches ? $("#pq") : $("#pOk")).focus();
  }
  function closeProfil() { if (profDlg.close) profDlg.close(); else profDlg.removeAttribute("open"); $("#psug").hidden = true; }
  function renderPDraft() {
    $("#pchips").innerHTML = pdraft.jurusan.map((s, i) => `<span class="chip">${s.startsWith("~") ? `“${esc(s.slice(1))}” <small>semua varian</small>` : esc(s)}<button type="button" aria-label="Hapus ${esc(s)}" data-prm="${i}">${ico("x")}</button></span>`).join("");
    $("#pq").placeholder = pdraft.jurusan.length ? "Tambah jurusan lain…" : "Ketik jurusan, mis. Akuntansi";
    const opts = [...$("#jenjang").options];
    $("#pjenjang").innerHTML = opts.map(o => `<button type="button" data-pj="${esc(o.value)}" aria-pressed="${pdraft.jenjang === o.value}">${esc(o.value ? o.text : "Semua")}</button>`).join("");
  }
  function psuggest() {
    const q = $("#pq").value.trim().toUpperCase(), ul = $("#psug");
    if (q.length < 2) { ul.hidden = true; $("#pq").setAttribute("aria-expanded", "false"); return; }
    const toks = q.split(/\s+/), hits = [];
    C.pnameUpper.forEach((n, i) => { if (toks.every(t => n.includes(t))) hits.push(i); });
    hits.sort((a, b) => C.pnameCount[b] - C.pnameCount[a]);
    psugg = ["~" + q.toLowerCase()].concat(hits.slice(0, 7).map(i => D.pnames[i]));
    phi = 0;
    ul.innerHTML = psugg.map((s, k) => k === 0
      ? `<li role="option" class="all on" data-pk="0"><span>Semua jurusan yang mengandung “${esc(q.toLowerCase())}”</span><span class="c">${hits.length} nama</span></li>`
      : `<li role="option" data-pk="${k}"><span>${esc(s)}</span><span class="c">${fmt(C.pnameCount[hits[k - 1]])} formasi</span></li>`).join("");
    ul.hidden = false; $("#pq").setAttribute("aria-expanded", "true");
  }
  function ppick(k) {
    const s = psugg[k]; if (!s) return;
    if (!pdraft.jurusan.includes(s)) pdraft.jurusan.push(s);
    $("#pq").value = ""; $("#psug").hidden = true; $("#pq").setAttribute("aria-expanded", "false");
    renderPDraft();
  }
  function bindProfil() {
    if (!profDlg) return;
    const pc = new Array(D.provs.length).fill(0); R.forEach(r => r.prov.forEach(p => pc[p]++));
    $("#pprov").insertAdjacentHTML("beforeend", D.provs.map((p, i) => pc[i] ? `<option value="${esc(D.prov_kode[i])}">${esc(p)}</option>` : "").join(""));
    const q = $("#pq");
    q.addEventListener("input", psuggest);
    q.addEventListener("keydown", e => {
      const ul = $("#psug");
      if (e.key === "ArrowDown" && !ul.hidden) { phi = Math.min(phi + 1, psugg.length - 1); e.preventDefault(); }
      else if (e.key === "ArrowUp" && !ul.hidden) { phi = Math.max(phi - 1, 0); e.preventDefault(); }
      else if (e.key === "Enter") { e.preventDefault(); if (!ul.hidden) ppick(phi); return; }
      else if (e.key === "Escape" && !ul.hidden) { e.preventDefault(); e.stopPropagation(); ul.hidden = true; return; }
      else if (e.key === "Backspace" && !q.value && pdraft.jurusan.length) { pdraft.jurusan.pop(); renderPDraft(); return; }
      else return;
      ul.querySelectorAll("li[data-pk]").forEach(li => li.classList.toggle("on", +li.dataset.pk === phi));
    });
    q.addEventListener("blur", () => setTimeout(() => { $("#psug").hidden = true; }, 120));
    $("#psug").addEventListener("mousedown", e => { const li = e.target.closest("li[data-pk]"); if (li) { e.preventDefault(); ppick(+li.dataset.pk); q.focus(); } });
    $("#pinput").addEventListener("click", e => { const b = e.target.closest("[data-prm]"); if (b) { pdraft.jurusan.splice(+b.dataset.prm, 1); renderPDraft(); } else q.focus(); });
    $("#pjenjang").addEventListener("click", e => { const b = e.target.closest("[data-pj]"); if (b) { pdraft.jenjang = b.dataset.pj; renderPDraft(); } });
    $("#pusia").addEventListener("input", e => { const v = parseInt(e.target.value, 10); pdraft.usia = v >= 15 && v <= 70 ? v : null; });
    $("#pprov").addEventListener("change", e => { pdraft.prov = e.target.value; });
    $("#pForm").addEventListener("submit", e => {
      e.preventDefault();
      if (q.value.trim().length >= 2) { psuggest(); ppick(0); } // typed but not picked: keep it as "semua varian"
      save(PROF_KEY, JSON.stringify(pdraft));
      applyProfil(pdraft); syncControls(); renderChips(); render();
      closeProfil();
      toast("Profil disimpan. Hasil disaring sesuai profilmu.");
    });
    const skip = () => { if (!loadProfil()) save(PROF_SKIP, "1"); };
    $("#pSkip").addEventListener("click", () => { skip(); closeProfil(); });
    profDlg.addEventListener("cancel", skip);
    profDlg.addEventListener("click", e => { if (e.target === profDlg) { skip(); closeProfil(); } });
    $("#profbar").addEventListener("click", e => {
      if (e.target.closest("[data-profil]")) openProfil();
      else if (e.target.closest("[data-profil-apply]")) { const p = loadProfil(); if (p) { applyProfil(p); syncControls(); renderChips(); render(); } }
    });
  }

  // ---------- instansi profile: what one instansi is looking for ----------
  const JENJANG_RE = /^(S-[1-3]|D-IV|D-III|D-II|D-I|SLTA|SMA|SMK|PROFESI)\b/i;
  const JJ_LABEL = { "S-1": "S-1", "S-2": "S-2", "S-3": "S-3", "D-IV": "D-IV", "D-III": "D-III", "D-II": "D-II", "D-I": "D-I", SLTA: "SMA/SMK", SMA: "SMA/SMK", SMK: "SMA/SMK", PROFESI: "Profesi" };
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  function miniBars(items, fmtV, attr) {
    const max = items.length ? items[0][1] : 1;
    return `<div class="bars ip-bars">${items.map(([k, v, label]) => `<${attr ? "button type=\"button\"" : "div"} class="bar" ${attr ? attr(k) : ""} title="${esc(label)}: ${fmtV(v)}"><span class="n"><span>${esc(label)}</span></span><span class="t"><i style="width:${Math.max(1, v / max * 100)}%"></i></span><span class="v">${fmtV(v)}</span></${attr ? "button" : "div"}>`).join("")}</div>`;
  }
  function instProfileHTML(i) {
    const name = D.inst[i], s = short(name);
    const all = R.filter(r => r.inst === i);
    const open = all.filter(r => r.reg.s !== "tutup");
    const rows = open.length ? open : all;
    const kb = rows.reduce((t, r) => t + r.jumlah, 0);
    const evs = [...new Set(rows.map(r => EV_SHORT[D.events[r.event]] || D.events[r.event]))];
    const rk = (rows.find(r => r.event === C.pelEv && r.rk) || rows.find(r => r.rk) || {}).rk;
    const reg = rows.find(r => r.rk) ? rows.find(r => r.rk).reg : { s: "?" };
    const p = pel(i), v = ratio(i);
    // jabatan, jurusan, jenjang, lokasi
    const jab = new Map(), jur = new Map(), jj = new Map(), prov = new Map(), lv = new Array(6).fill(0);
    let gmin = Infinity, gmax = 0, umin = 99, umax = 0;
    rows.forEach(r => {
      jab.set(r.jabName, (jab.get(r.jabName) || 0) + r.jumlah);
      const names = D.psets[r.pset];
      names.forEach(n => jur.set(n, (jur.get(n) || 0) + r.jumlah));
      new Set(names.map(n => (D.pnames[n].match(JENJANG_RE) || [])[1]).filter(Boolean).map(x => JJ_LABEL[x.toUpperCase()] || x)).forEach(x => jj.set(x, (jj.get(x) || 0) + r.jumlah));
      if (r.lvl <= 1 && r.prov.length === 1) prov.set(r.prov[0], (prov.get(r.prov[0]) || 0) + r.jumlah);
      lv[r.lvl] += r.jumlah;
      if (r.gmin) { gmin = Math.min(gmin, r.gmin); gmax = Math.max(gmax, r.gmax); }
      if (r.umax) { umin = Math.min(umin, r.umin); umax = Math.max(umax, r.umax); }
    });
    const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
    const jabTop = top(jab, 6).map(([k, val]) => [k, val, k]);
    const jurTop = top(jur, 8).map(([k, val]) => [k, val, niceEdu(D.pnames[k])]);
    const provTop = top(prov, 6).map(([k, val]) => [k, val, D.provs[k]]);
    const jjOrder = ["SMA/SMK", "D-I", "D-II", "D-III", "D-IV", "S-1", "Profesi", "S-2", "S-3"];
    const jjList = [...jj.entries()].sort((a, b) => jjOrder.indexOf(a[0]) - jjOrder.indexOf(b[0]));
    const g = gmax ? `Rp${(gmin / 1e6).toFixed(1).replace(".", ",")}–${(gmax / 1e6).toFixed(1).replace(".", ",")} jt` : "Tidak dicantumkan";
    const lvTxt = [["pasti di kab/kota atau provinsi", lv[0] + lv[1]], ["tingkat wilayah", lv[2]], ["kantor pusat", lv[3]], ["ditentukan instansi", lv[4] + lv[5]]]
      .filter(x => x[1]).map(([l, val]) => `<span><b>${pct(val, kb)}%</b> ${l}</span>`).join("");
    const regTxt = reg.s === "buka" ? `ditutup ${dShort(reg.b)} · ${reg.sisa <= 0 ? "hari terakhir" : reg.sisa + " hari lagi"}` : reg.s === "tutup" ? `sudah ditutup ${dShort(reg.b)}` : reg.s === "belum" ? `dibuka ${dShort(reg.a)}` : "–";
    return `<div class="detail ipwrap"><div class="d-h">${logo(name)}
        <div><h2 id="ipTitle">${esc(s)}</h2><p>${esc(name)} · ${esc(evs.join(", "))}</p></div>
        <div class="acts"><button type="button" class="x" data-close aria-label="Tutup">${ico("x")}</button></div></div>
      <div class="d-b">
        <dl class="kv ipkv">
          <div><dt>Formasi</dt><dd class="big">${fmt(rows.length)}</dd></div>
          <div><dt>Kebutuhan</dt><dd class="big">${fmt(kb)}</dd></div>
          <div><dt>Pelamar per kebutuhan</dt><dd class="big">${v !== null ? fmtRatio(v) : "–"}</dd></div>
          <div><dt>Pendaftaran</dt><dd>${regTxt}</dd></div>
          <div><dt>Gaji / bulan</dt><dd>${g}</dd></div>
          <div><dt>Batas usia</dt><dd>${umax ? `${umin}–${umax} tahun` : "–"}</dd></div>
        </dl>
        ${p && v !== null ? `<p class="ipnote">${fmt(p[0])} pelamar dan ${fmt(p[1])} sudah submit, data BKN per ${dWhen(D.pelamar.per)}. Dihitung untuk seluruh formasi ${esc(s)}.</p>` : ""}
        <div class="sec"><h3>Jabatan dengan kebutuhan terbanyak</h3>${miniBars(jabTop, fmt)}</div>
        ${jurTop.length ? `<div class="sec"><h3>Jurusan yang paling banyak diterima</h3>
          <p class="ipnote">Angka = kebutuhan yang menerima jurusan itu. Satu formasi biasanya menerima banyak jurusan, jadi angkanya tidak dijumlahkan. Ketuk jurusan untuk melihat formasinya.</p>
          ${miniBars(jurTop, fmt, k => `data-ipjur="${k}"`)}</div>` : `<div class="sec"><h3>Jurusan yang diterima</h3><p>Formasi ${esc(s)} tidak mencantumkan jurusan di data SSCASN.</p></div>`}
        ${jjList.length ? `<div class="sec"><h3>Jenjang pendidikan</h3><div class="ipjj">${jjList.map(([k, val]) => `<span><b>${esc(k)}</b> ${fmt(val)} kebutuhan</span>`).join("")}</div></div>` : ""}
        <div class="sec"><h3>Lokasi penempatan</h3><div class="iplv">${lvTxt}</div>
          ${provTop.length ? miniBars(provTop, fmt) : `<p class="ipnote">Belum ada formasi dengan lokasi pasti per provinsi.</p>`}</div>
      </div>
      <div class="d-f"><span class="ctas">
        <button type="button" class="cta" data-ipgo="mine">Formasi ${esc(s)} yang cocok untukku</button>
        <button type="button" class="cta ghost" data-ipgo="all">Semua formasi ${esc(s)}</button></span>
        ${rk && rk.link_pengumuman ? `<a class="linkbtn" href="${esc(rk.link_pengumuman)}" target="_blank" rel="noopener">Pengumuman resmi ${ico("ext")}</a>` : ""}</div></div>`;
  }
  const instDlg = $("#instdlg");
  function openInst(i) {
    if (!instDlg || !D || !D.inst[i]) return;
    instDlg.dataset.inst = i;
    instDlg.innerHTML = instProfileHTML(+i);
    if (!instDlg.open) { if (instDlg.showModal) instDlg.showModal(); else instDlg.setAttribute("open", ""); }
    instDlg.querySelector(".d-b").scrollTop = 0;
  }
  const closeDlg = d => { if (d.close) d.close(); else d.removeAttribute("open"); };
  function goInst(i, mode, jur) {
    if (mode === "all" || jur !== undefined) {
      st.chips = jur !== undefined ? [{ type: "name", v: +jur }] : []; st.example = false;
      if (mode === "all") { st.jenjang = ""; st.usia = null; st.prov = ""; st.kab = ""; }
    }
    st.inst = new Set([+i]); st.event = -1; st.sel = null;
    closeDlg(instDlg); closeDlg($("#sheet"));
    syncControls(); renderChips(); rerender();
    $("#tabs").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---------- data updates: what changed since the last versions ----------
  const KOLOM = { nama_pendidikan: "jurusan yang diterima", persyaratan: "syarat dokumen", lokasi_formasi: "lokasi", jumlah: "jumlah kebutuhan",
    is_butuh_str: "status wajib STR", is_disabilitas: "status disabilitas", nama_jabatan: "nama jabatan", jenis_formasi: "jenis formasi",
    usia_min: "batas usia", usia_max: "batas usia", penghasilan_min: "gaji", penghasilan_max: "gaji", jobdesc: "uraian tugas" };
  const instIdx = n => D.inst.indexOf(n);
  const dTime = s => { const d = new Date(s); return `${dLong(d)}, ${d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).replace(":", ".")} WIB`; };
  function newsSummary(e) {
    if (e.instansi_baru.length) return `${e.instansi_baru.map(x => short(x.nama)).join(", ")} masuk · +${fmt(e.formasi_baru)} formasi`;
    if (e.formasi_baru || e.formasi_hilang) return `${e.formasi_baru ? "+" + fmt(e.formasi_baru) : ""}${e.formasi_hilang ? " −" + fmt(e.formasi_hilang) : ""} formasi`;
    return "Isi formasi diperbarui";
  }
  function newsHTML() {
    const list = D.perubahan || [];
    const item = e => {
      const s = e.sebelum, t = e.sesudah, dk = t.kebutuhan - s.kebutuhan;
      const cols = {}; Object.entries(e.kolom_berubah || {}).forEach(([k, n]) => { const l = KOLOM[k] || k; cols[l] = Math.max(cols[l] || 0, n); });
      const old = (e.per_instansi || []).filter(p => p.formasi[0]);
      return `<li class="nw">
        <div class="nw-h"><b>${dTime(e.per)}</b><span>${esc(newsSummary(e))}</span></div>
        <p class="nw-t">${fmt(s.formasi)} → <b>${fmt(t.formasi)}</b> formasi · ${fmt(s.kebutuhan)} → <b>${fmt(t.kebutuhan)}</b> kebutuhan${dk ? ` (${dk > 0 ? "+" : "−"}${fmt(Math.abs(dk))})` : ""}</p>
        ${e.instansi_baru.length ? `<div class="nw-g"><h4>Instansi baru</h4>${e.instansi_baru.map(x => { const k = instIdx(x.nama);
          return `<div class="nw-i">${logo(x.nama)}<span><b>${esc(short(x.nama))}</b><small>${fmt(x.formasi)} formasi · ${fmt(x.kebutuhan)} kebutuhan</small></span>${k >= 0 ? `<button type="button" class="sharebtn" data-ipopen="${k}">Lihat profil</button>` : ""}</div>`; }).join("")}</div>` : ""}
        ${old.length ? `<div class="nw-g"><h4>Berubah di instansi lama</h4><ul class="nw-l">${old.map(x => `<li><b>${esc(short(x.nama))}</b>: ${fmt(x.formasi[0])} → ${fmt(x.formasi[1])} formasi, ${fmt(x.kebutuhan[0])} → ${fmt(x.kebutuhan[1])} kebutuhan</li>`).join("")}</ul></div>` : ""}
        ${Object.keys(cols).length ? `<div class="nw-g"><h4>Isi formasi yang diperbarui</h4><ul class="nw-l">${Object.entries(cols).map(([l, n]) => `<li>${esc(l)} di ${fmt(n)} formasi</li>`).join("")}</ul></div>` : ""}
        ${e.contoh_baru && e.contoh_baru.length ? `<div class="nw-g"><h4>Formasi baru dengan kebutuhan terbanyak</h4><ul class="nw-l">${e.contoh_baru.slice(0, 5).map(c => `<li>${esc(niceJab(c.jabatan))} · ${esc(short(c.instansi))} · <b>${fmt(c.jumlah)}</b> kebutuhan</li>`).join("")}</ul></div>` : ""}
      </li>`;
    };
    return `<div class="detail ipwrap"><div class="d-h nw-top"><span class="nw-ic">${ico("cal")}</span>
        <div><h2 id="nwTitle">Pembaruan data</h2><p>Dicek otomatis dari SSCASN. Terakhir dicek ${dTime(D.updated)}.</p></div>
        <div class="acts"><button type="button" class="x" data-close aria-label="Tutup">${ico("x")}</button></div></div>
      <div class="d-b">${list.length ? `<ol class="nw-list">${list.map(item).join("")}</ol>` : `<p>Belum ada catatan pembaruan.</p>`}
        <p class="ipnote">Formasi yang ditambahkan dalam 7 hari terakhir diberi label <span class="tag baru">Baru</span> di daftar, dan bisa diurutkan lewat “Urut: terbaru ditambahkan”.</p></div></div>`;
  }
  const newsDlg = $("#newsdlg");
  function openNews() {
    if (!newsDlg || !D) return;
    newsDlg.innerHTML = newsHTML();
    if (newsDlg.showModal) newsDlg.showModal(); else newsDlg.setAttribute("open", "");
  }
  function renderNewsBtn() {
    const el = $("#newsBtn"); if (!el) return;
    const e = (D.perubahan || []).find(x => x.formasi_baru || x.instansi_baru.length) || (D.perubahan || [])[0];
    if (!e) { el.hidden = true; return; }
    el.innerHTML = `<span class="nb-dot"></span><b>Baru ${dShort(new Date(e.per))}</b><span>${esc(newsSummary(e))}</span>${ico("ext", "i nb-go")}`;
    el.hidden = false;
  }
  function bindInfo() {
    // which updates count as "baru": added within 7 days of the latest data check
    const ref = Date.parse(D.updated) || Date.now();
    C.baru = new Set((D.perubahan || []).map((e, k) => ref - Date.parse(e.per) <= 7 * 864e5 ? k : -1).filter(k => k >= 0));
    renderNewsBtn();
    $("#newsBtn")?.addEventListener("click", openNews);
    [instDlg, newsDlg].forEach(d => d && d.addEventListener("click", e => {
      if (e.target.closest("[data-close]") || e.target === d) { closeDlg(d); return; }
      const o = e.target.closest("[data-ipopen]"); if (o) { closeDlg(newsDlg); openInst(+o.dataset.ipopen); return; }
      const j = e.target.closest("[data-ipjur]"); if (j) { goInst(instDlg.dataset.inst, "mine", j.dataset.ipjur); return; }
      const g = e.target.closest("[data-ipgo]"); if (g) goInst(instDlg.dataset.inst, g.dataset.ipgo);
    }));
    document.addEventListener("click", e => { const b = e.target.closest("[data-instprof]"); if (b) { e.preventDefault(); openInst(+b.dataset.instprof); } });
    const lihat = qs.get("lihat");
    if (lihat) { const k = D.inst.findIndex((n, x) => instSlug(x) === lihat); if (k >= 0) openInst(k); }
    if (qs.get("pembaruan") === "1") openNews();
  }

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
    $("#barsMode").addEventListener("click", e => { const b = e.target.closest("[data-ov]"); if (b) { st.ov = b.dataset.ov; st.bdir = "desc"; st.ball = false; render(); } });
    $("#bars").addEventListener("click", e => { const d = e.target.closest("[data-bdir]"); if (d) { st.bdir = d.dataset.bdir; render(); return; } if (e.target.closest("[data-ball]")) { st.ball = !st.ball; render(); } });
    $("#qdesc").addEventListener("click", e => {
      if (e.target.closest("[data-share]")) share();
      if (e.target.closest("[data-showbars]")) { document.body.classList.toggle("bars-open"); render(); }
    });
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
    $("#jab").addEventListener("change", e => { st.jab = e.target.value; st.sel = null; rerender(); });
    $("#dok").addEventListener("change", e => { st.dok = e.target.value; st.sel = null; rerender(); });
    $("#jenisJabatan").addEventListener("change", e => { st.jenisJabatan = e.target.value; rerender(); });
    $("#fDis").addEventListener("change", e => { st.dis = e.target.checked; rerender(); });
    $("#fBelum").addEventListener("change", e => { st.belum = e.target.checked; rerender(); });
    $("#sort").addEventListener("change", e => { st.sort = e.target.value; render(); });
    $("#reset").addEventListener("click", () => {
      Object.assign(st, { prov: "", kab: "", peng: "", jf: "", jab: "", dok: "", jenisJabatan: "", dis: false, belum: true, tutup: false, sel: null });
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
      const tb = e.target.closest("[data-dtab]"); if (tb) { st.dtab = tb.dataset.dtab; inSheet ? openSheet($("#sheet").dataset.id) : renderDetail(); return; }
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
