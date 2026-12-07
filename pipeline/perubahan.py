"""Change log of the SSCASN data: what changed between two versions of data/raw/latest.json.gz.

fetch.py appends one entry to data/perubahan.json whenever the formasi data changes. build.py turns
the log into the site's "Pembaruan data" list, the "Baru" label on cards, and data/laporan/perubahan.md.

Usage:
    python -I pipeline/perubahan.py --isi-riwayat   # rebuild the log from every version kept in git
    python -I pipeline/perubahan.py --laporan       # only rewrite data/laporan/perubahan.md
"""
from __future__ import annotations

import argparse
import gzip
import json
import subprocess
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LOG = ROOT / "data" / "perubahan.json"
REPORT = ROOT / "data" / "laporan" / "perubahan.md"
RAW_REL = "data/raw/latest.json.gz"
META_REL = "data/raw/latest.meta.json"
COMPARE = ["nama_jabatan", "nama_pendidikan", "lokasi_formasi", "jumlah", "usia_min", "usia_max", "penghasilan_min",
           "penghasilan_max", "jenis_formasi", "is_butuh_str", "is_disabilitas", "persyaratan", "jobdesc"]


def norm(k: str, v):
    """Compare content, not order: SSCASN reshuffles requirement lists and education names between fetches."""
    if k == "persyaratan":
        return sorted((p.get("nama") or "", bool(p.get("mandatory"))) for p in (v or []))
    if k == "nama_pendidikan":
        return sorted({s.strip() for s in (v or "").split("|") if s.strip()})
    return v


def totals(rows: list[dict]) -> dict:
    return {"formasi": len(rows), "kebutuhan": sum(r["jumlah"] for r in rows), "instansi": len({r["instansi"] for r in rows})}


def diff(old: list[dict], new: list[dict], per: str) -> dict | None:
    """One log entry, or None when nothing a visitor would notice changed."""
    a = {r["id"]: r for r in old}
    b = {r["id"]: r for r in new}
    added = [b[i] for i in b.keys() - a.keys()]
    removed = [a[i] for i in a.keys() - b.keys()]
    cols = Counter()
    for i in a.keys() & b.keys():
        for k in COMPARE:
            if norm(k, a[i].get(k)) != norm(k, b[i].get(k)):
                cols[k] += 1
    if not added and not removed and not cols:
        return None
    fa, ka, fb, kb = Counter(), Counter(), Counter(), Counter()
    for r in old:
        fa[r["instansi"]] += 1; ka[r["instansi"]] += r["jumlah"]
    for r in new:
        fb[r["instansi"]] += 1; kb[r["instansi"]] += r["jumlah"]
    per_inst = [{"nama": n, "formasi": [fa[n], fb[n]], "kebutuhan": [ka[n], kb[n]]}
                for n in sorted(fa.keys() | fb.keys(), key=lambda n: -abs(kb[n] - ka[n]))
                if (fa[n], ka[n]) != (fb[n], kb[n])]
    added.sort(key=lambda r: -r["jumlah"])
    return {
        "per": per,
        "sebelum": totals(old),
        "sesudah": totals(new),
        "instansi_baru": [{"nama": n, "formasi": fb[n], "kebutuhan": kb[n]} for n in sorted(fb.keys() - fa.keys(), key=lambda n: -kb[n])],
        "instansi_hilang": sorted(fa.keys() - fb.keys()),
        "per_instansi": per_inst,
        "formasi_baru": len(added),
        "formasi_hilang": len(removed),
        "kolom_berubah": dict(cols.most_common()),
        "contoh_baru": [{"id": r["id"], "jabatan": r["nama_jabatan"], "instansi": r["instansi"], "jumlah": r["jumlah"]} for r in added[:10]],
        "ids_baru": [r["id"] for r in added],
    }


def load() -> list[dict]:
    return json.loads(LOG.read_text(encoding="utf-8")) if LOG.exists() else []


def save(entries: list[dict]) -> None:
    entries = sorted(entries, key=lambda e: e["per"], reverse=True)
    LOG.parent.mkdir(parents=True, exist_ok=True)
    LOG.write_text(json.dumps(entries, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    write_report(entries)


def add(old: list[dict], new: list[dict], per: str) -> dict | None:
    e = diff(old, new, per)
    if e:
        save([e] + [x for x in load() if x["per"] != per])
    return e


def num(v: int) -> str:
    return f"{v:,}".replace(",", ".")


def write_report(entries: list[dict]) -> None:
    lines = ["# Laporan pembaruan data formasi", "",
             "Dibuat otomatis oleh `pipeline/perubahan.py` setiap kali data SSCASN berubah. Terbaru di atas.", ""]
    for e in entries:
        s, t = e["sebelum"], e["sesudah"]
        lines += [f"## {e['per'][:16].replace('T', ' ')} WIB", "",
                  f"- Total: {num(s['formasi'])} → **{num(t['formasi'])} formasi**, {num(s['kebutuhan'])} → **{num(t['kebutuhan'])} kebutuhan**, "
                  f"{s['instansi']} → {t['instansi']} instansi",
                  f"- Formasi baru: {num(e['formasi_baru'])}, formasi hilang: {num(e['formasi_hilang'])}"]
        for i in e["instansi_baru"]:
            lines.append(f"- **Instansi baru: {i['nama']}** ({num(i['formasi'])} formasi, {num(i['kebutuhan'])} kebutuhan)")
        for n in e["instansi_hilang"]:
            lines.append(f"- Instansi tidak lagi ada: {n}")
        changed = [p for p in e["per_instansi"] if p["formasi"][0]]
        if changed:
            lines.append("- Perubahan di instansi lama:")
            lines += [f"  - {p['nama']}: formasi {num(p['formasi'][0])} → {num(p['formasi'][1])}, kebutuhan {num(p['kebutuhan'][0])} → {num(p['kebutuhan'][1])}" for p in changed]
        if e["kolom_berubah"]:
            lines.append("- Isi formasi yang diubah: " + ", ".join(f"{k.replace('_', ' ')} ({num(v)})" for k, v in e["kolom_berubah"].items()))
        if e["contoh_baru"]:
            lines.append("- Formasi baru dengan kebutuhan terbanyak:")
            lines += [f"  - {c['jabatan']} · {c['instansi']} · {num(c['jumlah'])} kebutuhan" for c in e["contoh_baru"][:5]]
        lines.append("")
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text("\n".join(lines), encoding="utf-8")


def _git(*args: str) -> bytes:
    return subprocess.run(["git", "-C", str(ROOT), *args], check=True, capture_output=True).stdout


def rebuild_from_git() -> list[dict]:
    """Walk every committed version of the raw data (oldest first) and diff neighbours."""
    commits = _git("log", "--reverse", "--format=%H %cI", "--", RAW_REL).decode().split()
    commits = list(zip(commits[::2], commits[1::2]))
    entries, prev = [], None
    for sha, cdate in commits:
        rows = json.loads(gzip.decompress(_git("show", f"{sha}:{RAW_REL}")))["data"]
        try:
            meta = json.loads(_git("show", f"{sha}:{META_REL}"))
            per = meta.get("berubah_terakhir") or meta.get("diambil") or cdate
        except subprocess.CalledProcessError:
            per = cdate
        if prev is not None:
            e = diff(prev, rows, per)
            if e:
                entries.append(e)
                print(f"{per}: +{e['formasi_baru']} / -{e['formasi_hilang']} formasi, {len(e['instansi_baru'])} instansi baru")
        prev = rows
    # the working copy may hold a newer fetch than the last commit
    cur = ROOT / RAW_REL
    if cur.exists() and prev is not None:
        rows = json.loads(gzip.decompress(cur.read_bytes()))["data"]
        meta = json.loads((ROOT / META_REL).read_text(encoding="utf-8"))
        e = diff(prev, rows, meta.get("berubah_terakhir") or meta["diambil"])
        if e and all(x["per"] != e["per"] for x in entries):
            entries.append(e)
    return entries


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--isi-riwayat", action="store_true", help="susun ulang log dari semua versi data di git")
    ap.add_argument("--laporan", action="store_true", help="tulis ulang data/laporan/perubahan.md saja")
    args = ap.parse_args()
    if args.isi_riwayat:
        save(rebuild_from_git())
    elif args.laporan:
        write_report(load())
    else:
        ap.print_help()
    print(f"{len(load())} entri di {LOG.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
