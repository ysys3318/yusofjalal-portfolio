#!/bin/sh
set -eu
test "${CF_PAGES_BRANCH:-}" = development
mkdir dist
printf '%s\n' '<!doctype html><title>Preview check</title><p>Preview connection test</p>' > dist/index.html
