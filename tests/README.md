# Safety-net tests

These tests protect the parts of Terrain Editor that must not change while the code is reorganised
(see the restructuring plan): the exported `Heightmap.png` and `Worldmap.png`, the terrain maths,
save and load, undo and redo, group rotation, and a smoke test of the menus.

## Run them

    pip install playwright && playwright install chromium
    npm install three@0.128.0            # then point --three at the folder containing node_modules/three
    python tests/run_tests.py            # tests ../index.html against tests/golden.json

Useful options: `--html path/to/build.html` tests a different build, `--three DIR` (or the `THREE_DIR`
environment variable) says where three.js lives.

## The reference values

`golden.json` was recorded from **build 13**, the last build before the restructuring started
(`versions/build-13.html`). It holds fingerprints of the terrain for five test scenes and of the two
PNG files a real export produces. Every milestone must pass against these values unchanged.

Only re-record them on purpose, for example after a deliberate change to the terrain maths:

    python tests/run_tests.py --html index.html --update

## What a failure means

A failing "export maths" or "exported PNG pixels" line means the terrain that would be exported has
changed. Either that is a bug, or it is a deliberate change that needs a new reference.


## Core-only test (Milestone 3)
`node tests/core_test.js` loads only `src/core` into Node (no browser, no page) and checks the golden scenes, project save/load, undo/redo and PNG encode/decode. It also fails if any core file mentions the page (`$(`, `document.`, `window.`, `THREE`...). `tests/harness.js` holds the shared test helpers.
