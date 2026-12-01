"""Applicant counts per instansi, typed in from BKN's official releases (data/pelamar.json).

SSCASN has no applicant API, so the counts come from BKN's infographics and are entered by hand.
`load()` checks that each release adds up to its own totals, so a typo is caught at build time.
"""
from __future__ import annotations

import json
from pathlib import Path

PELAMAR = Path(__file__).resolve().parents[1] / "data" / "pelamar.json"


class PelamarError(Exception):
    pass


def check(rilis: dict) -> dict:
    inst = rilis.get("instansi")
    if not isinstance(inst, dict) or not inst:
        raise PelamarError(f"rilis {rilis.get('per')}: daftar instansi kosong")
    for name, v in inst.items():
        if not (isinstance(v, list) and len(v) == 2 and all(isinstance(x, int) and x >= 0 for x in v)):
            raise PelamarError(f"rilis {rilis.get('per')}: nilai {name!r} harus [pelamar, submit], dapat {v!r}")
        if v[1] > v[0]:
            raise PelamarError(f"rilis {rilis.get('per')}: submit {name!r} lebih besar dari pelamarnya")
    for i, key in enumerate(("total_pelamar", "total_submit")):
        total = sum(v[i] for v in inst.values())
        if rilis.get(key) is not None and total != rilis[key]:
            raise PelamarError(f"rilis {rilis.get('per')}: jumlah {key} per instansi {total} tidak sama dengan total {rilis[key]} (cek salah ketik)")
    return rilis


def load(path: Path = PELAMAR) -> list[dict]:
    """All releases, newest first. Missing file -> []."""
    if not path.exists():
        return []
    data = json.loads(path.read_text(encoding="utf-8"))
    rilis = [check(r) for r in data.get("rilis", [])]
    return sorted(rilis, key=lambda r: r["per"], reverse=True)
