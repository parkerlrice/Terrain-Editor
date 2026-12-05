#!/usr/bin/env python3
"""
Terrain Editor safety-net tests.

Runs the app in a headless Chrome (Playwright) and checks the things that must never change
while we restructure the code: the exported PNGs, the terrain maths, save/load, undo/redo,
group rotation and a smoke test of the interface.

  python tests/run_tests.py                      test ../index.html against tests/golden.json
  python tests/run_tests.py --html some.html     test another build
  python tests/run_tests.py --update             re-record golden.json from the given build
                                                 (only do this on purpose, from a build you trust)

Needs:  pip install playwright && playwright install chromium
        npm install three@0.128.0      (point --three at the folder that holds node_modules/three,
                                        or set THREE_DIR; default /tmp/lib/node_modules/three)
"""
import argparse, hashlib, json, os, struct, sys, zlib
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ap = argparse.ArgumentParser()
ap.add_argument('--html', default=str(HERE.parent / 'index.html'))
ap.add_argument('--update', action='store_true')
ap.add_argument('--golden', default=str(HERE / 'golden.json'))
ap.add_argument('--three', default=os.environ.get('THREE_DIR', '/tmp/lib/node_modules/three'))
args = ap.parse_args()
URL = Path(args.html).resolve().as_uri()
THREE = Path(args.three)

def route(r):
    u = r.request.url
    if 'three.min.js' in u: r.fulfill(path=str(THREE / 'build/three.min.js'), content_type='text/javascript')
    elif 'OrbitControls' in u: r.fulfill(path=str(THREE / 'examples/js/controls/OrbitControls.js'), content_type='text/javascript')
    else: r.continue_()

SETUP = """
window.T = {};
T.hillPiece = (n, mpp, peak, masked) => {
  const d = new Float32Array(n*n), m = masked ? new Float32Array(n*n) : null;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x+.5)/n*2-1, v = (y+.5)/n*2-1, r = Math.hypot(u, v);
    const t = Math.max(0, 1-r), h = peak * t*t*(3-2*t) * (0.9 + 0.1*Math.cos(7*u)*Math.sin(5*v));
    d[y*n+x] = h; if (m) m[y*n+x] = t > 0 ? Math.min(1, t*4) : 0;
  }
  return { w:n, h:n, mpp, peak, baseElev:0, lv: pieceLevels(n, n, d, m) };
};
T.reset = () => { objs = []; hist = []; redoS = []; qsel([]); $('ground').value = 0; $('bNew').click(); $('autoBlend').checked = false; $('bScale').value = 4096; };
T.add = (piece, name, x, y, o = {}) => {
  const ob = addObject(piece, name); ob.P.x = x; ob.P.y = y; ob.P.rot = o.rot || 0; ob.P.scale = o.scale || 1; ob.P.hs = o.hs || 1;
  ob.mode = o.mode || 'add'; ob.level = o.level || 0; ob.levelSet = true; if (o.hidden) ob.visible = false; return ob;
};
T.C = WORLD/2;
T.scene = (name) => {
  T.reset(); const C = T.C;
  const hillA = T.hillPiece(300, 3.5, 700, true), hillB = T.hillPiece(260, 3.5, 450, false);
  if (name === 'add_overlap' || name === 'blend_on' || name === 'ref_ignored' || name === 'hidden_ignored') {
    T.add(hillA, 'A', C-500, C+100, { rot:.5, scale:.8, hs:1.2 });
    T.add(hillB, 'B', C+500, C-100, { rot:-.3 });
    if (name === 'blend_on') { $('autoBlend').checked = true; $('blendKm').value = 3; }
    if (name === 'ref_ignored') addRef('ggb');
    if (name === 'hidden_ignored') T.add(T.hillPiece(200, 3.5, 900, false), 'H', C, C, { hidden:true });
  } else if (name === 'max_on_add') {
    T.add(hillA, 'A', C-300, C, {});
    T.add(T.hillPiece(300, 3.5, 500, false), 'P', C+200, C, { mode:'max', level:300 });
  } else throw new Error('unknown scene '+name);
};
T.hash = async () => {
  const { hm, wm } = bake(), q = a => { const o = new Int32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = Math.round(a[i]*2); return o; };
  const h = async a => { const d = await crypto.subtle.digest('SHA-256', q(a)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join(''); };
  let mx = 0; for (let i = 0; i < hm.length; i++) if (hm[i] > mx) mx = hm[i];
  return { hm: await h(hm), wm: await h(wm), hmMax: +mx.toFixed(2) };
};
T.state = () => objs.map(o => [o.name, o.isRef ? 'ref' : o.mode, Math.round(o.level||0), +o.P.x.toFixed(2), +o.P.y.toFixed(2), +o.P.rot.toFixed(4), +o.P.scale.toFixed(4), +o.P.hs.toFixed(4), o.visible]);
0;
"""

results, golden_new = [], {}
def check(name, ok, detail=''):
    results.append((name, bool(ok), detail)); print(('PASS ' if ok else 'FAIL ') + name + (('  ' + str(detail)) if detail and not ok else ''))

def decode_png16(b):
    assert b[:8] == b'\x89PNG\r\n\x1a\n'
    p, idat, hdr = 8, b'', None
    while p < len(b):
        ln, = struct.unpack('>I', b[p:p+4]); t = b[p+4:p+8]; d = b[p+8:p+8+ln]
        if t == b'IHDR': hdr = struct.unpack('>IIBBBBB', d)
        elif t == b'IDAT': idat += d
        p += 12 + ln
    w, h, depth, ct = hdr[0], hdr[1], hdr[2], hdr[3]
    raw = zlib.decompress(idat); bpp = 2; rl = w * bpp; out = bytearray(); prev = bytearray(rl); pos = 0
    for _ in range(h):
        ft = raw[pos]; line = bytearray(raw[pos+1:pos+1+rl]); pos += 1 + rl
        for i in range(rl):
            a = line[i-bpp] if i >= bpp else 0; up = prev[i]; c = prev[i-bpp] if i >= bpp else 0
            if ft == 1: line[i] = (line[i] + a) & 255
            elif ft == 2: line[i] = (line[i] + up) & 255
            elif ft == 3: line[i] = (line[i] + (a + up)//2) & 255
            elif ft == 4:
                pa, pb, pc = abs(up - c), abs(a - c), abs(a + up - 2*c)
                pr = a if pa <= pb and pa <= pc else (up if pb <= pc else c)
                line[i] = (line[i] + pr) & 255
        out += line; prev = line
    return w, h, depth, ct, bytes(out)

with sync_playwright() as p:
    br = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ctx = br.new_context(viewport={'width': 1500, 'height': 860}, accept_downloads=True)
    pg = ctx.new_page(); pg.route('**/*', route)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and 'favicon' not in m.text and 'version.json' not in m.text and errs.append(m.text))
    pg.goto(URL); pg.wait_for_timeout(1500); pg.evaluate(SETUP)
    build = pg.evaluate('typeof APP_BUILD!=="undefined"?APP_BUILD:null')
    print(f'Testing {URL}  (build {build})\n')

    # 1. geometry constants
    c = pg.evaluate('({N,WORLD,PLAY,OFF,MPP_W,MPP_H,PX0,PXN})')
    check('constants: 4096 px, 57344 m world, 14336 m playable',
          c == dict(N=4096, WORLD=57344, PLAY=14336, OFF=21504, MPP_W=14, MPP_H=3.5, PX0=1536, PXN=1024), c)

    # 2. PNG codec round trip (16-bit)
    r = pg.evaluate("""(async()=>{const a=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++)a[y*N+x]=(x*7+y*3)%4096;
      const {blob,clipped}=await encodePNG16(a,4096);const img=await decodePNG(await blob.arrayBuffer());const {f}=pngToFraction(img);
      let worst=0;for(let i=0;i<a.length;i+=211){worst=Math.max(worst,Math.abs(f[i]*4096-a[i]))}return{worst,clipped,w:img.w,h:img.h,depth:img.depth}})()""")
    check('PNG 16-bit encode then decode is accurate to 0.1 m', r['worst'] < 0.1 and r['w'] == 4096 and r['depth'] == 16 and r['clipped'] == 0, r)

    # 3. golden bake hashes for each scene
    SCENES = ['add_overlap', 'max_on_add', 'blend_on', 'ref_ignored', 'hidden_ignored']
    gold = {} if args.update else json.load(open(args.golden))
    hashes = {}
    for s in SCENES:
        pg.evaluate(f'T.scene("{s}")'); h = pg.evaluate('T.hash()'); hashes[s] = h
        golden_new[s] = h
        if not args.update: check(f'export maths: scene "{s}" matches the reference build', gold.get('scenes', {}).get(s) == h, {'now': h, 'ref': gold.get('scenes', {}).get(s)})
    check('reference objects never change the export', hashes['ref_ignored'] == hashes['add_overlap'])
    # hidden object == removed object
    pg.evaluate('T.scene("add_overlap")'); check('hidden objects are not exported', hashes['hidden_ignored'] == hashes['add_overlap'])
    check('take-the-higher: a 500 m object sitting at 300 m on a 700 m hill never exceeds 700+ (no pile-up)', hashes['max_on_add']['hmMax'] <= 800.5, hashes['max_on_add'])

    # 4. world map equals the 4x4 block average of the heightmap inside the playable box
    pg.evaluate('T.scene("add_overlap")')
    r = pg.evaluate("""(()=>{const {hm,wm}=bake();let worst=0;for(const [i,j] of [[10,10],[512,512],[300,700],[900,120]]){const wx=PX0+i,wy=PX0+j;let s=0;
      for(let a=0;a<4;a++)for(let b=0;b<4;b++)s+=hm[(j*4+a)*N+(i*4+b)];worst=Math.max(worst,Math.abs(s/16-wm[wy*N+wx]))}return worst})()""")
    check('world map centre equals the 4x4 average of the heightmap', r < 0.05, r)

    # 5. real export: click the button, decode the downloaded PNGs and hash their pixels
    pg.evaluate('T.scene("add_overlap")')
    files = []
    pg.on('download', lambda d: files.append(d))
    pg.click('#bExpBoth'); 
    for _ in range(120):
        if len(files) >= 2: break
        pg.wait_for_timeout(500)
    e2e = {}
    for d in files:
        path = d.path(); w, h, depth, ct, px = decode_png16(open(path, 'rb').read())
        e2e[d.suggested_filename] = hashlib.sha256(px).hexdigest()
        check(f'export file {d.suggested_filename}: 4096x4096, 16-bit grey', (w, h, depth, ct) == (4096, 4096, 16, 0), (w, h, depth, ct))
    check('export produced Heightmap.png and Worldmap.png', set(e2e) == {'Heightmap.png', 'Worldmap.png'}, list(e2e))
    golden_new['export_files'] = e2e
    if not args.update: check('exported PNG pixels match the reference build', gold.get('export_files') == e2e, {'now': e2e, 'ref': gold.get('export_files')})

    # 6. project save / load round trip
    pg.evaluate('T.scene("max_on_add")'); pg.evaluate('addRef("ggb")')
    r = pg.evaluate("""(async()=>{const before={s:T.state(),h:await T.hash()};const blob=await buildProject();
      objs=[];qsel([]);await loadProject(new File([blob],'t.cs2map'));const after={s:T.state(),h:await T.hash()};
      return{same:JSON.stringify(before)===JSON.stringify(after),before,after}})()""")
    check('project: save then load restores every object and the same export', r['same'], r if not r['same'] else '')

    # 7. library item round trip (.tobj)
    pg.evaluate('T.scene("add_overlap")')
    r = pg.evaluate("""(async()=>{const before=await T.hash();const L=objs.slice();const u8=await buildTobj(L,{title:'t'});
      objs=[];qsel([]);const p=await parseTobj(u8buf(u8));insertParsed(p);const after=await T.hash();return{same:before.hm===after.hm&&before.wm===after.wm,n:objs.length}})()""")
    check('library: save as .tobj then insert gives the same terrain', r['same'] and r['n'] == 2, r)

    # 8. undo / redo
    pg.evaluate('T.scene("add_overlap")')
    r = pg.evaluate("""(async()=>{const h0=await T.hash();pushHist();T.add(T.hillPiece(200,3.5,300,false),'Z',T.C,T.C+3000);const h1=await T.hash();
      undo();const h2=await T.hash();redo();const h3=await T.hash();return{changed:h0.hm!==h1.hm,undone:h2.hm===h0.hm,redone:h3.hm===h1.hm,n:objs.length}})()""")
    check('undo returns to the earlier export and redo brings it back', r['changed'] and r['undone'] and r['redone'] and r['n'] == 3, r)

    # 9. group rotation keeps the centre and adds the angle
    pg.evaluate('T.scene("add_overlap")')
    r = pg.evaluate("""(()=>{const L=objs.slice(),g=rotItems(L),before=T.state();applyRot(g.items,g.px,g.py,.7);const cx=L.reduce((a,o)=>a+o.P.x,0)/L.length,cy=L.reduce((a,o)=>a+o.P.y,0)/L.length;
      const dist=L.map((o,i)=>Math.abs(Math.hypot(o.P.x-g.px,o.P.y-g.py)-Math.hypot(before[i][3]-g.px,before[i][4]-g.py)));
      return{dc:Math.hypot(cx-g.px,cy-g.py),rots:L.map((o,i)=>+(o.P.rot-before[i][5]).toFixed(4)),maxDist:Math.max(...dist)}})()""")
    check('group rotate: centre fixed, every object turns by the same angle', r['dc'] < 1e-6 and all(abs(x-.7) < 1e-4 for x in r['rots']) and r['maxDist'] < 1e-6, r)

    # 10. interface smoke test
    pg.evaluate('T.scene("add_overlap")'); pg.evaluate('setSel(objs.map(o=>o.id))'); pg.wait_for_timeout(300)
    ui = []
    for m in ['File', 'Edit', 'Window', 'Help', 'Object']:
        pg.click(f'[data-m={m}]'); pg.wait_for_timeout(120); ui.append((m, pg.evaluate('document.querySelectorAll(".menu .mi").length'))); pg.keyboard.press('Escape')
    check('menus: File, Edit, Window, Help and Object all open with items', all(n >= 3 for _, n in ui), ui)
    for sel in ['#v2d', '#v3d', '#mMarq', '#mPlace', '#mOrbit']:
        pg.click(sel); pg.wait_for_timeout(150)
    pg.click('#btnRepo'); pg.wait_for_timeout(300); opened = pg.is_visible('#modal h3:has-text("Object Repository")'); pg.keyboard.press('Escape')
    check('object repository opens', opened)
    pg.click('[data-m=Help]'); pg.click('.menu .mi:has-text("Controls")'); pg.wait_for_timeout(200); ok = pg.is_visible('#modal h3:has-text("Controls")'); pg.keyboard.press('Escape')
    check('controls dialog opens', ok)
    check('no page or console errors during the whole run', not errs, errs[:3])
    br.close()

if args.update:
    json.dump({'recorded_from_build': build, 'scenes': {k: v for k, v in golden_new.items() if k != 'export_files'}, 'export_files': golden_new['export_files']}, open(args.golden, 'w'), indent=1)
    print(f'\nRecorded reference values to {args.golden} (from build {build}).')
fails = [r for r in results if not r[1]]
print(f'\n{len(results)-len(fails)} passed, {len(fails)} failed')
sys.exit(1 if fails and not args.update else 0)
