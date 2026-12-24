#!/bin/sh
set -eu
test "${CF_PAGES_BRANCH:-}" = development
test -f site/index.html
test ! -e dist
test -z "$(find site -type l -print)"
mkdir dist
cp -R site/. dist/
