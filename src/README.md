# Source files

`index.html` is **built** from these files. Edit here, then run `python build.py`.

- `template.html` - page markup (menu bar, windows, modal) with two placeholders for CSS and JS
- `theme.css` - the look: colours, fonts and a few sizes as CSS variables (`:root{--bg-app:...}`). Change the look here.
- `layout.css` - structure and spacing. Uses only `var(--...)` for colours and fonts, never literal ones.
- `core/` - the logic: terrain maths, objects, selection, undo/redo, project and object files, base layers, export. **Never touches the page** (no `$()`, `document`, `window`). Talks to the interface only through the events below.
- `ui/` - everything that touches the screen: panels, menus, canvases, 3D view, dialogs, file pickers. Calls core functions and listens to core events.
- `order.txt` - the order the files are joined in (core first, then ui)
- `version.txt` - the build number (also written to `version.json`)

## How the interface hears from the core
`Core.on(name, fn)` / `Core.emit(name, ...)`:
`status` (message for the status line), `objects` (list or selection changed), `layers` (base terrain changed), `history` (undo/redo changed), `dirty` (unsaved flag changed), `settings` (core changed some settings).

Settings the core needs live in the `CFG` object (ground, blendKm, autoBlend, bScale, incBase, cmax, ex, bcint); the interface keeps it in step with the input boxes.

## Checks
- `python build.py --check` - is `index.html` up to date with the sources?
- `python tests/run_tests.py --html index.html` - full browser tests
- `node tests/core_test.js` - runs the core alone in Node (also fails if core code touches the page)

## Commands (Milestone 4)
`src/ui/13a-commands.js` is the one list of everything the user can do. Each command has a name like `edit.undo`, a label, an optional shortcut, and what it does. Menus, buttons, hotkeys and the right-click menu all call `runCmd('name')`. To change a shortcut or a menu label, change it in that file. Tool gestures (dragging, space-to-pan, W/A/S/D camera, lasso keys) are not commands; they live with their tools.

## Theme (Milestone 5)
All page colours, the font and a few sizes live in `theme.css`. The colours the canvases draw with (selection, reference objects, marquee) are also variables there and are read once at start-up into `THEME` (see `ui/00-header.js`). Not yet themeable: the 3D scene lighting and terrain colour ramp (numeric colours in `ui/09-builder-window.js` and `ui/10-builder-2d.js`) and the white and black used for canvas labels.
