"""Map SSCASN `lokasi_formasi` text to a location level, province(s) and kab/kota.

Levels (PRD §8.3):
    kabkota           penempatan tercatat sampai kabupaten/kota
    provinsi          tercatat sampai provinsi
    wilayah           hanya tingkat pulau/wilayah (beberapa provinsi)
    pusat             kantor pusat instansi
    belum_ditentukan  data SSCASN tidak menyebut lokasi
    belum_dipetakan   ada unit daerah, tetapi kamus belum mengenalinya
"""
from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from pathlib import Path

KAMUS = Path(__file__).resolve().parent / "kamus"
LEVELS = ["kabkota", "provinsi", "wilayah", "pusat", "belum_ditentukan", "belum_dipetakan"]


@dataclass
class Lokasi:
    level: str
    prov: list[str] = field(default_factory=list)  # kode provinsi, mis. "33"
    kab: str | None = None                          # kode kab/kota, mis. "33.27"
    label: str = ""
    sumber: str = ""                                 # aturan yang dipakai (untuk laporan)


def _word_re(words):
    """One regex that finds any of `words` as a whole word, longest first."""
    alts = sorted({w for w in words if w}, key=len, reverse=True)
    return re.compile(r"(?<![A-Z0-9])(" + "|".join(re.escape(a) for a in alts) + r")(?![A-Z0-9])")


def _key(name: str) -> str:
    """Spelling-insensitive key: 'Palangka Raya' == 'Palangkaraya', 'Pangkajene Kepulauan' == 'Pangkajene dan Kepulauan'."""
    n = re.sub(r"\bDAN\b", "", name.upper())
    return re.sub(r"[^A-Z]", "", n)


def _title(s: str) -> str:
    keep = {"KPPG", "KSDA", "BKSDA", "PSDKP", "UPT", "BPKH", "BPHL", "BPDAS", "KPH", "RI", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII",
            "UIN", "IAIN", "STAIN", "UHN", "IAKN", "STAHN", "STAKN", "STABN", "RS", "RSUD", "RSUP", "BIN", "BPS", "SMK"}
    out = []
    for w in s.split():
        out.append(w.upper() if w.upper() in keep else (w.lower() if w.lower() in {"dan", "di"} and out else w.capitalize()))
    return " ".join(out)


class Locator:
    def __init__(self, kamus_dir: Path = KAMUS):
        w = json.loads((kamus_dir / "wilayah.json").read_text(encoding="utf-8"))
        a = json.loads((kamus_dir / "aturan_lokasi.json").read_text(encoding="utf-8"))
        self.prov = {k: v["tampil"] for k, v in w["provinsi"].items()}
        self.kab = {k["kode"]: k for k in w["kabkota"]}
        # kab/kota by name: "KABUPATEN X" / "KOTA X" exact, and bare "X" -> list of codes
        self.kab_full, self.kab_inti, self.kab_key = {}, {}, {}
        for k in w["kabkota"]:
            self.kab_full[f"{k['jenis'].upper()} {k['inti'].upper()}"] = k["kode"]
            self.kab_inti.setdefault(k["inti"].upper(), []).append(k["kode"])
            self.kab_key.setdefault((k["jenis"], _key(k["inti"])), k["kode"])
            self.kab_key.setdefault(("*", _key(k["inti"])), [])
            self.kab_key[("*", _key(k["inti"]))].append(k["kode"])
        # province aliases: official names + short names + abbreviations
        alias = {}
        for kode, v in w["provinsi"].items():
            alias[v["nama"].upper()] = kode
            alias[v["tampil"].upper()] = kode
        alias.update({k.upper(): v for k, v in a["alias_provinsi"].items()})
        self.prov_alias = alias
        self.prov_re = _word_re(alias)
        self.kab_re = _word_re(self.kab_inti)
        self.region = a["region"]
        self.region_re = re.compile(r"(?:WILAYAH|REGIONAL)\s+(" + "|".join(re.escape(r) for r in sorted(self.region, key=len, reverse=True)) + r")(?![A-Z])")
        self.belum = [(re.compile(b["pola"]), b["label"]) for b in a["belum_ditentukan"]]
        self.unit_kata = _word_re(k.strip() for k in a["unit_daerah_kata"])
        self.units = sorted(a["unit"], key=lambda u: len(u["pola"]), reverse=True)
        for unit in self.units:  # resolve kab/kota names written in the dictionary
            if unit.get("kab_nama"):
                code = self.kab_by_name(unit["kab_nama"])
                if not code:
                    raise ValueError(f"kamus unit: kab/kota tidak dikenal: {unit['kab_nama']}")
                unit["kab"] = code

    # ---------- helpers ----------
    def kab_by_name(self, name: str, prefer: str | None = None) -> str | None:
        """Resolve 'Kab. X', 'Kota X', 'Kabupaten X' or bare 'X' to a kab/kota code."""
        n = re.sub(r"\s+", " ", name.upper().strip(" .,"))
        n = re.sub(r"^KAB\.?\s+", "KABUPATEN ", n)
        n = re.sub(r"\s+\d+$", "", n)  # "CIANJUR 1" -> "CIANJUR"
        if n in self.kab_full:
            return self.kab_full[n]
        m = re.match(r"(KABUPATEN|KOTA) (.+)$", n)
        if m:  # spelling variants: "KOTA PALANGKA RAYA" -> Kota Palangkaraya
            hit = self.kab_key.get((m.group(1).capitalize(), _key(m.group(2))))
            if hit:
                return hit
            n = m.group(2)
            prefer = prefer or m.group(1).capitalize()
        codes = self.kab_inti.get(n, []) or self.kab_key.get(("*", _key(n)), [])
        if len(codes) == 1:
            return codes[0]
        if len(codes) > 1:  # e.g. Solok: Kabupaten & Kota share the bare name
            want = prefer or "Kabupaten"
            for c in codes:
                if self.kab[c]["jenis"] == want:
                    return c
        return None

    def kab_label(self, code: str) -> str:
        k = self.kab[code]
        return f"{k['tampil']}, {self.prov[k['prov']]}"

    def find_prov(self, text: str) -> str | None:
        m = self.prov_re.search(text.upper())
        return self.prov_alias[m.group(1)] if m else None

    def hub_prov(self, text: str) -> str | None:
        p = self.find_prov(text)
        if p:
            return p
        m = self.kab_re.search(text.upper())
        provs = {self.kab[c]["prov"] for c in self.kab_inti[m.group(1)]} if m else set()
        return provs.pop() if len(provs) == 1 else None

    # ---------- main ----------
    def locate(self, lokasi: str, jenis_pengadaan: str) -> Lokasi:
        raw = re.sub(r"\s+", " ", (lokasi or "").strip())
        u = raw.upper()
        segs = [s.strip() for s in raw.split("|") if s.strip()]

        # 1) PPPK rows already name a region: "Kab. X", "Kota X", "Prov. X"
        if jenis_pengadaan != "CPNS":
            m = re.match(r"(KAB\.|KABUPATEN|KOTA)\s+(.+)$", u)
            if m:
                code = self.kab_by_name(f"{'KOTA' if m.group(1) == 'KOTA' else 'KABUPATEN'} {m.group(2)}")
                if code:
                    return Lokasi("kabkota", [self.kab[code]["prov"]], code, self.kab_label(code), "pppk-kabkota")
            if u.startswith("PROV"):
                p = self.find_prov(u[5:])
                if p:
                    return Lokasi("provinsi", [p], None, f"Prov. {self.prov[p]}", "pppk-provinsi")

        # 2) explicitly undetermined placements
        for rx, label in self.belum:
            m = rx.search(u)
            if m:
                return Lokasi("belum_ditentukan", [], None, label.replace("{1}", m.group(1) if m.groups() else ""), "belum")

        # 3) island/region level units ("... Wilayah Kalimantan", "Regional Sumatera")
        m = self.region_re.search(u)
        if m:
            key = m.group(1)
            return Lokasi("wilayah", list(self.region[key]), None, f"Wilayah {_title(key)}", "wilayah")

        # 4) curated unit dictionary (kamus unit kerja)
        for unit in self.units:
            if unit["pola"] in u:
                kab = unit.get("kab")
                prov = unit.get("prov") or ([self.kab[kab]["prov"]] if kab else [])
                label = unit.get("label") or (self.kab_label(kab) if kab else ", ".join(self.prov[p] for p in prov))
                return Lokasi(unit["level"], list(prov), kab, label, "kamus-unit")

        unit_seg = next((s for s in segs[1:] if self.unit_kata.search(s.upper())), None)

        # 5) Badan Gizi Nasional regional offices: "KPPG Kelas II <kab/kota>" and "KPPG Kelas I <provinsi>"
        m = re.search(r"KPPG KELAS II (KOTA |KABUPATEN )?([A-Z .'-]+?)(?: \d+)?(?: \||$)", u)
        if m:
            code = self.kab_by_name((m.group(1) or "") + m.group(2), prefer="Kota" if m.group(1) == "KOTA " else None)
            if code:
                return Lokasi("kabkota", [self.kab[code]["prov"]], code, self.kab_label(code), "kppg-ii")
        # Polres / Polresta <kab/kota>
        m = re.search(r"POLRES(?:TA|TABES)? ([A-Z .'-]+?)(?: \||$)", u)
        if m:
            code = self.kab_by_name(m.group(1), prefer="Kota" if "POLRESTA" in u else None)
            if code:
                return Lokasi("kabkota", [self.kab[code]["prov"]], code, self.kab_label(code), "polres")

        # 5b) the last segment ends with an explicit "KAB. X" / "KOTA X" (Kemenkes puskesmas: "PUSKESMAS OKA KAB. FLORES TIMUR").
        #     Tried from the right, so "PUSKESMAS SENTANI KOTA KAB. JAYAPURA" resolves to Kab. Jayapura.
        last = re.sub(r"\s+", " ", segs[-1].upper()) if len(segs) > 1 else ""
        for t in reversed(list(re.finditer(r"(?:^|(?<=[\s.]))(KABUPATEN|KAB\.|KAB(?=\s)|KOTA(?=\s))", last))):
            code = self.kab_by_name(f"{'KOTA' if t.group(1) == 'KOTA' else 'KABUPATEN'} {last[t.end():].strip(' .')}")
            if code:
                unit = _title(last[: t.start()].strip(" .,-"))[:60]
                return Lokasi("kabkota", [self.kab[code]["prov"]], code, f"{unit} ({self.kab_label(code)})" if unit else self.kab_label(code), "kabkota-eksplisit")
        # 5c) a regional hospital under a national referral hospital: "... | RSUP X | RS UMUM DAERAH TULANG BAWANG BARAT".
        #     The coordinating RSUP can sit in another province, so the hospital's own name decides.
        m = re.match(r"(?:RS UMUM DAERAH|RUMAH SAKIT UMUM DAERAH|RSUD|RS UMUM|RS DAERAH)\s+(.+)$", last)
        if m and len(segs) >= 3:
            name = re.sub(r"^(KABUPATEN|KAB\.?|KOTA)\s*", "", m.group(1)).strip()
            code = self.kab_by_name(name)
            hit = None if code else self.kab_re.search(name)
            codes = [code] if code else (self.kab_inti[hit.group(1)] if hit else [])
            provs = {self.kab[c]["prov"] for c in codes}
            hub = self.hub_prov(" | ".join(segs[1:-1]))
            label = _title(segs[-1])[:60]
            if hit and len(hit.group(1).split()) == 1 and len(provs) == 1 and hub and hub not in provs:
                # a one-word kab name inside a longer name ("RSUD NYI AGENG SERANG" is in Kulon Progo, "RS UMUM PANCUR BATU"
                # in Deli Serdang): not trusted when the coordinating hospital is in another province, so list both
                p = provs.pop()
                return Lokasi("wilayah", [p, hub], None, f"{label} ({self.prov[p]} atau {self.prov[hub]})", "rsud-ragu")
            if len(codes) == 1:
                return Lokasi("kabkota", [self.kab[codes[0]]["prov"]], codes[0], f"{label} ({self.kab_label(codes[0])})", "rsud")
            if len(provs) == 1:
                p = provs.pop()
                return Lokasi("provinsi", [p], None, f"{label} ({self.prov[p]})", "rsud")

        # 6) a province named anywhere after the instansi segment
        tail = " | ".join(segs[1:]) if len(segs) > 1 else raw
        p = self.find_prov(tail)
        if p:
            label = _title(unit_seg) if unit_seg else self.prov[p]
            return Lokasi("provinsi", [p], None, label, "nama-provinsi")

        # 7) a kab/kota named inside a regional unit -> province is known, exact kab is only a hint.
        #    National parks are skipped: their names collide with kab/kota names (TN Batang Gadis is not in Kab. Batang).
        if unit_seg and "TAMAN NASIONAL" not in unit_seg.upper():
            m = self.kab_re.search(unit_seg.upper())
            provs = {self.kab[c]["prov"] for c in self.kab_inti[m.group(1)]} if m else set()
            if len(provs) == 1:  # e.g. "Sorong" is both Kab. and Kota, but both are in Papua Barat Daya
                p = provs.pop()
                return Lokasi("provinsi", [p], None, f"{_title(unit_seg)} ({self.prov[p]})", "nama-kabkota")
        if unit_seg:
            return Lokasi("belum_dipetakan", [], None, _title(unit_seg)[:80], "unit-tak-dikenal")

        # 8) everything else is a head-office unit
        return Lokasi("pusat", ["31"], None, "Kantor pusat (umumnya Jakarta)", "pusat")
