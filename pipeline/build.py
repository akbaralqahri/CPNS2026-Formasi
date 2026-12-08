"""Turn data/raw/latest.json.gz into the compact files the website reads, plus a build report.

Outputs:
    public/data/formasi.json   all formasi, compact (lookup tables + one array per row)
    public/data/meta.json      update time, totals, location coverage
    public/data/statistik.json summary ranks for the Statistik page and the stories
    data/laporan/laporan-build.md   what still needs manual mapping

Usage:
    python -I pipeline/build.py                # build from data/raw/latest.json.gz
    python -I pipeline/build.py --preview      # also refresh preview/data.json
    python -I pipeline/build.py --raw FILE     # build from another raw file (.json or .json.gz)
"""
from __future__ import annotations

import argparse
import gzip
import json
import re
import shutil
import sys
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from jurusan import Mapel, jenjang_of, load_sinonim, nice_jabatan, split_pendidikan  # noqa: E402
from jadwal import parse_rekrutmen  # noqa: E402
from lokasi import LEVELS, Locator  # noqa: E402
import pelamar as pelamar_mod  # noqa: E402
import perubahan as perubahan_mod  # noqa: E402
import statistik as statistik_mod  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw" / "latest.json.gz"
STATE = ROOT / "data" / "raw" / "latest.meta.json"
TAHAPAN = ROOT / "data" / "raw" / "tahapan.json"
OUT = ROOT / "public" / "data"
REPORT = ROOT / "data" / "laporan" / "laporan-build.md"
PREVIEW = ROOT / "preview" / "data.json"
KAMUS = Path(__file__).resolve().parent / "kamus"
WIB = timezone(timedelta(hours=7))
JENIS_JABATAN = {"JF": "fungsional", "JP": "pelaksana"}
COLS = ["event", "peng", "inst", "jab", "jf", "lok", "jumlah", "gmin", "gmax", "umin", "umax", "pset", "job", "str", "dis",
        "req", "grp", "lvl", "prov", "kab", "label", "id", "rek", "jenis_jabatan", "baru"]


class Table:
    """Value -> index lookup table (keeps first-seen order)."""
    def __init__(self):
        self.idx, self.items = {}, []

    def __call__(self, v):
        if v is None:
            return -1
        if v not in self.idx:
            self.idx[v] = len(self.items)
            self.items.append(v)
        return self.idx[v]


def load_raw(path: Path) -> list[dict]:
    data = path.read_bytes()
    if path.suffix == ".gz":
        data = gzip.decompress(data)
    return json.loads(data)["data"]


def build(rows: list[dict]) -> tuple[dict, dict, str]:
    loc = Locator()
    mapel = Mapel()
    instansi_kamus = {k: v for k, v in json.loads((KAMUS / "instansi.json").read_text(encoding="utf-8")).items() if not k.startswith("_")}
    prov_codes = sorted(loc.prov)
    prov_idx = {c: i for i, c in enumerate(prov_codes)}

    T = {k: Table() for k in ["events", "peng", "inst", "jab", "jf", "lok", "labels", "pnames", "jobs", "reqs", "grps", "kabs", "jenis_jabatan"]}
    jadwal = {}
    if TAHAPAN.exists():
        for e in json.loads(TAHAPAN.read_text(encoding="utf-8")):
            r = parse_rekrutmen(e)
            if r["id"]:
                jadwal[r["id"]] = r
    rek_table, rekrutmen = Table(), []
    psets, pset_idx = [], {}
    rsets, rset_idx = [], {}
    out_rows = []
    jab_mapel = {}
    stats = {"level": Counter(), "level_kb": Counter(), "sumber": Counter(), "unmapped": Counter(), "pppk_unresolved": Counter(),
             "inst_level": defaultdict(Counter), "events": Counter(), "events_kb": Counter()}

    stats["tanpa_jadwal"] = Counter()

    def rek_index(rid):
        if not rid or rid not in jadwal:
            stats["tanpa_jadwal"][rid or "(kosong)"] += 1
            return -1
        i = rek_table(rid)
        if i == len(rekrutmen):
            rekrutmen.append(jadwal[rid])
        return i

    # change log: newest first; each formasi gets the index of the update that added it (-1 = in the first snapshot)
    ubah = perubahan_mod.load()[:30]
    first_seen = {}
    for k in range(len(ubah) - 1, -1, -1):
        for fid in ubah[k].get("ids_baru", []):
            first_seen[fid] = k

    for x in rows:
        names = tuple(sorted({T["pnames"](n) for n in split_pendidikan(x.get("nama_pendidikan"))}))
        if names not in pset_idx:
            pset_idx[names] = len(psets)
            psets.append(list(names))
        req = tuple((T["reqs"](re.sub(r"<[^>]+>", "", p.get("nama") or "").strip()), 1 if p.get("mandatory") else 0) for p in (x.get("persyaratan") or []))
        if req not in rset_idx:
            rset_idx[req] = len(rsets)
            rsets.append([list(r) for r in req])

        L = loc.locate(x["lokasi_formasi"], x["jenis_pengadaan"])
        kab_i = T["kabs"](loc.kab[L.kab]["tampil"]) if L.kab else -1
        jab_name = nice_jabatan(x["nama_jabatan"])
        jab_i = T["jab"](jab_name)
        prefix = re.match(r"([A-Z]{2})[0-9]", str(x.get("jabatan_kode") or "").strip().upper())
        jenis_jabatan = JENIS_JABATAN.get(prefix[1]) if prefix else None
        if x["jenis_pengadaan"] == "PPPK Guru" and jab_i not in jab_mapel:
            m = mapel.of(x["nama_jabatan"])
            if m:
                jab_mapel[jab_i] = {"mapel": m[0], "kata_kunci": m[1]}

        out_rows.append([
            T["events"](x["nama_event"]), T["peng"](x["jenis_pengadaan"]), T["inst"](x["instansi"]), jab_i,
            T["jf"](x["jenis_formasi"]), T["lok"](x["lokasi_formasi"]), x["jumlah"],
            x.get("penghasilan_min") or 0, x.get("penghasilan_max") or 0, x.get("usia_min"), x.get("usia_max"),
            pset_idx[names], T["jobs"](x.get("jobdesc")), 1 if str(x.get("is_butuh_str")) == "1" else 0,
            1 if str(x.get("is_disabilitas")) == "1" else 0, rset_idx[req], T["grps"](x.get("group_pendidikan")),
            LEVELS.index(L.level), [prov_idx[p] for p in L.prov], kab_i, T["labels"](L.label), x["id"],
            rek_index(x.get("rekrutmen_id")), T["jenis_jabatan"](jenis_jabatan), first_seen.get(x["id"], -1),
        ])
        kb = x["jumlah"]
        stats["level"][L.level] += 1
        stats["level_kb"][L.level] += kb
        stats["sumber"][L.sumber] += 1
        stats["inst_level"][x["instansi"]][L.level] += kb
        stats["events"][x["nama_event"]] += 1
        stats["events_kb"][x["nama_event"]] += kb
        if L.level == "belum_dipetakan":
            stats["unmapped"][(x["instansi"], L.label)] += kb
        if x["jenis_pengadaan"] != "CPNS" and L.level not in ("kabkota", "provinsi", "belum_ditentukan"):
            stats["pppk_unresolved"][x["lokasi_formasi"]] += 1

    state = json.loads(STATE.read_text(encoding="utf-8")) if STATE.exists() else {}
    updated = state.get("diambil") or datetime.now(WIB).isoformat(timespec="seconds")
    total_kb = sum(r[6] for r in out_rows)
    jenjang = Counter(j for n in T["pnames"].items if (j := jenjang_of(n)))

    formasi = {
        "versi": 1,
        "updated": updated,
        "berubah_terakhir": state.get("berubah_terakhir"),
        "sinonim": load_sinonim(),
        "cols": COLS,
        "levels": LEVELS,
        "events": T["events"].items, "peng": T["peng"].items, "inst": T["inst"].items, "jab": T["jab"].items,
        "jf": T["jf"].items, "lok": T["lok"].items, "labels": T["labels"].items, "pnames": T["pnames"].items,
        "psets": psets, "jobs": T["jobs"].items, "reqs": T["reqs"].items, "rsets": rsets, "grps": T["grps"].items,
        "kabs": T["kabs"].items,
        "provs": [loc.prov[c] for c in prov_codes], "prov_kode": prov_codes,
        "instansi_info": {n: instansi_kamus.get(n, {}) for n in T["inst"].items},
        "mapel": {str(k): v for k, v in sorted(jab_mapel.items())},
        "rekrutmen": rekrutmen,
        "jenis_jabatan": T["jenis_jabatan"].items,
        "perubahan": [{k: v for k, v in e.items() if k != "ids_baru"} for e in ubah],
        "rows": out_rows,
    }
    # applicants per instansi (BKN releases): latest release in full, older ones only as totals for a trend
    rilis = pelamar_mod.load()
    inst_idx = {n: i for i, n in enumerate(T["inst"].items)}
    stats["pelamar_tak_dikenal"] = [n for n in (rilis[0]["instansi"] if rilis else {}) if n not in inst_idx]
    if rilis:
        r0 = rilis[0]
        formasi["pelamar"] = {
            "per": r0["per"], "seleksi": r0.get("seleksi"), "sumber": r0.get("sumber"),
            "total": [r0.get("total_pelamar"), r0.get("total_submit")],
            "inst": {str(inst_idx[n]): v for n, v in r0["instansi"].items() if n in inst_idx},
            "riwayat": [{"per": r["per"], "total": [r.get("total_pelamar"), r.get("total_submit")]} for r in reversed(rilis)],
        }
    daftar = defaultdict(list)
    for r in rekrutmen:
        daftar[r["event"]].append(r)
    meta = {
        "updated": updated,
        "berubah_terakhir": state.get("berubah_terakhir"),
        "sumber": state.get("sumber", "https://api-rekrutmen.bkn.go.id/portal/api/spf"),
        "formasi": len(out_rows),
        "kebutuhan": total_kb,
        "jalur": {e: {"formasi": stats["events"][e], "kebutuhan": stats["events_kb"][e]} for e in T["events"].items},
        "instansi": len(T["inst"].items),
        "nama_pendidikan": len(T["pnames"].items),
        "lokasi_level_kebutuhan": {lv: stats["level_kb"][lv] for lv in LEVELS},
        "jenjang_pendidikan": dict(jenjang.most_common()),
        "pelamar": {"per": rilis[0]["per"], "total": rilis[0].get("total_pelamar"), "submit": rilis[0].get("total_submit")} if rilis else None,
        "pendaftaran": {e: {"mulai": min((r["daftar_mulai"] for r in rs if r["daftar_mulai"]), default=None),
                            "akhir": max((r["daftar_akhir"] for r in rs if r["daftar_akhir"]), default=None)}
                        for e, rs in daftar.items()},
    }
    report = render_report(meta, stats, instansi_kamus, T["inst"].items, total_kb, rekrutmen)
    return formasi, meta, report


def num(v: int) -> str:
    """Indonesian thousands separator: 95543 -> '95.543'."""
    return f"{v:,}".replace(",", ".")


def render_report(meta, stats, instansi_kamus, inst_names, total_kb, rekrutmen) -> str:
    pct = lambda v: f"{v / total_kb * 100:.1f}%" if total_kb else "-"
    lines = [
        "# Laporan build data formasi",
        "",
        f"- Data diambil: {meta['updated']}",
        f"- Data terakhir berubah: {meta['berubah_terakhir'] or '-'}",
        f"- Total: **{num(meta['formasi'])} formasi**, **{num(meta['kebutuhan'])} kebutuhan**, {meta['instansi']} instansi, {num(meta['nama_pendidikan'])} nama pendidikan",
        f"- Pelamar (rilis BKN): {num(meta['pelamar']['total'])} pelamar, {num(meta['pelamar']['submit'])} submit, per {meta['pelamar']['per']}" if meta.get("pelamar") else "- Pelamar: belum ada data",
        "",
        "## Per jalur",
        "",
        "| Jalur | Formasi | Kebutuhan |",
        "|---|---:|---:|",
    ]
    for e, v in meta["jalur"].items():
        lines.append(f"| {e} | {v['formasi']:,} | {v['kebutuhan']:,} |".replace(",", "."))
    lines += ["", "## Jadwal pendaftaran per instansi", "", "| Jalur | Instansi | Pendaftaran | Tautan pengumuman |", "|---|---|---|---|"]
    for r in sorted(rekrutmen, key=lambda r: (r["event"], r["instansi"])):
        span = f"{(r['daftar_mulai'] or '?')[:10]} s.d. {(r['daftar_akhir'] or '?')[:10]}"
        lines.append(f"| {r['event']} | {r['instansi']} | {span} | {r['link_pengumuman'] or '-'} |")
    if stats["tanpa_jadwal"]:
        lines.append(f"\n{sum(stats['tanpa_jadwal'].values())} baris formasi tidak punya jadwal (rekrutmen_id tidak ada di api/tahapan).")
    lines += ["", "## Cakupan lokasi (berdasarkan kebutuhan)", "", "| Tingkat lokasi | Baris | Kebutuhan | Porsi |", "|---|---:|---:|---:|"]
    for lv in LEVELS:
        lines.append(f"| {lv} | {stats['level'][lv]:,} | {stats['level_kb'][lv]:,} | {pct(stats['level_kb'][lv])} |".replace(",", "."))
    lines += ["", "## Per instansi", "", "| Instansi | " + " | ".join(LEVELS) + " |", "|---|" + "---:|" * len(LEVELS)]
    for inst, c in sorted(stats["inst_level"].items(), key=lambda kv: -sum(kv[1].values())):
        lines.append(f"| {inst} | " + " | ".join(f"{c[lv]:,}".replace(",", ".") for lv in LEVELS) + " |")

    lines += ["", "## Perlu dicek manual", ""]
    new_inst = [n for n in inst_names if n not in instansi_kamus]
    lines.append(f"### Instansi baru tanpa singkatan/logo ({len(new_inst)})")
    lines += [f"- {n}" for n in new_inst] or ["- (tidak ada)"]
    lines += ["", f"### Nama instansi di data pelamar yang tidak ada di SSCASN ({len(stats.get('pelamar_tak_dikenal', []))})"]
    lines += [f"- {n}" for n in stats.get("pelamar_tak_dikenal", [])] or ["- (tidak ada)"]
    lines += ["", f"### Lokasi PPPK yang tidak terbaca ({len(stats['pppk_unresolved'])})"]
    lines += [f"- {k} ({v} baris)" for k, v in stats["pppk_unresolved"].most_common()] or ["- (tidak ada)"]
    lines += ["", f"### Unit kerja belum dipetakan ({len(stats['unmapped'])} unit, {pct(stats['level_kb']['belum_dipetakan'])} kebutuhan)",
              "", "Tambahkan ke `pipeline/kamus/aturan_lokasi.json` bagian `unit` bila lokasinya sudah dipastikan.", "",
              "| Kebutuhan | Instansi | Unit |", "|---:|---|---|"]
    lines += [f"| {v} | {i} | {u} |" for (i, u), v in stats["unmapped"].most_common()] or ["| - | - | - |"]
    lines += ["", "## Aturan lokasi yang dipakai", "", "| Aturan | Baris |", "|---|---:|"]
    lines += [f"| {k} | {v:,} |".replace(",", ".") for k, v in stats["sumber"].most_common()]
    return "\n".join(lines) + "\n"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--raw", type=Path, default=RAW)
    ap.add_argument("--preview", action="store_true", help="salin juga ke preview/data.json")
    args = ap.parse_args()
    if not args.raw.exists():
        print(f"file mentah tidak ada: {args.raw}. Jalankan pipeline/fetch.py dulu.", file=sys.stderr)
        return 1
    formasi, meta, report = build(load_raw(args.raw))
    OUT.mkdir(parents=True, exist_ok=True)
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    (OUT / "formasi.json").write_text(json.dumps(formasi, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (OUT / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    stat = statistik_mod.compute(formasi, pelamar_mod.load())
    if stat:
        (OUT / "statistik.json").write_text(json.dumps(stat, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    REPORT.write_text(report, encoding="utf-8")
    if args.preview:
        shutil.copyfile(OUT / "formasi.json", PREVIEW)
    lv = meta["lokasi_level_kebutuhan"]
    known = sum(lv[k] for k in ("kabkota", "provinsi", "wilayah", "pusat"))
    print(f"ok: {meta['formasi']} formasi, {meta['kebutuhan']} kebutuhan; lokasi diketahui {known / meta['kebutuhan']:.1%}, "
          f"belum dipetakan {lv['belum_dipetakan'] / meta['kebutuhan']:.1%}; laporan: {REPORT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
