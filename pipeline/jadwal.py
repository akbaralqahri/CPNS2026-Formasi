"""Recruitment schedule (SSCASN `api/tahapan`): registration window, named stages, announcement link."""
from __future__ import annotations

import re

URL_RE = re.compile(r"^https?://\S+$")


def _iso(s: str | None) -> str | None:
    """'2026-12-21 23:59:00' (WIB) -> '2026-12-21T23:59:00+07:00'."""
    if not s:
        return None
    m = re.match(r"(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2})?)", s.strip())
    if not m:
        return None
    t = m.group(2) if len(m.group(2)) == 8 else m.group(2) + ":00"
    return f"{m.group(1)}T{t}+07:00"


def _link(s: str | None) -> str | None:
    s = (s or "").strip()
    return s if URL_RE.match(s) else None


def parse_rekrutmen(entry: dict) -> dict:
    """One `api/tahapan` entry -> compact schedule used by the site."""
    stages = sorted(entry.get("rekrutmen_tahapan") or [], key=lambda t: t.get("urutan") or 0)
    daftar = next((t for t in stages if (t.get("nama") or "").strip().lower() == "pendaftaran"), None)
    lowongan = next((t for t in stages if (t.get("nama") or "").strip().lower() == "pengumuman lowongan"), None)
    # Announcement link: the "Pengumuman Lowongan" stage, else the first stage, else the registration stage.
    link = None
    for t in [lowongan, stages[0] if stages else None, daftar]:
        if t and _link(t.get("link")):
            link = _link(t["link"])
            break
    named = [[t["nama"].strip(), _iso(t.get("tanggal_mulai")), _iso(t.get("tanggal_akhir")), _link(t.get("link"))]
             for t in stages if (t.get("nama") or "").strip()]
    return {
        "id": entry.get("rekrutmen_id"),
        "instansi": (entry.get("rekrutmen_instansi_nama") or "").strip(),
        "event": (entry.get("event_nama") or "").strip(),
        "daftar_mulai": _iso(daftar.get("tanggal_mulai")) if daftar else None,
        "daftar_akhir": _iso(daftar.get("tanggal_akhir")) if daftar else None,
        "link_daftar": _link(daftar.get("link")) if daftar else None,
        "link_pengumuman": link,
        "tahapan": named,
    }
