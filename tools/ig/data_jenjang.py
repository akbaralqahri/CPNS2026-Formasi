"""Top ranks per education level for the Instagram stories. Writes tools/ig/data_jenjang.js.

Only open tracks count. A formasi counts for a level when at least one accepted education name has that level.
Jurusan ranks = kebutuhan of formasi that ACCEPT the jurusan (not summable: one formasi accepts many)."""
import json, collections, pathlib, re
ROOT = pathlib.Path(__file__).resolve().parents[2]
d = json.loads((ROOT / "public/data/formasi.json").read_text(encoding="utf-8"))
c = {k: i for i, k in enumerate(d["cols"])}
info = d["instansi_info"]
LV = [("SMA/SMK", r"^(SLTA|SMA|SMK|SMU|SEKOLAH MENENGAH)"), ("D-III", r"^D-III\b"), ("D-IV", r"^D-IV\b"), ("S-1", r"^S-1\b"), ("S-2", r"^S-2\b")]
open_ev = {d["events"].index(e) for e in d["events"] if "Nasional" in e}
def nice(s):
    u = s.upper().strip()
    if re.match(r"^SLTA(/SMA)? SEDERAJAT$|^SMA/SMK SEDERAJAT$|^SLTA$", u):
        return "SMA/SMK semua jurusan"
    if re.match(r"^(SMK|SMA) ", u):  # keep the school type: "SMK Kehutanan", "SMA IPA"
        head, rest = u.split(" ", 1)
        return head + " " + " ".join(w if w in {"IPA", "IPS"} else (w.lower() if w in {"DAN", "DI"} else w.capitalize()) for w in rest.split())
    s = re.sub(r"^(D-III|D-IV|S-1|S-2|SLTA/SEDERAJAT|SLTA|SMA/SMK|SMK|SMA)\s*", "", s).strip() or s
    return " ".join(w if w in {"IPA", "IPS", "TIK", "K3", "PGSD", "PAUD"} else (w.lower() if w in {"DAN", "DI", "ATAU"} else w.capitalize()) for w in s.split())
out = {"levels": []}
for name, rx in LV:
    rx = re.compile(rx)
    kb = form = 0; jur, inst, jab = collections.Counter(), collections.Counter(), collections.Counter()
    for r in d["rows"]:
        if r[c["event"]] not in open_ev: continue
        names = [d["pnames"][p] for p in d["psets"][r[c["pset"]]]]
        hit = [n for n in names if rx.search(n.upper())]
        if not hit: continue
        k = r[c["jumlah"]]; kb += k; form += 1
        inst[d["inst"][r[c["inst"]]]] += k; jab[d["jab"][r[c["jab"]]]] += k
        for n in set(nice(h) for h in hit): jur[n] += k
    out["levels"].append({"nama": name, "kebutuhan": kb, "formasi": form, "instansi": len(inst),
        "jurusan": jur.most_common(5), "jabatan": [[j.title(), v] for j, v in jab.most_common(3)],
        "inst": [{"s": info.get(n, {}).get("singkat", n), "logo": info.get(n, {}).get("logo"), "v": v} for n, v in inst.most_common(5)]})
(ROOT / "tools/ig/data_jenjang.js").write_text("window.IJ = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
for l in out["levels"]:
    print(l["nama"], l["formasi"], l["kebutuhan"], l["instansi"], l["jurusan"][:3], [x["s"] for x in l["inst"]])
