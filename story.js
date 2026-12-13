/* Tiny Isle v3 — story engine.
   Rare, varied incidents ("stories") that every device computes identically from (residents, clock).
   A few big stories per real day at different hours, one small moment per game day. Problems appear,
   people react, someone fixes it, and there are consequences (house arrest, community service, a medal). */
'use strict';
{
const S = window.TI2, CFG = S.CFG, { clamp, lerp, hash, h01 } = S, GH = S.GH, sm = S.smoothstep;
const ST = S.story = {};
const MAJ = 4;                                         // big stories per real day
const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]; // UTC → 10:00–23:00 in Istanbul

// ---------- helpers ----------
const P = (x, z) => ({ x, z });
const face = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const name = i => '@' + S.R[i].u;
function at(p, hd, out, pose = 0) { out.x = p.x; out.z = p.z; out.hd = hd; out.pose = pose; out.vis = true; return out; }
function go(a, b, u, out, run) { u = clamp(u, 0, 1); out.x = lerp(a.x, b.x, u); out.z = lerp(a.z, b.z, u); out.hd = face(a, b); out.walk = u < 1 ? (run ? 2 : 1) : 0; out.vis = true; return out; }
function viaRoute(a, b, side) { const air = b.z < -470 && b.x > 150; const pts = S.route(a.x, a.z, air ? 240 : b.x, air ? -300 : b.z, side); if (air) pts.push([240, b.z]); return pts; }
function goR(a, b, u, out, run, side = 2.6) { S.along(viaRoute(a, b, side), clamp(u, 0, 1), out); out.walk = u < 1 ? (run ? 2 : 1) : 0; out.vis = true; return out; }
function drive(a, b, u) { const o = {}; S.along(viaRoute(a, b, 2.2), sm(u), o); return o; }
// timeline: segs = [[fEnd, fn(u, f)], ...] starting at f0
function tl(f, f0, segs) { let a = f0; for (const [e, fn] of segs) { if (f < e) return fn((f - a) / Math.max(1e-6, e - a), f); a = e; } const l = segs[segs.length - 1]; return l[1](1, f); }
const say = (out, txt) => { out.bubble = txt; return out; };
const road = c => P(c.x, c.z + 17.8);                 // the street lane in front of a civic block
const door = c => P(c.x, c.z + 13.6);
function shopInfo(s) { const b = s.h.b; return { x: s.x, z: s.z, face: s.face, bx: s.h.x, bz: s.h.z, floors: s.h.floors, name: S.SHOPN[s.type], roadZ: b.z + s.face * 17.8, across: b.z + s.face * 25.8, street: S.streetName(true, Math.round((b.z + s.face * 20 - S.GMIN) / S.BS)) }; }
const civN = k => S.CIV[k].n;
const done = k => t => S.civDone(k, t);

// ---------- casting ----------
function present(t) { return S.popAt(t - 2 * GH); }
function okActor(i, used) { const r = S.R[i]; return r && !r.ns && !used.has(i); }
function pickAny(inc, used, salt, pop) { if (pop < 1) return -1; for (let k = 0; k < 60; k++) { const i = hash(inc.seed + salt * 7919 + k * 104729) % pop; if (okActor(i, used)) { used.add(i); return i; } } return -1; }
function pickJob(inc, used, salt, pop, jobs, fallback = true) {
  for (const j of jobs) { const L = (S.byJob[j] || []).filter(i => i < pop && okActor(i, used)); if (L.length) { const i = L[hash(inc.seed + salt * 31) % L.length]; used.add(i); return i; } }
  return fallback ? pickAny(inc, used, salt, pop) : -1;
}
// a crowd: prefer people who are already nearby
function pickCrowd(inc, used, n, near, pop, salt = 5) {
  const out = [], tmp = {}, cand = [];
  if (pop < 2) return out;
  for (let k = 0; k < 90; k++) { const i = hash(inc.seed + salt * 131 + k * 2654435761) % pop; if (used.has(i) || S.R[i].ns) continue; S.state(i, inc.t0, tmp, true); cand.push([Math.hypot(tmp.x - near.x, tmp.z - near.z) + (tmp.vis ? 0 : 60), i]); }
  cand.sort((a, b) => a[0] - b[0]);
  for (const [, i] of cand) { if (out.length >= n) break; if (!used.has(i)) { used.add(i); out.push(i); } }
  return out;
}

// ---------- incident types ----------
const TYPES = {};
const def = (k, o) => { TYPES[k] = Object.assign({ key: k, major: true, enter: 0.15, exit: 0.15, need: () => true }, o); };

// generic crowd behaviour
function crowdPose(inc, k, f, out) {
  const C = inc.crowd; const n = C.ids.length, a = (C.a0 ?? 0) + (C.arc ?? Math.PI * 2) * (k + 0.5) / n + (h01(inc.seed + k) - 0.5) * 0.25;
  const r = C.r0 + (C.r1 - C.r0) * h01(inc.seed * 3 + k);
  out.x = C.c.x + Math.sin(a) * r; out.z = C.c.z + Math.cos(a) * r; out.hd = face(out, C.c); out.vis = true; out.pose = 0;
  if (C.water) { out.water = 1; out.noClamp = 1; }
  for (const [f0, f1, pose] of C.react || []) if (f >= f0 && f < f1) out.pose = typeof pose === 'function' ? pose(k, f) : pose;
  for (const [f0, f1, txt] of C.lines || []) if (f >= f0 && f < f1) { const L = Array.isArray(txt) ? txt : [txt]; if ((k + Math.floor(f * 12)) % 4 === 0) out.bubble = L[(k + inc.seed) % L.length]; }
  if (C.prop && out.pose === 17) out.prop = C.prop;
  if (C.hideAfter !== undefined && f >= C.hideAfter) out.vis = false;
  out.stat = C.stat || 'Watching what happened';
  return out;
}

// 1) FIRE at a shop
def('fire', {
  emoji: '🔥', at: [9, 19], len: 2.0, need: t => S.civDone('fire', t) && S.openShops(t).length > 2,
  setup(inc, used, pop) {
    const os = S.openShops(inc.t0); const s = os[hash(inc.seed) % os.length]; const P0 = shopInfo(s); inc.p = P0;
    inc.cast = { owner: pickAny(inc, used, 1, pop), f1: pickJob(inc, used, 2, pop, ['Firefighter']), f2: pickJob(inc, used, 3, pop, ['Firefighter']), f3: pickJob(inc, used, 4, pop, ['Firefighter', 'Builder']) };
    inc.crowd = { ids: pickCrowd(inc, used, 14, P0, pop), c: P(P0.x, P0.across), r0: 2, r1: 7, a0: P0.face > 0 ? -Math.PI / 2 : Math.PI / 2, arc: Math.PI, f0: 0.12, f1: 1.6, stat: 'Watching the fire',
      react: [[0.12, 0.5, 24], [0.5, 1.3, (k, f) => (k % 3 ? 21 : 0)], [1.3, 1.6, 22]], lines: [[0.15, 0.5, ['Oh no!', 'Is everyone out?!', 'FIRE!', 'Call 112!']], [0.6, 1.2, ['Go go go!', 'Look at that smoke…', 'My café is next door!']], [1.3, 1.6, ['Heroes!', 'Bravo!', 'Phew…']]] };
    const fs = S.spot('fire'); inc.depot = road(fs); inc.stop = P(P0.x + 4, P0.roadZ);
    return inc.cast.f1 >= 0;
  },
  roles: {
    owner: { spans: [[0, 1.6]], fn(inc, f, out) { const p = inc.p, D = P(p.x, p.z), C = P(p.x + 3, p.across + p.face * 1.5);
      return tl(f, 0, [[0.06, u => say(at(D, p.face > 0 ? 0 : Math.PI, out, 24), 'FIRE!!!')], [0.2, u => say(go(D, C, u, out, true), 'Call the fire brigade!')], [1.35, u => at(C, face(C, P(p.bx, p.bz)), out, 21)],
        [1.6, u => say(go(C, P(inc.stop.x - 2, p.roadZ - p.face * 3), u * 2, out), 'Thank you!!')]]); } },
    ...Object.fromEntries([1, 2, 3].map(k => ['f' + k, { spans: [[0.4, 1.68]], enter: 0, exit: 0, fn(inc, f, out) {
      const p = inc.p, V = inc.stop, spot = P(p.x - 6 + k * 3.5, p.z + p.face * 2.2), B = P(p.bx - 6 + k * 3, p.bz);
      out.stat = 'Fighting the fire';
      return tl(f, 0.4, [[0.48, u => go(V, spot, u, out)], [1.35, u => { at(spot, face(spot, B), out, 25); out.prop = 9; if (k === 1 && f > 0.6 && f < 0.75) say(out, 'Water ON!'); return out; }],
        [1.5, u => { at(spot, face(spot, P(spot.x, p.across)), out, 1); if (k === 2) say(out, 'All clear!'); return out; }], [1.68, u => go(spot, V, u, out)]]); } }]))
  },
  fx(inc, f) { const p = inc.p, s = f < 0.5 ? clamp(f / 0.25, 0.3, 1) : clamp((1.3 - f) / 0.8, 0, 1), y = p.floors * 3.6; const o = [];
    if (s > 0) o.push({ k: 'fire', x: p.bx - 5, z: p.bz, top: y, face: p.face, w: 15, s });
    if (f < 1.75) o.push({ k: 'smoke', x: p.bx - 5, y: y + 2, z: p.bz, s: f < 1.3 ? 0.5 + s * 0.7 : clamp((1.75 - f) / 0.45, 0, 1) * 0.5 });
    if (f > 0.48 && f < 1.35) for (let k = 1; k <= 3; k++) o.push({ k: 'jet', a: [p.x - 6 + k * 3.5, 1.5, p.z + p.face * 1.4], b: [p.bx - 9 + k * 3.5, y * 0.75, p.bz + p.face * 6.4] });
    return o; },
  after: [{ len: 10, fx: (inc) => [{ k: 'char', x: inc.p.bx, z: inc.p.bz, w: 26, d: 12, h: inc.p.floors * 3.3 }] }],
  veh(inc, f) { const V = inc.stop; if (f < 0.12 || f > 1.98) return []; let q;
    if (f < 0.4) q = drive(inc.depot, V, (f - 0.12) / 0.28); else if (f < 1.7) q = { x: V.x, z: V.z, hd: Math.PI / 2 }; else q = drive(V, inc.depot, (f - 1.7) / 0.28);
    return [{ k: 'fire', x: q.x, z: q.z, hd: q.hd, siren: f < 1.5 }]; },
  title: inc => `Fire at the ${inc.p.name} on ${inc.p.street}`,
  desc: inc => `${name(inc.cast.owner)} smelled smoke. Firefighters ${name(inc.cast.f1)} and ${name(inc.cast.f2)} put it out. Nobody was hurt.`,
  focus: (inc, f) => ({ x: inc.p.bx, z: (inc.p.bz + inc.p.across) / 2, d: 46, i: f < 0.4 ? inc.cast.owner : inc.cast.f1 }),
  hero: 'f1', heroWhy: 'putting out the fire'
});

// 2) WATER PIPE bursts at a civic building
const PIPE_AT = ['townhall', 'school', 'office1', 'office2', 'hospital', 'museum', 'hotel'];
def('pipe', {
  emoji: '💦', at: [9.5, 14], len: 1.6, need: t => PIPE_AT.some(k => S.civDone(k, t)),
  setup(inc, used, pop) {
    const ks = PIPE_AT.filter(k => S.civDone(k, inc.t0)); const k = ks[hash(inc.seed) % ks.length], c = S.spot(k); inc.k = k; inc.c = c;
    inc.W = P(c.x + 7, c.z + 15.2); inc.D = door(c);
    const staff = (S.byJob[{ townhall: 'City Clerk', school: 'Teacher', office1: 'Developer', office2: 'Accountant', hospital: 'Nurse', museum: 'Curator', hotel: 'Hotel Concierge' }[k]] || []);
    const W = []; for (let q = 0; q < 4; q++) { const L = staff.filter(i => i < pop && okActor(i, used)); const i = L.length ? L[hash(inc.seed + q * 17) % L.length] : pickAny(inc, used, 10 + q, pop); if (i >= 0) { used.add(i); W.push(i); } }
    inc.cast = { plumber: pickJob(inc, used, 2, pop, ['Plumber', 'Builder']) }; W.forEach((i, q) => inc.cast['w' + q] = i);
    inc.crowd = { ids: pickCrowd(inc, used, 9, inc.W, pop), c: inc.W, r0: 7, r1: 11, a0: -0.4, arc: 2.4, f0: 0.12, f1: 1.3, stat: 'Watching the water show', react: [[0.12, 1.05, (k, f) => k % 2 ? 21 : 0], [1.05, 1.3, 22]], lines: [[0.2, 0.9, ['A fountain?!', 'Free shower!', 'Haha!', 'That\'s a lot of water.']], [1.05, 1.3, ['Fixed!', 'Nice!']]] };
    inc.depot = road(S.spot('plaza')); inc.stop = P(c.x + 12, c.z + 17.8);
    return true;
  },
  roles: {
    ...Object.fromEntries([0, 1, 2, 3].map(q => ['w' + q, { spans: [[0.05, 1.42]], fn(inc, f, out) { const D = inc.D, sp = P(inc.W.x - 6 + q * 2.4 - (q > 1 ? 7 : 0), inc.W.z + 3.5 + (q % 2)); out.stat = `Locked out of ${civN(inc.k)}`;
      const L = ['The toilets are closed?!', 'My shoes!!', 'Who\'s fixing this?', 'I just washed my hair…'];
      return tl(f, 0.05, [[0.25, u => go(D, sp, u, out)], [1.08, u => { at(sp, face(sp, inc.W), out, f < 0.5 ? 24 : 21); if (f > 0.28 + q * 0.12 && f < 0.42 + q * 0.12) say(out, L[q]); return out; }],
        [1.25, u => say(at(sp, face(sp, inc.W), out, 1), q === 0 ? 'Finally!!' : '')], [1.42, u => go(sp, D, u, out)]]); } }])),
    plumber: { spans: [[0.45, 1.5]], enter: 0, exit: 0, fn(inc, f, out) { const V = inc.stop, K = P(inc.W.x + 1.4, inc.W.z + 0.4); out.stat = 'Fixing the burst pipe';
      return tl(f, 0.45, [[0.5, u => go(V, K, u, out)], [1.06, u => { at(K, -Math.PI / 2, out, 2); out.prop = 16; if (f > 0.62 && f < 0.75) say(out, 'Almost…'); return out; }], [1.25, u => say(at(K, 0, out, 1), 'Fixed!')], [1.5, u => go(K, V, u, out)]]); } }
  },
  fx(inc, f) { if (f > 1.06) return []; const h = f < 0.7 ? 9 * clamp(f / 0.04, 0, 1) : 9 * clamp((1.05 - f) / 0.35, 0, 1) * (0.7 + 0.3 * Math.sin(f * 300)); return [{ k: 'fountain', x: inc.W.x, z: inc.W.z, h }, { k: 'puddle', x: inc.W.x, z: inc.W.z, r: 3 + Math.min(f, 0.9) * 8 }]; },
  after: [{ len: 3, fx: inc => [{ k: 'puddle', x: inc.W.x, z: inc.W.z, r: 10 }] }],
  veh(inc, f) { if (f < 0.2 || f > 1.78) return []; let q; if (f < 0.45) q = drive(inc.depot, inc.stop, (f - 0.2) / 0.25); else if (f < 1.5) q = { ...inc.stop, hd: Math.PI / 2 }; else q = drive(inc.stop, inc.depot, (f - 1.5) / 0.28); return [{ k: 'van', x: q.x, z: q.z, hd: q.hd, label: 'PLUMBER' }]; },
  title: inc => `A water pipe burst at ${civN(inc.k)}`,
  desc: inc => `The toilets were closed and ${name(inc.cast.w0)} got soaked. Plumber ${name(inc.cast.plumber)} fixed it in under an hour.`,
  focus: inc => ({ x: inc.W.x, z: inc.W.z, d: 40, i: inc.cast.plumber }),
  hero: 'plumber', heroWhy: 'stopping the flood'
});

// 3) BREAD-QUEUE FIGHT in the morning … and revenge at the pier in the evening
def('feud', {
  emoji: '🥖', at: [8.2, 8.6], len: 11.0, need: t => S.civDone('beach', t) && S.popAt(t) > 30,
  setup(inc, used, pop) {
    const bak = S.openShops(inc.t0).filter(s => s.type === 1 || s.cafe); const s = bak.length ? bak[hash(inc.seed) % bak.length] : null;
    if (s) inc.p = shopInfo(s); else { const c = S.spot('plaza'); inc.p = { x: c.x + 4, z: c.z + 11, face: 1, name: 'bakery stand', street: 'the Town Square', across: c.z + 16 }; }
    inc.cast = { a: pickAny(inc, used, 1, pop), b: pickAny(inc, used, 2, pop), guard: pickJob(inc, used, 3, pop, ['Lifeguard']), cop: pickJob(inc, used, 4, pop, ['Police Officer'], false) };
    const q = pickCrowd(inc, used, 6, inc.p, pop); inc.queue = q;
    inc.crowd = { ids: pickCrowd(inc, used, 12, P(104, S.beachZ(104) - 6), pop, 9), c: P(104, S.beachZ(104) - 5), r0: 3, r1: 7, a0: Math.PI * 0.75, arc: Math.PI * 1.5, f0: 9.25, f1: 10.0, stat: 'Watching the rescue', react: [[9.25, 9.7, 21], [9.7, 10, (k, f) => f > 9.9 ? 22 : 0]], lines: [[9.3, 9.6, ['Someone fell in!', 'Lifeguard!!', 'Did you see that?!']], [9.85, 10, ['Phew!', 'Bravo!']]] };
    const pz = S.pier(); inc.E = P(110, pz.z1 - 3); inc.W = P(110, pz.z1 + 4.5); inc.Pin = P(110, pz.z0 - 4);
    inc.shore = P(103, S.beachZ(103) - 3); inc.tower = S.towerPos(2);
    return inc.cast.a >= 0 && inc.cast.b >= 0;
  },
  roles: {
    a: { spans: [[0, 0.85], [8.7, 10.1]], fn(inc, f, out) { const p = inc.p, Q = k => P(p.x + 2 + k * 1.15, p.z + p.face * 0.7), qh = Math.PI / 2 * -1;
      if (f < 1) { out.stat = 'Queueing for bread'; return tl(f, 0, [[0.3, u => at(Q(2), qh, out)], [0.36, u => say(at(Q(2), Math.PI / 2, out, 21), 'No you weren\'t!')], [0.5, u => { at(Q(2.4), Math.PI / 2, out, 12); out.stat = 'Fighting in the bread queue!'; return out; }], [0.56, u => say(at(Q(2.4), Math.PI / 2, out, 13), 'Back off!')], [0.7, u => at(Q(0), qh, out)], [0.85, u => { go(Q(0), P(p.x - 6, p.z), u, out); out.prop = 14; return out; }]]); }
      out.stat = 'Watching the sunset on the pier';
      return tl(f, 8.7, [[9.1, u => say(at(inc.E, 0, out), f > 8.8 && f < 8.95 ? 'What a sunset…' : '')], [9.18, u => { out.x = inc.E.x; out.z = lerp(inc.E.z, inc.W.z, u); out.hd = 0; out.vis = true; out.y = 1.4 * Math.sin(u * Math.PI) - 2 * u * u; out.pose = 24; out.noClamp = 1; out.stat = 'Pushed into the sea!'; return say(out, 'AAAH!'); }],
        [9.52, u => { at(inc.W, Math.PI, out, 4); out.water = 1; out.noClamp = 1; out.stat = 'Drowning! Help!'; return say(out, 'HELP!!'); }], [9.75, u => { go(inc.W, inc.shore, u, out); out.water = out.z > S.beachZ(out.x) ? 1 : 0; out.pose = out.water ? 7 : 5; out.walk = 0; out.noClamp = 1; out.stat = 'Being rescued'; return out; }],
        [9.95, u => { at(inc.shore, Math.PI / 2, out, 5); out.stat = 'Saved by the lifeguard'; return out; }], [10.1, u => say(at(inc.shore, Math.PI / 2, out, 0), 'Who PUSHED me?!')]]); } },
    b: { spans: [[0, 0.85], [8.8, 9.42], [10.3, 10.95]], fn(inc, f, out) { const p = inc.p, Q = k => P(p.x + 2 + k * 1.15, p.z + p.face * 0.7);
      if (f < 1) { out.stat = 'Queueing for bread'; return tl(f, 0, [[0.25, u => at(Q(3), -Math.PI / 2, out)], [0.3, u => say(at(Q(3), -Math.PI / 2, out, 21), 'Hey! I was here first!')], [0.5, u => { at(Q(3), -Math.PI / 2, out, 12); out.stat = 'Fighting in the bread queue!'; return out; }], [0.66, u => { at(Q(3.6), -Math.PI / 2, out, 5); return say(out, 'Ouch!'); }], [0.85, u => { go(Q(3.6), P(p.x + 14, p.z), u, out); return say(out, u < 0.6 ? 'You\'ll regret this…' : ''); }]]); }
      if (f < 10) { out.stat = 'Sneaking around the pier…'; const Bk = P(inc.E.x - 0.3, inc.E.z - 1.2); return tl(f, 8.8, [[9.08, u => { go(inc.Pin, Bk, u, out); out.walk = u < 1 ? 1 : 0; return say(out, '…'); }], [9.16, u => at(Bk, 0, out, 13)], [9.42, u => say(go(Bk, inc.Pin, u, out, true), u < 0.4 ? 'Oops.' : '')]]); }
      const pl = S.spot('plaza'), sp = P(pl.x + ((inc.seed % 7) - 3) * 2, pl.z + 6); out.stat = 'Community service: sweeping the square';
      return tl(f, 10.3, [[10.95, u => { at(sp, Math.sin(f * 40) * 0.6, out, 18); out.prop = 5; if (f > 10.4 && f < 10.6) say(out, 'It was an accident!'); return out; }]]); } },
    guard: { spans: [[9.15, 9.98]], enter: 0.08, fn(inc, f, out) { const tw = P(inc.tower.x, inc.tower.z + 2.6), A = P(inc.W.x - 1, inc.W.z - 1); out.stat = 'Saving a swimmer';
      return tl(f, 9.15, [[9.2, u => say(at(tw, 0, out, 8), '!')], [9.45, u => { go(tw, A, sm(u), out, true); out.water = out.z > S.beachZ(out.x) ? 1 : 0; out.noClamp = 1; return say(out, u < 0.4 ? 'Hold on!' : ''); }],
        [9.75, u => { go(A, P(inc.shore.x - 1, inc.shore.z), u, out); out.water = out.z > S.beachZ(out.x) ? 1 : 0; out.noClamp = 1; return out; }], [9.98, u => say(at(P(inc.shore.x - 1, inc.shore.z), Math.PI / 2, out, 6), f > 9.85 ? 'Breathe!' : '')]]); } },
    cop: { spans: [[10.3, 10.95]], fn(inc, f, out) { const pl = S.spot('plaza'), sp = P(pl.x + ((inc.seed % 7) - 3) * 2 + 3, pl.z + 8.5); out.stat = 'Supervising community service'; return tl(f, 10.3, [[10.95, u => say(at(sp, Math.PI * 1.25, out, 21), f > 10.62 && f < 10.8 ? 'Sweep it ALL.' : '')]]); } }
  },
  crowdQueue: true,
  extra(inc, f, i, out) { // the bread queue
    const k = inc.queue.indexOf(i); if (k < 0 || f > 0.85) return null; const p = inc.p, slot = k < 2 ? k : k + 2;
    at(P(p.x + 2 + slot * 1.15, p.z + p.face * 0.7), -Math.PI / 2, out, f > 0.36 && f < 0.7 ? (k % 2 ? 24 : 21) : 0); out.stat = 'Queueing for bread';
    if (f > 0.4 && f < 0.65 && k % 3 === 0) say(out, ['Whoa!', 'Stop it!', 'It\'s just bread!'][k % 3 === 0 ? (k / 3) % 3 : 0]); return out;
  },
  spanExtra: [[-0.1, 0.95]],
  after: [{ len: 72, who: ['b'], when: gh => gh >= 9 && gh < 12, pose(inc, i, t, out) { const pl = S.spot('plaza'), sp = P(pl.x + ((inc.seed % 7) - 3) * 2, pl.z + 6); at(sp, Math.sin(t / 900) * 0.6, out, 18); out.prop = 5; out.stat = 'Community service: sweeping the square (3 days)'; return out; }, note: 'Community service for 3 days (the pier incident)' }],
  title: inc => `Bread-queue fight… and revenge at the pier`,
  desc: inc => `${name(inc.cast.a)} and ${name(inc.cast.b)} fought over the first spot at the ${inc.p.name}. That evening ${name(inc.cast.a)} was pushed off the pier. Lifeguard ${name(inc.cast.guard)} pulled them out. ${name(inc.cast.b)} got 3 days of sweeping the square.`,
  chapters: inc => [{ f: 0.15, t: `${name(inc.cast.a)} vs ${name(inc.cast.b)} in the bread queue` }, { f: 8.75, t: `${name(inc.cast.a)} pushed off the pier!` }, { f: 10.3, t: `${name(inc.cast.b)} sweeps the square` }],
  focus: (inc, f) => f < 1 ? { x: inc.p.x + 4, z: inc.p.z, d: 26, i: inc.cast.a } : f < 9.2 ? { x: inc.E.x, z: inc.E.z - 6, d: 30, i: inc.cast.b } : f < 10.2 ? { x: inc.shore.x, z: inc.shore.z + 6, d: 40, i: inc.cast.a } : { ...S.spot('plaza'), d: 30, i: inc.cast.b },
  hero: 'guard', heroWhy: 'the pier rescue'
});

// 4) DOCTOR FIGHTS A PATIENT → police car → arrest
def('doctor', {
  emoji: '🚓', at: [10.5, 12.5], len: 1.8, need: t => S.civDone('hospital', t) && S.civDone('police', t),
  setup(inc, used, pop) {
    const c = S.spot('hospital'); inc.c = c; inc.D = door(c);
    inc.cast = { doc: pickJob(inc, used, 1, pop, ['Doctor']), pat: pickAny(inc, used, 2, pop), nurse: pickJob(inc, used, 3, pop, ['Nurse', 'Doctor']), cop: pickJob(inc, used, 4, pop, ['Police Officer']) };
    inc.crowd = { ids: pickCrowd(inc, used, 10, inc.D, pop), c: P(inc.D.x + 1.5, inc.D.z + 1.5), r0: 5, r1: 8, a0: -1, arc: 2.6, f0: 0.22, f1: 1.25, stat: 'Watching the hospital drama', react: [[0.22, 1.0, (k, f) => k % 2 ? 24 : 21], [1.0, 1.25, 0]], lines: [[0.32, 0.6, ['The DOCTOR?!', 'Is this a TV show?', 'Call the police!']], [0.75, 1.0, ['Arrested!', 'Wow.', 'Didn\'t see that coming.']]] };
    inc.depot = road(S.spot('police')); inc.stop = P(c.x + 9, c.z + 17.8);
    return inc.cast.doc >= 0 && inc.cast.pat >= 0;
  },
  roles: {
    pat: { spans: [[0, 1.4]], fn(inc, f, out) { const D = inc.D, Y = P(D.x + 1.6, D.z + 2); out.stat = 'Waiting at the hospital';
      return tl(f, 0, [[0.16, u => say(at(Y, Math.PI, out, 0), f > 0.06 ? 'Doctor, I\'ve waited 3 hours!' : '')], [0.3, u => say(at(Y, -Math.PI / 2, out, 21), f > 0.21 && f < 0.27 ? 'I\'m IN the line!' : '')], [0.46, u => at(Y, -Math.PI / 2, out, 12)],
        [1.2, u => { at(P(Y.x + 0.8, Y.z), Math.PI / 2, out, 5); out.stat = 'Knocked down… by the doctor'; return say(out, f < 0.6 ? 'Ow!' : ''); }], [1.4, u => say(at(P(Y.x + 0.8, Y.z), -Math.PI / 2, out, 0), 'Best hospital ever.')]]); } },
    doc: { spans: [[0.1, 1.3]], enter: 0, fn(inc, f, out) { const D = inc.D, X = P(D.x, D.z + 2), car = inc.stop; out.stat = 'Arguing with a patient';
      return tl(f, 0.1, [[0.16, u => go(D, X, u, out)], [0.3, u => say(at(X, Math.PI / 2, out, 21), f > 0.17 && f < 0.21 ? 'Get in line like everyone else!' : f > 0.26 ? 'That\'s IT!' : '')], [0.48, u => { at(X, Math.PI / 2, out, 12); out.stat = 'Punching a patient!'; return out; }],
        [0.8, u => say(at(X, Math.PI / 2, out, 0), f > 0.55 && f < 0.7 ? 'He started it!' : '')], [0.86, u => { at(X, 0, out, 11); out.stat = 'Under arrest'; return say(out, 'But he started it!'); }],
        [1.0, u => { go(X, P(car.x - 2, car.z - 2.5), u, out); out.pose = 11; out.stat = 'Under arrest'; return out; }], [1.3, u => { out.vis = false; out.stat = 'In the back of a police car'; return out; }]]); } },
    nurse: { spans: [[0.5, 1.22]], fn(inc, f, out) { const D = inc.D, K = P(D.x + 2.4, D.z + 2.9); out.stat = 'Helping the patient'; return tl(f, 0.5, [[0.56, u => go(D, K, u, out, true)], [1.22, u => say(at(K, -Math.PI / 2, out, 6), f < 0.7 ? 'Stay still!' : '')]]); } },
    cop: { spans: [[0.7, 1.0]], enter: 0, exit: 0, fn(inc, f, out) { const car = inc.stop, X = P(inc.D.x, inc.D.z + 2), Y = P(X.x - 0.9, X.z + 0.4); out.stat = 'Making an arrest';
      return tl(f, 0.7, [[0.78, u => say(go(P(car.x - 2, car.z - 2.5), Y, u, out), 'Doctor! Hands behind your back.')], [0.86, u => at(Y, Math.PI / 2, out, 2)], [1.0, u => go(Y, P(car.x - 2.5, car.z - 2.5), u, out)]]); } }
  },
  veh(inc, f) { if (f < 0.42 || f > 1.32) return []; let q; if (f < 0.7) q = drive(inc.depot, inc.stop, (f - 0.42) / 0.28); else if (f < 1.02) q = { ...inc.stop, hd: Math.PI / 2 }; else q = drive(inc.stop, inc.depot, (f - 1.02) / 0.3); return [{ k: 'police', x: q.x, z: q.z, hd: q.hd, siren: true }]; },
  after: [{ len: 48, who: ['doc'], when: gh => gh >= 8 && gh < 15, pose(inc, i, t, out) { const H = S.homeSpot(i, t); at(P(H.x + 1, H.z + 1), 0, out, 9); out.stat = 'Suspended from the hospital (2 days)'; return out; }, note: 'Suspended from the hospital for 2 days' }],
  title: inc => `Dr. ${name(inc.cast.doc)} arrested at Island Hospital`,
  desc: inc => `A fight with patient ${name(inc.cast.pat)} in front of the hospital. Officer ${name(inc.cast.cop)} made the arrest. The doctor is suspended for 2 days.`,
  focus: (inc, f) => ({ x: inc.D.x + 2, z: inc.D.z + 3, d: 34, i: f < 0.7 ? inc.cast.doc : inc.cast.cop }),
  hero: 'cop', heroWhy: 'the hospital arrest'
});

// 5) SECRET KISS AT THE ZOO → caught on camera → breaking news → house arrest
def('kiss', {
  emoji: '💋', at: [19.2, 19.6], len: 13.6, need: t => (S.civDone('zoo', t) || S.civDone('park', t)) && S.popAt(t) > 40,
  setup(inc, used, pop) {
    const zoo = S.civDone('zoo', inc.t0), c = S.spot(zoo ? 'zoo' : 'park'); inc.zoo = zoo; inc.K = P(c.x + (zoo ? 24 : 9), c.z + (zoo ? -15 : -8)); inc.cam = P(inc.K.x + 5, inc.K.z + 5);
    inc.cast = { a: pickAny(inc, used, 1, pop), b: pickAny(inc, used, 2, pop), keeper: pickJob(inc, used, 3, pop, zoo ? ['Zookeeper', 'Security Guard'] : ['Gardener', 'Security Guard', 'Police Officer']), anchor: pickJob(inc, used, 4, pop, ['News Anchor', 'Journalist']) };
    const pl = S.spot('plaza'); inc.screen = P(pl.x, pl.z - 12);
    inc.crowd = { ids: pickCrowd(inc, used, 16, pl, pop, 7), c: inc.screen, r0: 6, r1: 12, a0: -1.0, arc: 2.0, f0: 12.7, f1: 13.5, stat: 'Watching Island News on the big screen', react: [[12.7, 13.5, (k, f) => (k + Math.floor(f * 10)) % 3 === 0 ? 24 : 21]], lines: [[12.8, 13.45, ['😱', 'NO WAY!', `Is that ${name(inc.cast.a)}?!`, 'At the ZOO?', 'I knew it!']]] };
    return inc.cast.a >= 0 && inc.cast.b >= 0;
  },
  roles: {
    a: { spans: [[0, 0.9]], enter: 0.25, fn(inc, f, out) { const K = inc.K, A = P(K.x - 0.32, K.z), E = P(K.x - 16, K.z - 10); out.stat = 'On a secret date';
      return tl(f, 0, [[0.15, u => go(P(K.x - 9, K.z - 4), A, u, out)], [0.3, u => say(at(A, Math.PI / 2, out, 14), '❤️')], [0.55, u => { at(A, Math.PI / 2, out, 20); return say(out, '💋'); }], [0.65, u => say(at(A, Math.PI, out, 24), 'Uh oh.')], [0.9, u => say(go(A, E, u, out, true), 'RUN!')]]); } },
    b: { spans: [[0, 0.9]], enter: 0.25, fn(inc, f, out) { const K = inc.K, B = P(K.x + 0.32, K.z), E = P(K.x + 14, K.z + 12); out.stat = 'On a secret date';
      return tl(f, 0, [[0.15, u => go(P(K.x + 8, K.z + 5), B, u, out)], [0.3, u => say(at(B, -Math.PI / 2, out, 14), f > 0.2 ? '❤️' : '')], [0.55, u => at(B, -Math.PI / 2, out, 20)], [0.65, u => at(B, Math.PI, out, 24)], [0.9, u => go(B, E, u, out, true)]]); } },
    keeper: { spans: [[0.52, 0.95]], fn(inc, f, out) { const K = inc.K, S0 = P(K.x - 2, K.z - 12), S1 = P(K.x - 1, K.z - 3.5); out.stat = 'Night patrol';
      return tl(f, 0.52, [[0.62, u => { go(S0, S1, u, out); out.prop = 3; return say(out, 'HEY! The zoo is closed!'); }], [0.95, u => { at(S1, 0, out, 21); out.prop = 3; return say(out, f < 0.8 ? 'Come back here!' : ''); }]]); } },
    anchor: { spans: [[12.6, 13.55]], enter: 0, exit: 0, fn(inc, f, out) { const s = ST.studio; at(P(s.x, s.z + 1.2), 0, out, 14); out.studio = 1; out.noClamp = 1; out.prop = 13; out.stat = 'Presenting Island News'; if (f > 12.72 && f < 12.95) say(out, 'Breaking news…'); else if (f > 13.05 && f < 13.3) say(out, 'Caught on camera!'); return out; } }
  },
  fx(inc, f) { const o = []; if (f < 0.95) o.push({ k: 'cctv', x: inc.cam.x, z: inc.cam.z, look: inc.K, rec: true }); if (f > 0.3 && f < 0.6) o.push({ k: 'hearts', x: inc.K.x, y: 2.6, z: inc.K.z });
    if (f > 12.65 && f < 13.6) o.push({ k: 'news', text: 'SECRET KISS AT THE ZOO!', sub: `${name(inc.cast.a)} & ${name(inc.cast.b)} · caught on camera`, x: inc.screen.x, z: inc.screen.z }); return o; },
  after: [{ len: 72, from: 13.6, who: ['a', 'b'], when: gh => gh >= 9 && gh < 20.5, pose(inc, i, t, out) { const H = S.homeSpot(i, t); at(P(H.x + 0.8, H.z + 0.8), 0, out, 9); out.stat = `House arrest (caught at the ${inc.zoo ? 'zoo' : 'park'})`; if ((t / 9000 + i) % 11 < 1) say(out, ['So bored…', 'Worth it.', '3 days?!'][i % 3]); return out; }, note: 'House arrest for 3 days (the zoo kiss)' }],
  title: inc => `Secret kiss at the ${inc.zoo ? 'zoo' : 'park'}, caught on camera`,
  desc: inc => `${name(inc.cast.a)} and ${name(inc.cast.b)} ${inc.zoo ? 'snuck into the zoo after closing' : 'hid behind the palms in Palm Park'}. The security camera saw everything. Island News broke the story the next morning. Sentence: 3 days of house arrest.`,
  chapters: inc => [{ f: 0.1, t: 'The secret date' }, { f: 12.65, t: 'Breaking news on the big screen' }, { f: 13.7, t: 'House arrest begins' }],
  focus: (inc, f) => f < 1 ? { x: inc.K.x, z: inc.K.z, d: 22, i: inc.cast.a } : { x: inc.screen.x, z: inc.screen.z + 9, d: 34, i: -1 },
  hero: 'keeper', heroWhy: 'catching the zoo sneakers'
});

// 6) THE PILOT OVERSLEPT
def('pilot', {
  emoji: '✈️', at: [8.0, 8.0], len: 2.7, need: t => S.civDone('airport', t),
  setup(inc, used, pop) {
    inc.cast = { pilot: pickJob(inc, used, 1, pop, ['Pilot']), att: pickJob(inc, used, 2, pop, ['Flight Attendant']) };
    inc.G = P(240, -497.5); inc.flight = 100 + (inc.seed % 800);
    inc.crowd = { ids: pickCrowd(inc, used, 12, inc.G, pop, 11), c: P(240, -500), r0: 3, r1: 8, a0: -1.4, arc: 2.8, f0: 0.2, f1: 2.15, hideAfter: 2.08, stat: 'Waiting for a delayed flight', react: [[1.05, 1.95, (k, f) => (k + Math.floor(f * 8)) % 4 === 0 ? 24 : 0], [1.95, 2.1, 1]],
      lines: [[1.1, 1.9, ['Where is the pilot?', 'We were supposed to leave at 9!', 'Unbelievable.', 'I have a meeting!', '…']], [1.95, 2.1, ['FINALLY!']]] };
    return inc.cast.pilot >= 0;
  },
  roles: {
    pilot: { spans: [[0, 2.0]], enter: 0, exit: 0, fn(inc, f, out, t) { const H = S.homeSpot(inc.cast.pilot, t), home = P(H.x, H.z);
      if (f < 1.35) { out.vis = false; out.x = H.x; out.z = H.z; out.stat = 'Still asleep… the alarm didn\'t ring'; return out; }
      if (f < 1.95) { goR(home, P(240, -499), sm((f - 1.35) / 0.6), out, true); out.stat = 'Running to the airport!'; return say(out, f < 1.5 ? 'MY ALARM!!!' : f > 1.8 ? 'Sorry! Sorry!' : ''); }
      out.vis = false; out.stat = 'Flying flight TI-' + inc.flight; return out; } },
    att: { spans: [[0.2, 2.12]], fn(inc, f, out) { const p = P(240.5, -501.5); at(p, 0, out, f > 1.2 && f < 1.4 ? 14 : 0); out.stat = 'Waiting at the gate'; if (f > 1.2 && f < 1.4) say(out, 'The pilot is… on the way.'); return out; } }
  },
  after: [{ len: 48, who: ['pilot'], note: 'No salary this month (overslept)' }],
  plane: inc => ({ depart: inc.t0 + 2.1 * GH }),
  title: inc => `The pilot overslept`,
  desc: inc => `Flight TI-${inc.flight} left more than an hour late. Pilot ${name(inc.cast.pilot)} ran all the way to the airport. No salary for the pilot this month.`,
  focus: (inc, f) => f < 1.35 || f > 1.9 ? { x: 240, z: -505, d: 60, i: -1 } : { x: 240, z: -400, d: 60, i: inc.cast.pilot }
});

// 7) BLACKOUT in a neighbourhood
def('outage', {
  emoji: '💡', at: [20.4, 21.0], len: 1.4, need: t => S.homes.some((h, k) => k < 60 && S.homeProg(k, t) >= 1) && S.popAt(t) > 60,
  setup(inc, used, pop) {
    const built = S.homes.map((h, k) => k).filter(k => S.homeProg(k, inc.t0) >= 1); const H = S.homes[built[hash(inc.seed) % built.length]], b = H.b; inc.b = b;
    inc.blocks = S.blocks.filter(o => Math.hypot(o.x - b.x, o.z - b.z) < 62 && /house|apt|tower/.test(o.use)).map(o => S.blocks.indexOf(o));
    inc.tr = P(b.x + 17.6, b.z + 17.6); inc.st = P(b.x, b.z + 16.5);
    inc.cast = { el: pickJob(inc, used, 1, pop, ['Electrician', 'Builder']) };
    inc.crowd = { ids: pickCrowd(inc, used, 14, inc.st, pop), c: inc.st, r0: 4, r1: 10, a0: -2.0, arc: 4.0, f0: 0.1, f1: 1.22, stat: 'Out on the street in the blackout', react: [[0.1, 1.0, (k) => k % 2 ? 17 : 21], [1.0, 1.22, 1]], prop: 3, lines: [[0.15, 0.95, ['Who turned off the lights?', 'My fridge!!', 'I was in the shower…', 'Wifi is DOWN!', 'Spooky.']], [1.0, 1.2, ['YAY!', 'Light!!']]] };
    inc.depot = road(S.spot('plaza')); inc.stop = P(inc.tr.x - 5, b.z + 22.2);
    return true;
  },
  roles: { el: { spans: [[0.38, 1.32]], enter: 0, exit: 0, fn(inc, f, out) { const V = inc.stop, K = P(inc.tr.x - 1.3, inc.tr.z + 1.3); out.stat = 'Fixing the blackout';
    return tl(f, 0.38, [[0.44, u => go(V, K, u, out)], [1.0, u => { at(K, Math.PI * 0.75, out, 2); out.prop = 16; if (f > 0.55 && f < 0.7) say(out, 'Who chewed this cable?!'); return out; }], [1.15, u => say(at(K, 0, out, 1), 'There you go!')], [1.32, u => go(K, V, u, out)]]); } } },
  fx(inc, f) { const o = [{ k: 'transformer', x: inc.tr.x, z: inc.tr.z }]; if (f > 0.02 && f < 1.0) o.push({ k: 'outage', blocks: inc.blocks }); if (f > 0.46 && f < 0.98 && (f * 60 % 3) < 1.6) o.push({ k: 'sparks', x: inc.tr.x, y: 2.4, z: inc.tr.z }); return o; },
  veh(inc, f) { if (f < 0.12 || f > 1.6) return []; let q; if (f < 0.38) q = drive(inc.depot, inc.stop, (f - 0.12) / 0.26); else if (f < 1.32) q = { ...inc.stop, hd: Math.PI / 2 }; else q = drive(inc.stop, inc.depot, (f - 1.32) / 0.28); return [{ k: 'van', x: q.x, z: q.z, hd: q.hd, label: 'POWER', color: '#f2c230' }]; },
  title: inc => `Blackout on ${S.streetName(true, Math.round((inc.b.z + 20 - S.GMIN) / S.BS))}`,
  desc: inc => `Half the neighbourhood went dark and everyone came out with phone torches. Electrician ${name(inc.cast.el)} found a chewed cable and brought the lights back.`,
  focus: inc => ({ x: inc.st.x + 6, z: inc.st.z + 3, d: 40, i: inc.cast.el }),
  hero: 'el', heroWhy: 'ending the blackout'
});

// 8) CAT STUCK IN A TREE
def('cat', {
  emoji: '🐱', at: [10, 17], len: 1.6, need: t => S.civDone('fire', t) && S.civDone('park', t),
  setup(inc, used, pop) {
    const c = S.spot('park'); inc.tree = P(c.x + 6, c.z - 6); inc.base = P(inc.tree.x, inc.tree.z + 2.6);
    inc.cast = { owner: pickAny(inc, used, 1, pop), ff: pickJob(inc, used, 2, pop, ['Firefighter']) };
    inc.crowd = { ids: pickCrowd(inc, used, 10, inc.base, pop), c: inc.tree, r0: 5, r1: 8, a0: 0.4, arc: 2.6, f0: 0.15, f1: 1.25, stat: 'Watching the cat rescue', react: [[0.15, 1.05, 21], [1.05, 1.25, 22]], lines: [[0.2, 0.6, ['Poor kitty!', 'How did it get up there?']], [1.05, 1.25, ['Aww!', 'Hero!']]] };
    inc.depot = road(S.spot('fire')); inc.stop = P(c.x + 10, c.z + 17.8);
    return inc.cast.ff >= 0;
  },
  roles: {
    owner: { spans: [[0, 1.35]], fn(inc, f, out) { const B = P(inc.base.x - 1.4, inc.base.z + 0.4); out.stat = 'My cat is stuck in a tree!';
      return tl(f, 0, [[1.0, u => say(at(B, Math.PI, out, 21), f < 0.35 ? 'Whiskers! Come down!' : f > 0.7 && f < 0.8 ? 'Be careful!' : '')], [1.35, u => { at(B, Math.PI / 2, out, 6); out.cat = 1; return say(out, f < 1.2 ? 'Thank you!!' : '❤️'); }]]); } },
    ff: { spans: [[0.4, 1.42]], enter: 0, exit: 0, fn(inc, f, out) { const V = inc.stop, L = P(inc.tree.x + 0.9, inc.tree.z + 1.2); out.stat = 'Rescuing a cat';
      return tl(f, 0.4, [[0.5, u => go(V, L, u, out)], [0.7, u => { at(L, Math.PI, out, 23); out.y = u * 6.2; return out; }], [0.78, u => { at(L, Math.PI, out, 23); out.y = 6.2; return say(out, 'Got you!'); }],
        [0.95, u => { at(L, Math.PI, out, 23); out.y = 6.2 * (1 - u); out.cat = 1; return out; }], [1.0, u => { go(L, P(inc.base.x - 0.3, inc.base.z + 0.4), u, out); out.cat = 1; return out; }], [1.42, u => go(P(inc.base.x - 0.3, inc.base.z + 0.4), V, u, out)]]); } }
  },
  fx(inc, f) { const o = [{ k: 'tree', x: inc.tree.x, z: inc.tree.z }]; if (f < 0.78) o.push({ k: 'cat', x: inc.tree.x + 0.6, y: 7.4, z: inc.tree.z + 0.6, meow: f < 0.5 }); if (f > 0.42 && f < 1.0) o.push({ k: 'ladder', a: [inc.tree.x + 1.1, 0, inc.tree.z + 1.4], h: 7 }); return o; },
  veh(inc, f) { if (f < 0.12 || f > 1.7) return []; let q; if (f < 0.4) q = drive(inc.depot, inc.stop, (f - 0.12) / 0.28); else if (f < 1.42) q = { ...inc.stop, hd: Math.PI / 2 }; else q = drive(inc.stop, inc.depot, (f - 1.42) / 0.28); return [{ k: 'fire', x: q.x, z: q.z, hd: q.hd, siren: f < 0.42 }]; },
  title: inc => `Firefighter ${name(inc.cast.ff)} rescued a cat`,
  desc: inc => `${name(inc.cast.owner)}'s cat got stuck at the top of the tallest tree in Palm Park. The fire brigade came with a ladder.`,
  focus: inc => ({ x: inc.tree.x, z: inc.tree.z + 6, d: 28, i: inc.cast.ff }),
  hero: 'ff', heroWhy: 'the cat rescue'
});

// 9) SWIMMER IN TROUBLE (also used when a player taps "Go for a swim")
def('swim', {
  emoji: '🛟', at: [13, 17], len: 1.2, need: t => S.civDone('beach', t) && (S.byJob.Lifeguard || []).some(i => i < S.popAt(t)),
  setup(inc, used, pop) {
    inc.cast = { v: inc.forced ?? pickAny(inc, used, 1, pop), g: pickJob(inc, used, 2, pop, ['Lifeguard']) }; used.add(inc.cast.v);
    const x = -60 + (inc.seed % 7) * 22; inc.x = x; inc.shore = S.beachZ(x); inc.W = P(x, inc.shore + 16); inc.S = P(x, inc.shore - 5); inc.tw = S.towerPos(1);
    inc.crowd = { ids: pickCrowd(inc, used, 10, inc.S, pop), c: P(x + 2, inc.shore - 6), r0: 3, r1: 7, a0: Math.PI * 0.6, arc: Math.PI * 1.6, f0: 0.25, f1: 1.15, stat: 'Watching the rescue', react: [[0.25, 0.8, 21], [0.95, 1.15, 22]], lines: [[0.3, 0.6, ['Lifeguard!!', 'Someone\'s drowning!']], [0.95, 1.15, ['Bravo!', 'Phew!']]] };
    return inc.cast.g >= 0;
  },
  roles: {
    v: { spans: [[0, 1.15]], fn(inc, f, out) { const W = inc.W, sh = inc.shore; out.noClamp = 1;
      return tl(f, 0, [[0.15, u => { go(P(W.x, sh - 10), W, u, out); out.water = out.z > sh ? 1 : 0; out.stat = 'Going for a swim…'; return out; }], [0.45, u => { at(W, Math.PI, out, 4); out.water = 1; out.stat = 'Drowning! Help!'; return say(out, 'HELP!'); }],
        [0.68, u => { go(W, P(W.x, sh - 4), u, out); out.water = out.z > sh ? 1 : 0; out.pose = out.water ? 7 : 5; out.walk = 0; out.stat = 'Being rescued'; return out; }], [1.15, u => { at(P(W.x + 0.9, sh - 5), Math.PI / 2, out, f < 0.82 ? 5 : 0); out.stat = 'Saved by the lifeguard'; return say(out, f > 0.84 ? 'Thank you!' : ''); }]]); } },
    g: { spans: [[0, 1.15]], fn(inc, f, out) { const tw = P(inc.tw.x, inc.tw.z + 2.6), W = inc.W, sh = inc.shore; out.noClamp = 1; out.stat = 'Saving a swimmer';
      return tl(f, 0, [[0.2, u => say(at(tw, 0, out), f > 0.14 ? '!' : '')], [0.45, u => { go(tw, P(W.x, W.z - 1.2), sm(u), out, true); out.water = out.z > S.beachZ(out.x) ? 1 : 0; return say(out, f < 0.3 ? 'Hold on!' : ''); }],
        [0.68, u => { go(P(W.x - 0.8, W.z - 1.2), P(W.x - 0.8, sh - 4), u, out); out.water = out.z > S.beachZ(out.x) ? 1 : 0; return out; }], [1.15, u => say(at(P(W.x - 0.9, sh - 5), Math.PI / 2, out, 6), f > 0.9 ? 'All good!' : '')]]); } }
  },
  title: inc => `${name(inc.cast.v)} nearly drowned at Sunny Beach`,
  desc: inc => `Lifeguard ${name(inc.cast.g)} sprinted into the sea and pulled them out in seconds.`,
  focus: inc => ({ x: inc.x, z: inc.shore + 4, d: 44, i: inc.cast.g }),
  hero: 'g', heroWhy: 'a beach rescue'
});

// 10) MEDAL CEREMONY for yesterday's hero
def('medal', {
  emoji: '🏅', at: [12, 17], len: 1.2, need: t => S.civDone('townhall', t),
  setup(inc, used, pop) {
    const prev = ST.daysMajors(inc.rd - 1).concat(ST.daysMajors(inc.rd).filter(x => x.t1 < inc.t0)).filter(x => x.T.hero && x.key !== 'medal');
    let h = -1, why = ''; for (let k = prev.length - 1; k >= 0 && h < 0; k--) { const x = ST.ensure(prev[k]); if (!x.ok) continue; const i = x.cast[x.T.hero]; if (i >= 0 && i < pop && !used.has(i)) { h = i; why = x.T.heroWhy; } }
    if (h < 0) return false; used.add(h);
    const el = S.election, E = el && inc.t0 > el.end ? S.stats(el.end).election : null, mayor = E ? S.byName(E.winner.cand) : -1;
    inc.cast = { hero: h, mayor: mayor >= 0 && !used.has(mayor) ? (used.add(mayor), mayor) : pickJob(inc, used, 2, pop, ['City Clerk']) }; inc.why = why; inc.isMayor = mayor >= 0;
    const c = S.spot('townhall'); inc.D = door(c); inc.pod = P(c.x, c.z + 16);
    inc.crowd = { ids: pickCrowd(inc, used, 22, inc.pod, pop), c: inc.pod, r0: 6, r1: 12, a0: -1.3, arc: 2.6, f0: 0.15, f1: 1.1, stat: 'At the medal ceremony', react: [[0.15, 0.55, 0], [0.55, 1.1, 22]], lines: [[0.6, 1.0, ['Bravo!', 'Speech!', 'Hero!', '👏👏']]] };
    return true;
  },
  roles: {
    mayor: { spans: [[0.1, 1.05]], fn(inc, f, out) { const p = P(inc.pod.x - 1.2, inc.pod.z - 1); at(p, 0, out, f > 0.25 && f < 0.45 ? 3 : 14); out.prop = f < 0.5 ? 13 : 0; out.stat = 'Giving a medal'; if (f > 0.25 && f < 0.48) say(out, `For bravery: ${name(inc.cast.hero)}!`); return out; } },
    hero: { spans: [[0.1, 1.05]], fn(inc, f, out) { const p = P(inc.pod.x + 1.2, inc.pod.z - 1); at(p, 0, out, f > 0.55 && f < 0.75 ? 1 : 0); out.prop = f > 0.5 ? 12 : 0; out.stat = 'Getting a medal for ' + inc.why; if (f > 0.62 && f < 0.85) say(out, 'Just doing my job.'); return out; } }
  },
  fx: (inc, f) => [{ k: 'podium', x: inc.pod.x, z: inc.pod.z - 1.2 }, ...(f > 0.5 && f < 0.9 ? [{ k: 'confetti', x: inc.pod.x, y: 8, z: inc.pod.z + 2 }] : [])],
  after: [{ len: 240, who: ['hero'], note: 'Medal for bravery 🏅' }],
  title: inc => `${name(inc.cast.hero)} got a medal for bravery`,
  desc: inc => `${inc.isMayor ? 'The mayor' : 'City Clerk ' + name(inc.cast.mayor)} pinned it on in front of Town Hall, for ${inc.why}.`,
  focus: inc => ({ x: inc.pod.x, z: inc.pod.z + 6, d: 30, i: inc.cast.hero })
});

// 11) FENDER-BENDER at a crossing
def('bump', {
  emoji: '🚗', at: [9, 18], len: 1.1, need: t => S.openShops(t).length > 4,
  setup(inc, used, pop) {
    const bs = S.openShops(inc.t0).map(x => x.h.b); if (!bs.length) return false; const b = bs[hash(inc.seed) % bs.length]; inc.I = P(b.x + 20, b.z + 20);
    inc.cast = { a: pickAny(inc, used, 1, pop), b: pickAny(inc, used, 2, pop), cop: pickJob(inc, used, 3, pop, ['Police Officer'], false) };
    inc.crowd = { ids: pickCrowd(inc, used, 7, inc.I, pop), c: inc.I, r0: 8, r1: 11, a0: 0, arc: Math.PI * 2, f0: 0.12, f1: 0.95, stat: 'Watching the car crash', react: [[0.12, 0.95, (k) => k % 2 ? 21 : 0]], lines: [[0.15, 0.5, ['Ouch!', 'Did they not see each other?', 'My insurance guy is here somewhere.']]] };
    inc.colA = inc.seed % 10; inc.colB = (inc.seed >>> 4) % 10;
    return inc.cast.a >= 0 && inc.cast.b >= 0;
  },
  roles: {
    a: { spans: [[0.12, 0.88]], enter: 0, exit: 0, fn(inc, f, out) { const I = inc.I, c = P(I.x - 2.2, I.z - 1.6), p = P(I.x - 4.2, I.z - 2.6); out.stat = 'Arguing after a car crash'; return tl(f, 0.12, [[0.16, u => go(c, p, u, out)], [0.62, u => say(at(p, Math.PI / 2, out, (f * 20 % 2) < 1 ? 21 : 14), f < 0.4 ? 'You didn\'t stop!' : '')], [0.82, u => at(p, Math.PI / 2, out, 0)], [0.88, u => go(p, c, u, out)]]); } },
    b: { spans: [[0.12, 0.88]], enter: 0, exit: 0, fn(inc, f, out) { const I = inc.I, c = P(I.x + 1.6, I.z - 2.2), p = P(I.x - 1.8, I.z - 2.6); out.stat = 'Arguing after a car crash'; return tl(f, 0.12, [[0.16, u => go(c, p, u, out)], [0.62, u => say(at(p, -Math.PI / 2, out, (f * 20 % 2) < 1 ? 14 : 21), f > 0.3 && f < 0.5 ? 'YOU didn\'t stop!' : '')], [0.82, u => at(p, -Math.PI / 2, out, 0)], [0.88, u => go(p, c, u, out)]]); } },
    cop: { spans: [[0.5, 0.95]], fn(inc, f, out) { const p = P(inc.I.x - 3, inc.I.z - 4.6); at(p, 0, out, 2); out.prop = 4; out.stat = 'Writing two tickets'; if (f > 0.58 && f < 0.78) say(out, 'Both of you. Ticket.'); return out; } }
  },
  veh(inc, f) { const I = inc.I; if (f > 1.05) return [];
    const A = f < 0.1 ? { x: lerp(I.x - 40, I.x - 2.2, f / 0.1), z: I.z - 2.2, hd: Math.PI / 2 } : f < 0.9 ? { x: I.x - 2.2, z: I.z - 2.2, hd: Math.PI / 2 + 0.2 } : { x: lerp(I.x - 2.2, I.x + 40, (f - 0.9) / 0.15), z: I.z - 2.2, hd: Math.PI / 2 };
    const B = f < 0.1 ? { x: I.x + 2.2, z: lerp(I.z + 40, I.z + 0.5, f / 0.1), hd: Math.PI } : f < 0.9 ? { x: I.x + 2.2, z: I.z + 0.5, hd: Math.PI - 0.25 } : { x: I.x + 2.2, z: lerp(I.z + 0.5, I.z - 40, (f - 0.9) / 0.15), hd: Math.PI };
    return [{ k: 'car', ...A, color: inc.colA }, { k: 'car', ...B, color: inc.colB }]; },
  fx: (inc, f) => f > 0.1 && f < 0.3 ? [{ k: 'stars', x: inc.I.x, y: 2.5, z: inc.I.z - 1 }, { k: 'smoke', x: inc.I.x, y: 1, z: inc.I.z - 1, s: 0.25 }] : [],
  title: inc => `Fender-bender on Main crossing`,
  desc: inc => `${name(inc.cast.a)} and ${name(inc.cast.b)} both said the other one didn't stop.${inc.cast.cop >= 0 ? ` Officer ${name(inc.cast.cop)} gave them both a ticket.` : ''}`,
  focus: inc => ({ x: inc.I.x, z: inc.I.z, d: 30, i: inc.cast.a })
});

// 12) SHARK PANIC (it was a dolphin)
def('shark', {
  emoji: '🦈', at: [13, 16.5], len: 1.2, need: t => S.civDone('beach', t) && S.popAt(t) > 25,
  setup(inc, used, pop) {
    inc.x = -30 + (inc.seed % 60); inc.sh = S.beachZ(inc.x);
    inc.cast = { g: pickJob(inc, used, 1, pop, ['Lifeguard']) };
    inc.sw = pickCrowd(inc, used, 12, P(inc.x, inc.sh), pop, 3);
    inc.crowd = { ids: inc.sw, c: P(inc.x, inc.sh), r0: 0, r1: 0, f0: 0, f1: 1.1 };
    return inc.sw.length > 3;
  },
  extra(inc, f, i, out) { const k = inc.sw.indexOf(i); if (k < 0) return null; const x = inc.x - 14 + k * 2.6, wz = inc.sh + 5 + (k % 3) * 3, bz = inc.sh - 6 - (k % 4) * 1.5; out.noClamp = 1; out.vis = true;
    if (f < 0.25) { at(P(x, wz), Math.PI, out, (k + Math.floor(f * 30)) % 3 ? 0 : 7); out.water = 1; out.stat = 'Swimming'; return out; }
    if (f < 0.45) { go(P(x, wz), P(x, bz), (f - 0.25) / 0.2, out, true); out.water = out.z > inc.sh ? 1 : 0; out.pose = 24; out.stat = 'Running from a SHARK!'; return say(out, k % 3 === 0 ? 'SHARK!!!' : k % 3 === 1 ? 'AAAH!' : ''); }
    at(P(x, bz), 0, out, f > 0.9 ? 0 : 21); out.stat = 'Shark watching'; if (f > 0.92 && k % 2) say(out, 'Haha…'); if (f > 0.5 && f < 0.75 && k % 4 === 0) say(out, 'Look at the fin!'); return out; },
  spanExtra: [[-0.05, 1.15]],
  roles: { g: { spans: [[0.15, 1.15]], fn(inc, f, out) { const p = P(inc.x + 4, inc.sh - 4); at(p, 0, out, f < 0.5 ? 8 : 21); out.stat = 'Shark alert!'; if (f > 0.2 && f < 0.42) say(out, 'OUT OF THE WATER!'); if (f > 0.88 && f < 1.1) say(out, 'It\'s just Dolly the dolphin.'); return out; } } },
  fx(inc, f) { if (f < 0.18 || f > 1.1) return []; const a = f * 9, o = [{ k: 'fin', x: inc.x + Math.cos(a) * 14, z: inc.sh + 26 + Math.sin(a) * 6, hd: a + Math.PI / 2 }]; if (f > 0.78 && f < 0.88) o.push({ k: 'dolphin', x: inc.x, z: inc.sh + 24, u: (f - 0.78) / 0.1 }); return o; },
  title: () => `Shark panic at Sunny Beach (it was a dolphin)`,
  desc: inc => `Everyone ran out of the water screaming. Lifeguard ${name(inc.cast.g)} checked with binoculars: it was Dolly, the island's friendly dolphin.`,
  focus: inc => ({ x: inc.x, z: inc.sh + 6, d: 52, i: -1 })
});

// 13) SURPRISE CONCERT on the square
def('concert', {
  emoji: '🎸', at: [19.4, 19.8], len: 1.4, need: t => (S.byJob.Musician || []).some(i => i < S.popAt(t)) && S.popAt(t) > 50,
  setup(inc, used, pop) {
    const c = S.spot('plaza'); inc.c = c; inc.stage = P(c.x, c.z - 8.5);
    inc.cast = { m: pickJob(inc, used, 1, pop, ['Musician']), m2: pickJob(inc, used, 2, pop, ['Musician', 'Influencer']) };
    inc.crowd = { ids: pickCrowd(inc, used, 34, c, pop), c: inc.stage, r0: 4, r1: 13, a0: -1.2, arc: 2.4, f0: 0.08, f1: 1.32, stat: 'At the surprise concert on the square', react: [[0.08, 1.32, (k, f) => (k + Math.floor(f * 6)) % 3 ? 27 : 1]], lines: [[0.2, 1.2, ['WOOO!', 'Encore!', '🎶', 'I love this song!']]] };
    return inc.cast.m >= 0;
  },
  roles: {
    m: { spans: [[0.05, 1.35]], fn(inc, f, out) { at(P(inc.stage.x - 1.5, inc.stage.z), 0, out, 16); out.prop = 1; out.stage = 1; out.stat = 'Playing a surprise concert'; if (f < 0.15) say(out, 'Hello Tiny Isle!!'); else if ((f * 10) % 3 < 0.5) say(out, '♪ ♫ ♪'); return out; } },
    m2: { spans: [[0.05, 1.35]], fn(inc, f, out) { at(P(inc.stage.x + 1.5, inc.stage.z), 0, out, f % 0.2 < 0.1 ? 3 : 27); out.prop = 13; out.stage = 1; out.stat = 'Singing at the surprise concert'; return out; } }
  },
  fx: (inc, f) => [{ k: 'stage', x: inc.stage.x, z: inc.stage.z }, { k: 'lights', x: inc.stage.x, z: inc.stage.z }, ...(f > 1.1 && f < 1.35 ? [{ k: 'confetti', x: inc.stage.x, y: 9, z: inc.stage.z + 5 }] : [])],
  title: inc => `${name(inc.cast.m)} played a surprise concert`,
  desc: inc => `Half the island danced on the Town Square until late.`,
  focus: inc => ({ x: inc.stage.x, z: inc.stage.z + 10, d: 34, i: inc.cast.m })
});

// ---------- small daily moments (one per game day) ----------
def('seagull', { major: false, emoji: '🐦', at: [11, 18], len: 0.45, need: t => S.civDone('beach', t),
  setup(inc, used, pop) { inc.cast = { v: pickAny(inc, used, 1, pop) }; inc.p = P(-20 + (inc.seed % 80), 365); return inc.cast.v >= 0; },
  roles: { v: { spans: [[0, 0.42]], fn(inc, f, out) { const p = inc.p; out.stat = 'Enjoying an ice cream'; return tl(f, 0, [[0.18, u => { at(p, Math.PI, out); out.prop = 6; return out; }], [0.42, u => { at(p, Math.PI, out, 24); return say(out, f < 0.32 ? 'MY ICE CREAM!!' : 'Not again…'); }]]); } } },
  fx: (inc, f) => f > 0.12 && f < 0.3 ? [{ k: 'swoop', x: inc.p.x, z: inc.p.z, u: (f - 0.12) / 0.18 }] : [],
  title: inc => `A seagull stole ${name(inc.cast.v)}'s ice cream`, desc: () => 'The seagulls of Tiny Isle strike again.', focus: inc => ({ ...inc.p, d: 18, i: inc.cast.v }) });
def('dogrun', { major: false, emoji: '🐕', at: [10, 19], len: 0.5, need: t => S.civDone('park', t),
  setup(inc, used, pop) { const L = []; for (let k = 0; k < 400 && !L.length; k++) { const i = hash(inc.seed + k * 7) % Math.max(1, pop); if (S.hasDog(i) && okActor(i, used)) L.push(i); } if (!L.length) return false; used.add(L[0]); inc.cast = { o: L[0] }; const c = S.spot('park'); inc.a = P(c.x - 10, c.z + 6); inc.b = P(c.x + 26, c.z - 24); return true; },
  roles: { o: { spans: [[0, 0.48]], fn(inc, f, out) { out.stat = 'Chasing their dog!'; go(inc.a, inc.b, f / 0.48, out, true); out.dog = 2; out.dogLead = 4 + Math.sin(f * 40); return say(out, f < 0.3 ? 'Come back, Biscuit!' : 'BISCUIT!!'); } } },
  title: inc => `${name(inc.cast.o)}'s dog ran off`, desc: () => 'A full chase through Palm Park.', focus: inc => ({ ...inc.a, d: 28, i: inc.cast.o }) });
def('slip', { major: false, emoji: '🍌', at: [9, 18], len: 0.35, need: () => true,
  setup(inc, used, pop) { inc.cast = { v: pickAny(inc, used, 1, pop), h: pickAny(inc, used, 2, pop) }; const c = S.spot('plaza'); inc.p = P(c.x + 8, c.z + 3); return inc.cast.v >= 0 && inc.cast.h >= 0; },
  roles: { v: { spans: [[0, 0.33]], fn(inc, f, out) { const p = inc.p; out.stat = 'Slipped on a banana'; return tl(f, 0, [[0.06, u => go(P(p.x - 4, p.z), p, u, out)], [0.22, u => say(at(p, Math.PI / 2, out, 5), 'OUCH!')], [0.33, u => say(at(p, Math.PI / 2, out), 'Who leaves a banana here?!')]]); } },
    h: { spans: [[0.08, 0.33]], fn(inc, f, out) { const p = P(inc.p.x + 1.4, inc.p.z + 0.8); at(p, -Math.PI / 2, out, f < 0.22 ? 6 : 0); out.stat = 'Helping someone up'; if (f > 0.12 && f < 0.2) say(out, 'You okay?'); return out; } } },
  fx: inc => [{ k: 'banana', x: inc.p.x + 0.3, z: inc.p.z }],
  title: inc => `${name(inc.cast.v)} slipped on a banana`, desc: inc => `${name(inc.cast.h)} helped them up. Nobody knows whose banana it was.`, focus: inc => ({ ...inc.p, d: 18, i: inc.cast.v }) });
def('proposal', { major: false, emoji: '💍', at: [18.0, 18.6], len: 0.5, need: t => S.civDone('beach', t) && S.popAt(t) > 40,
  setup(inc, used, pop) { inc.cast = { a: pickAny(inc, used, 1, pop), b: pickAny(inc, used, 2, pop) }; const x = -120 + (inc.seed % 220); inc.p = P(x, S.beachZ(x) - 7);
    inc.crowd = { ids: pickCrowd(inc, used, 8, inc.p, pop), c: inc.p, r0: 5, r1: 8, a0: Math.PI * 0.5, arc: Math.PI, f0: 0.1, f1: 0.5, react: [[0.32, 0.5, 22]], lines: [[0.33, 0.5, ['Awww!', '❤️', 'Congrats!']]] }; return inc.cast.a >= 0 && inc.cast.b >= 0; },
  roles: { a: { spans: [[0, 0.48]], fn(inc, f, out) { const p = P(inc.p.x - 0.7, inc.p.z); out.stat = 'Proposing!'; at(p, Math.PI / 2, out, f > 0.1 && f < 0.32 ? 6 : 14); out.prop = 15; if (f > 0.12 && f < 0.26) say(out, 'Will you marry me?'); return out; } },
    b: { spans: [[0, 0.48]], fn(inc, f, out) { const p = P(inc.p.x + 0.7, inc.p.z); out.stat = 'Just got engaged!'; at(p, -Math.PI / 2, out, f > 0.27 && f < 0.36 ? 1 : f > 0.36 ? 20 : 0); if (f > 0.27 && f < 0.36) say(out, 'YES!!!'); return out; } } },
  fx: (inc, f) => f > 0.28 && f < 0.48 ? [{ k: 'hearts', x: inc.p.x, y: 2.6, z: inc.p.z }] : [],
  title: inc => `${name(inc.cast.a)} proposed to ${name(inc.cast.b)} at sunset`, desc: () => 'She said yes. Or he did. Either way: YES.', focus: inc => ({ ...inc.p, d: 20, i: inc.cast.a }) });

// the moments worth filming (story time in game hours since the start) — used by the daily video
const BEATS = { fire: [[0, 0.2, 'smoke, the owner shouts FIRE', 'close'], [0.15, 0.42, 'fire truck races over, siren on', 'wide'], [0.48, 1.3, 'firefighters spray the flames', 'close'], [1.3, 1.5, 'fire out, crowd cheers', 'close']],
  pipe: [[0, 0.3, 'water gushes, workers run out', 'close'], [0.28, 0.5, 'plumber van arrives', 'wide'], [0.5, 1.05, 'plumber fixes the pipe', 'close'], [1.05, 1.25, 'water stops, workers cheer', 'close']],
  feud: [[0.2, 0.7, 'bread-queue argument and fight', 'close'], [8.75, 9.2, 'the push off the pier', 'close'], [9.2, 9.75, 'lifeguard rescue', 'wide'], [10.35, 10.9, 'community service: sweeping the square', 'close']],
  doctor: [[0.05, 0.3, 'patient and doctor argue', 'close'], [0.3, 0.5, 'the doctor punches the patient', 'close'], [0.42, 0.72, 'police car arrives', 'wide'], [0.72, 1.0, 'officer arrests the doctor', 'close']],
  kiss: [[0.15, 0.55, 'secret date and kiss (show on CCTV)', 'cctv'], [0.55, 0.85, 'keeper catches them, they run', 'close'], [12.7, 13.3, 'Island News studio', 'news'], [12.9, 13.4, 'crowd watches the big screen', 'screen']],
  pilot: [[0.6, 1.3, 'passengers wait at the gate', 'wide'], [1.35, 1.9, 'pilot runs to the airport', 'actor:pilot'], [2.1, 2.5, 'plane finally takes off', 'wide']],
  outage: [[0.05, 0.35, 'lights go out, everyone outside with torches', 'wide'], [0.45, 0.95, 'electrician fixes it, sparks', 'close'], [1.0, 1.15, 'lights back on', 'wide']],
  cat: [[0, 0.35, 'cat stuck in a tree', 'close'], [0.4, 0.8, 'firefighter climbs the ladder', 'close'], [0.95, 1.15, 'cat back to its owner', 'close']],
  swim: [[0.15, 0.45, 'swimmer shouts HELP', 'wide'], [0.2, 0.68, 'lifeguard sprints and swims', 'wide'], [0.7, 1.0, 'saved on the sand', 'close']],
  medal: [[0.2, 0.5, 'medal speech', 'close'], [0.5, 0.9, 'medal and confetti', 'close']],
  bump: [[0.05, 0.2, 'two cars crash', 'wide'], [0.2, 0.6, 'drivers argue', 'close'], [0.6, 0.8, 'police writes both a ticket', 'close']],
  shark: [[0.15, 0.45, 'SHARK! everyone runs out of the water', 'wide'], [0.78, 0.9, 'it was a dolphin', 'wide']],
  concert: [[0.1, 1.3, 'surprise concert, crowd dancing', 'wide']] };
ST.BEATS = BEATS;
const KEYS = Object.keys(TYPES), MAJORS = KEYS.filter(k => TYPES[k].major && k !== 'swim'), MINORS = KEYS.filter(k => !TYPES[k].major);
ST.TYPES = TYPES;
ST.studio = { x: 1400, z: 1400 };

// ---------- schedule ----------
const shuffled = (n, seed) => { const a = [...Array(n).keys()]; for (let k = n - 1; k > 0; k--) { const j = hash(seed * 977 + k) % (k + 1); [a[k], a[j]] = [a[j], a[k]]; } return a; };
// Each big story type has a minimum gap in days, so the island never repeats itself too soon.
const EVERY = { fire: 3, pipe: 2, feud: 5, doctor: 5, kiss: 6, pilot: 4, outage: 3, cat: 3, swim: 2, medal: 2, bump: 2, shark: 3, concert: 2 };
const WEIGHT = { fire: 3, pipe: 2, feud: 3, doctor: 3, kiss: 3, pilot: 3, outage: 2, cat: 2, swim: 2, medal: 2, bump: 2, shark: 2, concert: 2 };
const days = []; let lastUsed = {};
function computeDay(rd) {
  const hrs = shuffled(HOURS.length, rd * 7 + 3).slice(0, MAJ).map(k => HOURS[k]).sort((a, b) => a - b), today = new Set(), list = [];
  hrs.forEach((H, k) => {
    const th = CFG.EPOCH + rd * 864e5 + H * 3600e3;
    const cand = Object.keys(EVERY).filter(key => !today.has(key) && (lastUsed[key] === undefined || rd - lastUsed[key] >= EVERY[key]) && TYPES[key].need(th + 1800e3));
    if (!cand.length) return;
    let tot = 0; cand.forEach(c => tot += WEIGHT[c]); let r = h01(rd * 977 + k * 131 + 7) * tot, key = cand[0];
    for (const c of cand) { r -= WEIGHT[c]; if (r <= 0) { key = c; break; } }
    today.add(key); lastUsed[key] = rd;
    const T = TYPES[key], g0 = Math.floor(S.gtime(th)), ghs = T.at[0] + (T.at[1] - T.at[0]) * h01(rd * 131 + k), gd = ghs >= 18 ? g0 : g0 + 1;
    const t0 = S.atGame(gd, ghs);
    list.push({ id: `d${rd}-${k}`, key, T, rd, gd, t0, t1: t0 + T.len * GH, seed: hash(rd * 7919 + k * 31 + 17), major: true });
  });
  return list;
}
ST.daysMajors = rd => {
  if (rd < 0) return [];
  while (days.length <= rd) days.push(computeDay(days.length));
  return days[rd];
};
const minorCache = new Map();
function minorOf(gd) {
  if (minorCache.has(gd)) return minorCache.get(gd);
  const seed = hash(gd * 104729 + 5), tm = S.atGame(gd, 12); let inc = null;
  for (let k = 0; k < MINORS.length; k++) { const key = MINORS[(seed + k) % MINORS.length], T = TYPES[key]; if (!T.need(tm)) continue;
    const ghs = T.at[0] + (T.at[1] - T.at[0]) * h01(seed + 3), t0 = S.atGame(gd, ghs); inc = { id: `g${gd}`, key, T, gd, rd: Math.floor((t0 - CFG.EPOCH) / 864e5), t0, t1: t0 + T.len * GH, seed, major: false }; break; }
  minorCache.set(gd, inc); if (minorCache.size > 200) minorCache.delete(minorCache.keys().next().value);
  return inc;
}
const forced = [];
ST.force = (key, i, t) => { const T = TYPES[key]; const inc = { id: 'f' + forced.length, key, T, t0: t + 4000, t1: t + 4000 + T.len * GH, seed: hash(i * 31 + forced.length), major: false, forced: i, rd: Math.floor((t - CFG.EPOCH) / 864e5), gd: Math.floor(S.gtime(t)) }; forced.push(inc); return t; };
const castCache = new Map();
let casting = 0;
ST.ensure = inc => {
  if (inc.ok !== undefined) return inc;
  const c = castCache.get(inc.id); if (c) { Object.assign(inc, c); return inc; }
  const used = new Set(), pop = present(inc.t0); inc.cast = {}; inc.crowd = null; inc.ok = false;
  casting++; if (pop > 3) { try { inc.ok = !!inc.T.setup(inc, used, pop); } catch (e) { inc.ok = false; } } casting--;
  if (inc.ok) for (const k in inc.cast) if (inc.cast[k] < 0) delete inc.cast[k];
  const keep = {}; for (const k in inc) if (!['T', 'id', 'key', 'rd', 'gd', 't0', 't1', 'seed', 'major', 'forced'].includes(k)) keep[k] = inc[k];
  castCache.set(inc.id, keep); return inc;
};
ST.reset = () => { castCache.clear(); days.length = 0; lastUsed = {}; minorCache.clear(); frameT = NaN; };

// incidents that touch [ta, tb]
function around(ta, tb, minorFrom) {
  const out = [], r0 = Math.floor((ta - CFG.EPOCH) / 864e5) - 1, r1 = Math.floor((tb - CFG.EPOCH) / 864e5);
  for (let rd = r0; rd <= r1; rd++) for (const inc of ST.daysMajors(rd)) out.push(inc);
  const g0 = Math.floor(S.gtime(minorFrom ?? ta)) - 1, g1 = Math.floor(S.gtime(tb));
  for (let gd = g0; gd <= g1; gd++) { const m = minorOf(gd); if (m) out.push(m); }
  for (const f of forced) out.push(f);
  return out;
}
const afterLen = T => Math.max(0, ...(T.after || []).map(a => (a.from ?? T.len) - T.len + a.len));

// ---------- per frame: who is busy with a story ----------
let ACT = new Map(), FX = [], VEH = [], NOTES = new Map(), frameT = NaN, LIVE = [];
ST.frame = t => {
  if (t === frameT) return; frameT = t; ACT = new Map(); FX = []; VEH = []; NOTES = new Map(); LIVE = [];
  const list = around(t - 4 * 864e5, t + 0.5 * GH, t - 2 * GH);
  for (const inc of list) {
    const T = inc.T, f = (t - inc.t0) / GH;
    if (f < -0.4 || f > T.len + afterLen(T) + 0.3) continue;
    ST.ensure(inc); if (!inc.ok) continue;
    if (f >= -0.05 && f <= T.len) LIVE.push(inc);
    if (f <= T.len + 0.3) {
      for (const [role, R] of Object.entries(T.roles || {})) { const i = inc.cast[role]; if (i === undefined || i < 0 || ACT.has(i)) continue;
        const E = R.enter ?? T.enter, X = R.exit ?? T.exit; for (const sp of R.spans) if (f >= sp[0] - E && f <= sp[1] + X) { ACT.set(i, { inc, role, R, sp, E, X }); break; } }
      if (T.extra) for (const sp of T.spanExtra || []) if (f >= sp[0] && f <= sp[1]) for (const i of (inc.queue || []).concat(T.key === 'shark' ? inc.sw : [])) if (!ACT.has(i)) ACT.set(i, { inc, extra: true });
      const C = inc.crowd; if (C && !(T.key === 'shark')) for (let k = 0; k < C.ids.length; k++) { const i = C.ids[k]; if (ACT.has(i)) continue; if (f >= C.f0 - 0.12 && f <= C.f1 + 0.12) ACT.set(i, { inc, crowd: k, sp: [C.f0, C.f1], E: 0.12, X: 0.12 }); }
      if (f >= 0 && f <= T.len) { if (T.fx) FX.push(...T.fx(inc, f, t)); if (T.veh) VEH.push(...T.veh(inc, f, t)); }
    }
    for (const A of T.after || []) { const a0 = A.from ?? T.len, fa = f - a0; if (fa < 0 || fa > A.len) continue;
      if (A.fx) FX.push(...A.fx(inc, fa));
      for (const role of A.who || []) { const i = inc.cast[role]; if (i === undefined || i < 0) continue; if (A.note) NOTES.set(i, A.note);
        if (A.pose && !ACT.has(i)) { const gh = (S.gtime(t) % 1) * 24; if (!A.when || A.when(gh)) ACT.set(i, { inc, after: A }); } } }
  }
};
ST.actOf = (i, t) => { if (t !== undefined && t !== frameT) ST.frame(t); return ACT.get(i); };
ST.fx = () => FX; ST.vehicles = () => VEH; ST.note = i => NOTES.get(i) || ''; ST.live = () => LIVE;
const tmp = {};
function rolePos(a, i, f, t, out) {
  const inc = a.inc;
  Object.assign(out, { walk: 0, pose: 0, bubble: '', prop: 0, water: 0, y: 0, noClamp: 0, vis: true, stage: 0, hat: -1, dog: 0, cat: 0, studio: 0 });
  if (a.crowd !== undefined) return crowdPose(inc, a.crowd, f, out);
  return a.R.fn(inc, f, out, t);
}
ST.pose = (a, i, t, out) => {
  const inc = a.inc, f = (t - inc.t0) / GH;
  out.act = inc; out.where = 'story';
  if (a.after) { Object.assign(out, { walk: 0, pose: 0, bubble: '', prop: 0, water: 0, y: 0, vis: true }); return a.after.pose(inc, i, t, out); }
  if (a.extra) { Object.assign(out, { walk: 0, pose: 0, bubble: '', prop: 0, water: 0, y: 0, vis: true, noClamp: 0 }); const r = inc.T.extra(inc, f, i, out); if (r) return r; return S.state(i, t, out, true); }
  const [f0, f1] = a.sp;
  if (f < f0 || f > f1) {
    const enter = f < f0, edgeF = enter ? f0 : f1, u = enter ? (f - (f0 - a.E)) / a.E : (f - f1) / a.X;
    const n = {}; S.state(i, t, n, true); rolePos(a, i, edgeF, t, out);
    if (!out.vis) { if (enter && n.vis) { out.vis = false; return out; } Object.assign(out, n); return out; }
    const ex = out.x, ez = out.z, sx = enter ? n.x : ex, sz = enter ? n.z : ez, tx = enter ? ex : n.x, tz = enter ? ez : n.z, uu = clamp(u, 0, 1);
    out.x = lerp(sx, tx, uu); out.z = lerp(sz, tz, uu); out.hd = Math.atan2(tx - sx, tz - sz); out.walk = Math.hypot(tx - sx, tz - sz) > 0.5 ? (Math.hypot(tx - sx, tz - sz) / (a.E * GH / 1000) > 3 ? 2 : 1) : 0;
    out.pose = 0; out.bubble = ''; out.y = 0; out.water = 0; out.vis = true; out.stat = enter ? 'Running over to see what\'s happening' : n.stat; out.prop = 0;
    if (!enter && !n.vis && uu > 0.97) out.vis = false;
    return out;
  }
  return rolePos(a, i, f, t, out);
};

// ---------- feed / video facts ----------
// translated feed texts (site only; videos always use the English originals)
const LX = inc => (typeof window !== 'undefined' && window.TI_SI && window.TI_SI[inc.key]) || null;
const HX = { name: i => name(i), civN, street: (a, b) => S.streetName(a, b), S };
const pubTitle = inc => { try { const X = LX(inc); return X && X.title ? X.title(inc, HX) : inc.T.title(inc); } catch (e) { try { return inc.T.title(inc); } catch (e2) { return inc.key; } } };
const pubDesc = inc => { try { const X = LX(inc); return X && X.desc ? X.desc(inc, HX) : inc.T.desc(inc); } catch (e) { try { return inc.T.desc(inc); } catch (e2) { return ''; } } };
const pubChapters = inc => { const T = inc.T; if (!T.chapters) return [{ f: 0, t: pubTitle(inc) }]; const X = LX(inc); if (X && X.chapters) { try { return X.chapters(inc, HX); } catch (e) {} } return T.chapters(inc); };
ST.describe = inc => { ST.ensure(inc); if (!inc.ok) return null; const T = inc.T;
  const chapters = pubChapters(inc).map(c => ({ t: inc.t0 + c.f * GH, title: c.t }));
  const cast = {}; for (const k in inc.cast) cast[k] = S.R[inc.cast[k]]?.u;
  return { id: inc.id, key: inc.key, emoji: T.emoji, major: inc.major, title: pubTitle(inc), desc: pubDesc(inc), t0: inc.t0, t1: inc.t1, chapters, cast, beats: (BEATS[inc.key] || [[0, T.len, 'the moment', 'close']]).map(([f0, f1, what, shot]) => ({ f0, f1, what, shot })), inc }; };
ST.list = (ta, tb, opts = {}) => around(ta, tb).filter(x => x.t0 <= tb && x.t1 + (opts.tail || 0) >= ta && (opts.minor !== false || x.major)).map(ST.describe).filter(Boolean).sort((a, b) => a.t0 - b.t0);
ST.focus = (inc, t) => { ST.ensure(inc); const f = (t - inc.t0) / GH; return inc.T.focus ? inc.T.focus(inc, f) : null; };
ST.next = t => { for (let rd = Math.floor((t - CFG.EPOCH) / 864e5); rd < Math.floor((t - CFG.EPOCH) / 864e5) + 3; rd++) for (const x of ST.daysMajors(rd)) if (x.t0 > t) return x.t0; return null; };
// what people gossip about after a big story
let gosC = { k: NaN, best: null };
ST.gossip = (t, s) => { if ((s & 3) !== 0 || casting) return null; const key = Math.floor(t / 20000); if (gosC.k !== key) { let best = null; for (const inc of around(t - 864e5, t, t)) if (inc.major && inc.t1 < t && t - inc.t1 < 8 * GH) best = inc; if (best) ST.ensure(best); gosC = { k: key, best: best && best.ok ? best : null }; }
  const best = gosC.best; if (!best) return null;
  const c = Object.values(best.cast).filter(i => i >= 0); const who = c.length ? name(c[s % c.length]) : 'them';
  const L = { fire: ['Did you see the fire?!', `${who} is a hero.`], pipe: ['Town Hall flooded, haha', 'Free shower!'], feud: [`${who} pushed someone off the pier!`, 'Over BREAD?!'], doctor: [`Dr. ${who}… arrested!`, 'Never going to that hospital again.'],
    kiss: [`${who} at the ZOO?!`, 'Did you watch the news?'], pilot: ['The pilot overslept, lol', 'No salary for him!'], outage: ['My fridge is ruined.', 'Blackout again?'], cat: ['That cat is famous now.'], swim: [`${who} almost drowned!`], medal: [`${who} got a medal!`], bump: ['Two cars, one crossing…'], shark: ['It was a DOLPHIN.', 'I wasn\'t scared.'], concert: ['Best concert ever!'] }[best.key] || ['Crazy day!'];
  return L[(s >>> 3) % L.length]; };
// plane: daily flight leaves at 9:00, lands at 16:00 (later on oversleeping days)
ST.plane = t => { const g = S.gtime(t), gd = Math.floor(g), gh = (g - gd) * 24; let dep = S.atGame(gd, 9);
  for (const inc of ST.daysMajors(Math.floor((t - CFG.EPOCH) / 864e5))) if (inc.key === 'pilot' && inc.gd === gd) { ST.ensure(inc); if (inc.ok) dep = inc.T.plane(inc).depart; }
  return { dep, land: S.atGame(gd, 16), gh }; };
}
