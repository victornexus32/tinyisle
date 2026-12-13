/* Tiny Isle v2 — core: island plan + deterministic life simulation.
   Every device computes the same island from (residents list, clock). No server tick needed.
   1 game day = 1 real hour; the clock is shifted so the 21:00 (Istanbul) train arrives at sunset. */
'use strict';
const TI2 = window.TI2 = {};
{
const CFG = TI2.CFG = window.TI_CFG = {
  DAY: 3600e3, PHASE: 0.75,
  EPOCH: Date.UTC(2026, 11, 1, 0, 0, 0),
  TRAIN_UTC_H: 18, ELECTION_POP: 10000, CAMPAIGN_MS: 7 * 864e5,
  R: 425, ACCOUNT: '@tiny.isle'
};
const clamp = TI2.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = TI2.lerp = (a, b, t) => a + (b - a) * t;
TI2.smooth = t => t * t * (3 - 2 * t);
function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return n >>> 0; }
const h01 = n => hash(n) / 4294967296;
function strHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
Object.assign(TI2, { hash, h01, strHash });
const gtime = TI2.gtime = t => (t - CFG.EPOCH) / CFG.DAY + CFG.PHASE;

// ---------- island shape & terrain ----------
const coastR = TI2.coastR = a => CFG.R + 12 * Math.sin(a * 3 + 1.3) + 8 * Math.sin(a * 7 + 0.4) + 4 * Math.sin(a * 13 + 2);
const coastAt = TI2.coastAt = (x, z) => coastR(Math.atan2(z, x));
function vnoise(x, z) { // smooth value noise
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const r = (a, b) => h01(Math.imul(a, 374761393) ^ Math.imul(b, 668265263));
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(r(xi, zi), r(xi + 1, zi), u), lerp(r(xi, zi + 1), r(xi + 1, zi + 1), u), v);
}
TI2.vnoise = vnoise;
// hills only outside the city ring, never on the beach (south), the station (west) or the harbor (east)
function height(x, z) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x), c = coastR(a);
  if (r > c) return -3 - (r - c) * 0.2;
  const edge = clamp((c - r) / 14, 0, 1);
  let h = 0;
  const ring = clamp((r - 300) / 60, 0, 1);
  const deg = a * 180 / Math.PI;
  const beach = deg > 40 && deg < 140, station = Math.abs(Math.abs(deg) - 180) < 14, harbor = deg > -62 && deg < -8;
  if (!beach && !station && !harbor) h = ring * (6 + 26 * vnoise(x / 70, z / 70)) * clamp((c - r) / 40, 0, 1);
  return h * edge + (edge - 1) * 2.5;
}
TI2.height = height;
const beachDeg = deg => deg > 48 && deg < 132;
TI2.isBeach = (x, z) => beachDeg(Math.atan2(z, x) * 180 / Math.PI);

// ---------- street grid ----------
const GMIN = -360, BS = 40, NB = 18;
const lineV = i => GMIN + BS * i, bc = i => GMIN + BS / 2 + BS * i;
const snapLine = v => clamp(Math.round((v - GMIN) / BS) * BS + GMIN, GMIN, -GMIN);
Object.assign(TI2, { GMIN, BS, NB, lineV, bc });
const H_NAMES = ['North', 'Lighthouse', 'Pine', 'Windmill', 'Hill', 'Orchard', 'Coral', 'Harbor', 'Market', 'Main', 'Shell', 'Palm', 'Sunset', 'Breeze', 'Pelican', 'Lagoon', 'Dune', 'Beach', 'Shore'];
const V_NAMES = ['Station', 'Cedar', 'Maple', 'Willow', 'Anchor', 'Kite', 'Lantern', 'Seagull', 'Mango', 'Central', 'Olive', 'Fig', 'Compass', 'Pearl', 'Starfish', 'Cove', 'Reef', 'Cliff', 'East'];
TI2.streetName = (h, k) => (h ? H_NAMES[k] + ' Street' : V_NAMES[k] + ' Avenue');

const CIVIC = TI2.CIVIC = [
  { k: 'plaza', n: 'Town Square', pop: 0, dur: 0, b: [8, 8] },
  { k: 'camp', n: 'Welcome Camp', pop: 0, dur: 0, b: [1, 8] },
  { k: 'station', n: 'Tiny Isle Station', pop: 0, dur: 0, custom: true },
  { k: 'park', n: 'Palm Park', pop: 10, dur: 1.5, b: [8, 9] },
  { k: 'cafe', n: 'Seashell Café', pop: 25, dur: 1.5, b: [9, 8], lot: 0 },
  { k: 'beach', n: 'Sunny Beach', pop: 0, dur: 0, custom: true },
  { k: 'market', n: 'Corner Market', pop: 70, dur: 2, b: [9, 8], lot: 1 },
  { k: 'school', n: 'Tiny Isle School', pop: 100, dur: 4, b: [10, 10] },
  { k: 'office1', n: 'Lagoon Tower', pop: 150, dur: 5, b: [10, 8] },
  { k: 'hospital', n: 'Island Hospital', pop: 250, dur: 6, b: [11, 7] },
  { k: 'farm', n: 'Mango Farm', pop: 300, dur: 3, custom: true },
  { k: 'restaurant', n: 'Driftwood Grill', pop: 400, dur: 3, b: [9, 8], lot: 2 },
  { k: 'police', n: 'Police Station', pop: 500, dur: 4, b: [7, 7] },
  { k: 'fire', n: 'Fire Station', pop: 600, dur: 4, b: [6, 8] },
  { k: 'townhall', n: 'Town Hall', pop: 1000, dur: 8, b: [8, 7] },
  { k: 'office2', n: 'Coral Business Center', pop: 1500, dur: 8, b: [11, 8] },
  { k: 'harbor', n: 'Fishing Harbor', pop: 2500, dur: 8, custom: true },
  { k: 'office3', n: 'Isle Media Tower', pop: 3000, dur: 10, b: [12, 8] },
  { k: 'stadium', n: 'Tiny Isle Stadium', pop: 5000, dur: 16, b: [8, 4], b2: [9, 4] },
  { k: 'funpark', n: 'Seaside Fun Park', pop: 6000, dur: 12, b: [6, 10] },
  { k: 'mall', n: 'Breeze Mall', pop: 7000, dur: 12, b: [11, 10] },
  { k: 'museum', n: 'Art Museum', pop: 8500, dur: 12, b: [7, 10] },
  { k: 'hotel', n: 'Tiny Isle Grand Hotel', pop: 1000, dur: 10, b: [8, 15], b2: [9, 15], hotel: true },
  { k: 'zoo', n: 'Tiny Isle Zoo', pop: 4000, dur: 10, b: [6, 12], b2: [7, 12] },
  { k: 'airport', n: 'Tiny Isle Airport', pop: 2000, dur: 12, custom: true },
  { k: 'stage', n: 'Election Stages', pop: 10000, dur: 3, custom: true }
];
const CIV = TI2.CIV = {}; CIVIC.forEach(c => CIV[c.k] = c);
const JOBS = TI2.JOBS = [ // name, workplace, mode
  ['Builder', 'site', 'area'], ['Lifeguard', 'beach', 'guard'], ['Barista', 'cafe', 'in'], ['Baker', 'shops', 'in'],
  ['Chef', 'restaurant', 'in'], ['Shopkeeper', 'market', 'in'], ['Teacher', 'school', 'in'], ['Doctor', 'hospital', 'in'],
  ['Nurse', 'hospital', 'in'], ['Police Officer', 'police', 'patrol'], ['Firefighter', 'fire', 'in'], ['Fisher', 'harbor', 'area'],
  ['Farmer', 'farm', 'area'], ['Gardener', 'park', 'area'], ['Street Artist', 'plaza', 'area'], ['Musician', 'plaza', 'area'],
  ['Developer', 'office1', 'in'], ['Designer', 'office1', 'in'], ['Accountant', 'office2', 'in'], ['Lawyer', 'office2', 'in'],
  ['Marketer', 'office2', 'in'], ['Journalist', 'office3', 'in'], ['Photographer', 'plaza', 'area'], ['Banker', 'office3', 'in'],
  ['Athlete', 'stadium', 'area'], ['City Clerk', 'townhall', 'in'], ['Train Conductor', 'station', 'area'], ['Influencer', 'beach', 'area'],
  ['Shop Assistant', 'mall', 'in'], ['Curator', 'museum', 'in'], ['Veterinarian', 'hospital', 'in'], ['Student', 'school', 'in'],
  ['Ride Operator', 'funpark', 'area'], ['Waiter', 'shops', 'in'], ['Zookeeper', 'zoo', 'area'], ['Hotel Concierge', 'hotel', 'in'],
  ['Pilot', 'airport', 'in'], ['Flight Attendant', 'airport', 'in'], ['Plumber', 'site', 'area'], ['Electrician', 'site', 'area'], ['Security Guard', 'mall', 'in'], ['News Anchor', 'office3', 'in']
];
TI2.JOB_NAMES = window.TI_JOBS = JOBS.map(j => j[0]);
const JOB_IDX = {}; JOBS.forEach((j, i) => JOB_IDX[j[0]] = i);
TI2.PARTIES = [{ n: 'Sunrise Party', c: '#f39a2b', venue: 'plaza' }, { n: 'Wave Party', c: '#2f80d8', venue: 'beach' }, { n: 'Pine Party', c: '#3da35d', venue: 'park' }];
const SHOPS = TI2.SHOPS = ['CAFÉ', 'BAKERY', 'PIZZA', 'BOOKS', 'FLOWERS', 'PHARMACY', 'BURGERS', 'GELATO', 'SUSHI', 'BARBER', 'BOUTIQUE', 'DINER', 'TEA HOUSE', 'BIKES', 'TOYS', 'DELI'];
// readable names for text (signs keep the short upper-case names)
const SHOPN = TI2.SHOPN = ['café', 'bakery', 'pizzeria', 'bookshop', 'flower shop', 'pharmacy', 'burger bar', 'gelato shop', 'sushi bar', 'barber shop', 'boutique', 'diner', 'tea house', 'bike shop', 'toy shop', 'deli'];
const CAFE_TYPES = new Set([0, 1, 2, 6, 7, 8, 11, 12, 15]);

// ---------- blocks & districts ----------
const blocks = TI2.blocks = [];
for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
  const x = bc(i), z = bc(j), d = Math.hypot(x, z);
  if (d > 330 || coastAt(x, z) - d < 75) continue;
  blocks.push({ i, j, x, z, d, use: null, items: [], started: Infinity, sig: '' });
}
const blockAt = TI2.blockAt = (i, j) => blocks.find(b => b.i === i && b.j === j);
CIVIC.forEach(c => { if (c.b) { const b = blockAt(c.b[0], c.b[1]); b.use = 'civic'; b.civ = c.k; if (c.b2) { const b2 = blockAt(c.b2[0], c.b2[1]); b2.use = 'civic2'; b2.civ = c.k; } } });
for (const b of blocks) {
  if (b.use) continue;
  const deg = Math.atan2(b.z, b.x) * 180 / Math.PI, r = b.d, n = h01(b.i * 131 + b.j * 7);
  if (r < 178) b.use = n < 0.3 ? 'park' : 'shop';                       // the centre: bazaar, cafés, work, fun — nobody lives here
  else if (r > 330) b.use = 'wild';
  else if (deg >= 55 && deg <= 180 || deg < -150) b.use = n < 0.12 ? 'park' : 'house';   // west + seafront: garden houses
  else if (deg >= -150 && deg < -70) b.use = r < 300 ? (n < 0.14 ? 'park' : 'apt') : 'wild'; // north: mid-rise apartments
  else b.use = r < 305 ? (n < 0.1 ? 'park' : 'tower') : 'wild';         // east: residential towers
}
// homes (edges only) and commerce (centre)
const homes = TI2.homes = [], shopsList = TI2.shopsList = [], commerce = TI2.commerce = [];
for (const b of blocks) {
  const sn = (dz) => TI2.streetName(true, Math.round((b.z + dz * 20 - GMIN) / BS));
  if (b.use === 'house') {
    for (let l = 0; l < 6; l++) {
      const cx = b.x + ((l % 3) - 1) * 9, side = l < 3 ? -1 : 1, cz = b.z + side * 7.2;
      homes.push({ kind: 'house', b, l, x: cx, z: cz, face: side, floors: 1, cap: 4, dx: cx, dz: b.z + side * 13.6, addr: `${2 + l * 2 + b.i} ${sn(side)}` });
    }
  } else if (b.use === 'apt') {
    for (let l = 0; l < 2; l++) {
      const side = l ? 1 : -1, floors = 5 + (hash(b.i + b.j * 17 + l) % 4);
      homes.push({ kind: 'apt', b, l, x: b.x, z: b.z + side * 7, face: side, floors, cap: floors * 10, dx: b.x + 7, dz: b.z + side * 13.6, shop: -1, addr: `${10 + b.i * 2 + l} ${sn(side)}, Apt` });
    }
  } else if (b.use === 'tower') {
    const floors = 16 + (hash(b.i * 13 + b.j) % 11);
    homes.push({ kind: 'tower', b, l: 0, x: b.x, z: b.z, face: 1, floors, cap: floors * 14, dx: b.x, dz: b.z + 13.6, addr: `${b.i + 1} ${sn(1)}, ${H_NAMES[b.j]} Tower` });
  } else if (b.use === 'shop') {
    for (let l = 0; l < 2; l++) {
      const side = l ? 1 : -1, shop = hash(b.i * 7 + b.j * 3 + l) % SHOPS.length;
      const h = { kind: 'down', b, l, x: b.x, z: b.z + side * 7, face: side, floors: 2 + (hash(b.i * 31 + b.j + l) % 2), cap: 0, shop };
      commerce.push(h); shopsList.push({ h, type: shop, x: b.x - 5, z: b.z + side * 14.5, face: side, cafe: CAFE_TYPES.has(shop) });
    }
  }
}
// commerce opens block by block as the island grows; centre parks too
const shopBlocks = blocks.filter(b => b.use === 'shop').sort((a, b) => a.d - b.d), cParks = blocks.filter(b => b.use === 'park' && b.d < 178).sort((a, b) => a.d - b.d);
shopBlocks.forEach((b, k) => b.openPop = 40 + k * 110); cParks.forEach((b, k) => b.openPop = 60 + k * 400);
const wt = h => h.b.d * (h.kind === 'tower' ? 1.12 : h.kind === 'house' ? 1.0 : 1.04) + h.l * 0.01;
homes.sort((a, b) => wt(a) - wt(b));
const prefix = TI2.prefix = [0]; homes.forEach(h => prefix.push(prefix[prefix.length - 1] + h.cap));
TI2.CAPACITY = prefix[prefix.length - 1];

// ---------- residents ----------
let R = TI2.R = []; let N = 0; const byName = new Map();
let civStart = {}, homeStart = [];
const jobOf = [], partyOf = [], rallyRank = [], lifeguards = [];
const byJob = TI2.byJob = {};
TI2.election = null;
TI2.setResidents = function (list) {
  R = TI2.R = list.slice().sort((a, b) => a.t - b.t || (a.u < b.u ? -1 : 1)); N = TI2.N = R.length;
  byName.clear(); lifeguards.length = 0; for (const k in byJob) delete byJob[k];
  R.forEach((r, i) => { r.i = i; r.s = r.s ?? strHash(r.u); byName.set(r.u.toLowerCase(), i); jobOf[i] = JOB_IDX[r.job] ?? 0; if (JOBS[jobOf[i]][0] === 'Lifeguard') lifeguards.push(i); (byJob[JOBS[jobOf[i]][0]] ||= []).push(i); });
  civStart = {}; CIVIC.forEach(c => civStart[c.k] = c.pop === 0 ? CFG.EPOCH - 864e5 : (c.pop <= N ? R[c.pop - 1].t : Infinity));
  homeStart = homes.map((h, k) => prefix[k] < N ? R[prefix[k]].t + 30e3 : Infinity);
  for (const b of blocks) if (b.openPop) b.openT = b.openPop <= N ? R[b.openPop - 1].t + 60e3 : Infinity;
  let el = null;
  if (N >= CFG.ELECTION_POP) {
    const tc = R[CFG.ELECTION_POP - 1].t, start = Math.ceil((tc - 9 * 3600e3) / 864e5) * 864e5 + 9 * 3600e3;
    const pool = R.filter(r => r.t <= tc).map(r => r.i), cand = [];
    for (let k = 0; cand.length < 3 && k < 60; k++) { const c = pool[hash(start / 1000 + k * 977) % pool.length]; if (!cand.includes(c)) cand.push(c); }
    el = { start, end: start + CFG.CAMPAIGN_MS, cand };
  }
  const cnt = [0, 0, 0];
  R.forEach((r, i) => { let p = r.vote; if (p === null || (p === undefined && window.TI_LIVE)) p = -1;
    if (p === undefined) { const v = h01(r.s ^ 0x5bd1e995); p = v < 0.36 ? 0 : v < 0.66 ? 1 : v < 0.84 ? 2 : -1; }
    partyOf[i] = p; rallyRank[i] = p >= 0 ? cnt[p]++ : -1; });
  if (el) { el.cand.forEach((c, k) => { if (partyOf[c] >= 0) cnt[partyOf[c]]--; partyOf[c] = k; rallyRank[c] = -1; }); el.counts = cnt; }
  TI2.election = el; TI2.dirty = true; TI2.story?.reset();
};
TI2.byName = n => byName.get(String(n).replace(/^@/, '').toLowerCase()) ?? -1;
TI2.partyOf = i => partyOf[i];
const homeOf = TI2.homeOf = i => { if (i >= TI2.CAPACITY) return -1; let lo = 0, hi = homes.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (prefix[m] <= i) lo = m; else hi = m - 1; } return lo; };
const popAt = TI2.popAt = t => { let lo = 0, hi = N; while (lo < hi) { const m = (lo + hi) >> 1; if (R[m].t <= t) lo = m + 1; else hi = m; } return lo; };
const prog = (s, dur, t) => dur <= 0 ? (t >= s ? 1 : 0) : clamp((t - s) / (dur * 3600e3), 0, 1);
const civProg = TI2.civProg = (k, t) => prog(civStart[k] ?? Infinity, CIV[k].dur, t);
const civDone = TI2.civDone = (k, t) => civProg(k, t) >= 1;
TI2.civStart = k => civStart[k];
const homeProg = TI2.homeProg = (h, t) => prog(homeStart[h], homes[h].kind === 'house' ? 1.2 : homes[h].kind === 'tower' ? 6 : 3, t);
TI2.homeStart = h => homeStart[h];
TI2.blockProg = (b, t) => prog(b.openT ?? Infinity, 2, t);
const shopOpen = (s, t) => TI2.blockProg(s.h.b, t) >= 1;

// ---------- places ----------
const SPOT = {};
const civicSpot = TI2.spot = k => {
  if (SPOT[k]) return SPOT[k];
  const c = CIV[k]; let p;
  if (k === 'station') { const x = -coastR(Math.PI) + 22; p = { x, z: 6, r: 6 }; }
  else if (k === 'beach') { p = { x: 0, z: TI2.beachZ(0) - 18, r: 130, wide: 0.08 }; }
  else if (k === 'harbor') { const a = -0.42, r = coastR(a) - 30; p = { x: Math.cos(a) * r, z: Math.sin(a) * r, r: 14 }; }
  else if (k === 'farm') { const a = -2.35, r = 290; p = { x: Math.cos(a) * r, z: Math.sin(a) * r, r: 26 }; }
  else if (k === 'stage') p = civicSpot('plaza');
  else if (k === 'airport') p = { x: 240, z: -508, r: 12 };
  else {
    const b = blockAt(c.b[0], c.b[1]);
    if (c.b2) { const b2 = blockAt(c.b2[0], c.b2[1]); p = { x: (b.x + b2.x) / 2, z: b.z, r: k === 'zoo' ? 30 : 16 }; }
    else if (c.lot !== undefined) p = { x: b.x - 9 + c.lot * 9, z: b.z + 6, r: 3, face: 1 };
    else p = { x: b.x, z: b.z, r: 10 };
  }
  return SPOT[k] = p;
};
TI2.beachZ = x => { let r = CFG.R; for (let k = 0; k < 5; k++) { const z = Math.sqrt(Math.max(0, r * r - x * x)); r = coastR(Math.atan2(z, x)); } return Math.sqrt(Math.max(0, r * r - x * x)); };
TI2.towerPos = k => { const x = [-70, 30, 130][k % 3]; return { x, z: TI2.beachZ(x) - 26 }; };
TI2.stageSpot = p => { const v = TI2.PARTIES[p].venue; const c = civicSpot(v);
  if (v === 'beach') return { x: -40, z: 352, hd: Math.PI }; if (v === 'park') return { x: c.x, z: c.z - 9, hd: 0 }; return { x: c.x, z: c.z - 9, hd: 0 }; };
function access(x, z) {
  const cx = clamp(x, GMIN, -GMIN), cz = clamp(z, GMIN, -GMIN);
  const x0 = Math.floor((cx - GMIN) / BS) * BS + GMIN, z0 = Math.floor((cz - GMIN) / BS) * BS + GMIN;
  const c = [[Math.abs(cx - x0), x0, cz, 0], [Math.abs(x0 + BS - cx), x0 + BS, cz, 0], [Math.abs(cz - z0), cx, z0, 1], [Math.abs(z0 + BS - cz), cx, z0 + BS, 1]];
  c.sort((a, b) => a[0] - b[0]); return { x: clamp(c[0][1], GMIN, -GMIN), z: clamp(c[0][2], GMIN, -GMIN), h: c[0][3] };
}
function route(ax, az, bx, bz, side) {
  const A = access(ax, az), B = access(bx, bz); const pts = [[ax, az], [A.x, A.z]];
  if (A.h && B.h) { if (A.z !== B.z) { const xv = snapLine((A.x + B.x) / 2); pts.push([xv, A.z], [xv, B.z]); } }
  else if (A.h && !B.h) pts.push([B.x, A.z]);
  else if (!A.h && B.h) pts.push([A.x, B.z]);
  else if (A.x !== B.x) { const zh = snapLine((A.z + B.z) / 2); pts.push([A.x, zh], [B.x, zh]); }
  pts.push([B.x, B.z], [bx, bz]);
  for (let k = 1; k < pts.length - 1; k++) { pts[k][0] += side; pts[k][1] += side; }
  return pts;
}
TI2.route = route;
function along(pts, f, out) {
  let L = 0; const seg = [];
  for (let k = 1; k < pts.length; k++) { const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); seg.push(l); L += l; }
  let d = clamp(f, 0, 1) * L;
  for (let k = 0; k < seg.length; k++) {
    if (d <= seg[k] || k === seg.length - 1) { const u = seg[k] ? d / seg[k] : 0, a = pts[k], b = pts[k + 1];
      out.x = lerp(a[0], b[0], u); out.z = lerp(a[1], b[1], u); if (seg[k] > 0.01) out.hd = Math.atan2(b[0] - a[0], b[1] - a[1]); return out; }
    d -= seg[k];
  }
  return out;
}
TI2.along = along;
function wander(c, s, t, out, rad) {
  const r = (rad ?? c.r) * (0.3 + 0.7 * h01(s)), sp = 26000 + (s % 14000), a = (s % 628) / 100 + t / sp;
  out.x = c.x + Math.cos(a) * r; out.z = c.z + Math.sin(a) * r * (c.wide ?? 1); out.hd = a + Math.PI / 2; return out;
}

// cafés that exist at time t (civic café + finished downtown cafés)
function cafesAt(t) {
  const list = [];
  if (civDone('cafe', t)) { const c = civicSpot('cafe'); list.push({ x: c.x, z: c.z + 4.6, face: 1 }); }
  for (const s of shopsList) if (s.cafe && shopOpen(s, t)) list.push({ x: s.x, z: s.z - s.face * 0.4, face: s.face });
  return list;
}
let cafeCache = { t: -1, list: [] }, shopCache = { t: -1, list: [] };
TI2.cafes = t => { if (Math.abs(t - cafeCache.t) > 20e3) cafeCache = { t, list: cafesAt(t) }; return cafeCache.list; };
const openShops = TI2.openShops = t => { if (Math.abs(t - shopCache.t) > 20e3) shopCache = { t, list: shopsList.filter(s => shopOpen(s, t)) }; return shopCache.list; };

// ---------- calendar: 1 game day = 1 real hour; 30-day months, 12-month years ----------
TI2.cal = t => { const g = gtime(t), d = Math.floor(g), f = (g - d) * 24; return { gday: d, year: Math.floor(d / 360) + 1, month: Math.floor(d % 360 / 30) + 1, day: d % 30 + 1, hh: Math.floor(f), mm: Math.floor((f % 1) * 60), gh: f }; };
TI2.GH = CFG.DAY / 24; // ms per game hour
TI2.atGame = (gday, gh) => CFG.EPOCH + (gday + gh / 24 - CFG.PHASE) * CFG.DAY;

// ---------- the state of a person at time t ----------
const LEISURE = ['park', 'beach', 'plaza', 'cafe', 'beach', 'cafe', 'mall', 'funpark', 'park', 'zoo', 'cafe', 'jog', 'dog', 'fish', 'volley', 'shop', 'icecream', 'plaza', 'bench', 'beach'];
const override = TI2.override = {};
let activeSites = []; TI2.setSites = s => activeSites = s;
function workplace(i, t) {
  const j = JOBS[jobOf[i]]; const k = j[1];
  if (k === 'site') return { k: 'site', mode: 'area' };
  if (k === 'shops') { const open = openShops(t); const sh = open.length ? open[i % open.length] : null; if (sh) return { k: 'shop', mode: 'in', shop: sh }; return { k: 'cafe', mode: civDone('cafe', t) ? 'in' : 'area', waiting: civDone('cafe', t) ? null : CIV.cafe.n }; }
  if (!civDone(k, t)) return { k: 'site', mode: 'area', waiting: CIV[k].n };
  return { k, mode: j[2] };
}
TI2.workplace = workplace;
TI2.jobOf = i => JOBS[jobOf[i]];
TI2.hasDog = i => ((R[i].s >>> 13) & 7) === 0;
// places for everyday life
const PIER = TI2.pier = () => { const pz = TI2.beachZ(110); return { x: 110, z0: pz + 6, z1: pz + 58 }; };
TI2.volley = () => ({ x: -110, z: TI2.beachZ(-110) - 16 });
TI2.iceCart = () => ({ x: 24, z: 369 });
TI2.easel = () => { const p = civicSpot('plaza'); return { x: p.x + 7, z: p.z - 7 }; };
TI2.busker = () => { const p = civicSpot('plaza'); return { x: p.x - 7, z: p.z + 7 }; };
const JOG = [[-200, -200], [200, -200], [200, 200], [-200, 200], [-200, -200]];
function loop(cs, u, out) { const q = (((u % 1) + 1) % 1) * (cs.length - 1), e = Math.floor(q), f = q - e; out.x = lerp(cs[e][0], cs[e + 1][0], f); out.z = lerp(cs[e][1], cs[e + 1][1], f); out.hd = Math.atan2(cs[e + 1][0] - cs[e][0], cs[e + 1][1] - cs[e][1]); return out; }
TI2.loop = loop;
function blockLoop(b, off) { return [[b.x - off, b.z - off], [b.x + off, b.z - off], [b.x + off, b.z + off], [b.x - off, b.z + off], [b.x - off, b.z - off]]; }
// where someone sleeps tonight
function homeSpot(i, t) {
  const s = R[i].s, h = homeOf(i), H = homes[h], housed = h >= 0 && homeProg(h, t) >= 1, camp = civicSpot('camp');
  const hotel = !housed && civDone('hotel', t), hs = civicSpot('hotel');
  const unit = h >= 0 ? i - prefix[h] : 0;
  const x = housed ? H.dx : hotel ? hs.x + ((s % 9) - 4) * 2 : camp.x + ((s % 7) - 3) * 3.4, z = housed ? H.dz : hotel ? hs.z + 22 : camp.z + (((s >>> 3) % 7) - 3) * 3.4;
  const txt = housed ? (H.kind === 'house' ? H.addr : `${H.addr.replace(/, Apt$/, '')}, flat ${unit + 1}`) : hotel ? `Tiny Isle Grand Hotel, room ${100 + (s % 1900)}` : h < 0 ? 'Welcome Camp (new homes coming)' : 'Tent at the Welcome Camp (house being built)';
  return { x, z, txt, housed, hotel, h, H, unit };
}
TI2.homeSpot = homeSpot;
TI2.workSpot = (i, t) => { const W = workplace(i, t); if (W.k === 'shop') return { x: W.shop.x, z: W.shop.z, r: 2 }; return civicSpot(W.k === 'site' ? 'plaza' : W.k); };
let EV = null, forced = null;
TI2.computeEvent = t => { EV = null; TI2.story?.frame(t); return EV; };
TI2.forceDrown = (i, t) => TI2.story ? TI2.story.force('swim', i, t) : t;
function rallySpot(i) {
  const p = partyOf[i], st = TI2.stageSpot(p), k = rallyRank[i] % 720, row = Math.floor(k / 24), cl = k % 24, dir = st.hd === 0 ? 1 : -1;
  return { x: st.x + (cl - 11.5) * 1.05 + ((row & 1) ? 0.45 : 0) + (h01(i) - 0.5) * 0.3, z: st.z + dir * (5 + row * 1.15), hd: st.hd === 0 ? Math.PI : 0 };
}
const smoothstep = TI2.smoothstep = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const GOSSIP = ['Lovely day!', 'Did you see that?', 'Haha!', 'No way!', 'Same here.', 'Who built that?', 'I love this island.', 'Coffee later?', 'Seriously?!', 'Classic.', 'Ha!', 'Totally.', 'Wait, what?', 'Let\'s go to the beach!'];
function chatBubble(s, t, out) { const k = (t / 6000 + (s % 97)) % 11; if (k < 1.4) { const g = TI2.story?.gossip(t, s); out.bubble = g || GOSSIP[(s + Math.floor(t / 66000)) % GOSSIP.length]; } }

const BEACHY = new Set(['fish', 'volley', 'icecream']), NONCIV = new Set(['rally', 'jog', 'dog', 'fish', 'volley', 'shop', 'icecream', 'bench']);
const GOING = { park: 'the park', beach: 'the beach', plaza: 'the Town Square', cafe: 'a café', mall: 'the mall', funpark: 'the Fun Park', zoo: 'the zoo', jog: 'a run', dog: 'walk the dog', fish: 'go fishing', volley: 'play volleyball', shop: 'go shopping', icecream: 'get ice cream', bench: 'the park' };
function stateRaw(i, t, out, noAct) {
  const r = R[i]; out.vis = false; out.walk = 0; out.water = 0; out.bubble = ''; out.hat = -1; out.pose = 0; out.seat = 0; out.prop = 0; out.dog = 0; out.stage = 0; out.noClamp = 0; out.y = 0; out.act = null; out.note = '';
  if (t < r.t) { out.here = false; out.stat = 'Arriving on the next train'; out.x = out.z = 0; out.where = 'train'; return out; }
  out.here = true;
  const s = r.s, HS = homeSpot(i, t), hx = HS.x, hz = HS.z;
  out.homeTxt = HS.txt;
  const side = ((s >> 5) & 1 ? 1 : -1) * 5.1;
  const st = civicSpot('station');
  if (t < r.t + 300e3) { along(route(st.x + 4, st.z + ((s % 11) - 5) * 0.7, hx, hz, side), (t - r.t) / 300e3, out); out.vis = true; out.walk = 1; out.stat = 'Just arrived on the train!'; out.where = 'out'; return out; }
  if (!noAct && TI2.story) { const a = TI2.story.actOf(i); if (a) return TI2.story.pose(a, i, t, out); }
  const gt = gtime(t), day = Math.floor(gt), gh = (gt - day) * 24, o = ((s % 120) / 60) - 1;
  const holiday = (day + (s % 6)) % 6 === 0, W = workplace(i, t), job = JOBS[jobOf[i]], el = TI2.election;
  let lk = LEISURE[hash(day * 131 + s) % LEISURE.length];
  const ov = override[r.u.toLowerCase()]; if (ov && ov.leisure) lk = ov.leisure;
  if (lk === 'dog' && !TI2.hasDog(i)) lk = 'park';
  if (TI2.hasDog(i) && h01(s ^ day * 3) < 0.5 && lk !== 'rally') lk = 'dog';
  if (BEACHY.has(lk) && !civDone('beach', t)) lk = 'plaza';
  if (lk === 'shop' && openShops(t).length < 2) lk = 'plaza';
  if (!NONCIV.has(lk) && !civDone(lk, t)) lk = civDone('park', t) ? 'park' : 'plaza';
  if (lk === 'bench' && !civDone('park', t)) lk = 'plaza';
  const campaign = el && t >= el.start && t < el.end && civDone('stage', t);
  let rally = false;
  if (campaign && partyOf[i] >= 0 && (h01(s ^ day) < 0.7 || (ov && ov.leisure === 'rally'))) { rally = true; lk = 'rally'; }
  if (lk === 'rally' && !rally) lk = 'plaza';
  let wS = W.k === 'shop' ? { x: W.shop.x, z: W.shop.z, r: 2 } : civicSpot(W.k === 'site' ? 'plaza' : W.k);
  if (W.k === 'site' && activeSites.length) wS = activeSites[s % activeSites.length];
  const jn = job[0], guard = jn === 'Lifeguard' && W.k === 'beach';
  const ws = guard ? 11 : jn === 'Pilot' || jn === 'Flight Attendant' ? 7 + o * 0.3 : 7.5 + o, we = guard ? 20 : 15.5 + o;
  // leisure target
  let lS;
  const pick = (n) => hash(s * 31 + day) % n;
  if (lk === 'rally') lS = rallySpot(i);
  else if (lk === 'cafe') { const cl = TI2.cafes(t); if (cl.length) { const c = cl[hash(s + day) % cl.length], k = (s >>> 2) % 8; lS = { x: c.x + ((k % 4) - 1.5) * 2.2, z: c.z + c.face * (1.6 + Math.floor(k / 4) * 2.2), r: 0, seat: 1, hd: c.face > 0 ? Math.PI : 0 }; } else lS = civicSpot('plaza'); }
  else if (lk === 'jog') lS = { x: JOG[0][0], z: JOG[0][1] };
  else if (lk === 'dog') { const b = HS.housed ? HS.H.b : blockAt(8, 9); lS = { x: b.x - 25.3, z: b.z - 25.3, b }; }
  else if (lk === 'fish') { const P = PIER(), k = s % 20; lS = { x: P.x + (k % 2 ? 2.05 : -2.05), z: P.z0 + 4 + Math.floor(k / 2) * 4.6, hd: k % 2 ? Math.PI / 2 : -Math.PI / 2 }; }
  else if (lk === 'volley') { const c = TI2.volley(), k = s % 8, sd = k < 4 ? -1 : 1; lS = { x: c.x + sd * (3 + (k % 2) * 3.4), z: c.z + ((k >> 1) % 2 ? 2.2 : -2.2), hd: sd < 0 ? Math.PI / 2 : -Math.PI / 2 }; }
  else if (lk === 'shop') { const os = openShops(t), a = os[pick(os.length)], b = os[hash(s * 7 + day * 3) % os.length]; lS = { x: a.x, z: a.z, b: { x: b.x, z: b.z } }; }
  else if (lk === 'icecream') { const c = TI2.iceCart(), k = s % 14; lS = { x: c.x + 2.2 + k * 1.05, z: c.z + 0.2, hd: -Math.PI / 2, k }; }
  else if (lk === 'bench') { const p = civicSpot('park'), k = s % 14, a = k / 14 * Math.PI * 2; lS = { x: p.x + Math.cos(a) * 12, z: p.z + Math.sin(a) * 12, hd: Math.atan2(-Math.cos(a), -Math.sin(a)) }; }
  else lS = civicSpot(lk);
  const isCand = campaign && el.cand.includes(i);
  const P = (a, b, f) => along(route(a.x, a.z, b.x, b.z, side), f, out);
  const home = { x: hx, z: hz };
  out.x = hx; out.z = hz; out.hd = 0;
  if (gh < ws - 1 || gh >= 22 + o) { out.stat = 'Sleeping'; out.where = 'home'; return out; }
  if (gh < ws && !holiday) { P(home, wS, gh - (ws - 1)); out.vis = true; out.walk = 1; out.stat = 'Walking to work'; out.where = 'out'; return out; }
  if (gh < we && !holiday) {
    out.where = 'work'; out.x = wS.x; out.z = wS.z;
    out.stat = W.waiting ? `Helping build (until ${W.waiting} opens)` : W.k === 'site' ? 'Building the island' : W.k === 'shop' ? `Working at the ${SHOPN[W.shop.type]}` : `Working at ${CIV[W.k].n}`;
    if (W.mode === 'in') return out;
    out.vis = true;
    if (W.mode === 'patrol') { const L = 100, ph = ((t / 1000 + s) % 300) / 300, q = ph * 4, e = Math.floor(q), u = q - e, cs = [[-L, -L], [L, -L], [L, L], [-L, L], [-L, -L]], off = ((s % 3) - 1) * 40;
      out.x = lerp(cs[e][0], cs[e + 1][0], u) + off + side; out.z = lerp(cs[e][1], cs[e + 1][1], u) + side; out.hd = Math.atan2(cs[e + 1][0] - cs[e][0], cs[e + 1][1] - cs[e][1]); out.walk = 1; out.stat = 'On patrol'; return out; }
    if (guard) { const tw = TI2.towerPos(s % 3); out.x = tw.x + ((s % 3) - 1) * 1.6; out.z = tw.z + 2.6; out.hd = 0; out.pose = (t / 4000 + s) % 5 < 1 ? 8 : 0; out.stat = 'On duty at the lifeguard tower'; return out; }
    if (W.k !== 'site') {
      if (jn === 'Musician' && W.k === 'plaza') { const b = TI2.busker(); out.x = b.x; out.z = b.z; out.hd = Math.PI / 4; out.pose = 16; out.prop = 1; out.stat = 'Playing guitar on the square'; if ((t / 9000 + s) % 7 < 1) out.bubble = '♪ ♫'; return out; }
      if (jn === 'Street Artist' && W.k === 'plaza') { const e = TI2.easel(); out.x = e.x - 1.6; out.z = e.z; out.hd = Math.PI / 2; out.pose = 21; out.prop = 7; out.stat = 'Painting on the square'; return out; }
      if (jn === 'Photographer') { wander(wS, s, t, out); out.walk = (t / 1300 + s) % 7 < 3 ? 1 : 0; if (!out.walk) { out.pose = 17; out.prop = 8; } out.stat = 'Taking photos'; return out; }
      if (jn === 'Influencer' && W.k === 'beach') { const x = -60 + (s % 120), z0 = TI2.beachZ(x); out.x = x; out.z = z0 - 10 - (s % 9); out.hd = Math.PI; out.pose = 17; out.prop = 3; out.stat = 'Filming a beach reel'; if ((t / 7000 + s) % 9 < 1) out.bubble = 'Hi guys!'; return out; }
      if (jn === 'Fisher' && W.k === 'harbor') { const c = civicSpot('harbor'), k = s % 10; out.x = c.x + 37.5 + (k % 2) * 5; out.z = c.z - 14 - Math.floor(k / 2) * 6; out.hd = k % 2 ? Math.PI / 2 : -Math.PI / 2; out.pose = 15; out.prop = 2; out.noClamp = 1; out.stat = 'Fishing at the harbor'; return out; }
      if (jn === 'Gardener') { wander(wS, s, t, out); out.walk = (t / 1500 + s) % 8 < 3 ? 1 : 0; if (!out.walk) { out.pose = 2; out.prop = 10; } out.stat = 'Watering the flowers'; return out; }
      if (jn === 'Athlete' && W.k === 'stadium') { const c = civicSpot('stadium'); loop([[c.x - 22, c.z - 8], [c.x + 22, c.z - 8], [c.x + 22, c.z + 8], [c.x - 22, c.z + 8], [c.x - 22, c.z - 8]], t / 40000 + h01(s), out); out.walk = 2; out.stat = 'Training at the stadium'; return out; }
      if (jn === 'Farmer') { wander(wS, s, t, out, 20); out.walk = (t / 1500 + s) % 8 < 3 ? 1 : 0; if (!out.walk) out.pose = 2; out.stat = 'Working in the fields'; return out; }
    }
    wander(wS, s, t, out, W.k === 'site' ? 11 : undefined); out.walk = (t / 900 + s) % 7 < 3 ? 1 : 0; out.pose = W.k === 'site' && !out.walk ? 2 : 0; return out;
  }
  const ls = holiday ? 9 + o : we, le = 21 + o;
  const going = GOING[lk];
  if (gh < ls + 1) { P(holiday ? home : wS, lS, gh - ls); out.vis = true; out.walk = 1; out.stat = rally ? `Going to the ${TI2.PARTIES[partyOf[i]].n} rally` : `Off to ${going || 'the square'}`; out.where = 'out'; if (lk === 'dog') out.dog = 1; return out; }
  if (gh < le) {
    out.vis = true; out.where = 'out';
    if (isCand) { const sp = TI2.stageSpot(el.cand.indexOf(i)); out.x = sp.x + Math.sin(t / 1600) * 2.5; out.z = sp.z; out.hd = sp.hd; out.pose = 3; out.prop = 13; out.hat = el.cand.indexOf(i); out.stat = 'Giving a rally speech on stage'; out.stage = 1; return out; }
    if (lk === 'rally') { out.x = lS.x; out.z = lS.z; out.hd = lS.hd; out.hat = partyOf[i]; out.pose = 1; out.stat = `Cheering at the ${TI2.PARTIES[partyOf[i]].n} rally`; return out; }
    if (lS.seat) { out.x = lS.x; out.z = lS.z; out.hd = lS.hd; out.pose = 9; out.stat = 'Having a coffee at a café'; if ((t / 8000 + s) % 13 < 1) chatBubble(s, t, out); return out; }
    const u = (gh - ls - 1) / Math.max(0.5, le - ls - 1);
    switch (lk) {
      case 'jog': loop(JOG, t / 260000 + h01(s), out); out.x += side * 0.3; out.walk = 2; out.stat = 'Out for a run'; return out;
      case 'dog': loop(blockLoop(lS.b, 25.3), t / 300000 + h01(s * 5), out); out.walk = 1; out.dog = 1; out.stat = 'Walking the dog'; return out;
      case 'fish': out.x = lS.x; out.z = lS.z; out.hd = lS.hd; out.pose = 15; out.prop = 2; out.noClamp = 1; out.y = 0.34; out.stat = 'Fishing on the pier'; if ((t / 11000 + s) % 17 < 1) out.bubble = (s + day) % 3 ? '…' : 'Got one!'; return out;
      case 'volley': { out.x = lS.x + Math.sin(t / 900 + s) * 1.2; out.z = lS.z + Math.cos(t / 1100 + s) * 0.8; out.hd = lS.hd; const ph = (t / 700 + (s % 8)) % 6; out.pose = ph < 1 ? 19 : 0; out.stat = 'Playing beach volleyball'; return out; }
      case 'shop': { const per = 120000, q = ((t / per) + h01(s)) % 1, k = q < 0.5 ? q * 2 : 2 - q * 2; P(lS, lS.b, smoothstep(k * 1.3 - 0.15)); out.walk = (k > 0.12 && k < 0.88) ? 1 : 0; if (!out.walk) out.pose = 17; out.prop = 14; out.stat = 'Shopping downtown'; return out; }
      case 'icecream': if (u < 0.35) { out.x = lS.x - Math.min(lS.k, Math.floor(u * 40)) * 1.05; out.z = lS.z; out.hd = lS.hd; out.stat = 'Queueing for ice cream'; return out; }
        { const x = TI2.iceCart().x + 8 + (s % 50), z0 = TI2.beachZ(x); out.x = x; out.z = Math.min(z0 - 8, 372) - (s % 12); out.hd = Math.PI; out.pose = 0; out.prop = 6; out.stat = 'Eating ice cream'; return out; }
      case 'bench': out.x = lS.x; out.z = lS.z; out.hd = lS.hd; out.pose = 9; out.prop = 4; out.stat = 'Reading on a park bench'; return out;
    }
    // chatting in small groups at the square / park / beach
    if ((lk === 'plaza' || lk === 'park' || lk === 'beach' || lk === 'mall') && h01(s ^ (day * 7 + 1)) < 0.45) {
      const c = civicSpot(lk), NG = clamp(Math.floor(popAt(t) / 70), 3, 40), g = hash(s ^ (day * 977)) % NG, ga = h01(g * 31 + 7) * Math.PI * 2, gr = (lk === 'beach' ? 90 : c.r * 0.8) * Math.sqrt(h01(g * 17 + 3));
      let gx = c.x + Math.cos(ga) * gr, gz = c.z + Math.sin(ga) * gr * (c.wide ? 0.08 : 1);
      if (lk === 'beach') gz = Math.min(gz, TI2.beachZ(gx) - 12);
      const a = ((s >>> 3) % 7) / 7 * Math.PI * 2 + g; out.x = gx + Math.cos(a) * 2.3; out.z = gz + Math.sin(a) * 2.3; out.hd = Math.atan2(gx - out.x, gz - out.z);
      out.pose = (t / 2600 + s) % 5 < 1 ? 14 : (t / 4100 + s) % 9 < 1 ? 22 : 0; chatBubble(s, t, out); out.stat = `Chatting with friends at ${CIV[lk].n}`;
      return out;
    }
    // the crowd watching the busker
    if (lk === 'plaza' && h01(s ^ 99) < 0.5) { const b = TI2.busker(), a = 0.6 + h01(s) * 1.6, rr = 3.5 + h01(s * 3) * 3; out.x = b.x + Math.cos(a) * rr; out.z = b.z - Math.sin(a) * rr; out.hd = Math.atan2(b.x - out.x, b.z - out.z); out.pose = (t / 500 + s) % 8 < 1 ? 22 : 0; out.stat = 'Listening to the street musician'; return out; }
    wander(lS, s, t, out); out.walk = (t / 1300 + s) % 9 < 4 ? 1 : 0; out.stat = `Hanging out at ${CIV[lk]?.n || 'the square'}`;
    if (lk === 'beach') { const z0 = TI2.beachZ(out.x); const k = h01(s ^ day * 7);
      if (k < 0.25) { out.z = z0 + 4 + h01(s) * 14; out.water = 1; out.walk = 0; out.pose = (t / 1800 + s) % 4 < 2 ? 7 : 0; out.stat = 'Swimming at Sunny Beach'; out.noClamp = 1; }
      else if (k < 0.6) { out.z = z0 - 8 - h01(s * 3) * 22; out.walk = 0; out.pose = 10; out.stat = 'Sunbathing at Sunny Beach'; }
      else out.z = Math.min(out.z, z0 - 6); }
    return out;
  }
  if (gh < le + 1) { P(lS, home, gh - le); out.vis = true; out.walk = 1; out.stat = 'Walking home'; out.where = 'out'; if (lk === 'dog') out.dog = 1; return out; }
  out.stat = 'At home'; out.where = 'home'; return out;
}
// nobody walks on water: pull land walkers back inside the coastline
TI2.state = function (i, t, out, noAct) {
  stateRaw(i, t, out, noAct);
  if (out.vis && !out.water && !out.noClamp) {
    const r = Math.sqrt(out.x * out.x + out.z * out.z);
    if (r > 300 && !(out.x > 200 && out.x < 290 && out.z < -280)) { const c = coastAt(out.x, out.z) - 4; if (r > c) { out.x *= c / r; out.z *= c / r; } }
  }
  return out;
};

// ---------- trains ----------
TI2.trains = t => { const d0 = Math.floor((t - CFG.TRAIN_UTC_H * 3600e3) / 864e5) * 864e5 + CFG.TRAIN_UTC_H * 3600e3; return { last: d0, next: d0 + 864e5 }; };
TI2.trainX = t => {
  const { last, next } = TI2.trains(t), stopX = civicSpot('station').x + 10, dn = next - t, dl = t - last;
  if (dn < 150e3) { const u = 1 - dn / 150e3; return { x: lerp(stopX - 1000, stopX, 1 - Math.pow(1 - u, 2.2)), on: true }; }
  if (dl < 120e3) return { x: stopX, on: true, stopped: true };
  if (dl < 270e3) { const u = (dl - 120e3) / 150e3; return { x: lerp(stopX, stopX - 1000, u * u), on: true }; }
  return { on: false };
};

// ---------- stats for the UI ----------
TI2.stats = function (t) {
  const pop = popAt(t), tr = TI2.trains(t);
  const S = { pop, next: tr.next, last: tr.last, nextBatch: popAt(tr.next) - popAt(tr.next - 1), lastBatch: popAt(tr.last) - popAt(tr.last - 1), train: TI2.trainX(t), electionPop: CFG.ELECTION_POP };
  S.upcoming = CIVIC.filter(c => c.pop > pop).slice(0, 3).map(c => ({ n: c.n, pop: c.pop }));
  S.building = CIVIC.filter(c => { const p = civProg(c.k, t); return p > 0 && p < 1; }).map(c => ({ n: c.n, p: civProg(c.k, t) }));
  S.open = CIVIC.filter(c => civDone(c.k, t) && !['camp', 'station', 'stage'].includes(c.k)).map(c => c.n);
  S.homes = homes.reduce((n, h, k) => n + (homeProg(k, t) >= 1 ? 1 : 0), 0);
  S.waiting = Math.max(0, N - pop); S.cal = TI2.cal(t);
  const el = TI2.election;
  if (el) { const tot = el.counts.reduce((a, b) => a + b, 0); const res = el.counts.map((c, k) => ({ party: TI2.PARTIES[k], cand: R[el.cand[k]].u, votes: c, pct: tot ? c / tot : 0 }));
    S.election = { phase: t < el.start ? 'soon' : t < el.end ? 'campaign' : 'done', start: el.start, end: el.end, res, winner: res.slice().sort((a, b) => b.votes - a.votes)[0] }; }
  return S;
};
TI2.find = name => { name = String(name).replace(/^@/, '').toLowerCase().trim(); if (!name) return []; const o = []; for (const r of R) { if (r.u.toLowerCase().includes(name)) { o.push(r.u); if (o.length > 6) break; } } return o; };
}
