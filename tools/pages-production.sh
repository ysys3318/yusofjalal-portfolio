#!/bin/sh
# Build the approved portfolio only on main. Preview builds retain noindex.
set -eu
test "${CF_PAGES_BRANCH:-}" = main
test -f site/index.html
test ! -e dist
test -z "$(find site -type l -print)"
python3 tools/cv/build.py --deploy
python3 tools/pages/build.py
test -s site/cv/Yusof-Jalal-CV.pdf
test -s site/models/LICENSE.txt
mkdir dist
cp -R site/. dist/
python3 - <<'PY'
from pathlib import Path
root = Path("dist")
for page in root.rglob("index.html"):
    url = "https://yusofjalal.com/" + page.relative_to(root).as_posix().removesuffix("index.html")
    content = page.read_text()
    marker = '<meta name="robots" content="noindex">'
    if content.count(marker) != 1:
        raise SystemExit(f"Review indexing settings for {page}")
    page.write_text(content.replace(marker, f'<link rel="canonical" href="{url}">'))
PY
