"""Numbers for the Instagram story set, computed from the site data. Writes tools/ig/data.js."""
import json, collections, pathlib, datetime
ROOT = pathlib.Path(__file__).resolve().parents[2]
d = json.loads((ROOT / "public/data/formasi.json").read_text(encoding="utf-8"))
rilis = json.loads((ROOT / "data/pelamar.json").read_text(encoding="utf-8"))["rilis"]
c = {k: i for i, k in enumerate(d["cols"])}
info = d["instansi_info"]
short = lambda n: info.get(n, {}).get("singkat", n)
logo = lambda n: info.get(n, {}).get("logo")
ev = d["events"].index(rilis[0]["seleksi"])
kb, fm = collections.Counter(), collections.Counter()
for r in d["rows"]:
    if r[c["event"]] == ev:
        kb[d["inst"][r[c["inst"]]]] += r[c["jumlah"]]; fm[d["inst"][r[c["inst"]]]] += 1
now, old = rilis[0], rilis[1]
rat = sorted(((p / kb[n], n, p, kb[n]) for n, (p, s) in now["instansi"].items() if kb[n]), reverse=True)
akhir = max(x["daftar_akhir"] for x in d["rekrutmen"] if x["event"] == rilis[0]["seleksi"] and x["daftar_akhir"])
today = datetime.date(2026, 12, 7)
sisa = (datetime.date.fromisoformat(akhir[:10]) - today).days
ub = d["perubahan"][0]
jab = collections.Counter()
newname = ub["instansi_baru"][0]["nama"] if ub["instansi_baru"] else None
for r in d["rows"]:
    if newname and d["inst"][r[c["inst"]]] == newname: jab[d["jab"][r[c["jab"]]]] += r[c["jumlah"]]
out = {
    "tanggal": "7 Desember 2026", "akhir": "21 Desember 2026", "sisa": sisa,
    "formasi": len(d["rows"]), "kebutuhan": sum(r[c["jumlah"]] for r in d["rows"]), "instansi": len(d["inst"]),
    "nas_kebutuhan": sum(kb.values()),
    "pelamar": now["total_pelamar"], "submit": now["total_submit"], "pelamar_lama": old["total_pelamar"], "submit_lama": old["total_submit"],
    "pelamar_per": "4 Des 2026, 11.00 WIB", "pelamar_lama_per": "1 Des",
    "rata": now["total_pelamar"] / sum(kb[n] for n in now["instansi"]),
    "ketat": [{"s": short(n), "logo": logo(n), "v": v, "p": p, "k": k} for v, n, p, k in rat[:5]],
    "longgar": [{"s": short(n), "logo": logo(n), "v": v, "p": p, "k": k} for v, n, p, k in sorted(rat)[:5]],
    "naik": [{"s": short(n), "logo": logo(n), "a": old["instansi"].get(n, [0])[0], "b": p} for n, (p, s) in sorted(now["instansi"].items(), key=lambda kv: -(kv[1][0] - old["instansi"].get(kv[0], [0])[0]))[:3]],
    "baru": {"nama": short(newname), "full": newname, "logo": logo(newname), "formasi": ub["instansi_baru"][0]["formasi"], "kebutuhan": ub["instansi_baru"][0]["kebutuhan"],
             "jab": [[j.title(), v] for j, v in jab.most_common(3)]} if newname else None,
    "gelombang": [{"tgl": e["per"][:10], "inst": [short(x["nama"]) for x in e["instansi_baru"]], "formasi": e["formasi_baru"]} for e in reversed(d["perubahan"]) if e["instansi_baru"]],
}
(ROOT / "tools/ig/data.js").write_text("window.IG = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
print(json.dumps({k: v for k, v in out.items() if k in ("formasi", "kebutuhan", "instansi", "sisa", "rata", "pelamar")}, ensure_ascii=False))
print([(x["s"], round(x["v"], 1)) for x in out["ketat"]], [(x["s"], round(x["v"], 1)) for x in out["longgar"]])
print(out["naik"], out["baru"], out["gelombang"])
