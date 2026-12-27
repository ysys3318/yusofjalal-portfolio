"""Run after building the pages. No network or third-party packages needed."""
import gzip
import hashlib
import html
import json
from pathlib import Path
import re
import unittest

SITE = Path(__file__).resolve().parents[2] / "site"


class ModelDelivery(unittest.TestCase):
    def test_packed_models(self):
        for page in SITE.rglob("*.html"):
            with self.subTest(page=page):
                text = page.read_text()
                files = json.loads(html.unescape(re.search(r'data-files="([^"]+)"', text)[1]))
                self.assertEqual(set(files), {"macbook", "iphone", "medal"})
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
                self.assertEqual("macbook" in eager, 'data-object="mac"' in text)
                self.assertEqual("iphone" in eager, 'data-object="phone"' in text)
                self.assertNotIn("medal", eager)


if __name__ == "__main__":
    unittest.main()
