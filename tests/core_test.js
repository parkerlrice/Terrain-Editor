// Runs ONLY the core files (src/core) in Node, with no page, no document, no window.
// Proves the core is screen-free and gives the same export maths as the reference build.
//   node tests/core_test.js
const fs = require('fs'), vm = require('vm'), path = require('path'), crypto = require('crypto');
const R = path.join(__dirname, '..');
const order = fs.readFileSync(path.join(R, 'src/order.txt'), 'utf8').split('\n').filter(l => l.startsWith('core/'));
const ctx = { console, setTimeout, clearTimeout, Blob, Response, TextEncoder, TextDecoder, CompressionStream, DecompressionStream, crypto: crypto.webcrypto, URL };
vm.createContext(ctx);
const src = order.map(f => fs.readFileSync(path.join(R, 'src', f), 'utf8')).join('')
  .replace('@@BUILD@@', '0') + '\n' + fs.readFileSync(path.join(__dirname, 'harness.js'), 'utf8');
// top-level let/const are not visible on the context object, so expose what the test needs
vm.runInContext(src + '\nglobalThis.__X={T,Core,CFG,bake,buildProject,loadProject,objs:()=>objs,undo,redo,dirty:()=>dirty,hist:()=>hist,encodePNG16,decodePNG,qsel,selList,rotItems,applyRot};', ctx);
const X = ctx.__X, gold = JSON.parse(fs.readFileSync(path.join(__dirname, 'golden.json'), 'utf8'));
let fails = 0;
for (const f of order) { const t = fs.readFileSync(path.join(R, 'src', f), 'utf8'); const bad = (t.match(/\$\(|document\.|window\.|THREE|requestAnimationFrame|getElementById|localStorage|alert\(|confirm\(/g) || []);
  if (bad.length) { console.log('FAIL ' + f + ' touches the page: ' + [...new Set(bad)].join(' ')); process.exitCode = 1; } }
const check = (name, ok, info) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '  ' + JSON.stringify(info))); if (!ok) fails++; };
const events = []; for (const e of ['objects', 'layers', 'history', 'dirty', 'settings', 'status']) X.Core.on(e, () => events.push(e));
(async () => {
  for (const s of ['add_overlap', 'max_on_add', 'blend_on', 'ref_ignored', 'hidden_ignored']) {
    await vm.runInContext(`T.scene(${JSON.stringify(s)})`, ctx);
    const h = await vm.runInContext('T.hash()', ctx);
    check(`core in Node: scene "${s}" matches the reference build`, JSON.stringify(h) === JSON.stringify(gold.scenes[s]), { now: h, ref: gold.scenes[s] });
  }
  check('core raised change events while editing', ['objects', 'history', 'dirty', 'layers', 'status'].every(e => events.includes(e)), [...new Set(events)]);
  // project round trip, entirely in Node
  await vm.runInContext('T.scene("add_overlap")', ctx);
  const before = await vm.runInContext('T.hash()', ctx), st = vm.runInContext('JSON.stringify(T.state())', ctx);
  const blob = await X.buildProject();
  await vm.runInContext('T.reset()', ctx);
  await X.loadProject(blob);
  const after = await vm.runInContext('T.hash()', ctx);
  check('core in Node: project save then load restores objects and export', before.hm === after.hm && before.wm === after.wm && st === vm.runInContext('JSON.stringify(T.state())', ctx));
  check('loading a project clears the unsaved flag', X.dirty() === false);
  // undo / redo
  const n = X.objs().length; vm.runInContext('T.add(T.hillPiece(100,3.5,200,false),"Z",T.C,T.C)', ctx);
  X.undo(); check('core in Node: undo removes the last object', X.objs().length === n);
  X.redo(); check('core in Node: redo brings it back', X.objs().length === n + 1);
  // a real PNG encode / decode
  const { blob: pb } = await X.encodePNG16(new Float32Array(4096 * 4096).fill(100), 4096);
  const img = await X.decodePNG(await pb.arrayBuffer());
  check('core in Node: 16-bit PNG encode then decode', img.w === 4096 && img.h === 4096);
  console.log(fails ? `\n${fails} FAILED` : '\nall core tests passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL core test crashed: ' + e.stack); process.exit(1); });
