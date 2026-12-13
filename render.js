/* Tiny Isle v2 — renderer: terrain, streets, buildings, people, traffic, light, cameras. */
'use strict';
{
const T3 = THREE, S = window.TI2, CFG = S.CFG, { clamp, lerp, hash, h01 } = S;
const col = c => new T3.Color(c);
const CC = (() => { const m = new Map(); return c => { let v = m.get(c); if (!v) { v = col(c); m.set(c, v); } return v; }; })();

// ---------- renderer & scene ----------
const canvas = document.getElementById('c');
const renderer = new T3.WebGLRenderer({ canvas, antialias: !window.TI_LITE || !!window.TI_FILM, preserveDrawingBuffer: !!window.TI_FILM, powerPreference: 'high-performance' });
let LITE = !!window.TI_LITE;
renderer.setPixelRatio(Math.min(devicePixelRatio, LITE ? 1.25 : 2));
renderer.shadowMap.enabled = !LITE; renderer.shadowMap.type = T3.PCFSoftShadowMap;
const scene = new T3.Scene();
const camera = new T3.PerspectiveCamera(42, 1, 0.5, 4000);
const hemi = new T3.HemisphereLight(0xfff4e2, 0xa89a78, 0.62); scene.add(hemi);
const sun = new T3.DirectionalLight(0xfff3df, 0.85); sun.castShadow = !LITE;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.4;
scene.add(sun, sun.target);
scene.fog = new T3.Fog(0xe3dccb, 300, 1400);
const MAT = new T3.MeshLambertMaterial({ vertexColors: true });
const WIN = new T3.MeshLambertMaterial({ vertexColors: true, emissive: 0xffcf7a, emissiveIntensity: 0 });
const LAMP = new T3.MeshBasicMaterial({ color: 0xfff1c9 });

// ---------- geometry builder: bakes coloured primitives into one mesh ----------
const NI = new Map(), _m = new T3.Matrix4(), _nm = new T3.Matrix3(), _v = new T3.Vector3(), _q = new T3.Quaternion(), _e = new T3.Euler(), _s = new T3.Vector3();
class GB {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(g, x, y, z, color, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
    let ni = NI.get(g); if (!ni) { const gg = g.index ? g.toNonIndexed() : g; ni = [gg.attributes.position.array, gg.attributes.normal.array]; NI.set(g, ni); }
    _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); _nm.getNormalMatrix(_m);
    const P = ni[0], Nn = ni[1], c = CC(color);
    for (let k = 0; k < P.length; k += 3) {
      _v.set(P[k], P[k + 1], P[k + 2]).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.set(Nn[k], Nn[k + 1], Nn[k + 2]).applyMatrix3(_nm).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(c.r, c.g, c.b);
    }
    return this;
  }
  box(w, h, d, x, y, z, color, ry = 0) { return this.add(BOX, x, y + h / 2, z, color, ry, w, h, d); }
  mesh(mat = MAT, shadow = true) {
    const g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(this.c, 3));
    const m = new T3.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; return m;
  }
}
const AS = window.TI_ASSETS || null;
// textured builder: merges baked model geometries that share one texture atlas
const TMATS = new Map(); const tmat = map => { let m = TMATS.get(map); if (!m) { m = new T3.MeshLambertMaterial({ map }); TMATS.set(map, m); } return m; };
class TB {
  constructor() { this.L = new Map(); }
  add(mdl, x, y, z, ry = 0, s = 1, sy) { if (!mdl) return; let a = this.L.get(mdl.map); if (!a) { a = []; this.L.set(mdl.map, a); } a.push([mdl.geo, x, y, z, ry, s, sy ?? s]); }
  meshes() { const out = []; for (const [map, list] of this.L) { let n = 0; for (const it of list) n += it[0].attributes.position.count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
      for (const [g, x, y, z, ry, sxz, sy] of list) { _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(sxz, sy, sxz)); _nm.getNormalMatrix(_m);
        const gp = g.attributes.position.array, gn = g.attributes.normal.array, gu = g.attributes.uv.array, c = g.attributes.position.count;
        for (let k = 0; k < c; k++) { _v.set(gp[k * 3], gp[k * 3 + 1], gp[k * 3 + 2]).applyMatrix4(_m); P[(o + k) * 3] = _v.x; P[(o + k) * 3 + 1] = _v.y; P[(o + k) * 3 + 2] = _v.z;
          _v.set(gn[k * 3], gn[k * 3 + 1], gn[k * 3 + 2]).applyMatrix3(_nm).normalize(); N[(o + k) * 3] = _v.x; N[(o + k) * 3 + 1] = _v.y; N[(o + k) * 3 + 2] = _v.z; U[(o + k) * 2] = gu[k * 2]; U[(o + k) * 2 + 1] = gu[k * 2 + 1]; }
        o += c; }
      const geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.BufferAttribute(P, 3)); geo.setAttribute('normal', new T3.BufferAttribute(N, 3)); geo.setAttribute('uv', new T3.BufferAttribute(U, 2));
      const m = new T3.Mesh(geo, tmat(map)); m.castShadow = true; m.receiveShadow = true; out.push(m); }
    return out; }
}
let TBC = null; // the textured builder of the block being built
const KKS = 5; // KayKit tile (2 units) = 10 m
const BOX = new T3.BoxGeometry(1, 1, 1);
const PYR = new T3.ConeGeometry(0.72, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0);
const PRISMG = (() => { const g = new T3.BufferGeometry(); const v = [-0.5, 0, -0.5, 0.5, 0, -0.5, 0, 1, -0.5, -0.5, 0, 0.5, 0, 1, 0.5, 0.5, 0, 0.5];
  const idx = [0, 2, 1, 3, 5, 4, 0, 3, 4, 0, 4, 2, 1, 2, 4, 1, 4, 5, 0, 1, 5, 0, 5, 3]; g.setAttribute('position', new T3.Float32BufferAttribute(v, 3)); g.setIndex(idx); const n = g.toNonIndexed(); n.computeVertexNormals(); return n; })();
const CYL = new T3.CylinderGeometry(0.5, 0.5, 1, 12).translate(0, 0.5, 0);
const CYL6 = new T3.CylinderGeometry(0.5, 0.5, 1, 6).translate(0, 0.5, 0);
const CONE = new T3.ConeGeometry(0.5, 1, 10).translate(0, 0.5, 0);
const SPH = new T3.SphereGeometry(0.5, 10, 8);
const HALF = new T3.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
const TORUS = new T3.TorusGeometry(0.5, 0.04, 6, 32);

// ---------- terrain, sand, sea ----------
const R0 = CFG.R;
{
  const RINGS = 110, SEG = 260, RMAX = R0 + 70, pos = [], colr = [], idx = [];
  const GRASS = [col('#8fb86a'), col('#86b062'), col('#98bf74')], SAND = col('#efdcad'), WET = col('#d9c28f'), ROCK = col('#a49c8c'), DARK = col('#86ab6c');
  pos.push(0, 0, 0); const c0 = GRASS[0]; colr.push(c0.r, c0.g, c0.b);
  for (let r = 1; r <= RINGS; r++) {
    const rr = Math.pow(r / RINGS, 0.8) * RMAX;
    for (let s = 0; s < SEG; s++) {
      const a = s / SEG * Math.PI * 2, x = Math.cos(a) * rr, z = Math.sin(a) * rr, h = S.height(x, z), c = S.coastR(a), deg = a > Math.PI ? (a - 2 * Math.PI) * 180 / Math.PI : a * 180 / Math.PI;
      pos.push(x, h, z);
      const beach = deg > 44 && deg < 136, sandW = beach ? 62 : 9 + 5 * S.vnoise(x / 30, z / 30);
      let cc;
      if (rr > c) cc = WET; else if (rr > c - sandW) cc = SAND;
      else { const n = S.vnoise(x / 45, z / 45); cc = n < 0.33 ? GRASS[1] : n < 0.66 ? GRASS[0] : GRASS[2]; if (h > 20) cc = ROCK.clone().lerp(cc, 0.4); else if (h > 6) cc = DARK.clone().lerp(cc, 0.5); }
      colr.push(cc.r, cc.g, cc.b);
    }
  }
  for (let s = 0; s < SEG; s++) idx.push(0, 1 + (s + 1) % SEG, 1 + s);
  for (let r = 1; r < RINGS; r++) for (let s = 0; s < SEG; s++) { const a = 1 + (r - 1) * SEG + s, b = 1 + (r - 1) * SEG + (s + 1) % SEG, c = a + SEG, d = b + SEG; idx.push(a, b, c, b, d, c); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new T3.Mesh(g, new T3.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; scene.add(m);
}
const seaM = new T3.MeshLambertMaterial({ color: 0x4fb8c8 });
const sea = new T3.Mesh(new T3.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), seaM); sea.position.y = -1.0; sea.receiveShadow = true; scene.add(sea);
const shallowM = new T3.MeshLambertMaterial({ color: 0x8fe0de, transparent: true, opacity: 0.55, depthWrite: false });
{ const s = new T3.Shape(); for (let k = 0; k <= 200; k++) { const a = k / 200 * Math.PI * 2, r = S.coastR(a) + 46; k ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const g = new T3.ShapeGeometry(s, 4); g.rotateX(Math.PI / 2); const m = new T3.Mesh(g, shallowM); m.position.y = -0.93; scene.add(m); }
const foamM = new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
{ const pts = [], idx = []; for (let k = 0; k <= 300; k++) { const a = k / 300 * Math.PI * 2, r = S.coastR(a) + 1; pts.push(Math.cos(a) * r, 0, Math.sin(a) * r, Math.cos(a) * (r + 2.4), 0, Math.sin(a) * (r + 2.4)); if (k < 300) { const i = k * 2; idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); } }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pts, 3)); g.setIndex(idx); const m = new T3.Mesh(g, foamM); m.position.y = -0.9; scene.add(m); }

// ---------- static scenery: station, rail bridge, lighthouse, windmills, forests ----------
const st0 = S.spot('station');
const ARCHG = (() => { const g = new T3.TorusGeometry(6.75, 0.16, 4, 18, Math.PI); g.rotateY(Math.PI / 2); return g; })();
const decor = new GB();
{
  const x = st0.x, z = st0.z;
  decor.box(44, 1.0, 9, x + 4, 0, z - 10, '#d6d0c4'); decor.box(44, 0.12, 0.5, x + 4, 1.0, z - 5.7, '#f2c94c');
  decor.box(9, 0.06, Math.abs(S.GMIN - x) + 4, (x + S.GMIN) / 2 + 8, 0.02, 0, '#686c72', Math.PI / 2); decor.box(22, 7, 10, x + 6, 0, z + 4, '#e8c9a6'); decor.box(23, 0.8, 11, x + 6, 7, z + 4, '#b5553f'); decor.add(PRISMG, x + 6, 7.8, z + 4, '#9c4532', 0, 23, 3.4, 11);
  decor.box(3, 5.5, 0.4, x + 6, 0, z - 1.1, '#7b5b3f'); decor.box(6, 1.2, 0.3, x + 6, 5.6, z - 1.2, '#2f4e6f');
  decor.box(5, 12, 5, x + 6, 7.8, z + 4, '#b5553f'); decor.box(5.6, 0.6, 5.6, x + 6, 19.8, z + 4, '#efe0c2'); decor.add(PYR, x + 6, 20.4, z + 4, '#3a4352', 0, 7, 6, 7);
  for (const [dx, dz, ry] of [[0, -2.56, 0], [0, 2.56, 0], [-2.56, 0, Math.PI / 2], [2.56, 0, Math.PI / 2]]) { decor.add(CYL, x + 6 + dx, 16.2, z + 4 + dz, '#f7f3ea', 0, 3.2, 0.25, 3.2, Math.PI / 2, ry); decor.box(0.18, 1.2, 0.12, x + 6 + dx * 1.04, 16.2, z + 4 + dz * 1.04, '#222', ry); decor.box(0.9, 0.18, 0.12, x + 6 + dx * 1.04 + (ry ? 0 : 0.4), 16.3, z + 4 + dz * 1.04 + (ry ? 0.4 : 0), '#222', ry); }
  // platform hall: back wall with an orange band, arched iron ribs, benches, hanging lamps (glass roof added below)
  decor.box(44, 5.2, 0.5, x + 4, 1, z - 5.4, '#efe0c2'); decor.box(44, 1.4, 0.56, x + 4, 4.4, z - 5.4, '#d9643a'); decor.box(44, 0.3, 0.6, x + 4, 6.2, z - 5.4, '#2f3a48');
  for (let k = 0; k <= 11; k++) { const px = x - 17 + k * 4;
    decor.box(0.45, 5.2, 0.45, px, 1, z - 6.1, '#2f3a48'); decor.box(0.45, 5.4, 0.45, px, 0.8, z - 19.6, '#2f3a48');
    decor.add(ARCHG, px, 6.2, z - 12.85, '#2f3a48'); }
  for (let k = 0; k < 6; k++) { const bx = x - 14 + k * 7; decor.box(2.4, 0.12, 0.62, bx, 1.5, z - 6.5, '#8a5a35'); decor.box(2.4, 0.6, 0.12, bx, 1.6, z - 6.82, '#8a5a35'); decor.box(0.12, 0.5, 0.5, bx - 1.0, 1, z - 6.5, '#2f3a48'); decor.box(0.12, 0.5, 0.5, bx + 1.0, 1, z - 6.5, '#2f3a48'); }
  for (let k = 0; k < 5; k++) decor.box(0.06, 5.2, 0.06, x - 12 + k * 8, 7.4, z - 11, '#2f3a48');
  decor.box(1400, 1.4, 6, x - 690, -0.2, z - 16, '#bdb6a8');
  for (let k = 0; k < 46; k++) decor.box(2, 12, 2, x - 30 - k * 30, -11, z - 16, '#a79f90');
  decor.box(1400, 0.3, 0.35, x - 690, 1.25, z - 17.5, '#5b5048'); decor.box(1400, 0.3, 0.35, x - 690, 1.25, z - 14.5, '#5b5048');
  for (let k = 0; k < 280; k++) decor.box(0.6, 0.2, 4.8, x + 20 - k * 5, 1.1, z - 16, '#6d5a49');
  // lighthouse
  const a = -2.15, r = S.coastR(a) - 10, lx = Math.cos(a) * r, lz = Math.sin(a) * r, ly = S.height(lx, lz);
  for (let k = 0; k < 6; k++) decor.add(CYL, lx, ly + k * 4.2, lz, k % 2 ? '#d9473c' : '#fbfaf6', 0, 5.4 - k * 0.32, 4.2, 5.4 - k * 0.32);
  decor.add(CYL, lx, ly + 25.2, lz, '#fff0b8', 0, 3.4, 3, 3.4); decor.add(CONE, lx, ly + 28.2, lz, '#2d3a4f', 0, 4.4, 3, 4.4); decor.add(CYL, lx, ly, lz, '#cfc8bb', 0, 9, 1, 9);
}
const decorMesh = decor.mesh(); scene.add(decorMesh);
{ // glass barrel roof over platform and track, plus warm lamps under it
  const g = new T3.CylinderGeometry(6.75, 6.75, 46, 18, 1, true, -Math.PI / 2, Math.PI); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2);
  const roof = new T3.Mesh(g, new T3.MeshLambertMaterial({ color: 0x9fb4c4, transparent: true, opacity: 0.42, side: T3.DoubleSide, depthWrite: false }));
  roof.position.set(st0.x + 4, 6.2, st0.z - 12.85); scene.add(roof);
  const lg = new GB(); for (let k = 0; k < 5; k++) lg.box(0.5, 0.35, 0.5, st0.x - 12 + k * 8, 7.05, st0.z - 11, '#fff'); scene.add(lg.mesh(LAMP, false)); }
const LAMPG = new GB(); { const a = -2.15, r = S.coastR(a) - 10; LAMPG.add(CYL, Math.cos(a) * r, S.height(Math.cos(a) * r, Math.sin(a) * r) + 25.6, Math.sin(a) * r, '#fff4c4', 0, 3, 2, 3); }
scene.add(LAMPG.mesh(LAMP, false));
// wind turbines on the northern hills
const turbines = [];
{ const tg = new GB(); for (let k = 0; k < 9; k++) { const a = -1.95 + k * 0.17, r = 345 + (k % 2) * 22, x = Math.cos(a) * r, z = Math.sin(a) * r, y = S.height(x, z);
    tg.add(CYL, x, y, z, '#f4f4f2', 0, 1.6, 34, 1.6); tg.box(2.2, 2.2, 4.4, x, y + 33, z, '#eeeeea');
    const rot = new T3.Group(); rot.position.set(x, y + 34, z + 2.3); const bg = new GB(); for (let b = 0; b < 3; b++) bg.add(BOX, 0, 0, 0, '#fafaf8', 0, 0.9, 30, 0.3, 0, b * Math.PI * 2 / 3 + 0.0);
    const bm = bg.mesh(); bm.geometry.translate(0, 0, 0); rot.add(bm); scene.add(rot); turbines.push(rot); }
  // blades must start at the hub: shift each blade outward
  turbines.forEach(t => { const g = t.children[0].geometry, p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new T3.Vector3().fromBufferAttribute(p, i); const k = Math.floor(i / 36), ang = k * Math.PI * 2 / 3; v.x += -Math.sin(ang) * 15; v.y += Math.cos(ang) * 15; p.setXYZ(i, v.x, v.y, v.z); } p.needsUpdate = true; });
  scene.add(tg.mesh()); }

// nature trees: forests on the hills + scattered, removed where blocks are built
const treeSpots = [];
for (let k = 0; k < 9000 && treeSpots.length < 4200; k++) {
  const a = h01(k * 3 + 1) * Math.PI * 2, rr = Math.sqrt(h01(k * 3 + 2)) * (R0 + 10), x = Math.cos(a) * rr, z = Math.sin(a) * rr, c = S.coastR(a);
  if (rr > c - 16) continue; if (S.isBeach(x, z) && rr > c - 70) continue; if (x > 222 && x < 258 && z < -262) continue; if (Math.abs(z) < 26 && x < st0.x + 60) continue;
  const forest = rr > 290 ? S.vnoise(x / 60 + 7, z / 60) > 0.38 : S.vnoise(x / 50 + 3, z / 50) > 0.62;
  if (!forest && h01(k * 17) > 0.25) continue;
  const inGrid = Math.abs(x) < 362 && Math.abs(z) < 362; let b = null;
  if (inGrid) { const ox = ((x - S.GMIN) % S.BS + S.BS) % S.BS, oz = ((z - S.GMIN) % S.BS + S.BS) % S.BS; if (ox < 8 || ox > 32 || oz < 8 || oz > 32) continue; b = S.blocks.find(bb => Math.abs(bb.x - x) < 20 && Math.abs(bb.z - z) < 20) || null; }
  if (b && (b.use === 'civic' || b.use === 'civic2')) continue;
  treeSpots.push({ x, z, y: S.height(x, z), b, s: 0.8 + h01(k * 7) * 0.8, pine: rr > 280 ? h01(k * 5) < 0.6 : h01(k * 5) < 0.25, c: h01(k * 11) });
}
const trunkI = new T3.InstancedMesh(new T3.CylinderGeometry(0.22, 0.32, 1, 5).translate(0, 0.5, 0), new T3.MeshLambertMaterial({ color: 0x8a6646 }), treeSpots.length);
const crownI = new T3.InstancedMesh(new T3.IcosahedronGeometry(1.7, 0).translate(0, 1.5, 0), new T3.MeshLambertMaterial({ color: 0xffffff }), treeSpots.length);
const pineI = new T3.InstancedMesh(new T3.ConeGeometry(1.7, 4.8, 7).translate(0, 2.4, 0), new T3.MeshLambertMaterial({ color: 0xffffff }), treeSpots.length);
[trunkI, crownI, pineI].forEach(m => { m.castShadow = true; m.receiveShadow = true; scene.add(m); });
treeSpots.forEach(t => t.cc = col(t.pine ? ['#4d7f52', '#5a8d5a', '#44734b'][Math.floor(t.c * 3)] : ['#6fa35a', '#82b165', '#5f9650', '#94bb6c'][Math.floor(t.c * 4)]));
let treeSig = '';
function updateTrees(t) {
  const sig = S.blocks.map(b => b.started <= t ? 1 : 0).join(''); if (sig === treeSig) return; treeSig = sig;
  const m = new T3.Matrix4(); let n = 0, np = 0, nc = 0;
  for (const tr of treeSpots) {
    if (tr.b && tr.b.started <= t) continue;
    m.compose(_v.set(tr.x, tr.y, tr.z), _q.identity(), _s.set(tr.s, tr.s * (tr.pine ? 1.4 : 2.2), tr.s)); trunkI.setMatrixAt(n++, m);
    if (tr.pine) { m.compose(_v.set(tr.x, tr.y + tr.s * 1.1, tr.z), _q.identity(), _s.set(tr.s, tr.s * 1.2, tr.s)); pineI.setMatrixAt(np, m); pineI.setColorAt(np++, tr.cc); }
    else { m.compose(_v.set(tr.x, tr.y + tr.s * 1.6, tr.z), _q.setFromEuler(_e.set(0, tr.c * 6, 0)), _s.set(tr.s, tr.s * 1.05, tr.s)); crownI.setMatrixAt(nc, m); crownI.setColorAt(nc++, tr.cc); }
  }
  trunkI.count = n; pineI.count = np; crownI.count = nc;
  [trunkI, pineI, crownI].forEach(q => { q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; });
}

// ---------- sign atlas (shop + civic names) ----------
const SIGN_TXT = [...S.SHOPS, 'HOSPITAL', 'SCHOOL', 'POLICE', 'FIRE STATION', 'TOWN HALL', 'STATION', 'MUSEUM', 'BREEZE MALL', 'STADIUM', 'HARBOR', 'GRILL', 'SEASHELL CAFÉ', 'MARKET', 'LAGOON TOWER', 'CORAL CENTER', 'ISLE MEDIA', 'GRAND HOTEL', 'TINY ISLE ZOO', 'FUN PARK', 'MUSEUM', 'AIRPORT', 'ISLAND NEWS', 'TERMINAL', 'GATE 1'];
const SIGN_BG = ['#2f5d50', '#8c3b2f', '#b2442f', '#36507a', '#9a4f7c', '#2e7d5b', '#c0392b', '#e0a43b', '#2c3e50', '#5d4037', '#6a4c93', '#1f6f8b', '#486b3a', '#3d5a80', '#e76f51', '#7b2d26'];
let signTex = null;
function makeSigns() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640; const g = cv.getContext('2d');
  SIGN_TXT.forEach((t, k) => { const cx = (k % 4) * 256, cy = Math.floor(k / 4) * 64; g.fillStyle = k < 16 ? SIGN_BG[k] : k === 32 ? '#1d2b3a' : '#f6f1e6'; g.fillRect(cx, cy, 256, 64);
    g.fillStyle = k < 16 ? '#fffaf0' : k === 32 ? '#e9c46a' : '#22344a'; g.font = '600 36px Fredoka, "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = 36; while (g.measureText(t).width > 230 && fs > 18) { fs -= 2; g.font = `600 ${fs}px Fredoka, "Trebuchet MS", sans-serif`; } g.fillText(t, cx + 128, cy + 34); });
  signTex = new T3.CanvasTexture(cv); signTex.anisotropy = 4; SIGNMAT.map = signTex; SIGNMAT.needsUpdate = true;
}
const SIGNMAT = new T3.MeshLambertMaterial({ color: 0xffffff });
class SB { constructor() { this.p = []; this.n = []; this.uv = []; }
  sign(k, x, y, z, w, h, ry) { const u0 = (k % 4) / 4, v1 = 1 - Math.floor(k / 4) / 10, u1 = u0 + 0.25, v0 = v1 - 0.1, cs = Math.cos(ry), sn = Math.sin(ry);
    const P = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([a, b]) => [x + a * cs, y + b, z - a * sn]);
    const U = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...P[i]); this.n.push(sn, 0, cs); this.uv.push(...U[i]); } }
  mesh() { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(this.uv, 2)); return new T3.Mesh(g, SIGNMAT); } }
// sign facing: ry=0 shows the sign towards +z

// ---------- buildings ----------
const FACADE = ['#ead8bf', '#dcae93', '#cfdcc6', '#e9cba8', '#bccbd9', '#f2e4cc', '#d9bcb2', '#e3d3a7', '#c7d1d9', '#efd6c4'];
const ROOFC = ['#c4694d', '#5e6b7a', '#8a5a44', '#4f7a74', '#b85c48'];
const AWN = ['#d9534f', '#2a9d8f', '#e9c46a', '#457b9d', '#e76f51', '#6a994e'];
const CARC = ['#d64541', '#f4f1ea', '#2b2d42', '#3d7ea6', '#e9c46a', '#8d99ae', '#2a9d8f', '#f28c28', '#6c757d', '#a3c4bc'];
function win(wg, g, x, y, z, w, h, face, lit) { // window with frame on a facade facing +z (face 1) / -z (-1) / +x (2) / -x (-2)
  const fr = '#f4f0e8', gl = lit ? '#ffe7a8' : '#8fb4c9';
  if (Math.abs(face) === 1) { g.box(w + 0.3, h + 0.3, 0.1, x, y - 0.15, z + face * 0.02, fr); wg.box(w, h, 0.12, x, y, z + face * 0.06, gl); }
  else { const s = Math.sign(face); g.box(0.1, h + 0.3, w + 0.3, x + s * 0.02, y - 0.15, z, fr); wg.box(0.12, h, w, x + s * 0.06, y, z, gl); }
}
function scaffold(g, w, h, d, x, z, p, y = 0) {
  const hh = Math.max(1.5, h * p);
  g.box(w + 6, 0.12, d + 6, x, y, z, '#b9a27a');
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(0.22, hh + 1.6, 0.22, x + sx * (w / 2 + 0.7), y, z + sz * (d / 2 + 0.7), '#e8a33d');
  for (let yy = 2; yy < hh + 1; yy += 2.6) { g.box(w + 1.4, 0.15, 0.15, x, y + yy, z - d / 2 - 0.7, '#e8a33d'); g.box(w + 1.4, 0.15, 0.15, x, y + yy, z + d / 2 + 0.7, '#e8a33d'); g.box(0.15, 0.15, d + 1.4, x - w / 2 - 0.7, y + yy, z, '#e8a33d'); g.box(0.15, 0.15, d + 1.4, x + w / 2 + 0.7, y + yy, z, '#e8a33d'); g.box(w + 1.4, 0.08, 1, x, y + yy - 0.1, z + d / 2 + 0.9, '#9c7b52'); }
  if (h > 7) { const cx = x + w / 2 + 3.5, cz = z - d / 2 - 2.5, ch = h + 9; g.box(0.9, ch, 0.9, cx, y, cz, '#f2c230'); g.box(16, 0.8, 0.8, cx - 5.5, y + ch - 0.8, cz, '#f2c230'); g.box(2.2, 1.8, 1.8, cx + 3, y + ch - 1.8, cz, '#4a4a4a'); g.box(0.06, ch * 0.35, 0.06, cx - 10, y + ch * 0.65, cz, '#333'); g.box(1.2, 0.8, 1.2, cx - 10, y + ch * 0.6, cz, '#a0a0a0'); }
  for (const s of [-1, 1]) { g.box(w + 6, 1.4, 0.1, x, y, z + s * (d / 2 + 3), '#eae4d6'); g.box(0.1, 1.4, d + 6, x + s * (w / 2 + 3), y, z, '#eae4d6'); }
  g.box(2.4, 0.6, 1.6, x - w / 2 - 1.5, y, z + d / 2 + 1.5, '#b07b4f'); g.box(1.6, 1, 1.6, x + w / 2 + 1.6, y, z + d / 2 + 1.6, '#9e9e9e');
}
function parked(g, x, z, ry, s) { if (AS && TBC) { TBC.add(AS.kk[['car_sedan', 'car_hatchback', 'car_stationwagon', 'car_taxi'][s % 4]], x, 0, z, ry, KKS); return; } const c = CARC[s % CARC.length]; g.box(1.9, 0.75, 4.1, x, 0.32, z, c, ry); g.box(1.7, 0.62, 2.2, x, 1.07, z, '#cfe2ea', ry); g.box(1.75, 0.12, 2.3, x, 1.67, z, c, ry);
  for (const [a, b] of [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]]) { const cs = Math.cos(ry), sn = Math.sin(ry); g.box(0.3, 0.64, 0.64, x + a * cs + b * sn, 0, z - a * sn + b * cs, '#222', ry); } }
// Miniakent-style detached houses: pastel walls, gable roofs, white framed windows, coloured doors, chimneys
const HWALL = ['#efb3a3', '#9dbcd6', '#acd5bf', '#f1cd78', '#efe3cc', '#f4b98f', '#c9b6dd', '#e8d2b0'], HROOF = ['#c9562f', '#4b5260', '#7b4a33', '#b8452d', '#5b6470'], HDOOR = ['#2f6db3', '#8f2f2a', '#2f6b4a', '#3b3f4a', '#c0392b'];
function hWin(wg, g, x, y, z, w, h, f, lit, side) { // white frame, sill, glass; f = +-1 front/back, side = +-1 for side walls
  if (side) { g.box(0.16, h + 0.36, w + 0.36, x + side * 0.02, y - 0.18, z, '#fbfaf6'); g.box(0.3, 0.12, w + 0.5, x + side * 0.1, y - 0.24, z, '#fbfaf6'); wg.box(0.18, h, w, x + side * 0.06, y, z, lit ? '#ffd890' : '#2d3a48'); }
  else { g.box(w + 0.36, h + 0.36, 0.16, x, y - 0.18, z + f * 0.02, '#fbfaf6'); g.box(w + 0.5, 0.12, 0.3, x, y - 0.24, z + f * 0.1, '#fbfaf6'); wg.box(w, h, 0.18, x, y, z + f * 0.06, lit ? '#ffd890' : '#2d3a48'); }
}
function buildHouse(g, wg, H, p, s) {
  const x = H.x, z = H.z, f = H.face, wc = HWALL[s % HWALL.length], rf = HROOF[(s >>> 3) % HROOF.length], dc = HDOOR[(s >>> 6) % HDOOR.length], v = (s >>> 9) % 4;
  g.box(8.6, 0.08, 13.4, x, 0.02, H.b.z + f * 6.7, '#94bd72');
  if (p < 1) { scaffold(g, 6.5, 5, 7, x, z, p); g.box(6.5, Math.max(0.3, 5 * p), 7, x, 0, z, '#d8d0c2'); return; }
  const two = v === 1 || v === 3, W = v === 2 ? 7.4 : 6.4, D = 6.6, Hh = two ? 5.4 : 3.2, fz = z + f * D / 2, lit = i => ((s >>> (i + 2)) & 3) === 0;
  g.box(W + 0.3, 0.35, D + 0.3, x, 0, z, '#d9d3c6'); // plinth
  g.box(W, Hh, D, x, 0.35, z, wc);
  g.add(PRISMG, x, Hh + 0.35, z, rf, 0, W + 1.0, two ? 2.8 : 2.4, D + 0.9); // roof with overhang
  g.add(PRISMG, x, Hh + 0.3, z, '#f6f2ea', 0, W + 1.1, 0.12, D + 1.0); // white fascia line
  g.box(0.8, 2.2, 0.8, x + W * 0.28, Hh + 0.9, z - 1.2, '#a1553c'); g.box(1.0, 0.2, 1.0, x + W * 0.28, Hh + 3.1, z - 1.2, '#6b3a2a');
  // front: door with frame, number plate and lamp, steps; windows
  const dx = v === 2 ? -2.2 : -1.5;
  g.box(1.5, 2.5, 0.14, dx + x, 0.35, fz + f * 0.03, '#fbfaf6'); g.box(1.12, 2.2, 0.16, dx + x, 0.35, fz + f * 0.06, dc);
  g.box(0.5, 0.36, 0.08, dx + x, 2.95, fz + f * 0.1, '#244f86'); g.box(0.16, 0.2, 0.1, dx + x, 3.03, fz + f * 0.12, '#ffffff');
  g.box(0.22, 0.3, 0.22, dx + x + 1.0, 2.2, fz + f * 0.14, '#2f3a48'); g.box(1.8, 0.18, 0.9, dx + x, 0.05, fz + f * 0.5, '#d9d3c6'); g.box(1.6, 0.18, 0.6, dx + x, 0.2, fz + f * 0.35, '#e6e0d4');
  hWin(wg, g, x + (v === 2 ? 1.4 : 1.5), 1.35, fz, 1.5, 1.3, f, lit(0));
  if (v === 2) hWin(wg, g, x + 3.3 - 0.2, 1.35, fz, 0.9, 1.3, f, false);
  if (two) { hWin(wg, g, x - 1.5, 3.65, fz, 1.3, 1.2, f, lit(2)); hWin(wg, g, x + 1.5, 3.65, fz, 1.3, 1.2, f, lit(4)); }
  hWin(wg, g, x - W / 2, 1.45, z, 1.3, 1.2, 0, lit(6), -1); hWin(wg, g, x + W / 2, 1.45, z, 1.3, 1.2, 0, false, 1);
  if (v === 3) { g.box(2.6, 0.2, 1.6, dx + x, 2.6, fz + f * 0.9, rf); g.box(0.18, 2.3, 0.18, dx + x - 1.1, 0.35, fz + f * 1.55, '#fbfaf6'); g.box(0.18, 2.3, 0.18, dx + x + 1.1, 0.35, fz + f * 1.55, '#fbfaf6'); }
  if (v === 0) g.box(2.2, 1.0, 0.5, x + 1.6, 0.35, fz + f * 0.4, '#7fae5e'); // window box hedge
  // garden: picket fence with gate gap, path, mailbox, flowers, tree or parked car
  const gz = H.b.z + f * 12.6; for (let k = -4; k <= 4; k++) if (k !== -1 && k !== -2) g.box(0.14, 1.0, 0.14, x + k * 1.05, 0, gz, '#fbfaf6');
  g.box(3.3, 0.12, 0.08, x - 2.6 - 0.5 + 3.6, 0.65, gz, '#fbfaf6'); g.box(3.3, 0.12, 0.08, x + 2.6, 0.65, gz, '#fbfaf6'); g.box(1.2, 0.12, 0.08, x - 3.9, 0.65, gz, '#fbfaf6');
  g.box(1.3, 0.05, Math.abs(gz - fz) - 0.8, dx + x, 0.06, (gz + fz) / 2, '#e2d8c6');
  g.box(0.12, 1.0, 0.12, dx + x - 1.2, 0, gz - f * 0.5, '#5b4636'); g.box(0.42, 0.32, 0.58, dx + x - 1.2, 1.0, gz - f * 0.5, '#c0392b');
  for (let k = 0; k < 3; k++) g.add(SPH, x + 1 + k * 0.9, 0.25, fz + f * 0.9, ['#e76f51', '#f4d35e', '#ef476f'][(s + k) % 3], 0, 0.55, 0.45, 0.55);
  if (s % 3) g.add(SPH, x + 3.1, 2.4, z + f * 5.6, '#6aa257', 0, 2.8, 2.6, 2.8), g.box(0.35, 2.4, 0.35, x + 3.1, 0, z + f * 5.6, '#7a5536');
  else parked(g, x + 2.7, z + f * 6.4, 0, s);
  g.box(8.4, 0.9, 0.9, x, 0, H.b.z + f * 0.6, '#5f8f4c');
}
function buildBlockBldg(g, wg, sb, H, p, s) { // apartments / downtown mixed-use
  const x = H.x, z = H.z, f = H.face, w = 30, d = 11, fl = H.floors, fh = 3.1, h = fl * fh + 0.6, fc = FACADE[(s + H.b.i) % FACADE.length];
  if (p < 1) { scaffold(g, w - 2, h, d, x, z, p); g.box(w - 2, Math.max(0.3, h * p), d, x, 0, z, '#d2cabd'); return; }
  const down = H.kind === 'down';
  if (AS && TBC) { const ry = f > 0 ? 0 : Math.PI, tall = fl >= 5 ? ['building_C', 'building_D', 'building_G', 'building_H'] : fl >= 4 ? ['building_E', 'building_F', 'building_G'] : ['building_A', 'building_B', 'building_E'];
    for (let c = 0; c < 3; c++) { const nm = down && c === 0 ? (fl >= 4 ? 'building_E' : 'building_A') : tall[(s * 3 + c * 5 + (H.b.i || 0)) % tall.length]; TBC.add(AS.kk[nm], x - 10 + c * 10, 0, z, ry, KKS); }
    g.box(w + 1, 0.12, d + 2, x, 0, z + f * 0.5, '#cfc8ba');
    if (down) { const shop = H.shop; sb.sign(shop, x - 10, 4.6, z + f * 5.35, 7, 1.6, f > 0 ? 0 : Math.PI);
      if (S.shopsList.find(q => q.h === H)?.cafe) for (let k = 0; k < 3; k++) { const tx = x - 13 + k * 3, tz = z + f * 7.6; g.add(CYL, tx, 0, tz, '#ffffff', 0, 1.1, 0.75, 1.1); g.add(CYL, tx, 0, tz, '#555', 0, 0.08, 2.4, 0.08); g.add(CONE, tx, 2.2, tz, AWN[(shop + k) % AWN.length], 0, 2.4, 0.7, 2.4); } }
    if (H.l === 0) { g.box(30, 0.06, 4, H.b.x, 0.02, H.b.z, '#b6d09a'); for (let k = 0; k < 3; k++) g.add(SPH, H.b.x - 10 + k * 10, 1.8, H.b.z, '#6fa35a', 0, 3, 2.8, 3); }
    return; }
  g.box(w, h, d, x, 0, z, fc); g.box(w + 0.4, 0.5, d + 0.4, x, h, z, '#e8e2d6'); g.box(w + 0.8, 0.35, d + 0.8, x, 0, z, '#bdb3a3');
  // roof stuff
  g.box(3, 1.8, 3, x - 8, h + 0.5, z, '#9aa3ad'); g.box(1.6, 1, 1.6, x + 6, h + 0.5, z - 2, '#c7cdd2'); g.box(1.6, 1, 1.6, x + 9, h + 0.5, z + 2, '#c7cdd2'); if (s % 2) g.box(0.1, 3, 0.1, x + 10, h + 0.5, z, '#666');
  const sf = down ? 1 : 0, shopOnly = H.cap === 0;
  for (let k = sf; k < fl; k++) {
    const yy = 1.3 + k * fh;
    for (let c = 0; c < 6; c++) { const xx = x - w / 2 + 2.6 + c * 4.95; const lit = ((s * 7 + k * 3 + c) % 5) < 2;
      win(wg, g, xx, yy, z + f * d / 2, 1.6, 1.5, f, lit); win(wg, g, xx, yy, z - f * d / 2, 1.6, 1.5, -f, ((s + k + c) % 4) === 0);
      if (k > 0 && c % 2 === 0) { g.box(3.4, 0.2, 1.4, xx + 0.9, yy - 1.25, z + f * (d / 2 + 0.7), '#efe9de'); g.box(3.4, 0.9, 0.08, xx + 0.9, yy - 1.05, z + f * (d / 2 + 1.38), '#d6cfc2'); if ((s + k + c) % 5 === 0) g.add(SPH, xx + 2, yy - 0.7, z + f * (d / 2 + 0.9), '#5fa25a', 0, 0.8, 0.8, 0.8); } }
    win(wg, g, x - w / 2, yy, z, 1.4, 1.4, -2, (k + s) % 3 === 0); win(wg, g, x + w / 2, yy, z, 1.4, 1.4, 2, (k + s) % 4 === 0);
  }
  // entrance
  g.box(3, 2.8, 0.2, x + 7, 0, z + f * (d / 2 + 0.05), '#6b4f3a'); g.box(4.2, 0.2, 2, x + 7, 3, z + f * (d / 2 + 1), '#efe9de');
  if (down) { // ground floor shop: glass front, awning, sign, tables
    const sx = x - 5, shop = H.shop;
    g.box(14, 2.9, 0.15, sx, 0.2, z + f * (d / 2 + 0.06), '#3b4a52'); wg.box(13, 2.5, 0.18, sx, 0.35, z + f * (d / 2 + 0.1), '#cfe6ef');
    for (let a = 0; a < 7; a++) g.box(2, 0.18, 2.4, sx - 6 + a * 2, 3.3, z + f * (d / 2 + 1.2), a % 2 ? '#fbf6ec' : AWN[shop % AWN.length]);
    sb.sign(shop, sx, 4.3, z + f * (d / 2 + 0.2), 7, 1.75, f > 0 ? 0 : Math.PI);
    if (S.shopsList.find(q => q.h === H)?.cafe) for (let k = 0; k < 4; k++) { const tx = sx - 4.5 + k * 3, tz = z + f * (d / 2 + 3.2);
      g.add(CYL, tx, 0, tz, '#ffffff', 0, 1.1, 0.75, 1.1); g.add(CYL, tx, 0, tz, '#555', 0, 0.08, 2.4, 0.08); g.add(CONE, tx, 2.2, tz, AWN[(shop + k) % AWN.length], 0, 2.4, 0.7, 2.4);
      g.box(0.5, 0.45, 0.5, tx - 0.85, 0, tz, '#7a5a3e'); g.box(0.5, 0.45, 0.5, tx + 0.85, 0, tz, '#7a5a3e'); }
  }
  // courtyard between the two buildings
  if (H.l === 0) { g.box(30, 0.06, 4, H.b.x, 0.02, H.b.z, '#b6d09a'); for (let k = 0; k < 3; k++) g.add(SPH, H.b.x - 10 + k * 10, 1.8, H.b.z, '#6fa35a', 0, 3, 2.8, 3); }
}
function buildTower(g, wg, H, p, s) {
  const x = H.x, z = H.z, w = 18, d = 18, fl = H.floors, fh = 3.1, h = fl * fh + 1, fc = ['#cfd6dc', '#d9cbbd', '#c5d2c9', '#e0d6c8'][s % 4], acc = ['#d9a441', '#c4694d', '#4f7a74', '#3d5a80'][s % 4];
  if (p < 1) { scaffold(g, w, h, d, x, z, p); g.box(w, Math.max(0.3, h * p), d, x, 0, z, '#d2cabd'); return; }
  if (AS && TBC) { const nm = fl >= 16 ? 'skyscraper_b' : fl >= 12 ? 'skyscraper_c' : 'skyscraper_a', mdl = AS.kn[nm], bb = mdl.geo.boundingBox, sc = 18 / Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
    TBC.add(mdl, x, 0, z, (s % 4) * Math.PI / 2, sc); g.box(w + 4, 0.12, d + 4, x, 0, z, '#cfc8ba'); for (let k = 0; k < 4; k++) parked(g, H.b.x - 13 + k * 3.2, H.b.z - 13.5, Math.PI / 2, s + k); return; }
  g.box(w, h, d, x, 0, z, fc); g.box(w + 0.6, 0.6, d + 0.6, x, h, z, acc);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(0.7, h, 0.7, x + a * w / 2, 0, z + b * d / 2, acc);
  for (let k = 0; k < fl; k++) { const yy = 1.5 + k * fh; for (let c = 0; c < 4; c++) { const o = -w / 2 + 2.6 + c * 4.3, lit = ((s * 5 + k * 7 + c) % 6) < 2;
    win(wg, g, x + o, yy, z + d / 2, 2.2, 1.6, 1, lit); win(wg, g, x + o, yy, z - d / 2, 2.2, 1.6, -1, ((s + k * 3 + c) % 5) === 0); win(wg, g, x + d / 2, yy, z + o, 2.2, 1.6, 2, ((s + k + c) % 4) === 0); win(wg, g, x - d / 2, yy, z + o, 2.2, 1.6, -2, ((s + k + c * 3) % 5) === 1); } }
  g.box(4, 3, 4, x - 3, h + 0.6, z - 3, '#9aa3ad'); g.box(8, 0.2, 8, x + 3, h + 0.7, z + 3, '#7fae6a');
  g.box(4, 3, 0.3, x, 0, z + d / 2 + 0.1, '#53463a'); g.box(6, 0.3, 3, x, 3.2, z + d / 2 + 1.5, acc);
  for (let k = 0; k < 4; k++) parked(g, H.b.x - 13 + k * 3.2, H.b.z - 13.5, Math.PI / 2, s + k);
}
function sign(sb, k, x, y, z, w, h, ry) { sb.sign(16 + k, x, y, z, w, h, ry); }
function buildCivic(g, wg, sb, k, p, t) {
  const c = S.spot(k), x = c.x, z = c.z, stage = S.civDone('stage', t);
  const site = (w, h, d) => { scaffold(g, w, h, d, x, z, p); g.box(w, Math.max(0.3, h * p), d, x, 0, z, '#d2cabd'); };
  switch (k) {
    case 'plaza': {
      g.box(30, 0.12, 30, x, 0, z, '#e6dccb'); for (let a = 0; a < 6; a++) g.box(30, 0.13, 0.25, x, 0, z - 12.5 + a * 5, '#d8ccb8');
      if (!stage) { g.add(CYL, x, 0, z, '#cbbfa8', 0, 8, 0.9, 8); g.add(CYL, x, 0.7, z, '#6fcbe0', 0, 7, 0.25, 7); g.add(CYL, x, 0, z, '#d9cfbb', 0, 1.2, 3.6, 1.2); g.add(SPH, x, 3.8, z, '#9ee3ef', 0, 2, 1.4, 2); }
      for (let a = 0; a < 8; a++) { const ang = a * Math.PI / 4, xx = x + Math.cos(ang) * 12.5, zz = z + Math.sin(ang) * 12.5; g.box(2.6, 0.5, 0.8, xx, 0.3, zz, '#8d6e63', -ang + Math.PI / 2); g.box(2.6, 0.3, 0.8, xx, 0, zz, '#555', -ang + Math.PI / 2); }
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.add(CYL, x + a * 13, 0, z + b * 13, '#8a6646', 0, 0.5, 3, 0.5); g.add(SPH, x + a * 13, 4.2, z + b * 13, '#5f9c50', 0, 4.4, 3.6, 4.4); }
      break; }
    case 'camp': {
      g.box(30, 0.1, 30, x, 0, z, '#d6c899');
      for (let a = 0; a < 36; a++) { const xx = x + ((a % 6) - 2.5) * 4.6, zz = z + (Math.floor(a / 6) - 2.5) * 4.6; g.add(PRISMG, xx, 0, zz, ['#ff8a5b', '#ffd166', '#06d6a0', '#4cc9f0', '#f72585', '#ffffff'][a % 6], 0.2, 2.8, 2.2, 3.4); }
      g.add(CYL, x, 0, z + 16, '#6d4c41', 0, 0.2, 4, 0.2); g.box(5, 1.4, 0.2, x, 3.2, z + 16, '#2c5d8f');
      break; }
    case 'park': {
      if (p < 1) { g.box(30, 0.1, 30, x, 0, z, '#c2a77a'); return; }
      g.box(31, 0.08, 31, x, 0.02, z, '#94c27a'); g.box(31, 0.1, 2.6, x, 0.03, z, '#e6d6b2'); g.box(2.6, 0.1, 31, x, 0.03, z, '#e6d6b2');
      if (!stage) { g.add(CYL, x, 0, z, '#cdbfa6', 0, 6, 0.8, 6); g.add(CYL, x, 0.6, z, '#6fcbe0', 0, 5.2, 0.25, 5.2); }
      for (let a = 0; a < 10; a++) { const xx = x + (a % 2 ? 9 : -9) + ((a >> 1) % 2) * 3, zz = z + ((a >> 1) - 2) * 5.6; g.add(CYL, xx, 0, zz, '#8a6646', 0, 0.5, 2.2, 0.5); g.add(SPH, xx, 3.4, zz, ['#5f9c50', '#76ac5c', '#4f8f48'][a % 3], 0, 4, 3.4, 4); }
      for (const [a, b] of [[5, 3], [-5, -3], [5, -8], [-5, 8]]) { g.box(2.4, 0.5, 0.8, x + a, 0.3, z + b, '#8d6e63'); g.box(2.4, 0.3, 0.8, x + a, 0, z + b, '#555'); }
      g.box(5, 2.4, 0.2, x + 9, 0, z + 11, '#e76f51'); g.box(0.2, 2.4, 3, x + 11.4, 0, z + 9.6, '#457b9d'); g.add(SPH, x - 10, 0.6, z + 11, '#f4a261', 0, 2, 1, 2);
      break; }
    case 'cafe': case 'market': case 'restaurant': {
      const w = 8, h = 5, d = 9, cc = { cafe: '#f7d9c4', market: '#d4ecdd', restaurant: '#f2cc8f' }[k], aw = { cafe: '#e76f51', market: '#2a9d8f', restaurant: '#264653' }[k];
      if (p < 1) { site(w, h, d); return; }
      g.box(w, h, d, x, 0, z - 2, cc); g.box(w + 0.4, 0.5, d + 0.4, x, h, z - 2, '#6d4c41'); g.add(PRISMG, x, h + 0.5, z - 2, '#b5553f', Math.PI / 2, d + 0.4, 2, w + 0.4);
      wg.box(6, 2.6, 0.15, x, 0.4, z + 2.55, '#ffe8b0');
      for (let a = 0; a < 5; a++) g.box(1.7, 0.2, 2.4, x - 3.4 + a * 1.7, 3.1, z + 3.6, a % 2 ? '#fff' : aw);
      sign(sb, { cafe: 11, market: 12, restaurant: 10 }[k], x, 4.2, z + 2.62, 6.4, 1.6, 0);
      for (let a = 0; a < 2; a++) { const tx = x - 2 + a * 4, tz = z + 6.2; g.add(CYL, tx, 0, tz, '#fff', 0, 1.1, 0.75, 1.1); g.add(CONE, tx, 2.2, tz, aw, 0, 2.6, 0.7, 2.6); g.add(CYL, tx, 0, tz, '#555', 0, 0.08, 2.4, 0.08); }
      break; }
    case 'school': {
      if (p < 1) { site(22, 10, 12); return; }
      g.box(22, 9, 12, x - 3, 0, z - 6, '#c2593f'); g.add(PRISMG, x - 3, 9, z - 6, '#3b4252', Math.PI / 2, 12.6, 3.2, 22.6); g.box(5, 17, 5, x - 3, 0, z - 6, '#c2593f'); g.add(PYR, x - 3, 17, z - 6, '#3b4252', 0, 5.6, 3.6, 5.6);
      g.add(CYL, x - 3, 13, z - 3.45, '#fff', 0, 2, 0.12, 2, Math.PI / 2);
      for (let k2 = 0; k2 < 2; k2++) for (let c = 0; c < 5; c++) win(wg, g, x - 12 + c * 4.4, 2 + k2 * 3.6, z, 1.8, 1.8, 1, false);
      g.box(16, 0.1, 10, x + 4, 0.03, z + 8, '#4caf50'); g.box(0.2, 0.12, 10, x + 4, 0.04, z + 8, '#fff'); g.box(1.2, 2.4, 0.1, x - 4, 0, z + 8, '#fff'); g.box(1.2, 2.4, 0.1, x + 12, 0, z + 8, '#fff');
      sign(sb, 1, x - 3, 7.2, z + 0.1, 6, 1.5, 0); break; }
    case 'hospital': {
      if (p < 1) { site(24, 16, 16); return; }
      g.box(24, 16, 16, x, 0, z, '#f4f6f8'); g.box(24.6, 0.7, 16.6, x, 16, z, '#9fb3c8'); g.box(10, 5, 4, x, 0, z + 9.5, '#e8eef2');
      for (let k2 = 0; k2 < 4; k2++) for (let c = 0; c < 6; c++) win(wg, g, x - 10 + c * 4, 6.6 + k2 * 3, z + 8, 2, 1.6, 1, (c + k2) % 3 === 0);
      g.box(4.6, 1.3, 0.4, x + 8, 13, z + 8.2, '#e63946'); g.box(1.3, 4.6, 0.4, x + 8, 11.3, z + 8.2, '#e63946');
      g.add(CYL, x - 5, 16.7, z - 3, '#2b2d42', 0, 7, 0.1, 7); g.box(0.7, 0.12, 3.4, x - 5, 16.82, z - 3, '#fff');
      sign(sb, 0, x, 6.2, z + 11.6, 7, 1.7, 0); parked(g, x - 9, z + 13, 0, 1); break; }
    case 'police': case 'fire': {
      if (p < 1) { site(18, 8, 13); return; }
      const cc = k === 'police' ? '#3a6ea5' : '#d62828';
      g.box(18, 8, 13, x, 0, z - 2, k === 'police' ? '#e9eef5' : '#f1e3d3'); g.box(18.4, 1.4, 13.4, x, 6.8, z - 2, cc);
      if (k === 'fire') { for (let a = 0; a < 3; a++) g.box(4, 4.6, 0.2, x - 5.5 + a * 5.5, 0, z + 4.55, '#b71c1c'); g.box(2.4, 12, 2.4, x + 7, 0, z - 6, '#d9d2c4'); }
      else { parked(g, x - 4, z + 8, 0, 3); parked(g, x + 4, z + 8, 0, 3); }
      for (let c = 0; c < 4; c++) win(wg, g, x - 6 + c * 4, 5.2, z + 4.5, 1.6, 1.2, 1, c % 2 === 0);
      sign(sb, k === 'police' ? 2 : 3, x, 7.5, z + 4.75, 7, 1.4, 0); break; }
    case 'townhall': {
      if (p < 1) { site(26, 12, 16); return; }
      g.box(30, 1.2, 20, x, 0, z, '#e8e2d4'); g.box(26, 10, 15, x, 1.2, z, '#f6efe1'); g.box(27, 1.2, 16, x, 11.2, z, '#d9cdb5');
      for (let a = 0; a < 8; a++) g.add(CYL, x - 10.5 + a * 3, 1.2, z + 8.8, '#fffaf0', 0, 1.1, 10, 1.1);
      g.add(PRISMG, x, 12.4, z + 8.3, '#e8dfcc', 0, 24, 3.6, 2.4);
      g.add(CYL, x, 12.4, z, '#e8dfcc', 0, 10, 3.6, 10); g.add(HALF, x, 16, z, '#6aa9a1', 0, 10, 9, 10); g.add(CYL, x, 20.4, z, '#e8dfcc', 0, 1.2, 2.4, 1.2);
      for (let a = 0; a < 2; a++) for (let c = 0; c < 6; c++) win(wg, g, x - 10 + c * 4, 3.4 + a * 4, z + 7.5, 1.6, 2.2, 1, (a + c) % 3 === 0);
      sign(sb, 4, x, 11.9, z + 10.1, 8, 1.6, 0);
      for (const s of [-1, 1]) { g.add(CYL, x + s * 14, 0, z + 13, '#999', 0, 0.2, 12, 0.2); g.box(3, 1.9, 0.08, x + s * 14 + 1.5, 10, z + 13, s < 0 ? '#e63946' : '#4fb8c8'); }
      break; }
    case 'office1': case 'office2': case 'office3': case 'mall': case 'museum': {
      const spec = { office1: [24, 17, 18, '#7d9dbd', 5, 13], office2: [26, 20, 18, '#6b8aa3', 6, 14], office3: [22, 26, 18, '#4b6a8d', 8, 15], mall: [30, 12, 24, '#f1c9bf', 2, 7], museum: [26, 12, 18, '#ece5d8', 2, 19] }[k];
      const [w, h, d, cc, fl, sg] = spec; if (p < 1) { site(w, h, d); return; }
      g.box(w, h, d, x, 0, z, cc); g.box(w * 0.6, 3, d * 0.6, x, h, z, '#2f3e46');
      if (k === 'museum') { for (let a = 0; a < 8; a++) g.add(CYL, x - 10.5 + a * 3, 0, z + d / 2 + 1.2, '#fff', 0, 1.1, 10, 1.1); g.add(PRISMG, x, h, z + 1, '#cfc3ad', 0, w + 1, 4, d + 3); }
      if (k === 'mall') { g.box(w, 1.6, 0.3, x, h - 3, z + d / 2 + 0.2, '#e76f51'); for (let a = 0; a < 6; a++) parked(g, x - 12 + a * 4.6, z + d / 2 + 5, 0, a); }
      for (let a = 0; a < fl; a++) for (let c = 0; c < Math.floor(w / 3.4); c++) { const xx = x - w / 2 + 1.9 + c * 3.4, yy = 1.8 + a * (h - 2) / fl;
        win(wg, g, xx, yy, z + d / 2, 2.6, 2, 1, (a * 7 + c) % 6 === 0); win(wg, g, xx, yy, z - d / 2, 2.6, 2, -1, (a + c) % 5 === 0); }
      sign(sb, sg, x, k === 'mall' || k === 'museum' ? h - 1.6 : 3.6, z + d / 2 + 0.25, 8, 1.8, 0); break; }
    case 'stadium': {
      if (p < 1) { site(64, 16, 30); return; }
      g.add(CYL, x, 0, z, '#e9e6df', 0, 72, 14, 44); g.add(CYL, x, 0.2, z, '#d64541', 0, 64, 14.1, 37);
      for (let r = 0; r < 6; r++) g.add(TORUS, x, 3 + r * 1.9, z, ['#f4f1ea', '#3d7ea6'][r % 2], 0, 56 - r * 1.2 + 8, 1, 32 - r * 0.7 + 4, Math.PI / 2);
      g.add(CYL, x, 0.05, z, '#4e9a46', 0, 50, 0.4, 26); g.box(40, 0.12, 20, x, 0.45, z, '#5aa64f'); g.box(0.3, 0.14, 20, x, 0.5, z, '#fff');
      for (const s of [-1, 1]) for (const q of [-1, 1]) { g.box(0.7, 26, 0.7, x + s * 34, 0, z + q * 20, '#9e9e9e'); g.box(5, 2.4, 0.7, x + s * 34, 26, z + q * 20, '#fffde7'); }
      sign(sb, 8, x, 15.5, z + 22.3, 10, 2.2, 0); break; }
    case 'hotel': {
      if (p < 1) { scaffold(g, 60, 58, 22, x, z, p); g.box(60, Math.max(0.3, 58 * p), 22, x, 0, z, '#d2cabd'); return; }
      const cream = '#f4e8d4', gold = '#d4a72c', fz = z + 11;
      g.box(74, 6, 26, x, 0, z, cream); g.box(75, 0.7, 27, x, 6, z, gold);
      for (const sx of [-1, 1]) { const wx = x + sx * 24; g.box(22, 34, 18, wx, 6, z - 1, cream); g.box(22.6, 1, 18.6, wx, 40, z - 1, gold);
        for (let f = 0; f < 10; f++) for (let c2 = 0; c2 < 5; c2++) { const xx = wx - 8.8 + c2 * 4.4, yy = 8.4 + f * 3.2; win(wg, g, xx, yy, z + 8, 2.2, 1.8, 1, (f * 5 + c2 + (sx > 0 ? 1 : 0)) % 4 === 0); g.box(3.4, 0.18, 1.2, xx, yy - 1.25, z + 8.6, '#fffaf0'); g.box(3.4, 0.8, 0.08, xx, yy - 1.1, z + 9.2, gold); } }
      g.box(20, 52, 18, x, 6, z - 1, '#f7eddc'); g.box(21, 1, 19, x, 58, z - 1, gold); g.box(14, 5, 12, x, 59, z - 1, cream); g.add(HALF, x, 64, z - 1, gold, 0, 11, 7, 11); g.add(CYL, x, 70, z - 1, gold, 0, 0.5, 6, 0.5);
      for (let f = 0; f < 16; f++) for (let c2 = 0; c2 < 4; c2++) win(wg, g, x - 6.6 + c2 * 4.4, 8.6 + f * 3.1, z + 8, 2.4, 2, 1, (f + c2 * 3) % 5 < 2);
      sign(sb, 16, x, 54, z + 8.1, 16, 4, 0); sign(sb, 16, x, 4.6, z + 13.2, 12, 2.4, 0);
      g.box(16, 0.5, 8, x, 4, z + 17, gold); for (const sx of [-7.5, 7.5]) g.add(CYL, x + sx, 0, z + 20.5, '#fffaf0', 0, 0.6, 4, 0.6); g.box(12, 3.6, 0.3, x, 0, z + 13.1, '#3b2f2a');
      for (let a = 0; a < 6; a++) { const px = x - 30 + a * 12; g.add(CYL, px, 0, fz + 13.5, '#cfcfcf', 0, 0.18, 11, 0.18); g.box(2.6, 1.6, 0.06, px + 1.3, 9.2, fz + 13.5, ['#e63946', '#2f80d8', '#f4f1ea', '#3da35d', '#f39a2b', '#e9c46a'][a]); }
      g.box(26, 0.3, 9, x + 22, 0, fz + 5.5, '#e9dfcc'); g.box(22, 0.35, 6, x + 22, 0.05, fz + 5.5, '#5fc9de');
      for (let a = 0; a < 5; a++) { g.box(1, 0.4, 2.2, x + 13 + a * 4.4, 0.2, fz + 1.4, '#fffaf0'); g.add(CONE, x + 13 + a * 4.4, 2, fz + 1.2, '#f4f1ea', 0, 2.6, 0.7, 2.6); g.add(CYL, x + 13 + a * 4.4, 0, fz + 1.2, '#777', 0, 0.08, 2.1, 0.08); }
      for (let a = 0; a < 8; a++) { const px = x - 34 + a * 9.6; if (Math.abs(px - x) < 9) continue; g.add(CYL6, px, 0, fz + 8, '#8a6646', 0.1, 0.45, 8, 0.45, 0.05); for (let f = 0; f < 6; f++) g.box(4.4, 0.12, 0.9, px + Math.cos(f) * 1.6, 8, fz + 8 + Math.sin(f) * 1.6, '#5f9c50', -f); }
      g.box(9, 0.06, 6, x, 0.03, fz + 7, '#c9a24f');
      break; }
    case 'zoo': {
      if (p < 1) { site(60, 8, 24); return; }
      g.box(74, 0.08, 30, x, 0.02, z, '#a9cd88'); g.box(74, 0.1, 3, x, 0.03, z + 1, '#e6d6b2'); g.box(3, 0.1, 30, x, 0.03, z, '#e6d6b2');
      for (const s2 of [-1, 1]) { g.box(74, 1.6, 0.25, x, 0, z + s2 * 15, '#4f6f4a'); g.box(0.25, 1.6, 30, x + s2 * 37, 0, z, '#4f6f4a'); }
      g.box(8, 5, 1, x, 0, z + 15, '#7a5a3e'); g.box(9, 1, 1.4, x, 5, z + 15, '#3d5a40'); sign(sb, 17, x, 4.2, z + 15.6, 7, 1.6, 0);
      const pens = [[-19, -7, '#e7cf94'], [19, -7, '#b9c98a'], [-19, 8, '#cdb48a'], [19, 8, '#cfe7ee']];
      for (const [ox, oz, gc] of pens) { g.box(30, 0.12, 11, x + ox, 0.04, z + oz, gc); g.box(30, 1.2, 0.15, x + ox, 0, z + oz + (oz < 0 ? 5.5 : -5.5), '#8a6f4e'); }
      const gx = x - 22, gz = z - 7; for (const [dx2, dz2, rot] of [[0, 0, 0.3], [6, 2, -0.5]]) { const X = gx + dx2, Z = gz + dz2; for (const [lx, lz] of [[-0.4, -0.8], [0.4, -0.8], [-0.4, 0.8], [0.4, 0.8]]) g.box(0.25, 2.4, 0.25, X + lx, 0, Z + lz, '#e2b34a', rot); g.box(1.3, 1, 2.3, X, 2.4, Z, '#e8b74a', rot); g.box(0.5, 3, 0.5, X + Math.sin(rot) * 0.9, 3.2, Z + Math.cos(rot) * 0.9, '#e8b74a', rot); g.box(0.6, 0.6, 1, X + Math.sin(rot) * 1.1, 6.2, Z + Math.cos(rot) * 1.3, '#d9a43c', rot); g.box(0.9, 0.3, 0.9, X + 0.2, 3.4, Z, '#a0662e', rot); }
      g.add(CYL, gx + 10, 0, gz - 2, '#8a6646', 0, 0.4, 4, 0.4); g.add(SPH, gx + 10, 5, gz - 2, '#76ac5c', 0, 4, 2.2, 4);
      const ex = x + 16, ez = z - 7; for (const [dx2, dz2, sc] of [[0, 0, 1], [6, 1.5, 0.7]]) { const X = ex + dx2, Z = ez + dz2; for (const [lx, lz] of [[-0.6, -1], [0.6, -1], [-0.6, 1], [0.6, 1]]) g.box(0.6 * sc, 1.6 * sc, 0.6 * sc, X + lx * sc, 0, Z + lz * sc, '#8d9297'); g.box(2.1 * sc, 1.9 * sc, 3.2 * sc, X, 1.5 * sc, Z, '#9aa0a6'); g.box(1.3 * sc, 1.3 * sc, 1 * sc, X, 2.4 * sc, Z + 2 * sc, '#9aa0a6'); g.box(0.1, 1.3 * sc, 1 * sc, X + 0.75 * sc, 2.3 * sc, Z + 1.8 * sc, '#868c92'); g.box(0.1, 1.3 * sc, 1 * sc, X - 0.75 * sc, 2.3 * sc, Z + 1.8 * sc, '#868c92'); g.box(0.4 * sc, 1.6 * sc, 0.4 * sc, X, 1 * sc, Z + 2.6 * sc, '#8d9297'); }
      g.add(CYL, ex - 6, 0.02, ez + 1, '#6fb6c8', 0, 5, 0.1, 3.5);
      const lx0 = x - 20, lz0 = z + 8; g.add(SPH, lx0 + 5, 0, lz0, '#b5a48a', 0, 6, 3, 4); for (const [dx2, dz2] of [[0, 0], [-4, 2]]) { const X = lx0 + dx2, Z = lz0 + dz2; g.box(0.9, 0.9, 2, X, 0.5, Z, '#d9a24a'); for (const [a2, b2] of [[-0.3, -0.7], [0.3, -0.7], [-0.3, 0.7], [0.3, 0.7]]) g.box(0.22, 0.6, 0.22, X + a2, 0, Z + b2, '#d09a44'); g.box(1.2, 1.2, 0.8, X, 1.1, Z + 1, '#8a4e22'); g.box(0.7, 0.7, 0.5, X, 1.2, Z + 1.45, '#e0ae55'); }
      const px0 = x + 19, pz0 = z + 8; g.add(CYL, px0, 0.03, pz0, '#5fc9de', 0, 14, 0.15, 7); g.box(5, 1, 3, px0 + 9, 0, pz0 - 1, '#f2f4f5');
      for (let a = 0; a < 9; a++) { const X = px0 + 7 + (a % 3) * 1.2, Z = pz0 - 2 + Math.floor(a / 3) * 1.1; g.box(0.45, 0.8, 0.4, X, 1, Z, '#1f2328'); g.box(0.3, 0.55, 0.05, X, 1.1, Z + 0.21, '#fafafa'); g.box(0.18, 0.08, 0.2, X, 1.5, Z + 0.25, '#f2a541'); }
      break; }
    case 'funpark': {
      if (p < 1) { site(28, 22, 20); return; }
      g.box(31, 0.1, 31, x, 0.02, z, '#e9dcc4');
      g.add(CYL, x + 6, 0, z + 6, '#f4f1ea', 0, 10, 0.6, 10); g.add(CONE, x + 6, 4.2, z + 6, '#e63946', 0, 11, 2.4, 11); g.add(CYL, x + 6, 0, z + 6, '#ffd166', 0, 0.6, 4.4, 0.6);
      g.box(1, 22, 1, x - 6, 0, z - 4.5, '#5b6b7d'); g.box(1, 22, 1, x - 6, 0, z - 1.5, '#5b6b7d');
      for (let a = 0; a < 6; a++) g.box(2.6, 2.2, 2.6, x + 9 - a * 3.4, 0, z - 10, AWN[a % AWN.length]);
      g.add(TORUS, x - 6, 13, z - 3, '#e9edf2', 0, 20, 20, 20); g.add(TORUS, x - 6, 13, z - 3, '#d64541', 0, 14, 14, 14); g.box(0.6, 13, 0.6, x - 9, 0, z - 3, '#9aa3ad'); g.box(0.6, 13, 0.6, x - 3, 0, z - 3, '#9aa3ad');
      for (let a = 0; a < 12; a++) { const an = a * Math.PI / 6; g.add(BOX, x - 6 + Math.cos(an) * 5, 13 + Math.sin(an) * 5, z - 3, '#cfd6dc', 0, 0.25, 10, 0.25, 0, an - Math.PI / 2); g.box(1.6, 1.4, 1.4, x - 6 + Math.cos(an) * 10, 12.3 + Math.sin(an) * 10, z - 3, AWN[a % AWN.length]); }
      g.box(8, 4, 1, x, 0, z + 15, '#7a5a3e'); sign(sb, 18, x, 4.6, z + 15.6, 7, 1.6, 0);
      break; }
  }
}
function buildSpecial(g, wg, sb, k, p, t) {
  if (k === 'beach') {
    const promo = new GB();
    if (p < 1) { const tw = S.towerPos(1); scaffold(g, 3.6, 6, 3.6, tw.x, tw.z, p, 0); return; }
    for (let q = 0; q < 3; q++) { const tw = S.towerPos(q), y = 0; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(0.3, 4.4, 0.3, tw.x + sx * 1.4, y, tw.z + sz * 1.4, '#fafafa');
      g.box(4, 2.8, 4, tw.x, y + 4.4, tw.z, '#e63946'); g.add(PYR, tw.x, y + 7.2, tw.z, '#fff', 0, 4.8, 1.6, 4.8); g.box(3.4, 0.7, 0.2, tw.x, y + 5.6, tw.z + 2.1, '#fff'); g.box(0.2, 4.2, 2.6, tw.x + 2.2, 0, tw.z + 1, '#f4a261', 0.5); g.add(CYL, tw.x - 2.4, 0, tw.z + 2, '#888', 0, 0.12, 5, 0.12); g.box(1.4, 0.9, 0.05, tw.x - 1.7, 4.2, tw.z + 2, '#e63946'); }
    for (let a = 0; a < 46; a++) { const bx = -200 + a * 8.8 + (a % 3) * 1.3, bz = S.beachZ(bx) - 14 - (a % 3) * 9; if (S.towerPos(0).x - 5 < bx && bx < S.towerPos(0).x + 5) continue;
      g.add(CYL, bx, -0.2, bz, '#eee', 0, 0.12, 3, 0.12); g.add(CONE, bx, 2.2, bz, ['#ef476f', '#ffd166', '#118ab2', '#06d6a0', '#f78c6b'][a % 5], 0, 3.6, 1, 3.6);
      g.box(1.2, 0.06, 2.6, bx + 1.6, -0.15, bz + 1.2, ['#ffadad', '#caffbf', '#9bf6ff', '#ffc6ff', '#fdffb6'][a % 5]); g.box(1.2, 0.06, 2.6, bx - 1.5, -0.15, bz + 1.4, ['#bde0fe', '#ffd6a5', '#ffadad'][a % 3]); }
    const pz = S.beachZ(110); g.box(5, 0.5, 70, 110, -0.2, pz + 26, '#a1887f'); for (let a = 0; a < 14; a++) g.box(0.6, 4, 0.6, 107.6 + (a % 2) * 4.8, -3.6, pz + 2 + Math.floor(a / 2) * 10, '#795548');
    g.box(0.3, 1.1, 70, 107.4, 0.3, pz + 26, '#d7ccc8'); g.box(0.3, 1.1, 70, 112.6, 0.3, pz + 26, '#d7ccc8');
    // promenade palms
    for (let a = 0; a < 26; a++) { const px = -240 + a * 19, pz2 = 352; g.add(CYL6, px, 0, pz2, '#8a6646', 0.2, 0.5, 7, 0.5, 0.06); for (let f = 0; f < 6; f++) g.box(4.2, 0.12, 0.9, px + Math.cos(f) * 1.6, 7, pz2 + Math.sin(f) * 1.6, '#5f9c50', -f); }
    return;
  }
  if (k === 'harbor') {
    const c = S.spot('harbor'); if (p < 1) { scaffold(g, 14, 6, 9, c.x, c.z, p, S.height(c.x, c.z)); return; }
    g.box(46, 1.2, 10, c.x + 22, -0.4, c.z - 4, '#a3a3a0'); g.box(7, 1, 44, c.x + 40, -0.4, c.z - 28, '#a1887f'); g.box(7, 1, 30, c.x + 14, -0.4, c.z - 24, '#a1887f');
    g.box(14, 7, 10, c.x - 6, 0, c.z + 6, '#90a4ae'); g.add(PRISMG, c.x - 6, 7, c.z + 6, '#37474f', 0, 15, 3, 11); sign(sb, 9, c.x - 6, 5.6, c.z + 11.1, 6, 1.4, 0);
    g.box(0.8, 18, 0.8, c.x + 8, 0, c.z - 2, '#ffb703'); g.box(12, 0.8, 0.8, c.x + 12, 17.2, c.z - 2, '#ffb703');
    for (let a = 0; a < 8; a++) g.box(2.6, 2.6, 6, c.x + 18 + (a % 4) * 3, 0.2 + Math.floor(a / 4) * 2.6, c.z + 2, AWN[a % AWN.length]);
    return;
  }
  if (k === 'farm') {
    const c = S.spot('farm'), y0 = S.height(c.x, c.z); if (p < 1) { scaffold(g, 10, 7, 8, c.x, c.z, p, y0); return; }
    for (let a = 0; a < 14; a++) g.box(48, 0.5, 2.2, c.x, y0 - 0.1, c.z - 18 + a * 3, a % 2 ? '#8c6b3f' : ['#a5c46a', '#e9c46a', '#88b04b'][a % 3]);
    g.box(12, 8, 9, c.x + 30, y0, c.z, '#b23a48'); g.add(PRISMG, c.x + 30, y0 + 8, c.z, '#5b3a29', Math.PI / 2, 9.4, 3.6, 12.4); g.add(CYL, c.x + 30, y0, c.z + 9, '#d9d9d9', 0, 4, 11, 4); g.add(HALF, c.x + 30, y0 + 11, c.z + 9, '#9e9e9e', 0, 4, 2.4, 4);
    return;
  }
  if (k === 'airport') {
    const cx = 240, cz = -548, built = p >= 1, bh = 1.2;
    // bridge from the island to the airport islet
    const z0 = -282, z1 = -482, L = z0 - z1, bp = built ? 1 : clamp(p * 1.6, 0.05, 1);
    g.box(12, 0.8, L * bp, cx, bh - 0.4, z0 - L * bp / 2, '#c9c3b6'); g.box(8, 0.06, L * bp, cx, bh + 0.41, z0 - L * bp / 2, '#686c72');
    for (const sd of [-1, 1]) g.box(0.35, 1.0, L * bp, cx + sd * 5.8, bh + 0.4, z0 - L * bp / 2, '#eeeae0');
    for (let a = 0; a < 12; a++) { const zz = z0 - 8 - a * 17; if (zz < z0 - L * bp) break; g.box(1.6, 6, 1.6, cx - 4, -5, zz, '#a79f90'); g.box(1.6, 6, 1.6, cx + 4, -5, zz, '#a79f90'); if (a % 2 === 0) { g.add(CYL, cx + 5.8, bh + 0.4, zz, '#3d4650', 0, 0.18, 5, 0.18); g.box(1.4, 0.25, 0.4, cx + 5.3, bh + 5.3, zz, '#3d4650'); wg.box(0.9, 0.2, 0.9, cx + 4.8, bh + 5.1, zz, '#ffe7a8'); } }
    // islet
    const W = 330, D = 128;
    g.add(CYL, cx, -3.5, cz, built ? '#e6d4a4' : '#d8c79a', 0, W, 4.1, D); g.add(CYL, cx, 0.6, cz, built ? '#a9c98a' : '#cdbf96', 0, W - 10, 0.05, D - 8);
    if (!built) { scaffold(g, 40, 9, 14, cx, cz + 36, p, 0.6); return; }
    const y = 0.66;
    g.box(290, 0.06, 16, cx, y, cz - 12, '#5f6368'); for (let a = 0; a < 22; a++) g.box(6, 0.07, 0.6, cx - 135 + a * 13, y + 0.01, cz - 12, '#f4f1e6');
    for (const e of [-1, 1]) for (let a = 0; a < 6; a++) g.box(4, 0.07, 1, cx + e * 138, y + 0.01, cz - 18 + a * 2.4, '#f4f1e6');
    g.box(100, 0.05, 22, cx, y, cz + 13, '#8a8d91'); g.box(8, 0.05, 20, cx - 40, y, cz, '#6b6e72'); g.box(8, 0.05, 20, cx + 40, y, cz, '#6b6e72');
    // terminal
    const tz = cz + 36; g.box(52, 9, 14, cx, y, tz, '#eef1f2'); g.box(54, 0.8, 16, cx, y + 9, tz, '#2f80d8'); g.box(30, 2.2, 1.2, cx, y + 9.8, tz + 7, '#ffffff');
    for (let a = 0; a < 10; a++) win(wg, g, cx - 22.5 + a * 5, y + 3.4, tz + 7, 3.8, 4.6, 1, a % 3 === 0);
    for (let a = 0; a < 10; a++) win(wg, g, cx - 22.5 + a * 5, y + 3.4, tz - 7, 3.8, 4.6, -1, false);
    g.box(10, 0.4, 5, cx, y + 4.6, tz + 9.5, '#2f80d8'); g.box(0.3, 4.6, 0.3, cx - 4.6, y, tz + 11.6, '#cfd8dc'); g.box(0.3, 4.6, 0.3, cx + 4.6, y, tz + 11.6, '#cfd8dc');
    sign(sb, 20, cx, y + 9.9, tz + 7.75, 26, 2, 0); sign(sb, 23, cx + 14, y + 5.5, tz - 7.2, 8, 1.4, Math.PI);
    g.box(8, 3.2, 10, cx + 30, y, tz + 2, '#cfd8dc'); g.box(3, 3.2, 12, cx - 30, y, tz - 12, '#90a4ae');
    // control tower + hangar + windsock
    g.add(CYL, cx + 70, y, tz - 2, '#e0e0e0', 0, 3.6, 18, 3.6); g.add(CYL, cx + 70, y + 18, tz - 2, '#37474f', 0, 6.4, 3.2, 6.4); wg.add(CYL, cx + 70, y + 18.4, tz - 2, '#8fd0ff', 0, 6.6, 2.4, 6.6); g.add(CONE, cx + 70, y + 21.2, tz - 2, '#e63946', 0, 7, 1.6, 7);
    g.box(30, 11, 22, cx - 92, y, cz + 18, '#b0bec5'); g.add(HALF, cx - 92, y + 11, cz + 18, '#90a4ae', Math.PI / 2, 22, 7, 30); g.box(18, 9, 0.3, cx - 92, y, cz + 29.2, '#455a64');
    g.add(CYL, cx + 130, y, cz + 24, '#ddd', 0, 0.15, 6, 0.15); g.add(CONE, cx + 131.5, y + 5.4, cz + 24, '#ff7f11', 0, 1, -3, 1, 0, Math.PI / 2);
    for (let a = 0; a < 14; a++) { g.box(0.5, 0.4, 0.5, cx - 140 + a * 21.5, y, cz - 21, '#ffd166'); g.box(0.5, 0.4, 0.5, cx - 140 + a * 21.5, y, cz - 3, '#ffd166'); }
    for (let a = 0; a < 9; a++) parked(g, cx - 18 + a * 4.5, tz + 16, 0, a * 7 + 3);
    return;
  }
  if (k === 'stage') {
    if (p < 1) return;
    for (let pI = 0; pI < 3; pI++) { const sp = S.stageSpot(pI), cc = S.PARTIES[pI].c, dz = sp.hd === 0 ? -1 : 1, y = 0;
      g.box(11, 1.3, 5, sp.x, y, sp.z + dz * 0.8, '#3d3d3d'); g.box(11.6, 6, 0.3, sp.x, y + 1.3, sp.z + dz * 3.2, cc); g.box(0.3, 8, 0.3, sp.x - 5.6, y, sp.z + dz * 3, '#ddd'); g.box(0.3, 8, 0.3, sp.x + 5.6, y, sp.z + dz * 3, '#ddd'); g.box(11.6, 0.6, 0.6, sp.x, y + 8, sp.z + dz * 3, '#ddd');
      for (let a = 0; a < 6; a++) g.box(0.12, 1.8, 1, sp.x - 5 + a * 2, y + 8.4, sp.z + dz * 3, a % 2 ? '#fff' : cc);
      g.box(1.2, 2.6, 1.2, sp.x - 7, y, sp.z + dz * 1, '#222'); g.box(1.2, 2.6, 1.2, sp.x + 7, y, sp.z + dz * 1, '#222'); g.box(0.8, 1.3, 0.8, sp.x, y + 1.3, sp.z - dz * 1.2, '#555'); }
  }
}

// ---------- city meshes (rebuilt per block when its state changes) ----------
const roads = new T3.Group(); scene.add(roads);
const blockItems = new Map();
S.blocks.forEach(b => blockItems.set(b, []));
S.homes.forEach((H, k) => blockItems.get(H.b).push({ kind: 'home', start: () => S.homeStart(k), prog: t => S.homeProg(k, t), build: (g, wg, sb, p) => H.kind === 'house' ? buildHouse(g, wg, H, p, k * 7 + 3) : H.kind === 'tower' ? buildTower(g, wg, H, p, k * 7 + 3) : buildBlockBldg(g, wg, sb, H, p, k * 7 + 3) }));
S.CIVIC.forEach(c => { if (!c.b) return; const b = S.blockAt(c.b[0], c.b[1]); blockItems.get(b).push({ kind: 'civ', k: c.k, start: () => S.civStart(c.k), prog: t => S.civProg(c.k, t), build: (g, wg, sb, p, t) => buildCivic(g, wg, sb, c.k, p, t) }); if (c.b2) blockItems.get(S.blockAt(c.b2[0], c.b2[1])).push({ kind: 'civ2', start: () => S.civStart(c.k), prog: () => 1, build: () => {} }); });
S.commerce.forEach((H, k) => blockItems.get(H.b).push({ kind: 'shop', start: () => H.b.openT ?? Infinity, prog: t => S.blockProg(H.b, t), build: (g, wg, sb, p) => buildBlockBldg(g, wg, sb, H, p, k * 11 + 5) }));
S.blocks.forEach(b => { if (b.use === 'park') { const st = () => b.openT !== undefined ? b.openT : parkStart(b); blockItems.get(b).push({ kind: 'park', start: st, prog: t => st() <= t ? 1 : 0, build: (g) => buildParkBlock(g, b) }); } });
function parkStart(b) { // a small park opens once its neighbours are built
  let best = Infinity; for (const o of S.blocks) if (o !== b && Math.abs(o.i - b.i) + Math.abs(o.j - b.j) === 1) for (const it of blockItems.get(o)) if (it.kind !== 'park') best = Math.min(best, it.start()); return best + 3600e3; }
function buildParkBlock(g, b) { const x = b.x, z = b.z; g.box(30, 0.08, 30, x, 0.02, z, '#9cc77e'); g.box(30, 0.1, 2.2, x, 0.03, z + 3, '#e6d6b2');
  for (let a = 0; a < 7; a++) { const xx = x - 11 + (a * 37 % 23), zz = z - 11 + (a * 53 % 22); g.add(CYL, xx, 0, zz, '#8a6646', 0, 0.45, 2, 0.45); g.add(SPH, xx, 3, zz, ['#5f9c50', '#76ac5c', '#4f8f48'][a % 3], 0, 3.6, 3.2, 3.6); }
  g.box(2.4, 0.5, 0.8, x + 4, 0.3, z + 5, '#8d6e63'); g.box(4, 3, 0.2, x - 6, 0, z - 6, '#f4a261'); g.box(0.2, 3, 3, x - 4, 0, z - 6, '#457b9d'); }
let specialMesh = null, specialWin = null, specialSign = null, specialSig = '', layoutSig = '';
function updateCity(t) {
  const sites = [];
  for (const b of S.blocks) {
    const items = blockItems.get(b); let st = Infinity; for (const it of items) { const s = it.start(); if (s <= t && s < st) st = s; } b.started = st;
    let sig = ''; for (const it of items) { const p = it.prog(t); sig += Math.floor(p * 10) + ','; if (p > 0 && p < 1 && it.kind !== 'civ2') sites.push({ x: b.x, z: b.z, r: 11 }); }
    if (b.civ === 'plaza' || b.civ === 'park') sig += S.civDone('stage', t) ? 'S' : '';
    if (sig === b.sig && !S.dirty) continue; b.sig = sig;
    for (const k of ['mesh', 'win', 'signm']) if (b[k]) { scene.remove(b[k]); b[k].geometry.dispose(); b[k] = null; }
    if (b.tex) { for (const m of b.tex) { scene.remove(m); m.geometry.dispose(); } b.tex = null; }
    if (b.started > t) continue;
    const g = new GB(), wg = new GB(), sb = new SB(); TBC = AS ? new TB() : null;
    for (const it of items) { const p = it.prog(t); if (p <= 0 && it.kind !== 'civ') continue; if (p <= 0) continue; it.build(g, wg, sb, p, t); }
    if (g.p.length) { b.mesh = g.mesh(); b.mesh.userData.block = b; scene.add(b.mesh); }
    if (wg.p.length) { b.win = wg.mesh(WIN, false); scene.add(b.win); }
    if (sb.p.length) { b.signm = sb.mesh(); scene.add(b.signm); }
    if (TBC) { b.tex = TBC.meshes(); for (const m of b.tex) { m.userData.block = b; scene.add(m); } TBC = null; }
  }
  for (const k of ['harbor', 'beach', 'farm', 'airport']) { const p = S.civProg(k, t); if (p > 0 && p < 1) sites.push({ ...S.spot(k), r: 8 }); }
  S.setSites(sites);
  const ssig = ['beach', 'harbor', 'farm', 'stage', 'airport'].map(k => Math.floor(S.civProg(k, t) * 10)).join(',');
  if (ssig !== specialSig || S.dirty) {
    specialSig = ssig; for (const m of [specialMesh, specialWin, specialSign]) if (m) { scene.remove(m); m.geometry.dispose(); }
    specialMesh = specialWin = specialSign = null;
    const g = new GB(), wg = new GB(), sb = new SB(); ['beach', 'harbor', 'farm', 'stage', 'airport'].forEach(k => { const p = S.civProg(k, t); if (p > 0) buildSpecial(g, wg, sb, k, p, t); });
    if (g.p.length) { specialMesh = g.mesh(); scene.add(specialMesh); } if (wg.p.length) { specialWin = wg.mesh(WIN, false); scene.add(specialWin); } if (sb.p.length) { specialSign = sb.mesh(); scene.add(specialSign); }
  }
  updateRoads(t); updateTrees(t); S.dirty = false;
}
// streets: asphalt, kerbs, sidewalks, lane marks, crossings, lamps, street trees
const LAMP_POS = [];
function updateRoads(t) {
  const segs = new Set();
  for (const b of S.blocks) if (b.started <= t) { segs.add(`h${b.j},${b.i}`); segs.add(`h${b.j + 1},${b.i}`); segs.add(`v${b.i},${b.j}`); segs.add(`v${b.i + 1},${b.j}`); }
  for (let i = 0; i < 8; i++) segs.add(`h9,${i}`);                       // the boulevard from the station
  if (S.civProg('beach', t) > 0) for (let i = 3; i < 15; i++) segs.add(`h18,${i}`); // coastal promenade
  for (const b of S.blocks) if (b.use === 'civic2' && b.started <= t) segs.delete(`v${b.i},${b.j}`);
  const key = [...segs].sort().join('|'); if (key === roads.userData.k) return; roads.userData.k = key;
  roads.children.forEach(m => m.geometry.dispose()); roads.clear(); LAMP_POS.length = 0;
  const g = new GB(), lg = new GB(), inter = new Set();
  for (const s of segs) {
    const [a, b] = s.slice(1).split(',').map(Number), H = s[0] === 'h';
    const cx = H ? S.bc(b) : S.lineV(a), cz = H ? S.lineV(a) : S.bc(b), L = S.BS, ry = H ? 0 : Math.PI / 2;
    const boulevard = H && a === 9, prom = H && a === 18;
    const P = (along, across) => H ? [cx + along, cz + across] : [cx + across, cz + along];
    const bx = (w, h, d, al, ac, y, c) => { const [x, z] = P(al, ac); g.box(H ? w : d, h, H ? d : w, x, y, z, c); };
    bx(L - 9, 0.06, 8, 0, 0, 0.02, prom ? '#cdb592' : '#686c72');
    for (const sd of [-1, 1]) { bx(L - 9, 0.16, 2.6, 0, sd * 5.3, 0, prom ? '#e3d2b0' : '#d8d2c6'); bx(L - 9, 0.2, 0.22, 0, sd * 4.05, 0, '#b8b2a6'); }
    if (!prom) for (let q = -1; q <= 1; q++) bx(2.6, 0.08, 0.22, q * 10, 0, 0.03, '#f4f1e6');
    // crossings near both ends
    if (!prom) for (const e of [-1, 1]) for (let q = 0; q < 5; q++) bx(2.6, 0.08, 0.75, e * (L / 2 - 6.4), -3 + q * 1.5, 0.03, '#f4f1e6');
    // lamps and trees on the sidewalk
    for (const sd of [-1, 1]) { const [lx, lz] = P(sd * 8, sd * 5.9); lg.add(CYL, lx, 0, lz, '#3d4650', 0, 0.22, 5.6, 0.22); const [hx, hz] = P(sd * 8, sd * 5.1); lg.box(H ? 0.4 : 1.6, 0.25, H ? 1.6 : 0.4, (lx + hx) / 2, 5.5, (lz + hz) / 2, '#3d4650'); LAMP_POS.push([hx, 5.3, hz]);
      if (boulevard || prom || (h01(a * 31 + b * 7 + sd) < 0.6)) { const [tx, tz] = P(-sd * 6, sd * 5.6); if (prom) continue; lg.add(CYL, tx, 0, tz, '#8a6646', 0, 0.3, 2.4, 0.3); lg.add(SPH, tx, 3.4, tz, '#69a257', 0, 3, 2.8, 3); } }
    for (const e of [-1, 1]) { const [ix, iz] = P(e * L / 2, 0); inter.add(`${Math.round(ix)},${Math.round(iz)}`); }
  }
  for (const k of inter) { const [x, z] = k.split(',').map(Number); g.box(9, 0.06, 9, x, 0.021, z, '#686c72'); }
  roads.add(g.mesh(MAT, false), lg.mesh());
  const lampG = new GB(); for (const [x, y, z] of LAMP_POS) lampG.box(1, 0.2, 1, x, y, z, '#fff'); roads.add(lampG.mesh(LAMP, false)); roads.children[2].userData.lamps = true;
}

// ---------- train ----------
const trainG = new GB(), trainW = new GB();
trainG.box(14, 4.4, 3.8, 0, 0, 0, '#f4efe4'); trainG.box(14.05, 0.55, 3.85, 0, 1.0, 0, '#c8372d'); trainG.box(3.4, 1.3, 3.9, 4.5, 4.4, 0, '#c8372d'); trainG.box(0.2, 1.5, 3.2, 7.05, 2, 0, '#22344a'); trainG.box(14.2, 0.5, 3.9, 0, 0.2, 0, '#2b2d42');
for (let c = 1; c <= 6; c++) { const cx = -c * 14.3; trainG.box(13.6, 4, 3.6, cx, 0, 0, '#f4efe4'); trainG.box(13.65, 0.45, 3.65, cx, 1.0, 0, '#c8372d'); trainG.box(13.65, 0.2, 3.65, cx, 3.4, 0, '#c8372d');
  for (let w = 0; w < 5; w++) trainW.box(1.7, 1.25, 3.66, cx - 5 + w * 2.5, 1.85, 0, '#ffe2a8');
  for (const dx of [-6.2, 6.2]) trainG.box(0.9, 2.6, 3.68, cx + dx, 0.8, 0, '#b8302a');
  trainG.box(13.6, 0.5, 3.7, cx, 4, 0, '#d9d4ca'); trainG.box(13.8, 0.5, 3.7, cx, 0.2, 0, '#2b2d42'); }
const train = trainG.mesh(); train.add(trainW.mesh(WIN)); scene.add(train);

// ---------- cars ----------
const carBodyG = (() => { const g = new GB(); g.box(1.9, 0.75, 4.1, 0, 0.32, 0, '#ffffff'); g.box(1.75, 0.12, 2.3, 0, 1.67, -0.2, '#ffffff'); return g; })();
const carGlassG = (() => { const g = new GB(); g.box(1.7, 0.62, 2.2, 0, 1.07, -0.2, '#bcd6e2'); for (const [a, b] of [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]]) g.box(0.3, 0.64, 0.64, a, 0, b, '#1f1f1f'); g.box(1.5, 0.25, 0.1, 0, 0.6, 2.06, '#fff6cc'); g.box(1.5, 0.25, 0.1, 0, 0.6, -2.06, '#c0392b'); return g; })();
const geoOf = gb => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(gb.p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(gb.n, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(gb.c, 3)); return g; };
const MAXCAR = 420;
const carI = new T3.InstancedMesh(geoOf(carBodyG), new T3.MeshLambertMaterial({ vertexColors: true }), MAXCAR), carGI = new T3.InstancedMesh(geoOf(carGlassG), new T3.MeshLambertMaterial({ vertexColors: true }), MAXCAR);
[carI, carGI].forEach(m => { m.castShadow = true; m.frustumCulled = false; scene.add(m); }); carI.setColorAt(0, col('#fff'));
const CARM = AS ? ['car_sedan', 'car_hatchback', 'car_stationwagon', 'car_taxi', 'car_sedan'].map(n => { const m = new T3.InstancedMesh(AS.kk[n].geo, tmat(AS.kk[n].map), MAXCAR); m.castShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(T3.DynamicDrawUsage); m.count = 0; scene.add(m); return m; }) : null;
if (CARM) { carI.visible = carGI.visible = false; }
const carN = [0, 0, 0, 0, 0];
const carCols = CARC.map(c => col(c));
function updateCars(t, pop) {
  const built = S.blocks.filter(b => b.started <= t && b.use !== 'wild'); const n = Math.min(MAXCAR, Math.floor(built.length * 1.4 + pop / 60));
  let c = 0; carN.fill(0);
  for (let k = 0; k < n && built.length; k++) {
    const b = built[hash(k * 97 + 5) % built.length], per = 4 * S.BS, sp = 7 + (k % 5), u = ((t / 1000 * sp / per) + h01(k)) % 1, dir = k % 2 ? 1 : -1, uu = dir > 0 ? u : 1 - u;
    const q = uu * 4, e = Math.floor(q), f = q - e, hs = S.BS / 2, off = hs + 2 * dir;
    const cs = [[-off, -off], [off, -off], [off, off], [-off, off], [-off, -off]], a = cs[e], bb = cs[e + 1];
    const x = b.x + lerp(a[0], bb[0], f), z = b.z + lerp(a[1], bb[1], f), hd = Math.atan2((bb[0] - a[0]) * dir, (bb[1] - a[1]) * dir);
    if (CARM) { const ty = hash(k * 13) % 5; _m.compose(_v.set(x, 0.05, z), _q.setFromEuler(_e.set(0, hd, 0)), _s.set(KKS, KKS, KKS)); CARM[ty].setMatrixAt(carN[ty]++, _m); continue; }
    _m.compose(_v.set(x, 0.05, z), _q.setFromEuler(_e.set(0, hd, 0)), _s.set(1, 1, 1)); carI.setMatrixAt(c, _m); carGI.setMatrixAt(c, _m); carI.setColorAt(c, carCols[hash(k * 13) % carCols.length]); c++;
  }
  if (CARM) CARM.forEach((m, k) => { m.count = carN[k]; m.instanceMatrix.needsUpdate = true; });
  carI.count = carGI.count = c; carI.instanceMatrix.needsUpdate = carGI.instanceMatrix.needsUpdate = true; if (carI.instanceColor) carI.instanceColor.needsUpdate = true;
}

// ---------- seagulls & boats ----------
const NB_BIRD = 36;
const birdBody = new T3.InstancedMesh(new T3.BoxGeometry(0.35, 0.3, 1.1), new T3.MeshLambertMaterial({ color: 0xfafafa }), NB_BIRD);
const wingGeo = new T3.BoxGeometry(1.5, 0.06, 0.55).translate(0.75, 0, 0);
const wingL = new T3.InstancedMesh(wingGeo, new T3.MeshLambertMaterial({ color: 0xe8e8e8 }), NB_BIRD), wingR = new T3.InstancedMesh(wingGeo, new T3.MeshLambertMaterial({ color: 0xe8e8e8 }), NB_BIRD);
[birdBody, wingL, wingR].forEach(m => { m.frustumCulled = false; m.castShadow = true; scene.add(m); });
const birdState = [];
function birdPos(k, t) { const g = k % 6, cx = [-30, 120, -160, 40, 260, -280][g], cz = [-40, 300, 60, -200, -120, 200][g], r = 40 + (k % 5) * 9, sp = 30000 + (k % 7) * 3000, a = t / sp * (k % 2 ? 1 : -1) * Math.PI * 2 + k;
  return { x: cx + Math.cos(a) * r, y: 26 + (k % 4) * 5 + Math.sin(t / 2300 + k) * 2, z: cz + Math.sin(a) * r, hd: a + (k % 2 ? Math.PI / 2 : -Math.PI / 2) * -1, a }; }
function updateBirds(t) {
  for (let k = 0; k < NB_BIRD; k++) { const b = birdPos(k, t); birdState[k] = b; const hd = Math.atan2(-Math.sin(b.a) * (k % 2 ? 1 : -1), Math.cos(b.a) * (k % 2 ? 1 : -1));
    const flap = Math.sin(t / 110 + k) * 0.5;
    _m.compose(_v.set(b.x, b.y, b.z), _q.setFromEuler(_e.set(0, hd, 0)), _s.set(1, 1, 1)); birdBody.setMatrixAt(k, _m);
    const base = _m.clone(); const wl = new T3.Matrix4().makeRotationZ(flap), wr = new T3.Matrix4().makeRotationZ(Math.PI - flap);
    wingL.setMatrixAt(k, base.clone().multiply(new T3.Matrix4().makeTranslation(0.12, 0.05, 0)).multiply(wl)); wingR.setMatrixAt(k, base.clone().multiply(new T3.Matrix4().makeTranslation(-0.12, 0.05, 0)).multiply(wr)); }
  [birdBody, wingL, wingR].forEach(m => m.instanceMatrix.needsUpdate = true);
}
const boatG = new GB(); boatG.box(8, 1.6, 3, 0, 0, 0, '#ffffff'); boatG.box(3, 1.8, 2.4, -1, 1.6, 0, '#2a9d8f'); boatG.box(8.2, 0.4, 3.1, 0, 0.2, 0, '#c0392b'); boatG.box(0.2, 5, 0.2, 2, 1.6, 0, '#ddd');
const sailG = new GB(); sailG.box(6, 1.2, 2.2, 0, 0, 0, '#f4f1ea'); sailG.box(0.2, 9, 0.2, 0, 1.2, 0, '#bbb'); sailG.add(PRISMG, 0.2, 1.6, 0, '#ffffff', Math.PI / 2, 0.08, 7, 4.4);
const boats = []; for (let k = 0; k < 10; k++) { const m = (k < 6 ? boatG : sailG).mesh(); m.castShadow = true; scene.add(m); boats.push(m); }
function updateBoats(t) { const hb = S.civProg('harbor', t) >= 1, c = S.spot('harbor');
  boats.forEach((b, k) => { if (k < 6) { if (hb && k < 4) { b.position.set(c.x + 18 + k * 7, -0.7 + Math.sin(t / 900 + k) * 0.12, c.z - 14 - (k % 2) * 6); b.rotation.set(0, Math.PI / 2, Math.sin(t / 1100 + k) * 0.03); }
      else { const a = t / (90000 + k * 9000) + k * 1.7, r = 520 + k * 25; b.position.set(Math.cos(a) * r, -0.7, Math.sin(a) * r); b.rotation.set(0, -a, 0); } }
    else { const a = t / (140000 + k * 8000) + k, r = 480 + k * 12; b.position.set(Math.cos(a) * r, -0.6, Math.sin(a) * r); b.rotation.set(0, -a, Math.sin(t / 1500 + k) * 0.06); } }); }

// ---------- people ----------
const MAXP = 16000;
function faceTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#ffd0c4'; g.beginPath(); g.ellipse(30, 84, 11, 7, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(98, 84, 11, 7, 0, 0, 7); g.fill();
  g.fillStyle = '#2b2522'; g.beginPath(); g.ellipse(42, 66, 8, 11, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(86, 66, 8, 11, 0, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(45, 62, 3, 0, 7); g.fill(); g.beginPath(); g.arc(89, 62, 3, 0, 7); g.fill();
  g.strokeStyle = '#3a2e2a'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(32, 46); g.lineTo(50, 44); g.moveTo(78, 44); g.lineTo(96, 46); g.stroke();
  g.beginPath(); g.arc(64, 88, 13, 0.25, Math.PI - 0.25); g.stroke();
  const t = new T3.CanvasTexture(cv); return t;
}
const headG = new T3.BoxGeometry(0.74, 0.66, 0.66); { const uv = headG.attributes.uv; for (let i = 0; i < uv.count; i++) { const face = Math.floor(i / 4); if (face !== 4) uv.setXY(i, 0.02, 0.98); } headG.translate(0, 1.79, 0); }
const torsoG = new T3.BoxGeometry(0.64, 0.66, 0.38).translate(0, 1.12, 0);
const legG = new T3.BoxGeometry(0.27, 0.8, 0.3).translate(0, -0.4, 0);
const armG = new T3.BoxGeometry(0.19, 0.62, 0.21).translate(0, -0.3, 0);
const hairTop = g => { g.box(0.8, 0.17, 0.72, 0, 2.1, 0, '#fff'); g.box(0.8, 0.13, 0.09, 0, 1.97, 0.335, '#fff'); };
const hairShortG = (() => { const g = new GB(); hairTop(g); g.box(0.8, 0.55, 0.1, 0, 1.6, -0.35, '#fff'); g.box(0.07, 0.3, 0.64, 0.39, 1.82, -0.01, '#fff'); g.box(0.07, 0.3, 0.64, -0.39, 1.82, -0.01, '#fff'); return geoOf(g); })();
const hairLongG = (() => { const g = new GB(); hairTop(g); g.box(0.82, 0.98, 0.12, 0, 1.22, -0.35, '#fff'); g.box(0.09, 0.78, 0.52, 0.4, 1.36, -0.07, '#fff'); g.box(0.09, 0.78, 0.52, -0.4, 1.36, -0.07, '#fff'); return geoOf(g); })();
const hatGeo = (() => { const g = new GB(); g.add(new T3.CylinderGeometry(0.38, 0.4, 0.22, 12), 0, 2.24, 0, '#fff'); g.box(0.5, 0.05, 0.34, 0, 2.12, 0.42, '#fff'); return geoOf(g); })();
const fedoraGeo = (() => { const g = new GB(); g.add(new T3.CylinderGeometry(0.56, 0.56, 0.05, 16), 0, 2.16, 0, '#fff'); g.add(new T3.CylinderGeometry(0.33, 0.37, 0.32, 12), 0, 2.34, 0, '#fff'); g.add(new T3.CylinderGeometry(0.375, 0.375, 0.07, 12), 0, 2.22, 0, '#2b2d42'); return geoOf(g); })();
const beanieGeo = (() => { const g = new GB(); g.add(new T3.CylinderGeometry(0.36, 0.42, 0.3, 12), 0, 2.25, 0, '#fff'); g.add(new T3.CylinderGeometry(0.43, 0.43, 0.1, 12), 0, 2.12, 0, '#fff'); g.add(new T3.IcosahedronGeometry(0.1, 0), 0, 2.45, 0, '#fff'); return geoOf(g); })();
const farG = (() => { const g = new GB(); g.box(0.64, 1.46, 0.38, 0, 0, 0, '#fff'); g.box(0.72, 0.66, 0.64, 0, 1.46, 0, '#ffe0c0'); return geoOf(g); })();
const faceMat = new T3.MeshLambertMaterial({ map: faceTexture() }), pm = new T3.MeshLambertMaterial({ color: 0xffffff }), pmv = new T3.MeshLambertMaterial({ vertexColors: true });
const mk = (g, m, n) => { const q = new T3.InstancedMesh(g, m, n); q.instanceMatrix.setUsage(T3.DynamicDrawUsage); q.frustumCulled = false; q.castShadow = true; q.setColorAt(0, col('#fff')); scene.add(q); return q; };
const NEAR = 2400;
const P_HEAD = mk(headG, faceMat, NEAR), P_TORSO = mk(torsoG, pm, NEAR), P_LEGL = mk(legG, pm, NEAR), P_LEGR = mk(legG, pm, NEAR), P_ARML = mk(armG, pm, NEAR), P_ARMR = mk(armG, pm, NEAR), P_HS = mk(hairShortG, pmv, NEAR), P_HL = mk(hairLongG, pmv, NEAR), P_HAT = mk(hatGeo, pmv, NEAR), P_FED = mk(fedoraGeo, pmv, NEAR), P_BEA = mk(beanieGeo, pmv, NEAR), P_FAR = mk(farG, pmv, MAXP);
P_FAR.castShadow = false;
const SHIRT = ['#e63946', '#f4a261', '#2a9d8f', '#457b9d', '#ffb703', '#8338ec', '#ef476f', '#06d6a0', '#118ab2', '#f1faee', '#264653', '#e76f51', '#a8dadc', '#6a994e'];
const SKIN = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#f3d1b5'];
const HAIR = ['#2b1d0e', '#4a3121', '#a0522d', '#e6be8a', '#1b1b1b', '#b55239', '#6b4f3a'];
const PANTS = ['#264653', '#3d405b', '#6b705c', '#1d3557', '#5c4d3c', '#2f2f35'];
const JOB_SHIRT = { Lifeguard: '#e63946', 'Police Officer': '#1d3557', Firefighter: '#d62828', Doctor: '#f8f9fa', Nurse: '#9fd8df', Chef: '#f8f9fa', Builder: '#ff9f1c', Farmer: '#6a994e', Athlete: '#2a9d8f', Pilot: '#ffffff', 'Flight Attendant': '#2f80d8', Plumber: '#3d5a80', Electrician: '#f2c230', 'Security Guard': '#2b2d42', 'News Anchor': '#6a4c93', Zookeeper: '#8a7a4a' };
const PC = S.PARTIES.map(p => col(p.c));
let CS = [], CL = [], CK = [], CH = [], LONG = [], HATK = [], HATC = [];
const HATCOL = ['#2b2d42', '#5c4033', '#efe6d2', '#8d99ae', '#3a5a40'], BEACOL = ['#e63946', '#f4a261', '#2a9d8f', '#ffb703', '#264653', '#ef476f'];
function precolor() { CS = []; CL = []; CK = []; CH = []; LONG = []; S.R.forEach((r, i) => { const s = r.s, job = S.jobOf(i)[0];
  CS[i] = col(JOB_SHIRT[job] || SHIRT[s % SHIRT.length]); CL[i] = col(PANTS[(s >>> 4) % PANTS.length]); CK[i] = col(SKIN[(s >>> 7) % SKIN.length]); CH[i] = col(HAIR[(s >>> 9) % HAIR.length]); LONG[i] = ((s >> 12) & 3) < 2; { const h = (s >>> 15) % 10; HATK[i] = h < 2 ? 0 : h < 3 ? 1 : -1; HATC[i] = col(HATK[i] === 0 ? HATCOL[(s >>> 18) % HATCOL.length] : BEACOL[(s >>> 18) % BEACOL.length]); } });
  const N = Math.min(S.N, MAXP); for (let i = 0; i < MAXP; i++) { P_FAR.setMatrixAt(i, ZERO); farOn[i] = 0; nearOn[i] = 0; lastPos[i * 4 + 2] = 0; lastPos[i * 4] = 1e5; } for (let i = 0; i < N; i++) P_FAR.setColorAt(i, CS[i]);
  P_FAR.instanceMatrix.updateRange.count = -1; P_FAR.instanceMatrix.needsUpdate = true; P_FAR.instanceColor.needsUpdate = true; rr = 0; }
const lastPos = new Float32Array(MAXP * 4); const visIdx = new Int32Array(MAXP); let visCount = 0;
const farOn = new Uint8Array(MAXP), nearOn = new Uint8Array(MAXP), bubOn = new Uint8Array(MAXP);
const st = { x: 0, z: 0, hd: 0 };
const M0 = new T3.Matrix4(), M1 = new T3.Matrix4(), MT = new T3.Matrix4(), MR = new T3.Matrix4(), ZERO = new T3.Matrix4().makeScale(0, 0, 0);
// Kenney mini characters: one instanced mesh per body part per model, posed by the same joint angles as before
const CHS = 0.76, CHU = 4.5, CHCAP = 900;
const CHAR = AS && AS.ch && AS.ch.length ? AS.ch.map(c => { const mat = new T3.MeshLambertMaterial({ map: c.map });
  const mkp = g => { if (!g) return null; const gg = g.clone(); gg.scale(CHU, CHU, CHU); const q = new T3.InstancedMesh(gg, mat, CHCAP); q.instanceMatrix.setUsage(T3.DynamicDrawUsage); q.frustumCulled = false; q.castShadow = true; q.count = 0; scene.add(q); return q; };
  const J = n => (c.joints[n] || new T3.Vector3()).clone().multiplyScalar(CHU);
  return { legL: mkp(c.parts['leg-left']), legR: mkp(c.parts['leg-right']), torso: mkp(c.parts.torso), armL: mkp(c.parts['arm-left']), armR: mkp(c.parts['arm-right']), head: mkp(c.parts.head),
    jLL: J('leg-left'), jLR: J('leg-right'), jT: J('torso'), jAL: J('arm-left'), jAR: J('arm-right'), jH: J('head'), top: c.headTop * CHU, n: 0, name: c.name }; }) : null;
const CH_POLICE = CHAR ? CHAR.findIndex(c => c.name === 'mini_male_c') : -1;
const charOf = i => { const j = S.jobOf(i)[0]; if ((j === 'Police Officer' || j === 'Security Guard') && CH_POLICE >= 0) return CH_POLICE; let k = hash(S.R[i].s * 31 + 7) % CHAR.length; if (k === CH_POLICE) k = (k + 1) % CHAR.length; return k; };
function limb3(base, p, rx, rz, out) { MT.makeTranslation(p.x, p.y, p.z); MR.makeRotationFromEuler(_e.set(rx, 0, rz)); return out.multiplyMatrices(base, MT).multiply(MR); }
function limb(base, px, py, rx, rz, out) { MT.makeTranslation(px, py, 0); MR.makeRotationFromEuler(_e.set(rx, 0, rz)); return out.multiplyMatrices(base, MT).multiply(MR); }
let nN = 0, nH = 0, nS = 0, nL = 0, nF = 0, nB = 0, nDog = 0, nCat = 0; const nP = [];
// ---- props held by people (built in body space; the pose puts the hands there) ----
const PROPG = [];
{ const P = (f) => { const g = new GB(); f(g); return geoOf(g); };
  PROPG[1] = P(g => { g.box(0.56, 0.7, 0.16, 0.06, 0.78, 0.3, '#b5651d'); g.add(CYL, 0.06, 1.0, 0.39, '#3b2412', Math.PI / 2, 0.22, 0.02, 0.22, Math.PI / 2); g.box(0.9, 0.09, 0.08, 0.62, 1.22, 0.3, '#5b3a1e', 0); g.box(0.12, 0.16, 0.1, 1.08, 1.24, 0.3, '#3b2412'); });
  PROPG[2] = P(g => { g.add(BOX, -0.3, 1.75, 1.6, '#6d4c41', 0, 0.06, 0.06, 3.6, -0.85); g.box(0.02, 3.2, 0.02, -0.3, -1.6, 3.05, '#eeeeee'); });
  PROPG[3] = P(g => { g.box(0.14, 0.24, 0.04, -0.2, 1.62, 0.5, '#222831'); g.box(0.11, 0.19, 0.01, -0.2, 1.645, 0.525, '#cfe8ff'); });
  PROPG[4] = P(g => { g.box(0.36, 0.05, 0.26, -0.02, 1.08, 0.42, '#c0392b', 0); g.box(0.33, 0.06, 0.24, -0.02, 1.09, 0.42, '#fdfdf5'); });
  PROPG[5] = P(g => { g.add(BOX, -0.3, 0.75, 0.55, '#a1887f', 0, 0.07, 1.9, 0.07, -0.45); g.box(0.55, 0.28, 0.16, -0.3, -0.05, 0.98, '#e9c46a'); });
  PROPG[6] = P(g => { g.add(CONE, -0.42, 1.32, 0.42, '#d9a25b', 0, 0.16, -0.26, 0.16, Math.PI); g.add(SPH, -0.42, 1.4, 0.42, '#ff8fab', 0, 0.2, 0.2, 0.2); });
  PROPG[7] = P(g => { g.box(0.06, 1.7, 0.06, -0.35, 0, 1.4, '#8d6e63'); g.box(0.06, 1.7, 0.06, 0.35, 0, 1.4, '#8d6e63'); g.box(0.06, 1.7, 0.06, 0, 0, 1.75, '#8d6e63'); g.box(0.9, 0.7, 0.06, 0, 1.15, 1.36, '#fffdf0'); g.box(0.6, 0.35, 0.07, 0, 1.2, 1.35, '#7fc8f8'); g.box(0.3, 0.2, 0.075, 0.12, 1.05, 1.34, '#ffb703'); });
  PROPG[8] = P(g => { g.box(0.3, 0.2, 0.18, -0.12, 1.72, 0.4, '#1d1d1d'); g.add(CYL, -0.12, 1.72, 0.5, '#444', Math.PI / 2, 0.14, 0.12, 0.14, Math.PI / 2); });
  PROPG[9] = P(g => { g.box(0.14, 0.14, 0.7, 0, 1.18, 0.75, '#c9a227'); g.box(0.2, 0.2, 0.2, 0, 1.18, 0.38, '#d62828'); g.box(0.16, 0.16, 2.4, 0.15, 0.4, -0.9, '#b5221a'); });
  PROPG[10] = P(g => { g.box(0.32, 0.3, 0.2, -0.45, 0.55, 0.45, '#2a9d8f'); g.add(BOX, -0.45, 0.72, 0.75, '#2a9d8f', 0, 0.06, 0.06, 0.45, 0.7); });
  PROPG[12] = P(g => { g.add(CYL, 0, 1.18, 0.19, '#f2c230', Math.PI / 2, 0.22, 0.04, 0.22, Math.PI / 2); g.box(0.08, 0.25, 0.02, -0.04, 1.36, 0.19, '#d62828', 0); g.box(0.08, 0.25, 0.02, 0.04, 1.36, 0.19, '#1d3557'); });
  PROPG[13] = P(g => { g.add(CYL, -0.15, 1.5, 0.42, '#222', 0, 0.06, 0.28, 0.06); g.add(SPH, -0.15, 1.8, 0.42, '#555', 0, 0.12, 0.12, 0.12); });
  PROPG[14] = P(g => { g.box(0.32, 0.38, 0.16, -0.52, 0.42, 0.04, '#e9c46a'); g.box(0.2, 0.08, 0.02, -0.52, 0.66, 0.04, '#6d4c41'); });
  PROPG[15] = P(g => { for (let k = 0; k < 5; k++) { g.box(0.03, 0.4, 0.03, -0.2 + (k - 2) * 0.05, 1.2, 0.45, '#4caf50'); g.add(SPH, -0.2 + (k - 2) * 0.06, 1.44, 0.45 + (k % 2) * 0.04, ['#e63946', '#ff8fab', '#ffd166'][k % 3], 0, 0.1, 0.1, 0.1); } });
  PROPG[16] = P(g => { g.box(0.08, 0.08, 0.5, -0.3, 0.92, 0.6, '#9e9e9e'); g.box(0.18, 0.08, 0.08, -0.3, 0.92, 0.86, '#9e9e9e'); });
}
const PROPS = PROPG.map((g, k) => g ? mk(g, pmv, 900) : null); PROPS.forEach(m => { if (m) m.castShadow = false; });
const dogG = (() => { const g = new GB(); g.box(0.36, 0.34, 0.8, 0, 0.42, 0, '#fff'); g.box(0.3, 0.3, 0.34, 0, 0.66, 0.5, '#fff'); g.box(0.16, 0.12, 0.2, 0, 0.6, 0.72, '#f3e3d0'); g.box(0.08, 0.16, 0.08, 0.12, 0.85, 0.44, '#fff'); g.box(0.08, 0.16, 0.08, -0.12, 0.85, 0.44, '#fff'); g.box(0.06, 0.06, 0.3, 0, 0.6, -0.5, '#fff', 0);
  for (const [a, b] of [[0.12, 0.28], [-0.12, 0.28], [0.12, -0.28], [-0.12, -0.28]]) g.box(0.09, 0.3, 0.09, a, 0.1, b, '#fff'); g.box(0.04, 0.04, 0.04, 0.07, 0.7, 0.68, '#222'); g.box(0.04, 0.04, 0.04, -0.07, 0.7, 0.68, '#222'); return geoOf(g); })();
const DOG = mk(dogG, pmv, 1500), DOGC = ['#c8a165', '#3b2f2f', '#f5f0e6', '#8d6e63', '#e0c097', '#555555'].map(c => col(c));
const catG = (() => { const g = new GB(); g.box(0.22, 0.2, 0.42, 0, 0.12, 0, '#f28c28'); g.box(0.2, 0.18, 0.18, 0, 0.26, 0.24, '#f28c28'); g.box(0.05, 0.08, 0.05, 0.06, 0.38, 0.24, '#f28c28'); g.box(0.05, 0.08, 0.05, -0.06, 0.38, 0.24, '#f28c28'); g.box(0.04, 0.04, 0.3, 0, 0.26, -0.32, '#f28c28'); return geoOf(g); })();
const CAT = mk(catG, pmv, 40);
function propMat(k, M) { if (!PROPS[k]) return; const n = nP[k]++; if (n < 900) PROPS[k].setMatrixAt(n, M); }
// people on a raised stage stand 1.3 higher; studio set has its own floor
function bodyY(i, t) { let y = 0; const s = S.R[i].s;
  const deep = st.water ? clamp((st.z - S.beachZ(st.x)) / 6, 0, 1) : 0;
  if (st.water) y = (st.pose === 7 ? -1.9 : -2.5 + Math.sin(t / 420 + s) * 0.06) * deep;
  if (st.pose === 4) y = -2.65 + Math.abs(Math.sin(t / 140)) * 0.5;
  if (st.pose === 5 || st.pose === 10) y = 0.32;
  if (st.pose === 9 || st.pose === 15) y = -0.32;
  if (st.pose === 19) y = Math.abs(Math.sin(t / 220 + s)) * 1.1;
  if (st.pose === 27) y = Math.abs(Math.sin(t / 210 + s)) * 0.18;
  if (st.stage) y += 1.3;
  if (st.studio) y += 0.6;
  return y + (st.y || 0);
}
function drawFar(i, t) {
  const s = S.R[i].s; let rx = 0; if (st.pose === 5 || st.pose === 10) rx = -Math.PI / 2;
  _q.setFromEuler(_e.set(rx, st.hd || 0, 0)); M0.compose(_v.set(st.x, bodyY(i, t), st.z), _q, _s.set(1, 1, 1)); P_FAR.setMatrixAt(i, M0);
}
function drawNear(i, t) {
  const s = S.R[i].s; let rx = 0, wig = 0;
  if (st.pose === 5 || st.pose === 10) rx = -Math.PI / 2;
  if (st.pose === 7) rx = -Math.PI / 2.6;
  if (st.pose === 12 || st.pose === 13 || st.pose === 20) rx = -0.14;
  if (st.pose === 27) wig = Math.sin(t / 300 + s) * 0.5;
  const walk = st.walk ? (t / (st.walk === 2 ? 95 : 150) + s % 100) : 0, bob = st.walk ? Math.abs(Math.sin(walk)) * 0.07 : 0;
  _q.setFromEuler(_e.set(rx, (st.hd || 0) + wig, 0)); M0.compose(_v.set(st.x, bodyY(i, t) + bob, st.z), _q, CHAR ? _s.set(CHS, CHS, CHS) : _s.set(1, 1, 1));
  const n = nN++;
  P_HEAD.setMatrixAt(n, M0); P_TORSO.setMatrixAt(n, M0); P_HEAD.setColorAt(n, CK[i]); P_TORSO.setColorAt(n, st.hat >= 0 && st.pose === 1 ? PC[st.hat] : CS[i]);
  let la = 0, ra = 0, ll = 0, rl = 0, lz = 0.06, rz = -0.06;
  if (st.walk) { const w = Math.sin(walk) * (st.walk === 2 ? 0.9 : 0.55); ll = w; rl = -w; la = -w * 0.9; ra = w * 0.9; }
  const q = t + s * 37;
  switch (st.pose) {
    case 1: la = -2.7 + Math.sin(q / 180) * 0.35; ra = -2.7 + Math.cos(q / 190) * 0.35; lz = 0.25; rz = -0.25; break;
    case 2: ra = -1.3 + Math.sin(q / 120) * 0.6; la = -0.5; break;
    case 3: ra = -2.6 + Math.sin(q / 400) * 0.2; la = -0.9 + Math.sin(q / 300) * 0.4; rz = -0.3; break;
    case 4: la = -2.8 + Math.sin(q / 110) * 0.8; ra = -2.8 + Math.cos(q / 110) * 0.8; lz = 0.4; rz = -0.4; break;
    case 6: ll = -1.4; rl = -1.4; la = -1.2 + Math.sin(q / 200) * 0.3; ra = -1.2 + Math.sin(q / 200) * 0.3; break;
    case 7: la = Math.sin(q / 260) * 2.4; ra = -Math.sin(q / 260) * 2.4; ll = Math.sin(q / 160) * 0.3; rl = -ll; break;
    case 8: ra = -2.2; la = -2.2; lz = 0.5; rz = -0.5; break;
    case 9: ll = -1.5; rl = -1.5; la = -0.5; ra = -0.6 + Math.sin(q / 900) * 0.3; break;
    case 10: la = -3; ra = -3; break;
    case 11: la = 0.5; ra = 0.5; lz = -0.18; rz = 0.18; break;
    case 12: { const ph = (q / 170) % 2 < 1; ra = ph ? -1.6 : -0.7; la = ph ? -0.7 : -1.6; lz = -0.15; rz = 0.15; break; }
    case 13: la = ra = -1.5; lz = -0.1; rz = 0.1; break;
    case 14: ra = -0.7 + Math.sin(q / 250) * 0.45; la = -0.35 + Math.cos(q / 300) * 0.25; rz = -0.25; break;
    case 15: ll = -1.5; rl = -1.5; la = ra = -1.1; lz = -0.2; rz = 0.2; break;
    case 16: la = -1.25; lz = 0.35; ra = -0.75 + Math.sin(q / 110) * 0.28; rz = 0.25; break;
    case 17: ra = -2.1; rz = 0.1; la = -0.2; break;
    case 18: la = ra = -0.8 + Math.sin(q / 280) * 0.4; lz = -0.25; rz = 0.25; break;
    case 19: la = ra = -2.9; lz = 0.2; rz = -0.2; break;
    case 20: la = ra = -1.35; lz = -0.65; rz = 0.65; break;
    case 21: ra = -1.65 + Math.sin(q / 230) * 0.12; la = -0.15; break;
    case 22: { const c = Math.sin(q / 75) * 0.18; la = -1.3 + c; ra = -1.3 + c; lz = -0.42 - c; rz = 0.42 + c; break; }
    case 23: la = -2.8 + Math.sin(q / 150) * 0.4; ra = -2.8 - Math.sin(q / 150) * 0.4; ll = -0.6 * Math.max(0, Math.sin(q / 150)); rl = -0.6 * Math.max(0, -Math.sin(q / 150)); break;
    case 24: la = -2.6 + Math.sin(q / 90) * 0.6; ra = -2.6 + Math.cos(q / 90) * 0.6; lz = 0.35; rz = -0.35; break;
    case 25: la = ra = -1.4; lz = -0.25; rz = 0.25; break;
    case 27: la = -2.5 + Math.sin(q / 200) * 0.7; ra = -1.0 + Math.cos(q / 200) * 0.9; lz = 0.3; rz = -0.3; ll = Math.max(0, Math.sin(q / 210)) * -0.5; break;
  }
  if (st.prop === 6 && !st.walk && st.pose === 0) { ra = -1.5; rz = 0.1; }
  if (st.prop === 14 && st.pose === 0 && !st.walk) ra = -0.1;
  P_LEGL.setMatrixAt(n, limb(M0, 0.15, 0.8, ll, 0, M1)); P_LEGR.setMatrixAt(n, limb(M0, -0.15, 0.8, rl, 0, M1));
  P_ARML.setMatrixAt(n, limb(M0, 0.41, 1.41, la, lz, M1)); P_ARMR.setMatrixAt(n, limb(M0, -0.41, 1.41, ra, rz, M1));
  P_LEGL.setColorAt(n, CL[i]); P_LEGR.setColorAt(n, CL[i]); P_ARML.setColorAt(n, CS[i]); P_ARMR.setColorAt(n, CS[i]);
  if (CHAR) { const C = CHAR[charOf(i)], c = C.n; if (c < CHCAP) { C.n++;
      C.torso.setMatrixAt(c, limb3(M0, C.jT, 0, 0, M1)); C.head.setMatrixAt(c, limb3(M0, C.jH, 0, 0, M1));
      C.legL.setMatrixAt(c, limb3(M0, C.jLL, ll, 0, M1)); C.legR.setMatrixAt(c, limb3(M0, C.jLR, rl, 0, M1));
      C.armL.setMatrixAt(c, limb3(M0, C.jAL, la, lz - 1.25, M1)); C.armR.setMatrixAt(c, limb3(M0, C.jAR, ra, rz + 1.25, M1)); }
    if (st.hat >= 0) { M1.copy(M0).multiply(MT.makeTranslation(0, C.top - 2.12, 0)); P_HAT.setMatrixAt(nH, M1); P_HAT.setColorAt(nH++, PC[st.hat]); }
    if (st.prop) propMat(st.prop, M0);
    if (st.dog && nDog < 1500) { const hd = st.hd || 0, lead = st.dog === 2 ? (st.dogLead || 4) : 0.2, sx = Math.cos(hd) * 0.9, sz = -Math.sin(hd) * 0.9;
      _q.setFromEuler(_e.set(0, hd, 0)); M1.compose(_v.set(st.x + sx + Math.sin(hd) * lead, Math.abs(Math.sin(t / 120 + s)) * 0.08, st.z + sz + Math.cos(hd) * lead), _q, _s.set(1, 1, 1)); DOG.setMatrixAt(nDog, M1); DOG.setColorAt(nDog++, DOGC[s % DOGC.length]); }
    if (st.cat && nCat < 40) { M1.copy(M0).multiply(MT.makeTranslation(0, 1.05, 0.38)); CAT.setMatrixAt(nCat++, M1); }
    return; }
  if (st.hat >= 0) { P_HAT.setMatrixAt(nH, M0); P_HAT.setColorAt(nH++, PC[st.hat]); }
  else if (HATK[i] === 0 && nF < NEAR) { P_FED.setMatrixAt(nF, M0); P_FED.setColorAt(nF++, HATC[i]); P_HS.setMatrixAt(nS, M0); P_HS.setColorAt(nS++, CH[i]); }
  else if (HATK[i] === 1 && nB < NEAR) { P_BEA.setMatrixAt(nB, M0); P_BEA.setColorAt(nB++, HATC[i]); if (LONG[i]) { P_HL.setMatrixAt(nL, M0); P_HL.setColorAt(nL++, CH[i]); } }
  else if (LONG[i]) { P_HL.setMatrixAt(nL, M0); P_HL.setColorAt(nL++, CH[i]); } else { P_HS.setMatrixAt(nS, M0); P_HS.setColorAt(nS++, CH[i]); }
  if (st.prop) propMat(st.prop, M0);
  if (st.dog && nDog < 1500) { const hd = st.hd || 0, lead = st.dog === 2 ? (st.dogLead || 4) : 0.2, sx = Math.cos(hd) * 0.9, sz = -Math.sin(hd) * 0.9;
    _q.setFromEuler(_e.set(0, hd, 0)); M1.compose(_v.set(st.x + sx + Math.sin(hd) * lead, Math.abs(Math.sin(t / 120 + s)) * 0.08, st.z + sz + Math.cos(hd) * lead), _q, _s.set(1, 1, 1)); DOG.setMatrixAt(nDog, M1); DOG.setColorAt(nDog++, DOGC[s % DOGC.length]); }
  if (st.cat && nCat < 40) { M1.copy(M0).multiply(MT.makeTranslation(0, 1.05, 0.38)); CAT.setMatrixAt(nCat++, M1); }
}
let lastManT = -1e15, rr = 0, budget = 5, farDirtyLo = 1e9, farDirtyHi = -1, farColDirty = false;
const NEAR_R = 150;
function updatePeople(t, manual) {
  visCount = 0; nN = nH = nS = nL = nF = nB = nDog = nCat = 0; if (CHAR) for (const C of CHAR) C.n = 0; for (let k = 0; k < PROPS.length; k++) nP[k] = 0;
  const cx = camera.position.x, cz = camera.position.z, cy = camera.position.y, N = Math.min(S.N, MAXP), cyy = cy * cy * 0.5, lim = (LITE ? 900 : 2200);
  const mark = i => { if (i < farDirtyLo) farDirtyLo = i; if (i > farDirtyHi) farDirtyHi = i; };
  // 1) people near the camera (by last known position) and everyone in a story: fresh every frame, full detail
  const nearR2 = NEAR_R * NEAR_R;
  for (let i = 0; i < N; i++) {
    const dx = lastPos[i * 4] - cx, dz = lastPos[i * 4 + 1] - cz, d2 = dx * dx + dz * dz + cyy;
    const want = (d2 < nearR2 || i === followI || i === selected) && visCount < lim;
    if (!want) { if (nearOn[i]) { nearOn[i] = 0; } continue; }
    S.state(i, t, st); lastPos[i * 4] = st.x; lastPos[i * 4 + 1] = st.z; lastPos[i * 4 + 2] = st.vis ? 1 : 0; lastPos[i * 4 + 3] = st.hd || 0;
    nearOn[i] = 1; if (farOn[i]) { P_FAR.setMatrixAt(i, ZERO); farOn[i] = 0; mark(i); }
    if (!st.vis) continue;
    bubOn[i] = st.bubble ? 1 : 0; drawNear(i, t); visIdx[visCount++] = i;
  }
  // 2) everyone else: refreshed round-robin within a small time budget per frame
  const t0 = performance.now(), all = (manual && Math.abs(t - lastManT) > 4000) || N < 1500; let done = 0; if (manual) lastManT = t;
  const bud = manual ? 25 : budget;
  while (done < N) {
    const i = rr; rr = (rr + 1) % N; done++;
    if (!nearOn[i]) {
      S.state(i, t, st); lastPos[i * 4] = st.x; lastPos[i * 4 + 1] = st.z; lastPos[i * 4 + 2] = st.vis ? 1 : 0; lastPos[i * 4 + 3] = st.hd || 0;
      if (st.vis) { drawFar(i, t); farOn[i] = 1; mark(i); } else if (farOn[i]) { P_FAR.setMatrixAt(i, ZERO); farOn[i] = 0; mark(i); }
    }
    if (!all && (done & 63) === 0 && performance.now() - t0 > bud) break;
  }
  const fin = (m, n) => { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
  [P_HEAD, P_TORSO, P_LEGL, P_LEGR, P_ARML, P_ARMR].forEach(m => fin(m, CHAR ? 0 : nN)); fin(P_HAT, nH); fin(P_FED, CHAR ? 0 : nF); fin(P_BEA, CHAR ? 0 : nB); fin(P_HS, CHAR ? 0 : nS); fin(P_HL, CHAR ? 0 : nL); fin(DOG, nDog); fin(CAT, nCat);
  if (CHAR) for (const C of CHAR) for (const k of ['legL', 'legR', 'torso', 'armL', 'armR', 'head']) if (C[k]) { C[k].count = C.n; C[k].instanceMatrix.needsUpdate = true; }
  PROPS.forEach((m, k) => { if (m) fin(m, Math.min(900, nP[k])); });
  P_FAR.count = N;
  if (farDirtyHi >= farDirtyLo) { const a = P_FAR.instanceMatrix; a.updateRange.offset = farDirtyLo * 16; a.updateRange.count = (farDirtyHi - farDirtyLo + 1) * 16; a.needsUpdate = true; farDirtyLo = 1e9; farDirtyHi = -1; }
  if (farColDirty) { P_FAR.instanceColor.needsUpdate = true; farColDirty = false; }
}

// ---------- sky / day-night ----------
const SKY = [[0, '#141c30'], [5, '#24345f'], [6.5, '#f0b48e'], [8, '#e3dccb'], [17, '#e6dccb'], [18.6, '#f1b083'], [20, '#4d4f78'], [21.5, '#161e33'], [24, '#141c30']];
function skyAt(gh) { for (let k = 1; k < SKY.length; k++) if (gh <= SKY[k][0]) { const u = (gh - SKY[k - 1][0]) / (SKY[k][0] - SKY[k - 1][0]); return col(SKY[k - 1][1]).lerp(col(SKY[k][1]), u); } return col(SKY[0][1]); }
let tgt = { x: 0, z: 0 }, shadowSize = 120;
function updateSky(t) {
  const gt = S.gtime(t), gh = (gt - Math.floor(gt)) * 24, sky = skyAt(gh);
  scene.background = sky; scene.fog.color.copy(sky); { const d = Math.hypot(camera.position.x - tgt.x, camera.position.y, camera.position.z - tgt.z); scene.fog.near = 160 + d * 0.7; scene.fog.far = 900 + d * 1.9; }
  const day = clamp(Math.sin((gh - 6) / 14 * Math.PI) * 1.5, 0, 1), a = (gh - 6) / 12 * Math.PI;
  const dir = new T3.Vector3(Math.cos(a) * 0.8, Math.max(0.25, Math.sin(a)), 0.45).normalize();
  sun.position.set(tgt.x + dir.x * 400, dir.y * 400, tgt.z + dir.z * 400); sun.target.position.set(tgt.x, 0, tgt.z);
  const sc = sun.shadow.camera; if (sc.right !== shadowSize) { sc.left = sc.bottom = -shadowSize; sc.right = sc.top = shadowSize; sc.near = 10; sc.far = 1200; sc.updateProjectionMatrix(); }
  sun.intensity = 0.16 + 0.6 * day; hemi.intensity = 0.4 + 0.24 * day;
  const warm = clamp(1 - Math.abs(gh - 18.3) / 1.6, 0, 1) + clamp(1 - Math.abs(gh - 6.8) / 1.2, 0, 1); sun.color.set('#fff3df').lerp(col('#ffb07a'), warm * 0.8);
  hemi.color.set(day > 0.3 ? 0xfff4e2 : 0x9aaee0);
  WIN.emissiveIntensity = (1 - day) * 0.95; LAMP.color.set(day < 0.35 ? 0xffe2a0 : 0xcfcfc8);
  seaM.color.set('#4fb8c8').lerp(col('#1e4f6a'), 1 - day); foamM.opacity = 0.35 + Math.sin(t / 900) * 0.15;
  return { gh, night: day < 0.3 };
}

// ---------- camera ----------
const camS = { tx: 0, ty: 0, tz: 60, dist: 520, yaw: 0.55, pitch: 0.85 }, camT = { ...camS };
let followI = -1, followMode = 'orbit', pose = null, fov = 42;
function applyCam() {
  if (pose) { camera.position.set(pose.p[0], pose.p[1], pose.p[2]); camera.lookAt(pose.l[0], pose.l[1], pose.l[2]); if (camera.fov !== pose.f) { camera.fov = pose.f; camera.updateProjectionMatrix(); } tgt = { x: pose.l[0], z: pose.l[2] }; shadowSize = clamp(Math.hypot(pose.p[0] - pose.l[0], pose.p[1] - pose.l[1], pose.p[2] - pose.l[2]) * 1.4, 50, 320); return; }
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (followI >= 0 && lastPos[followI * 4 + 2]) {
    const x = lastPos[followI * 4], z = lastPos[followI * 4 + 1], hd = lastPos[followI * 4 + 3];
    if (followMode === 'behind') { camT.tx = x + Math.sin(hd) * 3; camT.tz = z + Math.cos(hd) * 3; camT.ty = 1.4; let dy = (hd + Math.PI) - camT.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); camT.yaw += dy * 0.06; camT.dist = Math.min(camT.dist, 12); camT.pitch = Math.min(camT.pitch, 0.32); }
    else { camT.tx = x; camT.tz = z; camT.ty = 1.2; }
  }
  for (const k in camS) camS[k] = lerp(camS[k], camT[k], k === 'yaw' ? 0.1 : 0.12);
  const cp = Math.cos(camS.pitch);
  camera.position.set(camS.tx + Math.sin(camS.yaw) * camS.dist * cp, camS.ty + camS.dist * Math.sin(camS.pitch), camS.tz + Math.cos(camS.yaw) * camS.dist * cp);
  const gy = Math.max(S.height(camera.position.x, camera.position.z), -0.5) + 1.3; if (camera.position.y < gy) camera.position.y = gy;
  { const cp = camera.position, inside = () => { const b = blockAtXZ(cp.x, cp.z); if (!b || !b.mesh || b.use === 'park') return null; const g = b.mesh.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; return cp.x > bb.min.x - 1 && cp.x < bb.max.x + 1 && cp.z > bb.min.z - 1 && cp.z < bb.max.z + 1 && cp.y < bb.max.y + 2 ? bb : null; };
    let bb = inside(); for (let k = 0; k < 6 && bb; k++) { cp.x = camS.tx + (cp.x - camS.tx) * 0.72; cp.y = camS.ty + (cp.y - camS.ty) * 0.72; cp.z = camS.tz + (cp.z - camS.tz) * 0.72; if (Math.hypot(cp.x - camS.tx, cp.z - camS.tz) < 3) break; bb = inside(); }
    if (bb) cp.y = bb.max.y + 2; }
  camera.lookAt(camS.tx, camS.ty, camS.tz); tgt = { x: camS.tx, z: camS.tz }; shadowSize = clamp(camS.dist * 1.1, 45, 300);
}
const BIDX = new Map(); S.blocks.forEach(b => BIDX.set(b.i * 100 + b.j, b));
const blockAtXZ = (x, z) => { const b = BIDX.get(Math.floor((x - S.GMIN) / S.BS) * 100 + Math.floor((z - S.GMIN) / S.BS)); return b && b.use === 'civic2' ? S.blocks.find(o => o.use === 'civic' && o.civ === b.civ) : b; };
const ptr = new Map(); let moved = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); moved = 0; pose = null; });
canvas.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy);
  if (ptr.size === 1) { if (p.b === 2 || e.shiftKey || followMode === 'behind') { camT.yaw -= dx * 0.006; camT.pitch = clamp(camT.pitch + dy * 0.004, 0.05, 1.45); }
    else { const k = camT.dist / 650, cs = Math.cos(camT.yaw), sn = Math.sin(camT.yaw); camT.tx -= (dx * cs + dy * sn) * k; camT.tz -= (-dx * sn + dy * cs) * k; if (moved > 6) { followI = -1; followMode = 'orbit'; } } }
  else if (ptr.size === 2) { const o = [...ptr.values()].find(q => q !== p); const d0 = Math.hypot(p.x - o.x, p.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y);
    camT.dist = clamp(camT.dist * d0 / Math.max(1, d1), 5, 900); const a0 = Math.atan2(p.y - o.y, p.x - o.x), a1 = Math.atan2(e.clientY - o.y, e.clientX - o.x); camT.yaw -= (a1 - a0);
    camT.pitch = clamp(camT.pitch + ((e.clientY - p.y) / 2) * 0.004, 0.05, 1.45); }
  p.x = e.clientX; p.y = e.clientY;
});
const endP = e => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (p && moved < 8 && !ptr.size) pick(e.clientX, e.clientY); };
canvas.addEventListener('pointerup', endP); canvas.addEventListener('pointercancel', e => ptr.delete(e.pointerId)); canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); pose = null; camT.dist = clamp(camT.dist * Math.exp(e.deltaY * 0.0012), 5, 900); if (camT.dist < 60) camT.pitch = Math.min(camT.pitch, 0.25 + camT.dist / 120); }, { passive: false });
const ray = new T3.Raycaster();
function pick(cx, cy) {
  const rc = canvas.getBoundingClientRect(); ray.setFromCamera(new T3.Vector2((cx - rc.left) / rc.width * 2 - 1, -(cy - rc.top) / rc.height * 2 + 1), camera);
  let best = -1, bd = 1; const o = ray.ray.origin, d = ray.ray.direction;
  const N = Math.min(S.N, MAXP); for (let i = 0; i < N; i++) { if (!lastPos[i * 4 + 2]) continue; const wx = lastPos[i * 4] - o.x, wy = 1.1 - o.y, wz = lastPos[i * 4 + 1] - o.z, tt = wx * d.x + wy * d.y + wz * d.z; if (tt < 0) continue;
    const ex = wx - d.x * tt, ey = wy - d.y * tt, ez = wz - d.z * tt, th = Math.max(1.1, tt * 0.011), q = (ex * ex + ey * ey + ez * ez) / (th * th); if (q < bd) { bd = q; best = i; } }
  if (best >= 0) { API.select(best); return; }
  const hits = ray.intersectObjects(S.blocks.flatMap(b => [b.mesh, ...(b.tex || [])].filter(Boolean))); if (hits.length) window.TI_UI?.buildingCard(buildingInfo(hits[0].object.userData.block, hits[0].point));
}

// ---------- labels (white bubbles like name tags) ----------
const labelsEl = document.getElementById('labels'); const pool = [];
const label = n => { if (!pool[n]) { const d = document.createElement('div'); d.className = 'tag'; d.innerHTML = '<b></b><i></i><u></u>'; labelsEl.appendChild(d); pool[n] = d; } return pool[n]; };
const pv = new T3.Vector3(); let selected = -1, labelOnly = null; const ME = { name: '' }; let labelsOn = true;
function updateLabels(t) {
  const W = canvas.clientWidth, Hh = canvas.clientHeight; let used = 0; const cand = [], camd = pose ? 40 : camS.dist;
  if (labelOnly) { for (const k in labelOnly) { const i = +k; if (!lastPos[i * 4 + 2]) continue; pv.set(lastPos[i * 4], CHAR ? 2.6 : 2.85, lastPos[i * 4 + 1]).project(camera); if (pv.z < 1) cand.push([-1, i, pv.x, pv.y]); } }
  else for (let n = 0; n < visCount; n++) {
    const i = visIdx[n], imp = i === selected || i === followI || (ME.name && S.R[i].u.toLowerCase() === ME.name);
    if (!labelsOn && !bubOn[i] && !imp) continue;
    const x = lastPos[i * 4], z = lastPos[i * 4 + 1], d = Math.hypot(camera.position.x - x, camera.position.z - z, camera.position.y);
    if (!imp && (d > 95 || camd > 170)) continue;
    pv.set(x, CHAR ? 2.6 : 2.85, z).project(camera); if (pv.z > 1 || Math.abs(pv.x) > 1.05 || Math.abs(pv.y) > 1.05) continue;
    cand.push([imp ? -1 : d, i, pv.x, pv.y]);
  }
  cand.sort((a, b) => a[0] - b[0]); const boxes = []; const lim = camd < 40 ? 26 : 16;
  for (let k = 0; k < cand.length && used < lim; k++) {
    const [d, i, x, y] = cand[k], r = S.R[i], sx = (x * 0.5 + 0.5) * W, sy = (-y * 0.5 + 0.5) * Hh, bw = Math.max(r.u.length, r.job.length) * 6.6 + 18;
    if (d >= 0 && boxes.some(b => Math.abs(b[0] - sx) < (b[2] + bw) / 2 && Math.abs(b[1] - sy) < 34)) continue; boxes.push([sx, sy, bw]);
    S.state(i, simT, st); const el = label(used++), sc = clamp(60 / Math.max(20, d), 0.7, 1.15);
    el.style.transform = `translate(${sx}px,${sy}px) translate(-50%,-100%) scale(${d < 0 ? 1 : sc})`;
    el.children[0].textContent = labelOnly && labelOnly[i] ? labelOnly[i] : '@' + r.u; el.children[1].textContent = TT(r.job); el.children[2].textContent = st.bubble ? TT(st.bubble) : '';
    el.className = 'tag' + (i === selected ? ' sel' : '') + (ME.name && r.u.toLowerCase() === ME.name ? ' me' : '') + (st.bubble ? ' bub' : '') + (!labelsOn && !labelOnly && !(i === selected || i === followI) ? ' bo' : ''); el.style.display = '';
  }
  for (let k = used; k < pool.length; k++) pool[k].style.display = 'none';
}
const ring = new T3.Mesh(new T3.RingGeometry(0.7, 1.05, 28).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ color: 0xffd23f })); ring.visible = false; scene.add(ring);

// ---------- API ----------
let simT = Date.now(), speed = 1, live = true;
const KIND = { house: 'Detached house', apt: 'Apartment building', tower: 'Residential tower', down: 'Shop' };
function shiftOf(i) { const r = S.R[i], o = ((r.s % 120) / 60) - 1, j = S.jobOf(i)[0], guard = j === 'Lifeguard'; return guard ? [11, 20] : j === 'Pilot' || j === 'Flight Attendant' ? [7 + o * 0.3, 15.5 + o] : [7.5 + o, 15.5 + o]; }
function info(i) {
  if (i < 0 || i >= S.N) return null; S.computeEvent(simT); const r = S.R[i], s = S.state(i, simT, {}), W = S.workplace(i, simT), el = S.election, p = S.partyOf(i), H = S.homeSpot(i, simT), wp = S.workSpot(i, simT);
  const gh = (S.gtime(simT) % 1) * 24, [a, b] = shiftOf(i), hol = (Math.floor(S.gtime(simT)) + (r.s % 6)) % 6 === 0;
  const chip = !s.here ? 'On the train' : s.act ? 'In a story!' : s.where === 'home' ? (s.stat === 'Sleeping' ? 'Sleeping' : 'At home') : s.where === 'work' ? 'At work' : 'Out and about';
  const story = s.act ? S.story.describe(s.act) : null;
  return { i, u: r.u, job: r.job, here: s.here, stat: s.stat, chip, home: H.txt, homePos: { x: H.x, z: H.z }, workPos: { x: wp.x, z: wp.z },
    work: W.k === 'site' ? (W.waiting ? `Construction site (until ${W.waiting} opens)` : 'Construction sites') : W.k === 'shop' ? `The ${S.SHOPN[W.shop.type]} downtown` : S.CIV[W.k].n,
    shift: { start: a, end: b, now: gh, off: hol, frac: clamp((gh - a) / (b - a), 0, 1) }, note: S.story.note(i), story,
    arrived: r.t, party: el && p >= 0 ? S.PARTIES[p] : null, cand: el ? el.cand.indexOf(i) : -1, isMe: ME.name === r.u.toLowerCase(), verified: !!r.v, dog: S.hasDog(i) };
}
function buildingInfo(b, pt) {
  if (!b) return null; const items = blockItems.get(b), t = simT, civ = items.find(x => x.kind === 'civ') || (b.use === 'civic2' ? { k: b.civ } : null);
  if (civ) { const c = S.CIV[civ.k], p = S.civProg(civ.k, t), staff = []; for (let i = 0; i < S.N && staff.length < 12; i++) if (S.jobOf(i)[1] === civ.k && S.R[i].t <= t) staff.push(S.R[i].u);
    const rows = []; if (civ.k === 'hotel') { let g = 0; const pop = S.popAt(t); for (let i = 0; i < pop; i += 1) { const h = S.homeOf(i); if (h < 0 || S.homeProg(h, t) < 1) g++; } rows.push(['Rooms', '5,000'], ['Guests', g.toLocaleString(window.TI_NUMLOC || 'en')], ['Free rooms', Math.max(0, 5000 - g).toLocaleString(window.TI_NUMLOC || 'en')]); }
    return { title: c.n, sub: p >= 1 ? 'Open' : p > 0 ? `Under construction · ${Math.round(p * 100)}%` : `Unlocks at ${c.pop.toLocaleString(window.TI_NUMLOC || 'en')} residents`, people: staff, label: 'Works here', rows, pos: S.spot(civ.k) }; }
  let hs = S.homes.map((h, k) => [h, k]).filter(([h]) => h.b === b);
  if (!hs.length) { const sh = S.commerce.filter(h => h.b === b); if (sh.length) { const h = pt ? sh.reduce((a, c) => Math.hypot(c.x - pt.x, c.z - pt.z) < Math.hypot(a.x - pt.x, a.z - pt.z) ? c : a) : sh[0]; return { title: S.SHOPN[h.shop][0].toUpperCase() + S.SHOPN[h.shop].slice(1), sub: S.blockProg(b, t) >= 1 ? 'Open · downtown' : 'Under construction', people: [], label: '', rows: [], pos: { x: h.x, z: h.z } }; }
    return { title: 'Park', sub: 'Open to everyone', people: [], label: '', rows: [], pos: { x: b.x, z: b.z } }; }
  if (pt) hs.sort((A, B) => Math.hypot(A[0].x - pt.x, A[0].z - pt.z) - Math.hypot(B[0].x - pt.x, B[0].z - pt.z));
  const [H, k] = hs[0], p = S.homeProg(k, t), pop = S.popAt(t), ppl = [];
  const lo = S.prefix[k], hi = Math.min(S.prefix[k + 1], S.N); let living = 0; for (let i = lo; i < hi; i++) if (S.R[i].t <= t) { living++; if (ppl.length < 16) ppl.push(S.R[i].u); }
  const live = p >= 1 ? living : 0;
  return { title: KIND[H.kind], sub: H.addr.replace(/, Apt$/, '') + (p >= 1 ? '' : ` · under construction ${Math.round(p * 100)}%`), people: p >= 1 ? ppl : [], label: 'Lives here', rows: [['Total capacity', H.cap + ' people'], ['Living here', String(live)], ['Free', String(H.cap - live)]], pos: { x: H.x, z: H.z } };
}
const bc = S.bc, LH = (() => { const a = -2.15, r = S.coastR(a) - 10; return { x: Math.cos(a) * r, z: Math.sin(a) * r }; })();
const REGIONS = [
  ['Town Centre', () => ({ x: -20, z: -20, d: 150 })], ['Sunny Beach', () => ({ x: 0, z: 372, d: 170, pitch: 0.55, yaw: 0.15 })], ['Business District', () => ({ x: 100, z: -20, d: 150 })],
  ['West Garden Houses', () => ({ x: -230, z: 120, d: 190 })], ['North Apartments', () => ({ x: -60, z: -250, d: 180 })], ['East Towers', () => ({ x: 240, z: 60, d: 220 })],
  ['Tiny Isle Grand Hotel', () => ({ ...S.spot('hotel'), d: 95 })], ['Fishing Harbor', () => ({ ...S.spot('harbor'), d: 110 })], ['Airport', () => ({ x: 240, z: -520, d: 240, pitch: 0.7 })],
  ['Zoo', () => ({ ...S.spot('zoo'), d: 90 })], ['Fun Park', () => ({ ...S.spot('funpark'), d: 90 })], ['Stadium', () => ({ ...S.spot('stadium'), d: 110 })],
  ['Mango Farm', () => ({ ...S.spot('farm'), d: 120 })], ['Train Station', () => ({ ...st0, d: 110 })], ['Lighthouse', () => ({ ...LH, d: 90 })]
];
const HOOKS = [];
let dpr = Math.min(devicePixelRatio, LITE ? 1.25 : 2), dprMax = dpr, ft = 16, qT = 0;
const API = window.TI = {
  CFG, PARTIES: S.PARTIES, get t() { return simT; }, get live() { return live; },
  setResidents(l) { S.setResidents(l); precolor(); },
  setTime(t) { simT = t; live = false; }, setLive() { live = true; speed = 1; simT = Date.now(); }, setSpeed(s) { speed = s; live = false; },
  select(i, fly) { selected = i; if (fly) API.follow(i); window.TI_UI?.residentCard(info(i)); },
  follow(i, mode = 'orbit', o = {}) { followI = i; followMode = mode; pose = null; camT.dist = o.dist ?? (mode === 'behind' ? 9 : Math.min(camT.dist, 34)); camT.pitch = o.pitch ?? (mode === 'behind' ? 0.22 : Math.min(camT.pitch, 0.6)); if (o.yaw !== undefined) camT.yaw = o.yaw; window.TI_UI?.following(i); },
  // look along the nearest street so the camera never sits inside a building
  watchYaw(x, z) { const m = v => { const r = ((v - S.GMIN) % S.BS + S.BS) % S.BS; return Math.min(r, S.BS - r); }; const alongX = m(z) < m(x); const base = alongX ? Math.PI / 2 : 0; return base + (h01(Math.floor(x * 3 + z)) < 0.5 ? 0 : Math.PI) + 0.12; },
  watch(f) { if (!f) return; const yaw = API.watchYaw(f.x, f.z), d = Math.max(30, f.d || 40); if (f.i >= 0) API.follow(f.i, 'orbit', { dist: d, pitch: 0.62, yaw }); else API.flyTo(f.x, f.z, d, yaw, 0.62); },
  unfollow() { followI = -1; followMode = 'orbit'; window.TI_UI?.following(-1); },
  clearSel() { selected = -1; }, get selected() { return selected; }, get followed() { return followI; },
  info, stats: S.stats, find: S.find, byName: S.byName, story: S.story, cal: S.cal,
  setMe(n) { ME.name = (n || '').toLowerCase(); }, setOverride(n, o) { S.override[n.toLowerCase()] = o; },
  drown(i) { S.forceDrown(i, simT); },
  cam: camT, camNow: camS, flyTo(x, z, d, yaw, pitch, ty = 0) { followI = -1; followMode = 'orbit'; pose = null; camT.tx = x; camT.tz = z; camT.ty = ty; if (d) camT.dist = d; if (yaw !== undefined) camT.yaw = yaw; if (pitch !== undefined) camT.pitch = pitch; window.TI_UI?.following(-1); },
  regions: REGIONS.map(r => r[0]),
  regionInfo() { const RC = [null, 'beach', null, null, null, null, 'hotel', 'harbor', 'airport', 'zoo', 'funpark', 'stadium', 'farm', 'station', null], t = simT;
    return REGIONS.map((r, k) => { const c = RC[k]; if (c) return { n: r[0], open: S.civProg(c, t) > 0, pop: S.CIV[c].pop };
      if (k === 0 || k === 14) return { n: r[0], open: true, pop: 0 };
      const f = r[1](), R = f.d * 0.8; let n = 0; for (let h = 0; h < S.homes.length && !n; h++) { const H = S.homes[h]; if (Math.hypot(H.x - f.x, H.z - f.z) < R && S.homeProg(h, t) > 0) n++; }
      for (let h = 0; h < S.commerce.length && !n; h++) { const H = S.commerce[h]; if (Math.hypot(H.x - f.x, H.z - f.z) < R && S.blockProg(H.b, t) > 0) n++; }
      return { n: r[0], open: n > 0, pop: 0 }; }); },
  goRegion(k) { const r = REGIONS[k][1](); API.flyTo(r.x, r.z, r.d, r.yaw, r.pitch ?? 0.8); },
  snapCam() { Object.assign(camS, camT); }, pose(p, l, f = 42) { pose = { p, l, f }; }, clearPose() { pose = null; },
  spot: S.spot, stageSpot: S.stageSpot, towerPos: S.towerPos, beachZ: S.beachZ, height: S.height, station: st0, homeOf: i => S.homes[S.homeOf(i)],
  bird: k => birdState[k], birdAt: (k, t) => birdPos(k, t), posOf: i => ({ x: lastPos[i * 4], z: lastPos[i * 4 + 1], vis: !!lastPos[i * 4 + 2], hd: lastPos[i * 4 + 3] }), state: (i, t) => S.state(i, t ?? simT, {}), event: () => S.computeEvent(simT),
  labels(on) { labelsOn = on; }, get labelsOn() { return labelsOn; }, labelOnly(m) { labelOnly = m; },
  setLite(on) { LITE = on; renderer.shadowMap.enabled = !on; sun.castShadow = !on; dprMax = dpr = Math.min(devicePixelRatio, on ? 1.25 : 2); renderer.setPixelRatio(dpr); scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }, get lite() { return LITE; },
  photo() { const hide = labelsEl.style.display; frame(performance.now(), true); return canvas.toDataURL('image/jpeg', 0.92); },
  get fps() { return 1000 / ft; }, perf: { people: 0, hooks: 0, render: 0, total: 0 },
  frame, render: () => frame(0, true), S,
  _: { T3, scene, camera, renderer, GB, SB, MAT, WIN, LAMP, BOX, CYL, CYL6, CONE, SPH, HALF, PYR, PRISMG, TORUS, col, CC, geoOf, sign, signMat: SIGNMAT, hooks: HOOKS, blocks: S.blocks, CARC, lastPos, win, parked }
};

// ---------- main loop ----------
let lastF = performance.now(), cityT = 0;
function resize() { const w = canvas.clientWidth, h = canvas.clientHeight, pr = renderer.getPixelRatio(); if (canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr)) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } }
function frame(now, manual) {
  const dt = manual ? 0 : Math.min(100, now - lastF); lastF = now;
  if (!manual) { if (live) simT = Date.now(); else simT += dt * speed; ft = ft * 0.95 + Math.max(dt, 1) * 0.05; }
  if (!manual && !window.TI_FILM && now - qT > 2500) { qT = now; const old = dpr; if (ft > 40 && dpr > 0.75) dpr = Math.max(0.75, dpr - 0.25); else if (ft < 22 && dpr < dprMax) dpr = Math.min(dprMax, dpr + 0.25); if (dpr !== old) renderer.setPixelRatio(dpr); budget = ft > 33 ? 2.5 : ft > 24 ? 4 : 6; }
  resize();
  if (manual || now - cityT > 500 || S.dirty) { updateCity(simT); cityT = now; }
  const skyNow = updateSky(simT); applyCam();
  const tr = S.trainX(simT); train.visible = tr.on; if (tr.on) train.position.set(tr.x, 1.2, st0.z - 16);
  S.computeEvent(simT);
  const pa = performance.now(); updatePeople(simT, manual); updateCars(simT, S.popAt(simT)); const pb = performance.now();
  updateBirds(simT); updateBoats(simT); turbines.forEach((r, k) => r.rotation.z = simT / (1400 + k * 90));
  for (const h of HOOKS) h(simT, skyNow, manual);
  if (selected >= 0 && lastPos[selected * 4 + 2]) { ring.visible = true; ring.position.set(lastPos[selected * 4], 0.06, lastPos[selected * 4 + 1]); } else ring.visible = false;
  const pc = performance.now(); renderer.render(scene, camera); const pd = performance.now(); updateLabels(simT);
  window.TI_UI?.tick(simT, skyNow, S.stats);
  if (!manual) { const P = API.perf; P.people = P.people * 0.9 + (pb - pa) * 0.1; P.hooks = P.hooks * 0.9 + (pc - pb) * 0.1; P.render = P.render * 0.9 + (pd - pc) * 0.1; P.total = P.total * 0.9 + (performance.now() - now) * 0.1; }
  if (!manual && !window.TI_FILM) requestAnimationFrame(frame);
}
window.TI_START = () => { (document.fonts?.ready || Promise.resolve()).then(makeSigns).catch(makeSigns); requestAnimationFrame(frame); };
}
