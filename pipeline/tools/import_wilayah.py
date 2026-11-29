"""Build pipeline/kamus/wilayah.json from cahyadsn/wilayah `db/wilayah.sql` (MIT, Kepmendagri 2025).

Only provinces (kode NN) and kabupaten/kota (kode NN.NN) are kept.

Usage:
    python -I pipeline/tools/import_wilayah.py <path/to/wilayah.sql>
"""
import json
import re
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "kamus" / "wilayah.json"
SHORT_PROV = {
    "Daerah Khusus Ibukota Jakarta": "DKI Jakarta",
    "Daerah Khusus Jakarta": "DKI Jakarta",
    "Daerah Istimewa Yogyakarta": "DI Yogyakarta",
    "Kepulauan Bangka Belitung": "Kep. Bangka Belitung",
}


def main(sql_path: str) -> None:
    text = Path(sql_path).read_text(encoding="utf-8")
    rows = re.findall(r"\('(\d{2}(?:\.\d{2})?)','([^']*(?:''[^']*)*)'\)", text)
    provinsi, kabkota = {}, []
    for kode, nama in rows:
        nama = nama.replace("''", "'").strip()
        if len(kode) == 2:
            provinsi[kode] = {"nama": nama, "tampil": SHORT_PROV.get(nama, nama)}
        else:
            m = re.match(r"(Kabupaten|Kota)\s+(?:Administrasi\s+)?(.+)", nama)
            jenis, inti = (m.group(1), m.group(2)) if m else ("Kabupaten", nama)
            kabkota.append({
                "kode": kode,
                "nama": nama,
                "jenis": jenis,
                "inti": inti,
                "tampil": ("Kota " if jenis == "Kota" else "Kab. ") + inti,
                "prov": kode[:2],
            })
    if len(provinsi) != 38 or not 500 <= len(kabkota) <= 530:
        sys.exit(f"Unexpected counts: {len(provinsi)} provinsi, {len(kabkota)} kab/kota")
    data = {
        "sumber": "github.com/cahyadsn/wilayah db/wilayah.sql (MIT), Kepmendagri 2025",
        "provinsi": dict(sorted(provinsi.items())),
        "kabkota": sorted(kabkota, key=lambda k: k["kode"]),
    }
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"wrote {OUT} ({len(provinsi)} provinsi, {len(kabkota)} kab/kota)")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
