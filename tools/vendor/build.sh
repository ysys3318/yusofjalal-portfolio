#!/bin/sh
# Rebuild site/vendor/three.js. Only needed when three.entry.js changes or three.js is updated.
# Fetches three.js and esbuild from the npm registry into a temporary folder. macOS on Apple silicon.
set -e
cd "$(dirname "$0")"
T=$(mktemp -d)
curl -sS https://registry.npmjs.org/three/-/three-0.188.0.tgz | tar xz -C "$T" && mkdir -p "$T/node_modules" && mv "$T/package" "$T/node_modules/three"
curl -sS https://registry.npmjs.org/@esbuild/darwin-arm64/-/darwin-arm64-0.28.2.tgz | tar xz -C "$T"
cp three.entry.js "$T/"
(cd "$T" && package/bin/esbuild three.entry.js --bundle --minify --format=esm --target=es2022 --outfile=three.js)
cp "$T/three.js" ../../site/vendor/three.js
cp "$T/node_modules/three/LICENSE" ../../site/vendor/three.LICENSE.txt
