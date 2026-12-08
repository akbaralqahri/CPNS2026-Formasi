"""Summary numbers for the Statistik page and the Instagram stories (public/data/statistik.json).

Everything is computed from the compact formasi data that build.py makes, plus the BKN applicant releases,
so the website and the stories always show the same numbers.

Scope: the CASN Nasional track only (the BKN applicant releases cover that track, and the Sekolah Rakyat
teacher formasi list no jurusan).

Two kinds of numbers:
- instansi and jabatan: each formasi has exactly one, so the kebutuhan numbers add up.
- jurusan and jenjang: one formasi accepts many jurusan and often several levels, so a formasi counts
  for every jurusan/level it accepts and the numbers must not be added up.
"""
from __future__ import annotations

import re
from collections import Counter, defaultdict

TOP = 15
# (label, regex on the education name, value of the site's ?jenjang= filter)
LEVELS = [
    ("SMA/SMK", r"^(SLTA|SMA|SMK|SMU|SEKOLAH MENENGAH)", "SLTA"),
    ("D-III", r"^D-III\b", "Diploma III"),
    ("D-IV", r"^D-IV\b", "Diploma IV"),
    ("S-1", r"^S-1\b", "S-1"),
    ("S-2", r"^S-2\b", "S-2"),
]
SEMUA_JURUSAN = "SMA/SMK semua jurusan"
LEVEL_PREFIX = re.compile(r"^(S-3|PROFESI|SPESIALIS|SUBSPESIALIS|D-I|D-II)\s+")
KEEP = {"IPA", "IPS", "TIK", "K3", "PGSD", "PAUD"}
SMALL = {"DAN", "DI", "ATAU"}


def nice_jurusan(s: str) -> str:
    """'S-1 ILMU HUKUM' -> 'Ilmu Hukum'; 'SMK KEHUTANAN' -> 'SMK Kehutanan'; 'SLTA SEDERAJAT' -> generic label."""
    u = s.upper().strip()
    if re.match(r"^SLTA(/SMA)? SEDERAJAT$|^SMA/SMK SEDERAJAT$|^SLTA$", u):
        return SEMUA_JURUSAN
    if re.match(r"^(SMK|SMA) ", u):
        head, rest = u.split(" ", 1)
        return head + " " + " ".join(w if w in KEEP else (w.lower() if w in SMALL else w.capitalize()) for w in rest.split())
    s = re.sub(r"^(D-III|D-IV|S-1|S-2|SLTA/SEDERAJAT|SLTA|SMA/SMK|SMK|SMA)\s*", "", s).strip() or s
    return " ".join(w if w in KEEP else (w.lower() if w in SMALL else w.capitalize()) for w in s.split())


def jurusan_key(j: str) -> str:
    """'Ilmu Pertanian' and 'Pertanian' are the same field."""
    return re.sub(r"^Ilmu ", "", j)


def compute(F: dict, rilis: list[dict]) -> dict | None:
    """F: the dict build() writes to formasi.json. rilis: BKN releases, newest first."""
    ev_name = next((e for e in F["events"] if "Nasional" in e), None)
    if ev_name is None:
        return None
    c = {k: i for i, k in enumerate(F["cols"])}
    ev = F["events"].index(ev_name)
    rows = [r for r in F["rows"] if r[c["event"]] == ev]
    info = F["instansi_info"]
    inst_i = {n: i for i, n in enumerate(F["inst"])}
    short = lambda n: info.get(n, {}).get("singkat", n)
    logo = lambda n: info.get(n, {}).get("logo")
    slug = lambda n: logo(n) or str(inst_i[n])  # same as the site's ?instansi= value

    def inst_ref(n):
        return {"n": n, "s": short(n), "logo": logo(n), "slug": slug(n)}

    kb, fm = Counter(), Counter()
    for r in rows:
        n = F["inst"][r[c["inst"]]]
        kb[n] += r[c["jumlah"]]
        fm[n] += 1
    total = sum(kb.values())
    dominan = kb.most_common(1)[0][0] if kb else None

    out = {
        "updated": F["updated"],
        "jalur": ev_name,
        "jalur_slug": "nasional",
        "formasi": len(rows),
        "kebutuhan": total,
        "instansi_n": len(kb),
        "dominan": inst_ref(dominan) | {"v": kb[dominan], "pct": kb[dominan] / total * 100} if dominan else None,
        "instansi": [inst_ref(n) | {"v": v, "f": fm[n], "pct": v / total * 100} for n, v in kb.most_common()],
    }

    # jabatan: one per formasi, so these add up
    bk, bi = Counter(), defaultdict(Counter)
    for r in rows:
        j, n = F["jab"][r[c["jab"]]], F["inst"][r[c["inst"]]]
        bk[j] += r[c["jumlah"]]
        bi[j][n] += r[c["jumlah"]]
    bh = Counter({j: v[dominan] for j, v in bi.items() if v[dominan]})

    def jab_row(j, v):
        ins = [short(n) for n, _ in bi[j].most_common()]
        return {"s": j, "v": v, "inst": ins[:2], "lain": max(0, len(ins) - 2)}
    out["jabatan"] = {"semua": [jab_row(j, v) for j, v in bk.most_common(TOP)],
                      "tanpa_dominan": [jab_row(j, v) for j, v in (bk - bh).most_common(TOP)]}

    # jurusan across all levels: a formasi counts once per jurusan
    jk, jf, jh, label = Counter(), Counter(), Counter(), defaultdict(Counter)
    for r in rows:
        seen = set()
        for p in F["psets"][r[c["pset"]]]:
            j = nice_jurusan(LEVEL_PREFIX.sub("", F["pnames"][p]))
            if j == SEMUA_JURUSAN:
                continue
            label[jurusan_key(j)][j] += 1
            seen.add(jurusan_key(j))
        for k in seen:
            jk[k] += r[c["jumlah"]]
            jf[k] += 1
            if F["inst"][r[c["inst"]]] == dominan:
                jh[k] += r[c["jumlah"]]
    name = lambda k: label[k].most_common(1)[0][0]
    out["jurusan"] = {"semua": [{"s": name(k), "q": k.lower(), "v": v, "f": jf[k]} for k, v in jk.most_common(TOP)],
                      "tanpa_dominan": [{"s": name(k), "q": k.lower(), "v": v} for k, v in (jk - jh).most_common(TOP)]}

    # per level: a formasi counts for a level when one accepted education name has that level
    out["jenjang"] = []
    for nama, rx, param in LEVELS:
        rx = re.compile(rx)
        lk = lf = 0
        jur, ins, jlabel = Counter(), Counter(), defaultdict(Counter)
        for r in rows:
            hit = [F["pnames"][p] for p in F["psets"][r[c["pset"]]] if rx.search(F["pnames"][p].upper())]
            if not hit:
                continue
            k = r[c["jumlah"]]
            lk += k
            lf += 1
            ins[F["inst"][r[c["inst"]]]] += k
            seen = set()
            for h in hit:
                j = nice_jurusan(h)
                jlabel[jurusan_key(j)][j] += 1
                seen.add(jurusan_key(j))
            for j in seen:
                jur[j] += k
        out["jenjang"].append({
            "nama": nama, "param": param, "kebutuhan": lk, "formasi": lf, "instansi": len(ins),
            "jurusan": [{"s": jlabel[j].most_common(1)[0][0], "q": None if j == SEMUA_JURUSAN else j.lower(), "v": v} for j, v in jur.most_common(10)],
            "inst": [inst_ref(n) | {"v": v} for n, v in ins.most_common(10)],
        })

    # competition: applicants (BKN release) / kebutuhan of the instansi, per release
    rilis = [r for r in rilis if r.get("seleksi") == ev_name]
    if rilis:
        now = rilis[0]
        old = rilis[1] if len(rilis) > 1 else None

        def rata(r):
            k = sum(kb[n] for n in r["instansi"] if kb[n])
            return r["total_pelamar"] / k if k else None
        prow = []
        for n, (p, s) in now["instansi"].items():
            if not kb[n]:
                continue
            po = old["instansi"].get(n) if old else None
            prow.append(inst_ref(n) | {"p": p, "sub": s, "k": kb[n], "v": p / kb[n], "vo": po[0] / kb[n] if po else None})
        prow.sort(key=lambda x: -x["v"])
        k_now = sum(x["k"] for x in prow)
        out["persaingan"] = {
            "per": now["per"], "per_lama": old["per"] if old else None, "sumber": now.get("sumber"),
            "pelamar": now["total_pelamar"], "submit": now["total_submit"],
            "pelamar_lama": old["total_pelamar"] if old else None, "submit_lama": old["total_submit"] if old else None,
            "kebutuhan": k_now, "instansi": len(prow),
            "rata": rata(now), "rata_lama": rata(old) if old else None,
            "riwayat": [{"per": r["per"], "pelamar": r["total_pelamar"], "submit": r["total_submit"], "rata": rata(r)} for r in reversed(rilis)],
            "rows": prow,
        }
    else:
        out["persaingan"] = None
    return out
