# Source files

`index.html` is **built** from these files. Edit here, then run `python build.py`.

- `template.html` - page markup (menu bar, windows, modal) with two placeholders for CSS and JS
- `style.css` - all styling
- `js/NN-name.js` - the program, in order (listed in `js/_order.txt`). They are joined into one script, so they share globals.
- `version.txt` - the build number (also written to `version.json`)

`python build.py --check` says whether `index.html` matches the sources.
After building, run `python tests/run_tests.py --html index.html`.
