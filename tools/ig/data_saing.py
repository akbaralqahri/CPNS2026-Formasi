"""Numbers for the persaingan story set, from site data + the two latest BKN releases. Writes tools/ig/data_saing.js."""
import json, collections, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
d = json.loads((ROOT / "public/data/formasi.json").read_text(encoding="utf-8"))
rilis = sorted(json.loads((ROOT / "data/pelamar.json").read_text(encoding="utf-8"))["rilis"], key=lambda r: r["per"], reverse=True)
now, old = rilis[0], rilis[1]
c = {k: i for i, k in enumerate(d["cols"])}
info = d["instansi_info"]
ev = d["events"].index(now["seleksi"])
kb = collections.Counter()
for r in d["rows"]:
    if r[c["event"]] == ev:
        kb[d["inst"][r[c["inst"]]]] += r[c["jumlah"]]
rows = []
for n, (p, s) in now["instansi"].items():
    if not kb[n]: continue
    po = old["instansi"].get(n)
    rows.append({"s": info.get(n, {}).get("singkat", n), "logo": info.get(n, {}).get("logo"), "p": p, "sub": s, "k": kb[n],
                 "v": p / kb[n], "vo": po[0] / kb[n] if po else None})
rows.sort(key=lambda x: -x["v"])
tk = sum(x["k"] for x in rows)
tk_old = sum(kb[n] for n in old["instansi"] if kb[n])
out = {
    "per": "8 Des 2026, 09.30 WIB", "per_lama": "4 Des",
    "pelamar": now["total_pelamar"], "submit": now["total_submit"],
    "pelamar_lama": old["total_pelamar"], "submit_lama": old["total_submit"],
    "kebutuhan": tk, "instansi": len(rows),
    "rata": now["total_pelamar"] / tk, "rata_lama": old["total_pelamar"] / tk_old,
    "rata_submit": now["total_submit"] / tk,
    "rows": rows,
}
(ROOT / "tools/ig/data_saing.js").write_text("window.IS = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
print({k: v for k, v in out.items() if k != "rows"})
for x in rows: print(f'{x["s"]:28} {x["v"]:6.1f} (lama {x["vo"] and round(x["vo"],1)})  p={x["p"]} k={x["k"]} sub/k={x["sub"]/x["k"]:.1f}')
