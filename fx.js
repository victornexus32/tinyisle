/* Tiny Isle v3 — story visuals: fire, smoke, water, sparks, confetti, vehicles with sirens, the plane,
   the plaza news screen, the TV studio, the CCTV camera and other props. Driven by the story engine. */
'use strict';
{
const TI = window.TI, S = TI.S, ST = S.story, X = TI._, T3 = X.T3, scene = X.scene, { GB, col, BOX, CYL, CONE, SPH, HALF, PRISMG } = X, GH = S.GH;
const { clamp, lerp, h01, hash } = S;
const _m = new T3.Matrix4(), _q = new T3.Quaternion(), _e = new T3.Euler(), _v = new T3.Vector3(), _s = new T3.Vector3();
const meshOf = (g, mat) => { const m = g.mesh(mat || X.MAT); return m; };

// ---------- particle pools ----------
function pool(geo, mat, n, shadow = false) { const m = new T3.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(T3.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = shadow; m.setColorAt(0, col('#fff')); m.count = 0; scene.add(m); return { m, n, k: 0 }; }
function put(P, x, y, z, sx, sy, sz, ry, c, rx = 0) { if (P.k >= P.n) return; _q.setFromEuler(_e.set(rx, ry, 0)); _m.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); P.m.setMatrixAt(P.k, _m); if (c) P.m.setColorAt(P.k, c); P.k++; }
const fin = P => { P.m.count = P.k; P.m.instanceMatrix.needsUpdate = true; if (P.m.instanceColor) P.m.instanceColor.needsUpdate = true; P.k = 0; };
const FLAME = pool(new T3.ConeGeometry(0.5, 1, 5).translate(0, 0.5, 0), new T3.MeshBasicMaterial({ color: 0xffffff }), 260);
const SMOKE = pool(new T3.IcosahedronGeometry(1, 0), new T3.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, depthWrite: false }), 240);
const DROP = pool(new T3.BoxGeometry(1, 1, 1), new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }), 900);
const CONF = pool(new T3.BoxGeometry(1, 0.05, 0.6), new T3.MeshBasicMaterial({ color: 0xffffff }), 400);
const FLAT = pool(new T3.CylinderGeometry(1, 1, 0.04, 24), new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false }), 20);
const DARK = pool(new T3.BoxGeometry(1, 1, 1), new T3.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.5, depthWrite: false }), 6);
const BEAM = pool(new T3.ConeGeometry(1, 1, 16, 1, true).translate(0, -0.5, 0), new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false, side: T3.DoubleSide }), 12);
const C = { fl: ['#ff4d00', '#ff8a00', '#ffc300', '#ff6a00'].map(col), sm: [col('#6b6b6b'), col('#8a8a8a'), col('#4a4a4a'), col('#a3a3a3')], water: col('#bfe8ff'), water2: col('#7fd0f5'), spark: [col('#fff6a8'), col('#ffd23f'), col('#ffffff')], conf: ['#e63946', '#ffd166', '#06d6a0', '#118ab2', '#f72585', '#ff9f1c', '#ffffff'].map(col), puddle: col('#6fc3e8'), beam: [col('#ff5fa2'), col('#5fd4ff'), col('#ffe45f')] };

// ---------- emoji sprites (hearts, stars, notes) ----------
function emojiTex(e) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); g.font = '48px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 32, 36); return new T3.CanvasTexture(cv); }
const EMO = {}; ['❤️', '⭐', '🎵', '💥', '💧'].forEach(e => EMO[e] = new T3.SpriteMaterial({ map: emojiTex(e), transparent: true, depthWrite: false }));
const sprites = []; for (let k = 0; k < 30; k++) { const s = new T3.Sprite(EMO['❤️']); s.visible = false; scene.add(s); sprites.push(s); }
let spN = 0; const sprite = (e, x, y, z, sc) => { const s = sprites[spN++]; if (!s) return; s.material = EMO[e]; s.position.set(x, y, z); s.scale.set(sc, sc, sc); s.visible = true; };

// ---------- vehicles ----------
const LIGHTR = new T3.MeshBasicMaterial({ color: 0xff2a2a }), LIGHTB = new T3.MeshBasicMaterial({ color: 0x2a6bff }), LIGHTW = new T3.MeshBasicMaterial({ color: 0xffffff }), LIGHTO = new T3.MeshBasicMaterial({ color: 0x555555 });
function vehicleModel(kind) {
  const grp = new T3.Group(), g = new GB(), lights = [];
  const wheels = (L, W) => { for (const [a, b] of [[-W, L], [W, L], [-W, -L], [W, -L]]) g.box(0.36, 0.8, 0.8, a, 0, b, '#1f1f1f'); };
  if (kind === 'fire') { g.box(2.5, 1.6, 7.8, 0, 0.45, 0, '#d62828'); g.box(2.4, 1.3, 2.2, 0, 2.05, 2.6, '#d62828'); g.box(2.3, 0.8, 0.1, 0, 2.35, 3.72, '#bfe3f5'); g.box(2.52, 0.18, 7.82, 0, 1.25, 0, '#ffffff'); g.box(2.0, 0.6, 5.2, 0, 2.05, -1.3, '#bdbdbd');
    for (let k = 0; k < 7; k++) g.box(1.3, 0.12, 0.12, 0, 2.5, -3.6 + k * 0.75, '#e0e0e0'); g.box(0.12, 0.2, 5.4, -0.6, 2.5, -1.3, '#e0e0e0'); g.box(0.12, 0.2, 5.4, 0.6, 2.5, -1.3, '#e0e0e0'); wheels(2.6, 1.2); }
  else if (kind === 'police') { g.box(2.0, 0.8, 4.4, 0, 0.35, 0, '#f4f4f4'); g.box(1.8, 0.65, 2.3, 0, 1.15, -0.2, '#1d3557'); g.box(1.85, 0.12, 2.4, 0, 1.8, -0.2, '#f4f4f4'); g.box(2.02, 0.25, 4.42, 0, 0.7, 0, '#1d3557'); wheels(1.4, 0.92); }
  else if (kind === 'van') { g.box(2.2, 2.2, 5.2, 0, 0.4, -0.2, '#f4f1ea'); g.box(2.1, 1.0, 1.3, 0, 0.4, 2.9, '#f4f1ea'); g.box(2.0, 0.9, 0.1, 0, 1.6, 2.35, '#bfe3f5'); g.box(2.22, 0.45, 5.22, 0, 1.2, -0.2, '#3d7ea6'); wheels(1.8, 1.02); }
  else { g.box(1.9, 0.75, 4.1, 0, 0.32, 0, '#ffffff'); g.box(1.7, 0.62, 2.2, 0, 1.07, -0.2, '#bcd6e2'); g.box(1.75, 0.12, 2.3, 0, 1.67, -0.2, '#ffffff'); wheels(1.3, 0.85); }
  const body = g.mesh(kind === 'car' || kind === 'van' ? new T3.MeshLambertMaterial({ vertexColors: true }) : X.MAT); grp.add(body); body.castShadow = true;
  if (kind !== 'car') { const y = kind === 'fire' ? 3.25 : kind === 'police' ? 1.95 : 2.7, z = kind === 'fire' ? 2.6 : kind === 'police' ? -0.2 : 1.6;
    for (const sx of [-1, 1]) { const m = new T3.Mesh(new T3.BoxGeometry(0.6, 0.28, 0.4), LIGHTO); m.position.set(sx * 0.4, y, z); grp.add(m); lights.push(m); } }
  grp.visible = false; scene.add(grp); return { grp, body, lights, kind };
}
const VPOOL = { fire: [vehicleModel('fire'), vehicleModel('fire')], police: [vehicleModel('police'), vehicleModel('police')], van: [vehicleModel('van'), vehicleModel('van')], car: [vehicleModel('car'), vehicleModel('car'), vehicleModel('car')] };
const CARC = X.CARC.map(c => col(c));

// ---------- the plane ----------
const plane = (() => { const g = new GB(); g.add(CYL, 0, 2.4, -9, '#f7f7f7', 0, 3.2, 19, 3.2, Math.PI / 2); g.add(CONE, 0, 2.4, 10, '#f7f7f7', 0, 3.2, 3, 3.2, Math.PI / 2); g.add(CONE, 0, 2.4, -9, '#f7f7f7', 0, 3.2, -3.4, 3.2, Math.PI / 2);
  g.box(24, 0.35, 4, 0, 2.0, -0.5, '#e8e8e8'); g.box(9, 0.3, 2.2, 0, 3.0, -10.5, '#e8e8e8'); g.box(0.35, 4.4, 3, 0, 4.2, -10.6, '#ff6b4a'); g.box(3.3, 0.5, 19, 0, 1.6, 0, '#ff6b4a');
  for (let k = 0; k < 12; k++) g.box(3.26, 0.45, 0.6, 0, 2.9, -6.5 + k * 1.3, '#4b7ba0'); g.box(2.2, 0.6, 0.2, 0, 3.0, 10.1, '#2b3a4f');
  for (const sx of [-1, 1]) { g.add(CYL, sx * 5.5, 1.1, 0.4, '#b0bec5', 0, 1.3, 3.2, 1.3, Math.PI / 2); g.box(0.25, 1.3, 0.25, sx * 1.4, 0, -1, '#555'); g.box(0.4, 0.6, 0.6, sx * 1.4, 0, -1, '#1f1f1f'); } g.box(0.25, 1.4, 0.25, 0, 0, 7.5, '#555');
  const m = g.mesh(); m.visible = false; scene.add(m); return m; })();
const TAXI = [[255, -533], [200, -533], [200, -560], [112, -560]];
function polyAt(pts, u) { let L = 0; const seg = []; for (let k = 1; k < pts.length; k++) { const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); seg.push(l); L += l; } let d = clamp(u, 0, 1) * L;
  for (let k = 0; k < seg.length; k++) { if (d <= seg[k] || k === seg.length - 1) { const f = seg[k] ? d / seg[k] : 0, a = pts[k], b = pts[k + 1]; return { x: lerp(a[0], b[0], f), z: lerp(a[1], b[1], f), hd: Math.atan2(b[0] - a[0], b[1] - a[1]) }; } d -= seg[k]; } }
function planeAt(t) {
  const P = ST.plane(t), y0 = 0.66, g = (t - P.dep) / GH, l = (t - P.land) / GH;
  if (l >= -0.25) { if (l < 0) { const u = (l + 0.25) / 0.25; return { x: lerp(-700, 118, u), y: lerp(150, y0, Math.pow(u, 1.6)), z: -560, hd: Math.PI / 2, pitch: -0.06 * (1 - u) }; }
    if (l < 0.12) { const u = l / 0.12, x = 118 + 182 * (1 - (1 - u) * (1 - u)); return { x, y: y0, z: -560, hd: Math.PI / 2 }; }
    if (l < 0.32) { const p = polyAt([[300, -560], [200, -560], [200, -533], [255, -533]], (l - 0.12) / 0.2); return { ...p, y: y0 }; }
    return { x: 255, y: y0, z: -533, hd: -Math.PI / 2 }; }
  if (g < 0) return { x: 255, y: y0, z: -533, hd: -Math.PI / 2, parked: true };
  if (g < 0.25) { const p = polyAt(TAXI, g / 0.25); return { ...p, y: y0 }; }
  if (g < 0.37) { const u = (g - 0.25) / 0.12, x = 112 + 250 * u * u; return { x, y: y0 + Math.max(0, x - 290) * 0.12, z: -560, hd: Math.PI / 2, pitch: x > 290 ? -0.12 : 0 }; }
  if (g < 0.62) { const u = (g - 0.37) / 0.25; return { x: lerp(362, 1300, u), y: lerp(8.6, 200, u), z: -560, hd: Math.PI / 2, pitch: -0.16 }; }
  return null;
}

// ---------- static props: plaza screen, studio, cart, net, CCTV, cat tree ----------
function screenCanvas(w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tex = new T3.CanvasTexture(cv); tex.anisotropy = 4; return { cv, g: cv.getContext('2d'), tex, txt: '' }; }
const SCR = screenCanvas(512, 288), STU = screenCanvas(512, 288);
function drawNews(sc, head, sub, live, cctv) {
  const key = head + '|' + sub + '|' + live + '|' + cctv; if (sc.txt === key) return; sc.txt = key; const g = sc.g, W = sc.cv.width, H = sc.cv.height;
  if (cctv) { g.fillStyle = '#1d2a22'; g.fillRect(0, 0, W, H); g.fillStyle = '#2e4236'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 2);
    g.fillStyle = '#5c7a62'; g.fillRect(80, 120, 360, 160); g.fillStyle = '#2b3a30'; for (const [x, w] of [[190, 36], [270, 36]]) { g.beginPath(); g.arc(x + w / 2, 128, 18, 0, 7); g.fill(); g.fillRect(x, 146, w, 70); }
    g.fillStyle = '#ff5050'; g.beginPath(); g.arc(30, 30, 9, 0, 7); g.fill(); g.font = 'bold 22px monospace'; g.fillStyle = '#e8ffe8'; g.fillText('REC  CAM 04', 48, 38); g.fillText('19:42:07', W - 140, 38); sc.tex.needsUpdate = true; return; }
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#14304f'); gr.addColorStop(1, '#0b1a2c'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = live ? '#d62828' : '#2f80d8'; g.fillRect(0, 0, W, 52); g.fillStyle = '#fff'; g.font = '700 30px Fredoka, "Trebuchet MS", sans-serif'; g.textBaseline = 'middle'; g.fillText(TT(live ? 'BREAKING NEWS' : 'ISLAND NEWS'), 18, 28);
  if (live) { g.fillStyle = '#fff'; g.beginPath(); g.arc(W - 70, 27, 8, 0, 7); g.fill(); g.fillText('LIVE', W - 56, 28); }
  g.fillStyle = '#fff'; let fs = 40; g.font = `700 ${fs}px Fredoka, "Trebuchet MS", sans-serif`;
  const words = head.split(' '), lines = []; let cur = ''; for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (g.measureText(tst).width > W - 40 && cur) { lines.push(cur); cur = w; } else cur = tst; } lines.push(cur);
  lines.slice(0, 3).forEach((l, k) => g.fillText(l, 20, 100 + k * 46));
  g.fillStyle = '#ffd166'; g.font = '700 22px Nunito, sans-serif'; g.fillText(sub.slice(0, 44), 20, H - 26); sc.tex.needsUpdate = true;
}
const screenMat = new T3.MeshBasicMaterial({ map: SCR.tex }), studioMat = new T3.MeshBasicMaterial({ map: STU.tex });
const plazaC = S.spot('plaza');
const screenGrp = (() => { const grp = new T3.Group(), g = new GB(); const x = plazaC.x, z = plazaC.z - 12.5;
  g.box(0.5, 9, 0.5, x - 5.4, 0, z, '#3d4650'); g.box(0.5, 9, 0.5, x + 5.4, 0, z, '#3d4650'); g.box(11.2, 6.6, 0.5, x, 3.3, z, '#1b1f24'); grp.add(g.mesh());
  const s = new T3.Mesh(new T3.PlaneGeometry(10.4, 5.85), screenMat); s.position.set(x, 6.6, z + 0.27); grp.add(s); scene.add(grp); return grp; })();
const studio = ST.studio, studioGrp = (() => { const grp = new T3.Group(), g = new GB(), x = studio.x, z = studio.z;
  g.box(26, 1.4, 20, x, -1.4, z, '#1d2b3a'); g.box(26, 0.05, 20, x, 0, z, '#26394f'); g.box(26, 11, 0.6, x, 0, z - 6, '#16324f'); for (const sx of [-1, 1]) g.box(0.6, 11, 14, x + sx * 13, 0, z + 1, '#122840');
  for (let k = 0; k < 9; k++) g.box(0.25, 11, 0.7, x - 12 + k * 3, 0, z - 5.6, '#1f456b'); g.box(26, 0.6, 20, x, 11, z, '#0e1d2e');
  g.box(4, 0.6, 3, x, 0, z + 1.2, '#2d4d70'); g.box(7, 1.25, 1.4, x, 0, z + 2.6, '#f4f1e6'); g.box(7.2, 0.12, 1.8, x, 1.25, z + 2.6, '#d62828'); g.box(6.8, 0.5, 0.06, x, 0.45, z + 3.32, '#2f80d8');
  for (const sx of [-1, 1]) { g.add(CYL, x + sx * 9, 0, z + 5, '#333', 0, 0.12, 3.4, 0.12); g.box(1.3, 0.8, 0.9, x + sx * 9, 3.4, z + 5, '#222'); }
  grp.add(g.mesh()); const sb = new X.SB(); X.sign(sb, 21, x, 0.75, z + 3.36, 5, 0.7, 0); grp.add(sb.mesh());
  const s = new T3.Mesh(new T3.PlaneGeometry(10, 5.6), studioMat); s.position.set(x, 5.6, z - 5.65); grp.add(s);
  scene.add(grp); return grp; })();
const staticG = new T3.Group(); scene.add(staticG); let staticSig = '';
const LED = new T3.Mesh(new T3.SphereGeometry(0.16, 8, 6), LIGHTR); scene.add(LED); LED.visible = false;
function zooCam() { const z = S.spot('zoo'), K = { x: z.x + 24, z: z.z - 15 }; return { x: K.x + 5, z: K.z + 5, K }; }
function buildStatic(t) {
  const sig = ['beach', 'park', 'zoo'].map(k => S.civDone(k, t) ? 1 : 0).join(''); if (sig === staticSig) return; staticSig = sig;
  staticG.children.forEach(m => m.geometry && m.geometry.dispose()); staticG.clear(); const g = new GB();
  if (S.civDone('beach', t)) { const c = S.iceCart(); g.box(3.2, 1.2, 1.6, c.x, 0.3, c.z, '#f7f3ea'); g.box(3.3, 0.3, 1.7, c.x, 1.5, c.z, '#ff8fab'); g.add(CYL, c.x, 1.5, c.z, '#ddd', 0, 0.1, 2.4, 0.1); g.add(CONE, c.x, 3.9, c.z, '#ff8fab', 0, 4.2, 0.9, 4.2); g.box(0.6, 0.6, 0.6, c.x + 1.8, 0, c.z, '#1f1f1f');
    for (const s of [-1, 1]) g.add(SPH, c.x + s * 0.9, 1.9, c.z, s > 0 ? '#ffe0a3' : '#ffb3c7', 0, 0.5, 0.5, 0.5);
    const v = S.volley(); g.box(0.15, 2.6, 0.15, v.x, 0, v.z - 4.4, '#f4f4f4'); g.box(0.15, 2.6, 0.15, v.x, 0, v.z + 4.4, '#f4f4f4'); g.box(0.04, 0.9, 8.8, v.x, 1.6, v.z, '#eaeaea'); g.box(0.05, 0.12, 8.8, v.x, 2.5, v.z, '#e63946');
    for (const [a, b, w, d] of [[0, -4.6, 16, 0.12], [0, 4.6, 16, 0.12], [-8, 0, 0.12, 9.2], [8, 0, 0.12, 9.2]]) g.box(w, 0.03, d, v.x + a, -0.05, v.z + b, '#ffffff'); }
  if (S.civDone('park', t)) { const p = S.spot('park'), x = p.x + 6, z = p.z - 6; g.add(CYL, x, 0, z, '#7a5a3c', 0, 0.9, 8, 0.9); g.add(SPH, x, 8.6, z, '#4f8f48', 0, 6, 4.6, 6); g.add(SPH, x + 1.5, 7.2, z + 1, '#5f9c50', 0, 4, 3.4, 4); g.box(0.5, 0.18, 2.4, x + 0.4, 6.6, z + 0.9, '#7a5a3c'); }
  if (S.civDone('zoo', t)) { const c = zooCam(); g.add(CYL, c.x, 0, c.z, '#555', 0, 0.2, 4.2, 0.2); const hd = Math.atan2(c.K.x - c.x, c.K.z - c.z); g.add(BOX, c.x + Math.sin(hd) * 0.4, 4.2, c.z + Math.cos(hd) * 0.4, '#e0e0e0', hd, 0.45, 0.4, 1.0, 0.4); }
  if (g.p.length) { const m = g.mesh(); staticG.add(m); }
}

// ---------- one-off props (models built once, moved around) ----------
const one = (build) => { const g = new GB(); build(g); const m = g.mesh(); m.visible = false; scene.add(m); return m; };
const FIN = one(g => g.add(PRISMG, 0, 0, 0, '#5f6a73', 0, 0.25, 1.6, 1.4));
const DOLPH = one(g => { g.add(SPH, 0, 0, 0, '#8fa3b0', 0, 1.2, 1.1, 3.4); g.add(CONE, 0, 0, 1.9, '#8fa3b0', 0, 0.5, 1, 0.5, Math.PI / 2); g.box(2.2, 0.15, 0.7, 0, -0.1, -1.9, '#7f939f'); g.add(PRISMG, 0, 0.4, 0, '#7f939f', 0, 0.2, 0.9, 1); });
const GULL = one(g => { g.box(0.4, 0.35, 1.2, 0, 0, 0, '#fafafa'); g.box(3, 0.06, 0.6, 0, 0.1, 0, '#e8e8e8'); g.box(0.12, 0.12, 0.3, 0, 0, 0.7, '#f2c230'); });
const BANANA = one(g => { g.add(BOX, 0, 0.05, 0, '#f6d32d', 0.4, 0.35, 0.1, 0.12); g.add(BOX, 0.15, 0.05, 0.08, '#f6d32d', -0.6, 0.2, 0.1, 0.12); });
const TRANSF = one(g => { g.box(2.2, 2.4, 1.6, 0, 0, 0, '#4a7c59'); g.box(2.3, 0.2, 1.7, 0, 2.4, 0, '#3b6347'); g.box(0.9, 0.5, 0.05, 0, 1.5, 0.82, '#f2c230'); });
const PODIUM = one(g => { g.box(1.4, 1.2, 0.9, 0, 0, 0, '#7b2d26'); g.box(1.6, 0.12, 1.1, 0, 1.2, 0, '#5b1f1a'); g.box(0.8, 0.5, 0.05, 0, 0.6, 0.46, '#f2c230'); g.box(9, 0.3, 5, 0, -0.3, -1, '#d62828'); });
const STAGE = one(g => { g.box(9, 1.3, 5, 0, 0, 0, '#3d3d3d'); g.box(9.6, 6.5, 0.3, 0, 1.3, -2.6, '#1b1f24'); for (const s of [-1, 1]) { g.box(0.3, 8, 0.3, s * 4.8, 0, -2.4, '#ddd'); g.box(1.2, 2.2, 1.2, s * 5.8, 0, 1.4, '#222'); } g.box(9.6, 0.5, 0.5, 0, 8, -2.4, '#ddd'); for (let k = 0; k < 5; k++) g.box(0.6, 0.4, 0.5, -3.2 + k * 1.6, 7.6, -2.1, '#ffd166'); });
const LADDER = one(g => { g.box(0.12, 1, 0.12, -0.35, 0, 0, '#c0c0c0'); g.box(0.12, 1, 0.12, 0.35, 0, 0, '#c0c0c0'); for (let k = 0; k < 10; k++) g.box(0.7, 0.03, 0.08, 0, k / 10, 0, '#c0c0c0'); });
const CATM = one(g => { g.box(0.24, 0.22, 0.46, 0, 0.12, 0, '#f28c28'); g.box(0.22, 0.2, 0.2, 0, 0.3, 0.26, '#f28c28'); g.box(0.05, 0.1, 0.05, 0.07, 0.44, 0.26, '#f28c28'); g.box(0.05, 0.1, 0.05, -0.07, 0.44, 0.26, '#f28c28'); g.box(0.04, 0.04, 0.34, 0, 0.3, -0.36, '#f28c28'); });
const CCTV2 = one(g => { g.add(CYL, 0, 0, 0, '#555', 0, 0.2, 4.2, 0.2); g.box(0.45, 0.4, 1.0, 0, 4.2, 0.4, '#e0e0e0'); });

// ---------- outage: switch windows off in a few blocks ----------
const WIN_OFF = new T3.MeshLambertMaterial({ vertexColors: true, color: 0x6c7a88 }); let dark = new Set();
function applyOutage(list) { const want = new Set(list); for (const k of dark) if (!want.has(k)) { const b = X.blocks[k]; if (b && b.win) b.win.material = X.WIN; } for (const k of want) { const b = X.blocks[k]; if (b && b.win) b.win.material = WIN_OFF; } dark = want; }

// ---------- per frame ----------
let newsKey = 0;
function update(t, sky) {
  buildStatic(t); spN = 0;
  const fx = ST.fx(), veh = ST.vehicles(), hide = [FIN, DOLPH, GULL, BANANA, TRANSF, PODIUM, STAGE, LADDER, CATM, CCTV2]; hide.forEach(m => m.visible = false);
  let outage = [], news = null;
  for (const f of fx) {
    switch (f.k) {
      case 'fire': for (let k = 0; k < 90; k++) { const a = h01(k * 7 + 1), b = h01(k * 13 + 5), ph = ((t / (420 + k * 7)) + h01(k)) % 1, roof = k < 55;
          const sz = (roof ? 1.3 + 2.2 * b : 0.8 + 1.1 * b) * f.s * (1 - ph * 0.55), y = roof ? f.top + ph * 3.2 : 1.4 + b * (f.top - 2.5) + ph * 1.4, z = roof ? f.z + (h01(k * 3) - 0.5) * 9 : f.z + f.face * 6.4;
          put(FLAME, f.x + (a - 0.5) * f.w, y, z, sz, sz * (1.7 + Math.sin(t / 90 + k) * 0.45), sz, k, C.fl[k % 4]); } break;
      case 'smoke': for (let k = 0; k < 40; k++) { const ph = ((t / 5200) + h01(k * 3)) % 1, s = (1.2 + ph * 5.5) * f.s; put(SMOKE, f.x + (h01(k) - 0.5) * 8 + ph * 9, f.y + ph * 34, f.z + (h01(k * 5) - 0.5) * 6 - ph * 4, s, s, s, k, C.sm[k % 4]); } break;
      case 'jet': { const [ax, ay, az] = f.a, [bx, by, bz] = f.b; for (let k = 0; k < 40; k++) { const u = ((t / 900) + k / 40) % 1, x = lerp(ax, bx, u), z = lerp(az, bz, u), y = lerp(ay, by, u) + Math.sin(u * Math.PI) * 3.2; put(DROP, x, y, z, 0.22, 0.22, 0.22, 0, k % 3 ? C.water : C.water2); } break; }
      case 'fountain': if (f.h > 0.2) for (let k = 0; k < 70; k++) { const u = ((t / 1100) + h01(k * 3)) % 1, a = h01(k) * 6.28, r = u * (1.2 + h01(k * 5) * 2.4), y = f.h * 4 * u * (1 - u) * (0.75 + h01(k * 9) * 0.5); put(DROP, f.x + Math.cos(a) * r, y, f.z + Math.sin(a) * r, 0.25, 0.32, 0.25, 0, k % 3 ? C.water : C.water2); } break;
      case 'puddle': put(FLAT, f.x, 0.06, f.z, f.r, 1, f.r * 0.8, 0, C.puddle); break;
      case 'sparks': for (let k = 0; k < 24; k++) { const u = ((t / 420) + h01(k)) % 1, a = h01(k * 3) * 6.28; put(DROP, f.x + Math.cos(a) * u * 2.2, f.y + u * 1.6 - u * u * 2.4, f.z + Math.sin(a) * u * 2.2, 0.12, 0.12, 0.12, 0, C.spark[k % 3]); } break;
      case 'confetti': for (let k = 0; k < 140; k++) { const u = ((t / 4200) + h01(k * 3)) % 1; put(CONF, f.x + (h01(k) - 0.5) * 16 + Math.sin(t / 500 + k) * 1.2, f.y + 2 - u * (f.y + 2), f.z + (h01(k * 7) - 0.5) * 12, 0.35, 1, 0.35, t / 300 + k, C.conf[k % 7], t / 260 + k); } break;
      case 'hearts': for (let k = 0; k < 5; k++) { const u = ((t / 2200) + k / 5) % 1; sprite('❤️', f.x + Math.sin(t / 400 + k) * 0.6, f.y + u * 3, f.z, 0.9 * (1 - u * 0.4)); } break;
      case 'stars': for (let k = 0; k < 4; k++) { const a = t / 300 + k * 1.57; sprite('⭐', f.x + Math.cos(a) * 1.4, f.y, f.z + Math.sin(a) * 1.4, 0.7); } break;
      case 'char': put(DARK, f.x, f.h / 2, f.z, f.w, f.h + 0.4, f.d, 0); break;
      case 'outage': outage = f.blocks; break;
      case 'news': news = f; break;
      case 'fin': FIN.visible = true; FIN.position.set(f.x, -1.1 + Math.sin(t / 300) * 0.1, f.z); FIN.rotation.y = f.hd; break;
      case 'dolphin': DOLPH.visible = true; DOLPH.position.set(f.x, -1 + Math.sin(f.u * Math.PI) * 5, f.z + f.u * 10); DOLPH.rotation.set(-Math.cos(f.u * Math.PI) * 0.9, 0, 0); break;
      case 'swoop': { GULL.visible = true; const u = f.u, y = 2.4 + Math.pow(Math.abs(u - 0.5) * 2, 2) * 14; GULL.position.set(f.x + (u - 0.5) * 30, y, f.z - 3 + (u - 0.5) * 8); GULL.rotation.y = Math.PI / 2; break; }
      case 'banana': BANANA.visible = true; BANANA.position.set(f.x, 0, f.z); break;
      case 'transformer': TRANSF.visible = true; TRANSF.position.set(f.x, 0, f.z); break;
      case 'podium': PODIUM.visible = true; PODIUM.position.set(f.x, 0, f.z); break;
      case 'stage': STAGE.visible = true; STAGE.position.set(f.x, 0, f.z); break;
      case 'lights': for (let k = 0; k < 3; k++) { const a = Math.sin(t / 700 + k * 2) * 0.5; put(BEAM, f.x - 3 + k * 3, 9.5, f.z - 2, 3.2, 10, 3.2, 0, C.beam[k], a); } break;
      case 'ladder': LADDER.visible = true; LADDER.position.set(f.a[0], f.a[1], f.a[2]); LADDER.scale.set(1, f.h, 1); LADDER.rotation.set(-0.12, 0, 0); break;
      case 'cat': CATM.visible = true; CATM.position.set(f.x, f.y, f.z); CATM.rotation.y = Math.sin(t / 700) * 0.6; if (f.meow && (t / 1500) % 2 < 1) sprite('🎵', f.x, f.y + 1.2, f.z, 0.6); break;
      case 'cctv': { if (!S.civDone('zoo', t)) { CCTV2.visible = true; CCTV2.position.set(f.x, 0, f.z); CCTV2.rotation.y = Math.atan2(f.look.x - f.x, f.look.z - f.z); } break; }
      case 'tree': break;
    }
  }
  applyOutage(outage);
  [FLAME, SMOKE, DROP, CONF, FLAT, DARK, BEAM].forEach(fin);
  for (let k = spN; k < sprites.length; k++) sprites[k].visible = false;
  // CCTV red light on the zoo camera
  if (S.civDone('zoo', t)) { const c = zooCam(); LED.visible = (t / 700) % 2 < 1; LED.position.set(c.x + Math.sin(Math.atan2(c.K.x - c.x, c.K.z - c.z)) * 0.95, 4.55, c.z + Math.cos(Math.atan2(c.K.x - c.x, c.K.z - c.z)) * 0.95); } else LED.visible = false;
  // vehicles
  const used = { fire: 0, police: 0, van: 0, car: 0 }; const flash = (t / 260) % 2 < 1;
  for (const v of veh) { const P = VPOOL[v.k]; if (!P) continue; const V = P[used[v.k]++]; if (!V) continue; V.grp.visible = true; V.grp.position.set(v.x, 0.05, v.z); V.grp.rotation.y = v.hd || 0;
    if (v.k === 'car') V.body.material.color.copy(CARC[(v.color || 0) % CARC.length]); else if (v.k === 'van') V.body.material.color.set(v.color || '#ffffff');
    V.lights.forEach((l, k) => l.material = !v.siren ? (v.k === 'van' ? (flash ? LIGHTO : X.LAMP) : LIGHTO) : v.k === 'police' ? ((k === 0) === flash ? LIGHTR : LIGHTB) : ((k === 0) === flash ? LIGHTR : LIGHTW)); }
  for (const k in VPOOL) VPOOL[k].forEach((V, j) => { if (j >= used[k]) V.grp.visible = false; });
  ST.sirens = veh.filter(v => v.siren).map(v => ({ x: v.x, z: v.z }));
  // plane
  const air = S.civDone('airport', t), pa = air ? planeAt(t) : null; plane.visible = !!pa; if (pa) { plane.position.set(pa.x, pa.y, pa.z); plane.rotation.set(pa.pitch || 0, pa.hd, 0, 'YXZ'); }
  // news screens: breaking news during a story, otherwise the latest headline
  if (news) { drawNews(SCR, news.text, news.sub, true, false); drawNews(STU, news.text, news.sub, true, true); }
  else if ((t / 4000 | 0) !== newsKey) { newsKey = t / 4000 | 0; const L = ST.list(t - 8 * GH, t, { minor: false }).filter(x => x.t0 < t); const last = L[L.length - 1];
    if (last) drawNews(SCR, last.title, (t < last.t1 ? TT('Happening now') + ' · ' : '') + new Date(last.t0).toLocaleDateString(TT('en-GB'), { day: 'numeric', month: 'short' }), t < last.t1, false);
    else { const s = S.stats(t); drawNews(SCR, TT('Population') + ' ' + s.pop.toLocaleString(window.TI_NUMLOC || 'en'), TT('Next train 21:00 · follow') + ' ' + S.CFG.ACCOUNT, false, false); }
    drawNews(STU, TT('Island News'), TT('Good morning, Tiny Isle'), false, false); }
}
X.hooks.push(update);
// Sirens for the sound engine and the plaza screen for the camera
TI.fxInfo = { screen: { x: plazaC.x, z: plazaC.z - 12.5 }, studio, planeAt, zooCam };
}
