"""Unit tests for the data pipeline. Run: python -I -m unittest discover -s pipeline/tests -v"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from build import build  # noqa: E402
from fetch import ValidationError, validate  # noqa: E402
from jadwal import parse_rekrutmen  # noqa: E402
from jurusan import Mapel, jenjang_of, nice_jabatan, split_pendidikan  # noqa: E402
from lokasi import Locator  # noqa: E402
import pelamar  # noqa: E402
import perubahan  # noqa: E402
import statistik  # noqa: E402

LOC = Locator()


def where(lokasi, peng="CPNS"):
    L = LOC.locate(lokasi, peng)
    return L.level, [LOC.prov[p] for p in L.prov], (LOC.kab[L.kab]["tampil"] if L.kab else None)


class TestLokasi(unittest.TestCase):
    def test_pppk_kabkota_and_spelling_variants(self):
        self.assertEqual(where("Kab. Temanggung", "PPPK Guru"), ("kabkota", ["Jawa Tengah"], "Kab. Temanggung"))
        self.assertEqual(where("Kota Palangka Raya", "PPPK Guru")[1], ["Kalimantan Tengah"])
        self.assertEqual(where("Kab. Pangkajene Kepulauan", "PPPK Guru")[1], ["Sulawesi Selatan"])
        self.assertEqual(where("Kab. halmahera Utara", "PPPK Guru")[1], ["Maluku Utara"])
        self.assertEqual(where("Prov. DKI Jakarta", "PPPK Guru"), ("provinsi", ["DKI Jakarta"], None))

    def test_kab_vs_kota_with_same_name(self):
        self.assertEqual(where("Kota Bekasi", "PPPK Guru")[2], "Kota Bekasi")
        self.assertEqual(where("Kab. Bekasi", "PPPK Guru")[2], "Kab. Bekasi")
        bgn = "Badan Gizi Nasional | KPPG Kelas II Kota Tasikmalaya | Subbagian Tata Usaha KPPG Kelas II Kota Tasikmalaya"
        self.assertEqual(where(bgn)[2], "Kota Tasikmalaya")

    def test_bgn_regional_offices(self):
        self.assertEqual(where("Badan Gizi Nasional | KPPG Kelas II Pemalang | Subbagian Tata Usaha KPPG Kelas II Pemalang"),
                         ("kabkota", ["Jawa Tengah"], "Kab. Pemalang"))
        self.assertEqual(where("Badan Gizi Nasional | KPPG Kelas II Cianjur 1 | Subbagian Tata Usaha")[2], "Kab. Cianjur")
        self.assertEqual(where("Badan Gizi Nasional | KPPG Kelas I Jawa Tengah | Bidang Pemantauan")[:2], ("provinsi", ["Jawa Tengah"]))

    def test_region_level(self):
        level, provs, _ = where("Kementerian Kehutanan | Direktorat Jenderal Gakkum | Balai Penegakan Hukum Kehutanan Wilayah Kalimantan | Seksi I")
        self.assertEqual(level, "wilayah")
        self.assertEqual(len(provs), 5)
        self.assertEqual(where("Regional Sumatera")[0], "wilayah")

    def test_undetermined(self):
        self.assertEqual(where("PTKR - MAHKAMAH AGUNG RI")[0], "belum_ditentukan")
        self.assertEqual(where("Kementerian Hukum - Kantor Wilayah")[0], "belum_ditentukan")

    def test_police_abbreviations(self):
        self.assertEqual(where("KEPOLISIAN NEGARA REPUBLIK INDONESIA | POLDA JATENG | BIDKUM POLDA JATENG")[:2], ("provinsi", ["Jawa Tengah"]))
        self.assertEqual(where("KEPOLISIAN NEGARA REPUBLIK INDONESIA | POLDA METRO JAYA | SPRIPIM")[1], ["DKI Jakarta"])

    def test_known_false_positives_stay_fixed(self):
        # name collisions that once mapped to the wrong province
        self.assertEqual(where("Kementerian Kehutanan | Ditjen KSDAE | Balai Taman Nasional Batang Gadis | Subbagian Tata Usaha")[1], ["Sumatera Utara"])
        self.assertEqual(where("Kementerian Kehutanan | Ditjen PDASRH | Balai Pengelolaan Daerah Aliran Sungai Kapuas | Seksi")[1], ["Kalimantan Barat"])
        self.assertEqual(where("Kementerian Kehutanan | Ditjen PDASRH | Balai Pengelolaan Daerah Aliran Sungai Waehapu Batu Merah")[1], ["Maluku"])
        self.assertEqual(where("Kementerian Kelautan dan Perikanan | DJPT | Pelabuhan Perikanan Pantai Teluk Batang")[1], ["Kalimantan Barat"])

    def test_words_inside_other_words_do_not_match(self):
        # "LOKA" must not match inside "LOKAL"/"ALOKASI"
        level = where("Kementerian Kehutanan | Direktorat Jenderal Planologi | Subdirektorat Rencana Makro Kehutanan dan Alokasi Pemanfaatan")[0]
        self.assertEqual(level, "pusat")

    def test_head_office(self):
        self.assertEqual(where("Badan Pengawasan Keuangan dan Pembangunan | SEKRETARIAT UTAMA | BIRO KEUANGAN")[0], "pusat")
        self.assertEqual(where("Sekretariat Jenderal (SETJEN)")[0], "pusat")

    def test_kemenkeu_nationwide_units(self):
        # Kemenkeu only names the Ditjen; DJBC/DJP offices are spread across Indonesia, so this is not "kantor pusat"
        self.assertEqual(where("Direktorat Jenderal Bea dan Cukai (DJBC)")[0], "belum_ditentukan")
        self.assertEqual(where("Direktorat Jenderal Pajak (DJP)")[0], "belum_ditentukan")
        self.assertEqual(where("Direktorat Jenderal Anggaran  (DJA)")[0], "pusat")

    def test_kementan_regional_units(self):
        unit = "Kementerian Pertanian | DIREKTORAT JENDERAL PETERNAKAN DAN KESEHATAN HEWAN | BALAI BESAR INSEMINASI BUATAN SINGOSARI"
        self.assertEqual(where(unit), ("kabkota", ["Jawa Timur"], "Kab. Malang"))
        polbangtan = "Kementerian Pertanian | BADAN PENYULUHAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA PERTANIAN | POLITEKNIK PEMBANGUNAN PERTANIAN YOGYAKARTA - MAGELANG"
        self.assertEqual(where(polbangtan)[:2], ("wilayah", ["DI Yogyakarta", "Jawa Tengah"]))
        bogor = "Kementerian Pertanian | BADAN PERAKITAN DAN MODERNISASI PERTANIAN | PUSAT PERAKITAN DAN MODERNISASI PERTANIAN HORTIKULTURA"
        self.assertEqual(where(bogor)[:2], ("provinsi", ["Jawa Barat"]))

    def test_kemenkes_puskesmas_and_hospitals(self):
        pkm = "Kementerian Kesehatan | Direktorat Jenderal Kesehatan Primer dan Komunitas | Sekretariat Direktorat Jenderal Kesehatan Primer dan Komunitas | "
        self.assertEqual(where(pkm + "PUSKESMAS OKA KAB. FLORES TIMUR"), ("kabkota", ["Nusa Tenggara Timur"], "Kab. Flores Timur"))
        self.assertEqual(where(pkm + "PUSKESMAS SENTANI KOTA KAB. JAYAPURA")[2], "Kab. Jayapura")  # the last KAB/KOTA wins
        self.assertEqual(where(pkm + "PUSKESMAS SIWALANKERTO KOTA SURABAYA")[2], "Kota Surabaya")
        rs = "Kementerian Kesehatan | Direktorat Jenderal Kesehatan Lanjutan | "
        # the regional hospital's own name decides, not the coordinating RSUP's city
        self.assertEqual(where(rs + "Rumah Sakit Umum Pusat Dr. Mohammad Hoesin Palembang | RS UMUM DAERAH TULANG BAWANG BARAT")[1], ["Lampung"])
        self.assertEqual(where(rs + "Rumah Sakit Umum Pusat Persahabatan Jakarta | RS UMUM DAERAH KABUPATEN MELAWI")[2], "Kab. Melawi")
        # a one-word kab name inside a longer name is doubtful when the RSUP sits elsewhere
        self.assertEqual(where(rs + "Rumah Sakit Umum Pusat H. Adam Malik Medan | RS UMUM PANCUR BATU")[:2], ("wilayah", ["Jawa Timur", "Sumatera Utara"]))
        self.assertEqual(where(rs + "Rumah Sakit Umum Pusat Dr. Sardjito Yogyakarta | RS UMUM DAERAH NYI AGENG SERANG")[0], "wilayah")

    def test_nationwide_units_of_new_instansi(self):
        self.assertEqual(where("UPT Imigrasi dan Pemasyarakatan 1")[0], "belum_ditentukan")
        self.assertEqual(where("Kantor Wilayah Imigrasi dan Pemasyarakatan 3")[0], "belum_ditentukan")
        self.assertEqual(where("Sekolah Nasional Terintegrasi Regional II")[0], "belum_ditentukan")
        self.assertEqual(where("BADAN INTELIJEN NEGARA | BADAN INTELIJEN NEGARA DI DAERAH | BAGIAN OPERASIONAL")[0], "belum_ditentukan")
        self.assertEqual(where("BPS Pusat")[0], "pusat")

    def test_islamic_universities_by_city(self):
        self.assertEqual(where("Kementerian Agama | UIN Walisongo Semarang | Fakultas Kedokteran")[:2], ("provinsi", ["Jawa Tengah"]))
        self.assertEqual(where("Kementerian Agama | UIN Abdul Muthalib Sangadji Ambon | Fakultas Syariah")[1], ["Maluku"])


class TestJurusan(unittest.TestCase):
    def test_split(self):
        self.assertEqual(split_pendidikan("S-1 AKUNTANSI | S-1 MANAJEMEN | S-1 AKUNTANSI"), ["S-1 AKUNTANSI", "S-1 MANAJEMEN"])
        self.assertEqual(split_pendidikan(None), [])

    def test_jenjang(self):
        self.assertEqual(jenjang_of("D-IV AKUNTANSI"), "D-IV")
        self.assertEqual(jenjang_of("D-III KEHUTANAN"), "D-III")
        self.assertEqual(jenjang_of("SLTA KEJURUAN TEKNIK"), "SLTA KEJURUAN")

    def test_nice_jabatan(self):
        self.assertEqual(nice_jabatan("PENELAAH TEKNIS KEBIJAKAN"), "Penelaah Teknis Kebijakan")
        self.assertEqual(nice_jabatan("Guru Ahli Pertama - GURU MATEMATIKA"), "Guru Matematika")
        self.assertEqual(nice_jabatan("Guru Ahli Pertama - GURU AGAMA ISLAM DAN BUDI PEKERTI"), "Guru Agama Islam dan Budi Pekerti")

    def test_mapel(self):
        m = Mapel()
        self.assertEqual(m.of("Guru Ahli Pertama - GURU MATEMATIKA"), ("MATEMATIKA", ["MATEMATIKA"]))
        self.assertIn("PGSD", m.of("Guru Ahli Pertama - GURU KELAS-SD")[1])
        self.assertIsNone(m.of("PENELAAH TEKNIS KEBIJAKAN"))


class TestBuild(unittest.TestCase):
    def test_jenis_jabatan_uses_sscasn_code(self):
        row = {"nama_event": "E", "jenis_pengadaan": "CPNS", "instansi": "I", "nama_jabatan": "J",
               "jenis_formasi": "UMUM", "lokasi_formasi": "L", "jumlah": 1}
        codes = [{"jabatan_kode": " jf0000418-138 "}, {"jabatan_kode": "JP4291044"}, {"jabatan_kode": "JPT123"}, {}]
        data, _, _ = build([{**row, "id": str(i), **fields} for i, fields in enumerate(codes)])
        col = data["cols"].index("jenis_jabatan")
        jenis = [data["jenis_jabatan"][r[col]] if r[col] >= 0 else None for r in data["rows"]]
        self.assertEqual(jenis, ["fungsional", "pelaksana", None, None])


class TestJadwal(unittest.TestCase):
    ENTRY = {
        "rekrutmen_id": "r1", "rekrutmen_instansi_nama": "Kementerian Koperasi ", "event_nama": "Seleksi CASN Nasional 2026",
        "rekrutmen_tahapan": [
            {"nama": "Pendaftaran", "urutan": 3, "tanggal_mulai": "2026-11-27 21:00:00", "tanggal_akhir": "2026-12-21 23:59:00", "link": " https://kop.go.id/pengumuman-cpns2026"},
            {"nama": None, "urutan": 1, "tanggal_mulai": "2026-11-26 00:01:00", "tanggal_akhir": "2026-11-29 23:59:00", "link": " https://kop.go.id/pengumuman-cpns2026"},
            {"nama": "Pengumuman Lowongan", "urutan": 2, "tanggal_mulai": "2026-11-25 23:59:00", "tanggal_akhir": "2026-12-09 23:59:00", "link": ""},
            {"nama": "Pelaksanaan SKD/Selkom", "urutan": 9, "tanggal_mulai": None, "tanggal_akhir": None, "link": "bukan url"},
        ],
    }

    def test_registration_window_and_link(self):
        r = parse_rekrutmen(self.ENTRY)
        self.assertEqual(r["daftar_mulai"], "2026-11-27T21:00:00+07:00")
        self.assertEqual(r["daftar_akhir"], "2026-12-21T23:59:00+07:00")
        # "Pengumuman Lowongan" has no link -> falls back to the first stage; whitespace trimmed
        self.assertEqual(r["link_pengumuman"], "https://kop.go.id/pengumuman-cpns2026")
        self.assertEqual(r["instansi"], "Kementerian Koperasi")

    def test_named_stages_sorted_and_bad_links_dropped(self):
        r = parse_rekrutmen(self.ENTRY)
        self.assertEqual([t[0] for t in r["tahapan"]], ["Pengumuman Lowongan", "Pendaftaran", "Pelaksanaan SKD/Selkom"])
        self.assertIsNone(r["tahapan"][2][3])


class TestValidasi(unittest.TestCase):
    def rows(self, n):
        return [{"id": str(i), "nama_event": "E", "jenis_pengadaan": "CPNS", "instansi": "I", "nama_jabatan": "J",
                 "jenis_formasi": "UMUM", "lokasi_formasi": "L", "jumlah": 1} for i in range(n)]

    def test_accepts_good_payload(self):
        self.assertEqual(len(validate({"error": False, "data": self.rows(200)}, 210)), 200)

    def test_rejects_error_flag_and_big_drop(self):
        with self.assertRaises(ValidationError):
            validate({"error": True, "data": self.rows(200)}, None)
        with self.assertRaises(ValidationError):
            validate({"error": False, "data": self.rows(150)}, 1000)

    def test_rejects_duplicates_and_missing_fields(self):
        rows = self.rows(200)
        rows[1]["id"] = "0"
        with self.assertRaises(ValidationError):
            validate({"error": False, "data": rows}, None)
        rows = self.rows(200)
        del rows[0]["lokasi_formasi"]
        with self.assertRaises(ValidationError):
            validate({"error": False, "data": rows}, None)

class TestPelamar(unittest.TestCase):
    def test_real_file_adds_up(self):
        rilis = pelamar.load()
        self.assertTrue(rilis)
        self.assertEqual(sum(v[0] for v in rilis[0]["instansi"].values()), rilis[0]["total_pelamar"])

    def test_typo_in_a_count_is_caught(self):
        r = {"per": "x", "total_pelamar": 10, "total_submit": 3, "instansi": {"A": [6, 2], "B": [5, 1]}}
        with self.assertRaises(pelamar.PelamarError):
            pelamar.check(r)
        with self.assertRaises(pelamar.PelamarError):
            pelamar.check({"per": "x", "instansi": {"A": [1, 2]}})  # more submits than applicants

class TestPerubahan(unittest.TestCase):
    def row(self, i, inst="A", jumlah=1, **kw):
        return {"id": i, "instansi": inst, "jumlah": jumlah, "nama_jabatan": "X", **kw}

    def test_new_instansi_and_rows(self):
        old = [self.row("1"), self.row("2")]
        new = old + [self.row("3", "B", 5)]
        e = perubahan.diff(old, new, "t")
        self.assertEqual(e["formasi_baru"], 1)
        self.assertEqual(e["instansi_baru"], [{"nama": "B", "formasi": 1, "kebutuhan": 5}])
        self.assertEqual(e["ids_baru"], ["3"])

    def test_reordered_requirements_are_not_a_change(self):
        req = [{"nama": "KTP", "mandatory": 1}, {"nama": "Ijazah", "mandatory": 1}]
        old = [self.row("1", persyaratan=req, nama_pendidikan="S-1 A | S-1 B")]
        new = [self.row("1", persyaratan=req[::-1], nama_pendidikan="S-1 B | S-1 A")]
        self.assertIsNone(perubahan.diff(old, new, "t"))


if __name__ == "__main__":
    unittest.main()


class TestStatistik(unittest.TestCase):
    COLS = ["event", "inst", "jab", "jumlah", "pset"]

    def F(self):
        pn = ["S-1 ILMU PERTANIAN", "S-1 PERTANIAN", "S-1 MANAJEMEN", "D-III KEHUTANAN", "SLTA SEDERAJAT"]
        return {"updated": "x", "cols": self.COLS, "events": ["Seleksi CASN Nasional 2026", "Sekolah Rakyat"],
                "inst": ["Kementerian A", "Badan B"], "jab": ["Polhut", "Analis"], "pnames": pn,
                "psets": [[0, 1, 2], [3, 4], [2]], "instansi_info": {"Kementerian A": {"singkat": "KemA", "logo": "kema"}},
                "rows": [[0, 0, 0, 10, 0], [0, 0, 0, 5, 1], [0, 1, 1, 3, 2], [1, 1, 1, 99, 2]]}

    def test_ranks_and_scope(self):
        S = statistik.compute(self.F(), [])
        self.assertEqual((S["formasi"], S["kebutuhan"]), (3, 18))  # the other track is left out
        self.assertEqual([(x["s"], x["v"], x["slug"]) for x in S["instansi"]], [("KemA", 15, "kema"), ("Badan B", 3, "1")])
        self.assertEqual(S["dominan"]["n"], "Kementerian A")
        self.assertEqual([(x["s"], x["v"]) for x in S["jabatan"]["semua"]], [("Polhut", 15), ("Analis", 3)])
        self.assertEqual([(x["s"], x["v"]) for x in S["jabatan"]["tanpa_dominan"]], [("Analis", 3)])
        # "Ilmu Pertanian" and "Pertanian" merge; a formasi counts once per jurusan; the generic SLTA entry is left out
        jur = {x["q"]: x["v"] for x in S["jurusan"]["semua"]}
        self.assertEqual(jur, {"pertanian": 10, "manajemen": 13, "kehutanan": 5})
        self.assertEqual({x["q"]: x["v"] for x in S["jurusan"]["tanpa_dominan"]}, {"manajemen": 3})
        lv = {l["nama"]: l for l in S["jenjang"]}
        self.assertEqual((lv["S-1"]["kebutuhan"], lv["D-III"]["kebutuhan"], lv["SMA/SMK"]["kebutuhan"]), (13, 5, 5))
        self.assertIsNone(lv["SMA/SMK"]["jurusan"][0]["q"])  # "semua jurusan" is not a search term
        self.assertIsNone(S["persaingan"])

    def test_competition_per_release(self):
        ev = "Seleksi CASN Nasional 2026"
        rilis = [{"per": "2", "seleksi": ev, "total_pelamar": 90, "total_submit": 9, "instansi": {"Kementerian A": [60, 6], "Badan B": [30, 3]}},
                 {"per": "1", "seleksi": ev, "total_pelamar": 30, "total_submit": 3, "instansi": {"Kementerian A": [30, 3]}}]
        P = statistik.compute(self.F(), rilis)["persaingan"]
        self.assertEqual([(x["s"], x["v"], x["vo"]) for x in P["rows"]], [("Badan B", 10, None), ("KemA", 4, 2)])
        self.assertEqual((P["rata"], P["rata_lama"]), (5, 2))
        self.assertEqual([r["per"] for r in P["riwayat"]], ["1", "2"])
