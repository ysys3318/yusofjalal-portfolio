# Building Two Homes

The local server exposes only [site/](../site/). Run commands from the repository root. Python 3.11 or newer is required to read TOML.

## Pages

[Page templates](../tools/pages/pages/) control the sections, and [layout.html](../tools/pages/layout.html) supplies the common shell. Edit the source, then rebuild and test the model references.

```sh
python3 tools/pages/build.py
python3 tools/pages/test_models.py
```

The builder checks record IDs, source fields and certificate descriptions. It compresses each GLB into a file named with its content hash. The model tests decompress those files, compare the original bytes and verify the correct device loads on each page.

## Sample CV

[Content records](../content/) supply the page copy and CV. Each item has an ID. The [CV plan](../content/cv.toml) sets section order, wording and which entries may be omitted if the page fills up.

```sh
python3 tools/cv/test.py
python3 tools/cv/build.py
python3 tools/pages/build.py
```

The first CV run uses pip to fetch pinned Typst and PDF reader packages into `.cache/`. The tests simulate new records and longer text, inspect the links and check the order of extracted text.

The CV build writes a local example PDF and SVG preview into `site/cv/`. Rebuilding pages then points the local CV page at that example. The generated documents are ignored. Keep personal inputs out of the tracked TOML files. A draft flag controls visibility on the page only.

## Art and models

- **Paintings** — On macOS with Pillow installed, run `python3 tools/worlds/build.py makkah-night` to repaint one scene. Omit the scene name to paint the full set. The [brushes](../tools/worlds/kit.js) run in the macOS JavaScript engine.
- **3D** — The [Air](../tools/models/air11.py) is generated in code. The [medal](../tools/models/medal/) combines geometric relief with a ribbon texture. The third-party device optimizer takes a source folder through `python3 tools/models/build.py path/to/originals`. Those external originals are linked in the [model credits](../site/models/LICENSE.txt).
- **JavaScript** — The [three.js entry file](../tools/vendor/three.entry.js) lists the features the stage uses. To rebuild the bundled library from npm, run `sh tools/vendor/build.sh`.

## What the history includes

This is a separate source edition of [yusofjalal.com](https://yusofjalal.com/). The project history was cleaned to exclude personal documents and internal planning notes. Some older revisions refer to assets that are deliberately absent. Use the latest main branch for a working preview.

Cloudflare Pages deploys the live portfolio separately. A one-way GitHub Actions workflow rebuilds this edition from releases and checks it before publishing. This repository cannot deploy to the live website.
