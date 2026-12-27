#!/usr/bin/env python3
"""Make site/share.jpg, the picture that appears when a link to the site is shared.

    python3 tools/share/build.py

Photographs card.html with the Chrome that's already on this Mac. Needs Pillow.
"""
import pathlib
import subprocess
import tempfile

from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

with tempfile.TemporaryDirectory() as tmp:
    shot = pathlib.Path(tmp) / "card.png"
    subprocess.run([CHROME, "--headless=new", "--hide-scrollbars", "--allow-file-access-from-files", f"--user-data-dir={tmp}/chrome", "--window-size=1200,630",
                    "--virtual-time-budget=2000", f"--screenshot={shot}", (HERE / "card.html").as_uri()], check=True, capture_output=True, timeout=50)
    out = HERE.parent.parent / "site" / "share.jpg"
    Image.open(shot).convert("RGB").crop((0, 0, 1200, 630)).save(out, quality=88, optimize=True)
    print(f"share.jpg: {out.stat().st_size // 1024} KB")
