#!/bin/sh
# What Cloudflare runs for development. Brings the CV and the pages up to date with content/, then publishes site/ and nothing else.
set -eu
test "${CF_PAGES_BRANCH:-}" = development
test -f site/index.html
test ! -e dist
test -z "$(find site -type l -print)"
python3 tools/cv/build.py --deploy
python3 tools/pages/build.py
test -s site/cv/Yusof-Jalal-CV.pdf
mkdir dist
cp -R site/. dist/
