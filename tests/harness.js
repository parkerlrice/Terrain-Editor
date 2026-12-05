globalThis.T = {};
T.hillPiece = (n, mpp, peak, masked) => {
  const d = new Float32Array(n*n), m = masked ? new Float32Array(n*n) : null;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x+.5)/n*2-1, v = (y+.5)/n*2-1, r = Math.hypot(u, v);
    const t = Math.max(0, 1-r), h = peak * t*t*(3-2*t) * (0.9 + 0.1*Math.cos(7*u)*Math.sin(5*v));
    d[y*n+x] = h; if (m) m[y*n+x] = t > 0 ? Math.min(1, t*4) : 0;
  }
  return { w:n, h:n, mpp, peak, baseElev:0, lv: pieceLevels(n, n, d, m) };
};
T.reset = () => { objs = []; hist = []; redoS = []; qsel([]); CFG.ground = 0; resetBase(); CFG.autoBlend = false; CFG.bScale = 4096; };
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
    if (name === 'blend_on') { CFG.autoBlend = true; CFG.blendKm = 3; }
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
