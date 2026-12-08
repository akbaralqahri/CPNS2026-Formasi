"""Top ranks for the jenjang story set. Reads public/data/statistik.json (run pipeline/build.py first),
so the stories show exactly what the Statistik page shows. Writes tools/ig/data_jenjang.js.

Jurusan ranks = kebutuhan of formasi that ACCEPT the jurusan (not summable: one formasi accepts many).
Jabatan ranks add up (one jabatan per formasi). How they are counted: pipeline/statistik.py."""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
S = json.loads((ROOT / "public/data/statistik.json").read_text(encoding="utf-8"))
pick = lambda x, *ks: {k: x[k] for k in ks}
out = {
    "levels": [{"nama": l["nama"], "kebutuhan": l["kebutuhan"], "formasi": l["formasi"], "instansi": l["instansi"],
                "jurusan": [[j["s"], j["v"]] for j in l["jurusan"][:5]],
                "inst": [pick(x, "s", "logo", "v") for x in l["inst"][:5]]} for l in S["jenjang"]],
    "semua": {
        "kebutuhan": S["kebutuhan"], "formasi": S["formasi"], "instansi": S["instansi_n"],
        "inst": [pick(x, "s", "logo", "v", "f", "pct") for x in S["instansi"][:10]],
        "jurusan": [pick(x, "s", "v", "f") for x in S["jurusan"]["semua"][:10]],
        "jurusan_nonhut": [pick(x, "s", "v") for x in S["jurusan"]["tanpa_dominan"][:5]],
        "jabatan": S["jabatan"]["semua"][:5],
        "jabatan_nonhut": S["jabatan"]["tanpa_dominan"][:5],
        "polhut": sum(x["v"] for x in S["jabatan"]["semua"] if x["s"].startswith("Polisi Kehutanan")),
    },
}
(ROOT / "tools/ig/data_jenjang.js").write_text("window.IJ = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
for l in out["levels"]:
    print(l["nama"], l["formasi"], l["kebutuhan"], l["instansi"], l["jurusan"][:3], [x["s"] for x in l["inst"]])
