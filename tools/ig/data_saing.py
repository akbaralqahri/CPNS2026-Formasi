"""Numbers for the persaingan story set. Reads public/data/statistik.json (run pipeline/build.py first),
so the stories show exactly what the Statistik page shows. Writes tools/ig/data_saing.js."""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
P = json.loads((ROOT / "public/data/statistik.json").read_text(encoding="utf-8"))["persaingan"]
BL = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]
day = lambda iso: f"{int(iso[8:10])} {BL[int(iso[5:7]) - 1]}"
out = {
    "per": f"{day(P['per'])} {P['per'][:4]}, {P['per'][11:16].replace(':', '.')} WIB", "per_lama": day(P["per_lama"]),
    "pelamar": P["pelamar"], "submit": P["submit"], "pelamar_lama": P["pelamar_lama"], "submit_lama": P["submit_lama"],
    "kebutuhan": P["kebutuhan"], "instansi": P["instansi"], "rata": P["rata"], "rata_lama": P["rata_lama"],
    "rata_submit": P["submit"] / P["kebutuhan"],
    "rows": [{k: x[k] for k in ("s", "logo", "p", "sub", "k", "v", "vo")} for x in P["rows"]],
}
(ROOT / "tools/ig/data_saing.js").write_text("window.IS = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
print({k: v for k, v in out.items() if k != "rows"})
for x in out["rows"]: print(f'{x["s"]:28} {x["v"]:6.1f} (lama {x["vo"] and round(x["vo"], 1)})  p={x["p"]} k={x["k"]}')
