"""Download the SSCASN formasi list, validate it, and store it as data/raw/latest.json.gz.

Since 1 Dec 2026 SSCASN splits the list per track: GET /portal/api/event lists the tracks,
then GET /portal/api/spf/{event_id} returns the formasi of one track. The rows of all tracks
are merged into one payload so the rest of the pipeline is unchanged. The site itself loads
the same URLs in the browser and caches them for 15 minutes, so a run every few hours is far
below normal traffic.

Exit codes: 0 = saved (or unchanged), 1 = download failed, 2 = validation failed.
The previous latest.json.gz is never overwritten by data that fails validation.

Usage:
    python -I pipeline/fetch.py            # download + validate + save
    python -I pipeline/fetch.py --file X   # validate + save a local JSON file instead
"""
from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import sys
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import perubahan  # noqa: E402

API = "https://api-rekrutmen.bkn.go.id/portal/api"
EVENT_URL = f"{API}/event"  # daftar jalur seleksi (event_id + nama_event)
URL = f"{API}/spf"  # + "/{event_id}"
TAHAPAN_URL = f"{API}/tahapan"  # jadwal + tautan pengumuman per instansi
ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
LATEST = RAW / "latest.json.gz"
TAHAPAN = RAW / "tahapan.json"
STATE = RAW / "latest.meta.json"
ARCHIVE = RAW / "arsip"
WIB = timezone(timedelta(hours=7))
USER_AGENT = "cari-formasi-pipeline/0.1 (pembaruan data terjadwal; situs tidak resmi)"
REQUIRED = ["id", "nama_event", "jenis_pengadaan", "instansi", "nama_jabatan", "jenis_formasi", "lokasi_formasi", "jumlah"]
MAX_DROP = 0.20  # refuse data whose row count falls by more than 20% at once


class ValidationError(Exception):
    pass


def download(url: str = URL, retries: int = 3, timeout: int = 90) -> bytes:
    last = None
    for attempt in range(1, retries + 1):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json", "Accept-Encoding": "gzip"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                body = r.read()
                if r.headers.get("Content-Encoding") == "gzip":
                    body = gzip.decompress(body)
                if r.status != 200:
                    raise RuntimeError(f"HTTP {r.status}")
                return body
        except Exception as e:  # network errors, timeouts, HTTP errors
            last = e
            print(f"percobaan {attempt}/{retries} gagal: {e}", file=sys.stderr)
            time.sleep(5 * attempt)
    raise RuntimeError(f"unduh gagal setelah {retries} percobaan: {last}")


def download_all() -> bytes:
    """Every track's formasi merged into one {"error": false, "data": [...]} payload."""
    ev = json.loads(download(EVENT_URL, retries=3, timeout=60))
    events = ev.get("data") if isinstance(ev, dict) and ev.get("error") is False else None
    if not isinstance(events, list) or not events or any(not e.get("event_id") for e in events):
        raise RuntimeError(f"daftar jalur tidak dikenal: {str(ev)[:200]}")
    rows = []
    for e in sorted(events, key=lambda e: e.get("nama_event") or ""):
        part = json.loads(download(f"{URL}/{e['event_id']}", timeout=240))
        if not isinstance(part, dict) or part.get("error") is not False or not isinstance(part.get("data"), list):
            raise RuntimeError(f"formasi {e.get('nama_event')} tidak dikenal: {str(part)[:200]}")
        for r in part["data"]:
            r.setdefault("nama_event", e.get("nama_event"))
            r.setdefault("event_id", e["event_id"])
        rows += part["data"]
        print(f"  {e.get('nama_event')}: {len(part['data'])} formasi")
    return json.dumps({"status": 200, "error": False, "message": "success", "data": rows}, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def validate(payload: dict, previous_rows: int | None) -> list[dict]:
    if not isinstance(payload, dict) or payload.get("error") is not False or not isinstance(payload.get("data"), list):
        raise ValidationError(f"bentuk respons tidak dikenal: status={payload.get('status') if isinstance(payload, dict) else '?'} message={payload.get('message') if isinstance(payload, dict) else '?'}")
    rows = payload["data"]
    if len(rows) < 100:
        raise ValidationError(f"jumlah baris terlalu sedikit: {len(rows)}")
    missing = [f for f in REQUIRED if any(f not in r for r in rows[:500])]
    if missing:
        raise ValidationError(f"field wajib hilang: {missing}")
    bad = [r.get("id") for r in rows if not isinstance(r.get("jumlah"), int) or r["jumlah"] < 0]
    if bad:
        raise ValidationError(f"{len(bad)} baris punya jumlah tidak valid, mis. {bad[:3]}")
    if len({r["id"] for r in rows}) != len(rows):
        raise ValidationError("ada id formasi ganda")
    if previous_rows and len(rows) < previous_rows * (1 - MAX_DROP):
        raise ValidationError(f"jumlah baris turun drastis: {previous_rows} -> {len(rows)} (batas {int(MAX_DROP * 100)}%)")
    return rows


def fetch_tahapan() -> str:
    """Schedule + announcement links per recruitment. Optional: a failure keeps the previous file."""
    try:
        payload = json.loads(download(TAHAPAN_URL, retries=2, timeout=60))
        data = payload.get("data")
        if payload.get("error") is not False or not isinstance(data, list) or not data:
            raise ValidationError("respons tahapan tidak dikenal")
        if any("rekrutmen_id" not in d or not isinstance(d.get("rekrutmen_tahapan"), list) for d in data):
            raise ValidationError("field rekrutmen_id / rekrutmen_tahapan hilang")
    except Exception as e:
        return f"jadwal tidak diperbarui ({e}); data jadwal lama tetap dipakai"
    RAW.mkdir(parents=True, exist_ok=True)
    TAHAPAN.write_text(json.dumps(data, ensure_ascii=False, indent=0), encoding="utf-8")
    return f"jadwal: {len(data)} rekrutmen"


def save(body: bytes, rows: list[dict]) -> bool:
    """Write latest + an archive copy when content changed. Returns True if data changed."""
    RAW.mkdir(parents=True, exist_ok=True)
    digest = hashlib.sha256(body).hexdigest()
    prev = json.loads(STATE.read_text(encoding="utf-8")) if STATE.exists() else {}
    now = datetime.now(WIB)
    state = {
        "diambil": now.isoformat(timespec="seconds"),
        "sha256": digest,
        "baris": len(rows),
        "kebutuhan": sum(r["jumlah"] for r in rows),
        "berubah_terakhir": prev.get("berubah_terakhir"),
        "sumber": f"{EVENT_URL} + {URL}/{{event_id}}",
    }
    changed = prev.get("sha256") != digest
    if changed and LATEST.exists():
        # record what changed for the site's "Pembaruan data" list, before the old file is replaced
        try:
            old = json.loads(gzip.decompress(LATEST.read_bytes()))["data"]
            e = perubahan.add(old, rows, state["diambil"])
            if e:
                print(f"perubahan: +{e['formasi_baru']} / -{e['formasi_hilang']} formasi, {len(e['instansi_baru'])} instansi baru")
        except Exception as ex:  # the change log must never block a data update
            print(f"log perubahan dilewati: {ex}", file=sys.stderr)
    if changed:
        LATEST.write_bytes(gzip.compress(body, compresslevel=9))
        ARCHIVE.mkdir(parents=True, exist_ok=True)
        (ARCHIVE / f"spf-{now:%Y%m%d-%H%M}.json.gz").write_bytes(LATEST.read_bytes())
        state["berubah_terakhir"] = state["diambil"]
    STATE.write_text(json.dumps(state, ensure_ascii=False, indent=1), encoding="utf-8")
    return changed


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--file", help="pakai file JSON lokal, bukan mengunduh")
    args = ap.parse_args()
    if not args.file:
        print(fetch_tahapan())  # independent of the formasi download below
    try:
        body = Path(args.file).read_bytes() if args.file else download_all()
    except Exception as e:
        print(f"GAGAL UNDUH: {e}", file=sys.stderr)
        return 1
    prev_rows = json.loads(STATE.read_text(encoding="utf-8")).get("baris") if STATE.exists() else None
    try:
        rows = validate(json.loads(body), prev_rows)
    except (ValidationError, json.JSONDecodeError) as e:
        print(f"GAGAL VALIDASI (data lama tetap dipakai): {e}", file=sys.stderr)
        return 2
    changed = save(body, rows)
    print(f"ok: {len(rows)} formasi, {sum(r['jumlah'] for r in rows)} kebutuhan, {'data berubah' if changed else 'tidak ada perubahan'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
