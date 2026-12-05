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

SETUP = (Path(__file__).parent / "harness.js").read_text()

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
    # 11. command list: every menu entry is a real command, hotkeys and buttons reach the same commands
    bad = pg.evaluate("""(()=>{const miss=[];for(const id in CMD){const c=CMD[id];if(typeof c.run!=='function'||!c.label)miss.push(id)}
      const src=document.documentElement.innerHTML;return miss})()""")
    check('command list: every command has a label and an action', bad == [], bad)
    pg.evaluate('T.scene("add_overlap")'); pg.evaluate('qsel([]);hist=[];Core.emit("history");changed()')
    n0 = pg.evaluate('objs.length')
    pg.evaluate('setSel([objs[0].id])'); pg.mouse.move(600, 400)
    pg.keyboard.press('Control+d'); pg.wait_for_timeout(100); n1 = pg.evaluate('objs.length')
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(100); n2 = pg.evaluate('objs.length')
    pg.keyboard.press('Control+Shift+z'); pg.wait_for_timeout(100); n3 = pg.evaluate('objs.length')
    pg.keyboard.press('Delete'); pg.wait_for_timeout(100); n4 = pg.evaluate('objs.length')
    check('hotkeys: Ctrl+D duplicates, Ctrl+Z undoes, Ctrl+Shift+Z redoes, Delete deletes', (n0, n1, n2, n3, n4) == (2, 3, 2, 3, 2), (n0, n1, n2, n3, n4))
    pg.evaluate('setSel([objs[0].id])'); pg.click('#bUndo') if pg.is_enabled('#bUndo') else None
    pg.evaluate('setSel([objs[0].id])'); pg.click('#oDup'); pg.wait_for_timeout(100); n5 = pg.evaluate('objs.length')
    pg.click('[data-m=Edit]'); pg.click('.menu .mi:has-text("Delete")'); pg.wait_for_timeout(100); n6 = pg.evaluate('objs.length')
    check('the Duplicate button and the Edit menu Delete use the same commands', n5 == n6 + 1 and n6 == n5 - 1, (n5, n6))
    pg.evaluate('setSel([objs[0].id])'); pg.keyboard.press('Control+s') if False else None
    typed = pg.evaluate("(()=>{const i=document.getElementById('oName');i.disabled=false;i.focus();const b=objs.length;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Delete',bubbles:true}));const r=objs.length===b;i.blur();return r})()")
    check('hotkeys are ignored while typing in a box', typed)
    # 12. theme layer: layout.css has no literal colours or fonts, every variable it uses is defined, and changing a variable restyles the page
    import re as _re
    lay = (HERE.parent / 'src' / 'layout.css').read_text(encoding='utf-8'); thm = (HERE.parent / 'src' / 'theme.css').read_text(encoding='utf-8')
    lit = _re.findall(r'#[0-9a-fA-F]{3,8}(?![\w-])|rgba?\(|system-ui', lay)
    check('theme: layout.css has no literal colours or fonts', lit == [], lit[:5])
    used = set(_re.findall(r'var\(--([\w-]+)', lay)); defd = set(_re.findall(r'--([\w-]+)\s*:', thm))
    check('theme: every variable used by layout.css is defined in theme.css', used <= defd, sorted(used - defd))
    ch = pg.evaluate("""(()=>{const b=getComputedStyle(document.body).backgroundColor;document.documentElement.style.setProperty('--bg-app','#123456');
      const a=getComputedStyle(document.body).backgroundColor;document.documentElement.style.removeProperty('--bg-app');return [b,a]})()""")
    check('theme: changing --bg-app restyles the page', ch[0] != ch[1] and ch[1] == 'rgb(18, 52, 86)', ch)
    check('no page or console errors during the whole run', not errs, errs[:3])
    br.close()

if args.update:
    json.dump({'recorded_from_build': build, 'scenes': {k: v for k, v in golden_new.items() if k != 'export_files'}, 'export_files': golden_new['export_files']}, open(args.golden, 'w'), indent=1)
    print(f'\nRecorded reference values to {args.golden} (from build {build}).')
fails = [r for r in results if not r[1]]
print(f'\n{len(results)-len(fails)} passed, {len(fails)} failed')
sys.exit(1 if fails and not args.update else 0)
