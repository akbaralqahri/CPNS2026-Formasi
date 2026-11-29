"""Education names, jabatan display names and teacher-subject (mapel) keywords."""
from __future__ import annotations

import json
import re
from pathlib import Path

KAMUS = Path(__file__).resolve().parent / "kamus"
JENJANG_RE = re.compile(r"^(SLTA KEJURUAN|SLTA|SMA|SMK|D-I{1,3}|D-IV|S-1|S-2|S-3|PROFESI|SPESIALIS|SUBSPESIALIS)\b")
KEEP_UPPER = {"SD", "SDM", "TIK", "PPKN", "IPA", "IPS", "BK", "TI", "II", "III", "IV", "APBN", "PNBP", "BMN", "K3"}
LOWER = {"dan", "di", "atau", "dengan", "pada", "untuk", "yang"}


def split_pendidikan(s: str | None) -> list[str]:
    """'S-1 AKUNTANSI | S-1 MANAJEMEN' -> ['S-1 AKUNTANSI', 'S-1 MANAJEMEN'] (deduplicated, order kept)."""
    out = []
    for part in (s or "").split("|"):
        p = re.sub(r"\s+", " ", part).strip()
        if p and p not in out:
            out.append(p)
    return out


def jenjang_of(nama_pendidikan: str) -> str | None:
    m = JENJANG_RE.match(nama_pendidikan.upper())
    return m.group(1) if m else None


def _title_part(part: str) -> str:
    if part != part.upper():
        return part
    words = re.split(r"(\s+|\(|\)|/)", part.lower())
    out = []
    for i, w in enumerate(words):
        if w.upper() in KEEP_UPPER:
            out.append(w.upper())
        elif i > 0 and w in LOWER:
            out.append(w)
        else:
            out.append(w[:1].upper() + w[1:])
    return "".join(out)


def nice_jabatan(s: str) -> str:
    """'PENELAAH TEKNIS KEBIJAKAN' -> 'Penelaah Teknis Kebijakan';
    'Guru Ahli Pertama - GURU MATEMATIKA' -> 'Guru Matematika'."""
    out = " – ".join(_title_part(p) for p in s.split(" - "))
    out = re.sub(r"^Guru Ahli Pertama – Guru ", "Guru ", out)
    return re.sub(r" Dan Budi Pekerti$", " dan Budi Pekerti", out)


class Mapel:
    def __init__(self, kamus_dir: Path = KAMUS):
        data = json.loads((kamus_dir / "mapel_guru.json").read_text(encoding="utf-8"))
        self.kw = {k: v for k, v in data.items() if not k.startswith("_")}

    def of(self, nama_jabatan: str) -> tuple[str, list[str]] | None:
        """'Guru Ahli Pertama - GURU AGAMA ISLAM DAN BUDI PEKERTI' -> ('AGAMA ISLAM', [...keywords])."""
        m = re.search(r".*\bGURU (.+?)( DAN BUDI PEKERTI)?$", nama_jabatan.upper())  # last "GURU", not "Guru Ahli Pertama"
        if not m:
            return None
        mapel = m.group(1).strip()
        return mapel, self.kw.get(mapel, [mapel])


def load_sinonim(kamus_dir: Path = KAMUS) -> list[list[str]]:
    return json.loads((kamus_dir / "sinonim_jurusan.json").read_text(encoding="utf-8"))["kelompok"]
