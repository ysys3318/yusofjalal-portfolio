"""Run after building the pages. No network or third-party packages needed."""
import gzip
import hashlib
import html
import json
from pathlib import Path
import struct
import re
import unittest

SITE = Path(__file__).resolve().parents[2] / "site"


class ModelDelivery(unittest.TestCase):
    def test_air_hinge_and_screen(self):
        raw = (SITE / "models/air11.glb").read_bytes()
        doc = json.loads(raw[20:20+struct.unpack_from("<I", raw, 12)[0]])
        hinge = next(n for n in doc["nodes"] if n["name"] == "LidRoot")
        lid = {doc["nodes"][i]["name"]: doc["nodes"][i] for i in hinge["children"]}
        self.assertIn("Lid.Ink", lid)
        screen = doc["meshes"][lid["Lid.ScreenMat"]["mesh"]]["primitives"][0]
        self.assertIn("TEXCOORD_0", screen["attributes"])
        pos = doc["accessors"][screen["attributes"]["POSITION"]]
        width, _, height = (hi - lo for lo, hi in zip(pos["min"], pos["max"]))
        self.assertAlmostEqual(width / height, 1366 / 768, places=2)

    def test_packed_models(self):
        for page in SITE.rglob("*.html"):
            with self.subTest(page=page):
                text = page.read_text()
                files = json.loads(html.unescape(re.search(r'data-files="([^"]+)"', text)[1]))
                self.assertEqual(set(files), {"macbook", "air11", "iphone", "medal"})
                for name, url in files.items():
                    original = (SITE / "models" / f"{name}.glb").read_bytes()
                    packed = (SITE / url.lstrip("/")).read_bytes()
                    self.assertIn(hashlib.sha256(original).hexdigest()[:16], url)
                    self.assertLess(len(packed), len(original))
                    self.assertEqual(gzip.decompress(packed), original)

    def test_only_preload_present_devices(self):
        for page in SITE.rglob("*.html"):
            with self.subTest(page=page):
                text = page.read_text()
                eager = json.loads(re.search(r'const name of (\[.*?\])', text)[1])
                about = page == SITE / "about/index.html"
                self.assertEqual("air11" in eager, about)
                self.assertEqual("macbook" in eager, 'data-object="mac"' in text and not about)
                self.assertEqual("iphone" in eager, 'data-object="phone"' in text)
                self.assertNotIn("medal", eager)


if __name__ == "__main__":
    unittest.main()
