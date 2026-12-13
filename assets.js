/* Tiny Isle — loads the CC0 3D models (Kenney, KayKit) once and bakes them into plain geometries
   the renderer can merge and instance. Result: window.TI_ASSETS. */
(function () {
'use strict';
const T3 = THREE;
const KK = ['building_A', 'building_B', 'building_C', 'building_D', 'building_E', 'building_F', 'building_G', 'building_H', 'car_sedan', 'car_taxi', 'car_hatchback', 'car_stationwagon', 'car_police', 'streetlight', 'bench', 'bush', 'firehydrant', 'trash_A', 'dumpster'];
const KN = ['skyscraper_a', 'skyscraper_b', 'skyscraper_c', 'tree_oak', 'tree_fat', 'tree_pine', 'tree_palm', 'digger', 'fence'];
const CH = ['mini_male_a', 'mini_male_b', 'mini_male_c', 'mini_male_d', 'mini_male_e', 'mini_male_f', 'mini_female_a', 'mini_female_b', 'mini_female_c', 'mini_female_d', 'mini_female_e', 'mini_female_f'];
const loader = new T3.GLTFLoader(); if (window.MeshoptDecoder) loader.setMeshoptDecoder(window.MeshoptDecoder);
const load = url => new Promise((ok, no) => loader.load(url, ok, undefined, no));
const NORM = a => { if (!a.normalized) return 1; const A = a.array; return A instanceof Int8Array ? 127 : A instanceof Uint8Array ? 255 : A instanceof Int16Array ? 32767 : A instanceof Uint16Array ? 65535 : 1; };
const f32 = (a, n) => { const out = new Float32Array(a.count * n), d = NORM(a); for (let i = 0; i < a.count; i++) { out[i * n] = a.getX(i) / d; if (n > 1) out[i * n + 1] = a.getY(i) / d; if (n > 2) out[i * n + 2] = a.getZ(i) / d; } return out; };
// one non-indexed geometry (position, normal, uv) in model space, with an optional vertex filter
function bake(mesh, M, keep) {
  const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, idx = g.index;
  const pos = f32(P, 3), nor = N ? f32(N, 3) : null, uv = U ? f32(U, 2) : null, nm = new T3.Matrix3().getNormalMatrix(M), v = new T3.Vector3();
  const P2 = [], N2 = [], U2 = []; const cnt = idx ? idx.count : P.count;
  for (let t = 0; t < cnt; t += 3) { const tri = [0, 1, 2].map(k => idx ? idx.getX(t + k) : t + k); if (keep && !keep(tri[0])) continue;
    for (const i of tri) { v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(M); P2.push(v.x, v.y, v.z);
      if (nor) { v.set(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]).applyMatrix3(nm).normalize(); N2.push(v.x, v.y, v.z); } else N2.push(0, 1, 0);
      if (uv) U2.push(uv[i * 2], uv[i * 2 + 1]); else U2.push(0, 0); } }
  const o = new T3.BufferGeometry(); o.setAttribute('position', new T3.Float32BufferAttribute(P2, 3)); o.setAttribute('normal', new T3.Float32BufferAttribute(N2, 3)); o.setAttribute('uv', new T3.Float32BufferAttribute(U2, 2)); return o;
}
function merge(list) { const cat = (k, n) => { let len = 0; for (const g of list) len += g.attributes[k].array.length; const a = new Float32Array(len); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } return new T3.BufferAttribute(a, n); };
  const o = new T3.BufferGeometry(); o.setAttribute('position', cat('position', 3)); o.setAttribute('normal', cat('normal', 3)); o.setAttribute('uv', cat('uv', 2)); o.computeBoundingBox(); return o; }
function staticModel(gl) { gl.scene.updateMatrixWorld(true); const parts = []; let map = null;
  gl.scene.traverse(m => { if (m.isMesh) { parts.push(bake(m, m.matrixWorld)); if (!map && m.material && m.material.map) map = m.material.map; } });
  if (map) { map.encoding = T3.LinearEncoding; map.flipY = false; map.anisotropy = 4; }
  return { geo: merge(parts), map };
}
function charModel(gl) { gl.scene.updateMatrixWorld(true); const bones = {}; let map = null; const out = {};
  gl.scene.traverse(o => { if (o.isBone) bones[o.name] = new T3.Vector3().setFromMatrixPosition(o.matrixWorld); });
  const bucket = { 'leg-left': [], 'leg-right': [], torso: [], 'arm-left': [], 'arm-right': [], head: [] };
  gl.scene.traverse(m => { if (!m.isSkinnedMesh) return; if (!map && m.material.map) map = m.material.map;
    const sw = m.geometry.attributes.skinWeight, si = m.geometry.attributes.skinIndex, sk = m.skeleton;
    const dom = i => { const w = [sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)], b = [si.getX(i), si.getY(i), si.getZ(i), si.getW(i)]; return sk.bones[b[w.indexOf(Math.max(...w))]].name; };
    for (const part in bucket) { const p = bones[part] || new T3.Vector3(), bi = sk.bones.findIndex(b => b.name === part);
      const M = new T3.Matrix4().makeTranslation(-p.x, -p.y, -p.z); if (bi >= 0) M.multiply(sk.bones[bi].matrixWorld).multiply(sk.boneInverses[bi]).multiply(m.bindMatrix); else M.multiply(m.matrixWorld);
      const g = bake(m, M, i => dom(i) === part); if (g.attributes.position.count) bucket[part].push(g); } });
  for (const part in bucket) out[part] = bucket[part].length ? merge(bucket[part]) : null;
  if (map) { map.encoding = T3.LinearEncoding; map.flipY = false; }
  const hb = out.head ? out.head.boundingBox : null;
  return { parts: out, joints: bones, map, headTop: (bones.head ? bones.head.y : 0.34) + (hb ? hb.max.y : 0.3) };
}
window.TI_ASSETS_READY = (async () => {
  const A = { kk: {}, kn: {}, ch: [] };
  await Promise.all([
    ...KK.map(async n => { A.kk[n] = staticModel(await load('models/' + n + '.gltf')); }),
    ...KN.map(async n => { A.kn[n] = staticModel(await load('models/' + n + '.glb')); }),
    ...CH.map(async (n, k) => { A.ch[k] = Object.assign(charModel(await load('models/' + n + '.glb')), { name: n }); })
  ]);
  A.kkMap = A.kk.building_A.map;
  window.TI_ASSETS = A; return A;
})().catch(e => { console.error('assets', e); window.TI_ASSETS = null; return null; });
})();
