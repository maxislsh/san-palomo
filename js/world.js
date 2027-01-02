'use strict';
/* Сан-Паломо: город, холмы, море, небо */
const P = 64, RW = 14, NI = 11, NJ = 9;               // шаг сетки, ширина дороги, число улиц
const RX = i => -320 + i * P, RZ = j => -192 + j * P;  // оси улиц
const BX = i => RX(i) + 32, BZ = j => RZ(j) + 32;      // центры кварталов
const CITY = { x0: -327, x1: 327, z0: -199, z1: 327 };
const SEA = -1.3;
// V виллы, A жилые дома, T башни, H домики, P парк, W склады, D порт, O отели, C торговые ряды, s/G/B/K/g/X особые места
const PLAN = ['VVVVAAVVWW', 'VVAACAACsW', 'HHPCTTXCWW', 'HHHCTTTAWW', 'HHGCTTTCWD', 'HHBCCAgAWD', 'AACKsAPADD', 'OOOOOOOODD'];

const scene = new THREE.Scene();
const W = { boxes: [], grid: new Map(), ramps: [], props: [], parked: [], beacons: [], jets: [], night: 0 };
const GC = 24, gk = (x, z) => Math.floor(x / GC) * 1000 + Math.floor(z / GC);
function solid(x, z, w, d, y0, y1, tag) {
  const b = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0, y1, tag }; W.boxes.push(b);
  for (let a = Math.floor(b.x0 / GC); a <= Math.floor(b.x1 / GC); a++) for (let c = Math.floor(b.z0 / GC); c <= Math.floor(b.z1 / GC); c++) { const k = a * 1000 + c; if (!W.grid.has(k)) W.grid.set(k, []); W.grid.get(k).push(b); }
  return b;
}
const _near = new Set();
function boxesNear(x, z, r) {
  _near.clear();
  for (let a = Math.floor((x - r) / GC); a <= Math.floor((x + r) / GC); a++) for (let c = Math.floor((z - r) / GC); c <= Math.floor((z + r) / GC); c++) { const l = W.grid.get(a * 1000 + c); if (l) for (const b of l) _near.add(b); }
  return _near;
}

/* ---------- рельеф ---------- */
const HX0 = -1200, HZ0 = -1350, HC = 5, HNX = 481, HNZ = 511;
// новые земли: [вид, x, z, радиус]
const LANDS = [['desert', 880, -20, 280], ['desert', 880, -430, 190], ['snow', 640, -860, 190], ['snow', 250, -1060, 235], ['snow', 0, -1065, 250], ['snow', -280, -1030, 190], ['town', -520, -960, 170], ['town', -860, -740, 235], ['swamp', -865, -350, 170], ['swamp', -880, 60, 270], ['jungle', 130, 920, 190]];
const TOWN = { x0: -967, x1: -761, z0: -839, z1: -633 }, FLATS = [[-973, -845, -755, -627, 0, 34], [868, -165, 990, 205, 3, 40], [-60, -935, 110, -885, 9, 30], [-945, 60, -830, 135, .4, 22], [165, 850, 235, 905, 7, 24], [752, -438, 840, -362, 6, 26], [992, -98, 1142, 52, 3, 22]]; // ровные места: x0, z0, x1, z1, высота, скат
const ROADP = [ // дороги нового берега, порядок важен: следующие подстраиваются под готовые
  [[327, -64], [400, -64], [440, -64], [560, -64], [610, -64], [680, -64], [745, -90], [790, -180], [830, -300], [880, -420], [885, -560], [840, -690], [755, -800], [620, -880], [470, -890], [340, -880], [262, -870]],
  [[300, -410], [334, -432], [352, -490], [350, -555], [340, -610], [340, -650], [340, -680], [340, -790], [340, -830], [340, -880]],
  [[262, -870], [150, -874], [20, -870], [-120, -875], [-280, -915], [-420, -950], [-560, -920], [-680, -830], [-725, -776], [-768, -768]],
  [[-327, -128], [-400, -128], [-440, -128], [-560, -128], [-620, -128], [-700, -128], [-775, -118], [-840, -60], [-868, 0], [-872, 50], [-872, 78]],
  [[-896, -640], [-896, -600], [-870, -500], [-880, -370], [-845, -250], [-775, -118]],
  [[745, -90], [800, -78], [850, -40], [886, -20], [905, -20]]
], DECKS = [[440, 560, -64, 1], [-560, -440, -128, 1], [-790, -680, 340, 0]], ROADS = []; // мосты: от, до, вторая координата, вдоль x
const HM = new Float32Array(HNX * HNZ), HR = new Float32Array(HNX * HNZ).fill(999);
const COUNTRY = new THREE.CatmullRomCurve3([[-192, -192], [-192, -235], [-215, -285], [-270, -335], [-285, -420], [-215, -490], [-95, -518], [-20, -455], [50, -400], [140, -440], [235, -480], [300, -410], [255, -320], [200, -270], [192, -235], [192, -192]].map(p => V3(p[0], 0, p[1])), false, 'centripetal');
const VILLA = { x: -62, z: -556 }, PEAK = { x: 150, z: -545 };
const croad = [];
const LW = {}; let landD, landW, N2; // расстояние до нового берега, доли видов местности
function inTown(x, z, m = 0) { return x > TOWN.x0 - m && x < TOWN.x1 + m && z > TOWN.z0 - m && z < TOWN.z1 + m; }
// сетки улиц: город, Порто-Луна, позже Санта-Нева; границы заданы номерами улиц
const GRIDS = [{ i0: 0, i1: 10, j0: 0, j1: 8 }, { i0: -10, i1: -7, j0: -10, j1: -7 }], gridAt = (x, z, m = 0) => GRIDS.find(g => x > RX(g.i0) - 7 - m && x < RX(g.i1) + 7 + m && z > RZ(g.j0) - 7 - m && z < RZ(g.j1) + 7 + m);
const sameSide = p => (p.x > 1450) === (player.pos().x > 1450); // Санта-Нева лежит восточнее, за морем
(function terrain() {
  const n2 = N2 = (x, z) => { const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }; const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); };
  const coast = (x, z) => { const qx = Math.abs(x) - 275, qz = Math.abs(z + 110) - 385; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - 120 + (n2(x / 45, z / 45) - .5) * 14; };
  const raw = (x, z) => {
    const d = coast(x, z), m = smooth(-212, -330, z) * smooth(-8, -90, d);
    let h = m * (14 + 58 * n2(x / 120 + 7, z / 120) ** 1.3 + 22 * n2(x / 46, z / 46 + 3) + 5 * n2(x / 16, z / 16));
    h += 34 * Math.exp(-((x - PEAK.x) ** 2 + (z - PEAK.z) ** 2) / 2600) * m;
    return h - smooth(-18, 34, d) * 9;
  };
  landD = (x, z) => { let d = 1e9; for (const l of LANDS) d = Math.min(d, Math.hypot(x - l[1], z - l[2]) - l[3]); return d > 90 ? d : d + (n2(x / 55, z / 55) - .5) * 40 + (n2(x / 19, z / 19) - .5) * 9; };
  landW = (x, z) => { LW.desert = LW.snow = LW.town = LW.swamp = LW.jungle = 0; let t = 0; for (const l of LANDS) LW[l[0]] = Math.max(LW[l[0]], smooth(80, -70, Math.hypot(x - l[1], z - l[2]) - l[3])); for (const k in LW) t += LW[k]; for (const k in LW) LW[k] /= t || 1; return LW; };
  const pk = (x, z, a, b, h, s) => h * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (2 * s * s)), BUMP = {
    desert: (x, z) => 2 + 5 * n2(x / 70, z / 70) + 2.4 * Math.abs(Math.sin(x * .05 + n2(x / 60, z / 60) * 5)) + 24 * smooth(.66, .75, n2(x / 85 + 3, z / 85)),
    snow: (x, z) => (pk(x, z, -10, -1120, 128, 92) + pk(x, z, 235, -1150, 88, 76) + pk(x, z, -215, -1125, 72, 70) + pk(x, z, 640, -930, 40, 60)) * (.82 + .4 * n2(x / 42, z / 42)) + 12 * n2(x / 60, z / 60) + 3,
    town: (x, z) => 1 + 7 * n2(x / 60, z / 60), swamp: (x, z) => lerp(-2.3, .1, smooth(.46, .62, n2(x / 26 + 9, z / 26))),
    jungle: (x, z) => 3 + pk(x, z, 110, 975, 46, 62) + 9 * n2(x / 40, z / 40) };
  const raw0 = raw, rawN = (x, z) => { let h = raw0(x, z); const d = landD(x, z); if (d > 40) return h; const w = landW(x, z); let b = 0; for (const k in w) if (w[k] > 0) b += w[k] * BUMP[k](x, z); let q = lerp(-9, .6, smooth(34, -14, d)) + b * smooth(4, -46, d); for (const f of FLATS) { const e = Math.hypot(Math.max(f[0] - x, x - f[2], 0), Math.max(f[1] - z, z - f[3], 0)); if (e < f[5]) q = lerp(f[4], q, smooth(0, f[5], e)); } return Math.max(h, q); };
  for (let j = 0; j < HNZ; j++) for (let i = 0; i < HNX; i++) HM[j * HNX + i] = rawN(HX0 + i * HC, HZ0 + j * HC);
  // сельская дорога: берём высоты вдоль кривой, сглаживаем и врезаем в холмы
  const N = 620, pts = COUNTRY.getSpacedPoints(N), hs = pts.map(p => raw(p.x, p.z));
  const sm = hs.map((_, i) => { let s = 0, n = 0; for (let k = -26; k <= 26; k++) { const q = clamp(i + k, 0, N); s += hs[q]; n++; } return s / n; });
  pts.forEach((p, i) => { p.y = sm[i] * smooth(0, 34, i) * smooth(N, N - 34, i); croad.push(p); });
  const carve = (px, pz, y, r0, r1) => {
    for (let j = Math.floor((pz - r1 - HZ0) / HC); j <= (pz + r1 - HZ0) / HC; j++) for (let i = Math.floor((px - r1 - HX0) / HC); i <= (px + r1 - HX0) / HC; i++) {
      if (i < 0 || j < 0 || i >= HNX || j >= HNZ) continue; const k = j * HNX + i, d = Math.hypot(HX0 + i * HC - px, HZ0 + j * HC - pz) - r0;
      if (d < HR[k]) { HR[k] = d; tgt[k] = y; }
    }
  };
  const tgt = new Float32Array(HNX * HNZ);
  croad.forEach(p => carve(p.x, p.z, p.y, 11, 40));
  const onDeck = p => DECKS.some(d => d[3] ? Math.abs(p.z - d[2]) < 3 && p.x > d[0] && p.x < d[1] : Math.abs(p.x - d[2]) < 3 && p.z > d[0] && p.z < d[1]);
  for (const P_ of ROADP) { // уровень: по земле не ниже метра, над водой шесть метров
    const cv = new THREE.CatmullRomCurve3(P_.map(p => V3(p[0], 0, p[1])), false, 'centripetal'), n = Math.round(cv.getLength() / 4), L = cv.getSpacedPoints(n), h0 = L.map(p => rawN(p.x, p.z)), wet = h0.map((_, i) => h0.slice(Math.max(0, i - 8), i + 9).some(v => v < -2.8)), y1 = h0.map((h, i) => wet[i] ? 6 : Math.max(1, h));
    const end = p => { if (p.x > CITY.x0 - 9 && p.x < CITY.x1 + 9 && p.z > CITY.z0 - 9 && p.z < CITY.z1 + 9 || p.x > TOWN.x0 - 9 && p.x < TOWN.x1 + 9 && p.z > TOWN.z0 - 9 && p.z < TOWN.z1 + 9) return 0; for (const r of [croad, ...ROADS]) for (const q of r) if (Math.hypot(q.x - p.x, q.z - p.z) < 5) return q.y; return null; }, a = end(L[0]), b = end(L[n]);
    L.forEach((p, i) => { let s = 0, c = 0; for (let k = -11; k <= 11; k++) { s += y1[clamp(i + k, 0, n)]; c++; } p.y = s / c; }); L.forEach((p, i) => { if (a !== null) p.y = lerp(a, p.y, smooth(0, 16, i)); if (b !== null) p.y = lerp(b, p.y, smooth(0, 16, n - i)); p.deck = onDeck(p); });
    for (let i = 1; i <= n; i++) L[i].y = Math.min(L[i].y, L[i - 1].y + .44); for (let i = n - 1; i >= 0; i--) L[i].y = Math.min(L[i].y, L[i + 1].y + .44); // подъём не круче 11%
    L.forEach((p, i) => { if (a !== null) p.y = Math.max(p.y, a - i * .98); if (b !== null) p.y = Math.max(p.y, b - (n - i) * .98); }); { const q = L.map(p => p.y); L.forEach((p, i) => { if (i > 3 && i < n - 3) { let s = 0; for (let k = -3; k <= 3; k++) s += q[i + k]; p.y = s / 7; } }); } L.forEach((p, i) => p.nd = !p.deck && (L[i - 1]?.deck || L[i + 1]?.deck)); L.forEach(p => { if (p.deck || p.nd) p.y = 6; }); ROADS.push(L);
    L.forEach(p => p.deck || carve(p.x, p.z, p.y, 11, 40)); }
  let vy = 0, bd = 1e9; croad.forEach(p => { const d = dist2(p, VILLA); if (d < bd) { bd = d; vy = p.y; } });
  VILLA.y = vy; carve(VILLA.x, VILLA.z, vy, 40, 72); carve(PEAK.x, PEAK.z, raw(PEAK.x, PEAK.z), 12, 40);
  for (let k = 0; k < HM.length; k++) if (HR[k] < 32) HM[k] = lerp(tgt[k], HM[k], smooth(0, 32, HR[k]));
  for (let j = 0; j < HNZ; j++) for (let i = 0; i < HNX; i++) { const x = HX0 + i * HC, z = HZ0 + j * HC; if (x > CITY.x0 - 6 && x < CITY.x1 + 6 && z > CITY.z0 - 6 && z < CITY.z1 + 6 || inTown(x, z, 6)) HM[j * HNX + i] = 0; else for (const d of DECKS) { const u = d[3] ? x : z, v = d[3] ? z : x; if (Math.abs(v - d[2]) < 13 && u > d[0] + 3 && u < d[1] - 3) HM[j * HNX + i] = Math.min(HM[j * HNX + i], 4.6); } } // под мостом земля ниже настила
})();
function terrainH(x, z) {
  if (x > 1450) return NV.h(x, z);
  const fx = clamp((x - HX0) / HC, 0, HNX - 1.001), fz = clamp((z - HZ0) / HC, 0, HNZ - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * HNX + i;
  // та же диагональ, что и у сетки, поэтому колёса точно на земле
  return u + v < 1 ? HM[k] + (HM[k + 1] - HM[k]) * u + (HM[k + HNX] - HM[k]) * v : HM[k + HNX + 1] + (HM[k + HNX] - HM[k + HNX + 1]) * (1 - u) + (HM[k + 1] - HM[k + HNX + 1]) * (1 - v);
}
const PAVED = [[TOWN.x0, TOWN.z0, TOWN.x1, TOWN.z1], [890, -150, 960, 190], [-60, -935, 110, -885], [985, -96, 1136, 46]];
const inNeva = (x, z) => x > RX(38) - 7 && x < RX(46) + 7 && z > RZ(-7) - 7 && z < RZ(-1) + 7;
const inCity = (x, z) => x > CITY.x0 && x < CITY.x1 && z > CITY.z0 && z < CITY.z1;
function kerbAt(x, z) { const tw = inTown(x, z), nv = x > 1450 && inNeva(x, z); if (!tw && !nv && !inCity(x, z)) return 0; const a = ((x + 320) % P + P) % P, b = ((z + 192) % P + P) % P; return a > 7 && a < 57 && b > 7 && b < 57 && (nv ? x > RX(38) && x < RX(46) && z > RZ(-7) && z < RZ(-1) : tw ? x > -960 && x < -768 && z > -832 && z < -640 : x > -320 && x < 320 && z > -192 && z < 320) ? .15 : 0; }
function groundAt(x, z, y = 0) {
  let h = terrainH(x, z);
  for (const r of W.ramps) { const dx = x - r.x, dz = z - r.z, f = dx * r.s + dz * r.c, l = dx * r.c - dz * r.s; if (Math.abs(l) < r.w / 2 && f > -r.l / 2 && f < r.l / 2) { const t = r.y + r.h * (f / r.l + .5); if (y > t - 1.6 && t > h) h = t; } }
  for (const b of boxesNear(x, z, .1)) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y >= b.y1 - .7) { const t = b.gable ? lerp(b.gable[1], b.gable[0], Math.abs(z - b.gable[2]) / b.gable[3]) : b.y1; if (t > h) h = t; }
  return h;
}
// земля там, где высота неизвестна: эстакада, мост или навес над головой не считаются, нужна дорога под ними
function groundLow(x, z) { const t = terrainH(x, z); if (t < SEA) return groundAt(x, z, 60); let up = false; for (const b of boxesNear(x, z, .1)) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) { if (b.y0 > t + 3) up = true; else if (b.y1 > t + 1) return groundAt(x, z, 60); } return groundAt(x, z, up ? t + 1.4 : 60); }
const onRoad = (x, z) => inCity(x, z) || x > 1450 && inNeva(x, z) || croadDist(x, z) < 8 || PAVED.some(p => x > p[0] && z > p[1] && x < p[2] && z < p[3]);
function croadDist(x, z) { if (x > 1450) return NV.road(x, z); const i = Math.round((x - HX0) / HC), j = Math.round((z - HZ0) / HC); return i < 0 || j < 0 || i >= HNX || j >= HNZ ? 999 : HR[j * HNX + i] + 11; }
const isWater = (x, z, y) => y < SEA - .5 && terrainH(x, z) < SEA - .4;

/* ---------- сборщик геометрии ---------- */
const MB = new Map();
function buf(mat, x, z) { const k = mat + '|' + Math.floor((x + 480) / 160) + '|' + Math.floor((z + 720) / 160); let b = MB.get(k); if (!b) MB.set(k, b = { mat, p: [], n: [], u: [], c: [], i: [] }); return b; }
function quad(mat, a, b, c, d, color, uv = [0, 0, 1, 0, 1, 1, 0, 1]) { // a,b,c,d против часовой стрелки
  const g = buf(mat, a[0], a[2]), s = g.p.length / 3, e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1;
  for (const v of [a, b, c, d]) { g.p.push(...v); g.n.push(n[0] / l, n[1] / l, n[2] / l); g.c.push(color.r, color.g, color.b); }
  g.u.push(...uv); g.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
}
// ящик со скруглёнными рёбрами: те же 24 вершины, но грани чуть меньше, а между ними фаска с плавным светом
const SBI = [];
function softBox(w, h, d, k = 1) {
  const g = new THREE.BoxGeometry(w, h, d), [m, m2, m3] = [w, h, d].map(Math.abs).sort((a, b) => a - b); if (m < .035 || m < .4 && m2 > 1.9) return g; const r = Math.min(.085, m * .27) * k * (m < .3 && m3 > 1.9 ? .45 : 1), // стены и панели не трогаем: на стыках были бы щели
    P = g.attributes.position, N = g.attributes.normal;
  if (!SBI.length) { // порядок вершин у всех ящиков одинаковый, поэтому фаски считаем один раз
    const K = {}, id = g.index.array; for (let i = 0; i < 24; i++) { const c = [P.getX(i) > 0 ? 1 : 0, P.getY(i) > 0 ? 1 : 0, P.getZ(i) > 0 ? 1 : 0].join(''); (K[c] = K[c] || [])[Math.abs(N.getX(i)) > .5 ? 0 : Math.abs(N.getY(i)) > .5 ? 1 : 2] = i; } SBI.push(...id); const s = q => +q ? 1 : -1, tri = (a, b, c, n) => { const V = [a, b, c].map(i => [[P.getX(i) > 0 ? 1 : -1, P.getY(i) > 0 ? 1 : -1, P.getZ(i) > 0 ? 1 : -1], [N.getX(i), N.getY(i), N.getZ(i)]].reduce((p, q) => p.map((v, j) => v * .9 + q[j] * .1))), e = V[1].map((v, j) => v - V[0][j]), f = V[2].map((v, j) => v - V[0][j]); const D = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2]; SBI.push(...(D > 0 ? [a, b, c] : [a, c, b])); };
    for (const c in K) { const n = [...c].map(s); tri(...K[c], n); for (let x = 0; x < 3; x++) if (c[x] === '0') { const o = c.slice(0, x) + '1' + c.slice(x + 1), [u, v] = [0, 1, 2].filter(q => q !== x), nn = n.map((q, j) => j === x ? 0 : q); tri(K[c][u], K[o][u], K[o][v], nn); tri(K[c][u], K[o][v], K[c][v], nn); } }
  }
  for (let i = 0; i < 24; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setXYZ(i, Math.abs(N.getX(i)) > .5 ? x : x - Math.sign(x) * r, Math.abs(N.getY(i)) > .5 ? y : y - Math.sign(y) * r, Math.abs(N.getZ(i)) > .5 ? z : z - Math.sign(z) * r); } g.setIndex(SBI); return g;
}
function box(x, y, z, w, h, d, color, mat = 'plain', us = 1, topMat) { // y — низ
  if (mat === 'plain' && !topMat && Math.min(w, h, d) > .06 && Math.max(w, h, d) < 14) { const g = softBox(w, h, d, 1.4), P = g.attributes.position, N = g.attributes.normal, b = buf(mat, x, z), s = b.p.length / 3; for (let i = 0; i < 24; i++) { const X = P.getX(i), Y = P.getY(i) + h / 2, Z = P.getZ(i), a = Math.abs(N.getX(i)) > .5, t = Math.abs(N.getY(i)) > .5; b.p.push(x + X, y + Y, z + Z); b.n.push(N.getX(i), N.getY(i), N.getZ(i)); b.c.push(color.r, color.g, color.b); b.u.push((a ? Z : X) / us, (t ? Z : Y) / us); } for (const q of SBI) b.i.push(s + q); return; }
  const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h, a = w / us, b = d / us, t = h / us;
  quad(mat, [x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], color, [0, 0, a, 0, a, t, 0, t]);
  quad(mat, [x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], color, [0, 0, a, 0, a, t, 0, t]);
  quad(mat, [x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], color, [0, 0, b, 0, b, t, 0, t]);
  quad(mat, [x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], color, [0, 0, b, 0, b, t, 0, t]);
  quad(topMat || 'plain', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], topMat ? color : mat === 'plain' ? color : ROOF);
}
const ROOF = col('#8d8a86');

/* ---------- текстуры ---------- */
function canvasTex(w, h, draw, rep = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function speck(g, w, h, n, a) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${chance(.5) ? '0,0,0' : '255,255,255'},${rnd(a)})`; g.fillRect(rnd(w), rnd(h), rnd(1, 4), rnd(1, 4)); } }
const FT = 12.8; // метров в плитке фасада (4×4 окна)
const MATS = {};
function facade(name, draw, litP = .3) {
  const R = seeded(name.charCodeAt(1) * 77), lit = []; for (let i = 0; i < 16; i++) lit.push(R() < litP ? pick(['#ffd890', '#ffe7b8', '#ffc46a', '#cfe6ff']) : null);
  const map = canvasTex(512, 512, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); speck(g, 512, 512, 900, .05); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.save(); g.translate(i * 128, j * 128); draw(g, false, R); g.restore(); } });
  const em = canvasTex(512, 512, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const l = lit[j * 4 + i]; if (!l) continue; g.save(); g.translate(i * 128, j * 128); draw(g, l, R); g.restore(); } });
  MATS[name] = new THREE.MeshLambertMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true });
}
const glass = (g, x, y, w, h, l) => { if (l) { g.fillStyle = l; g.fillRect(x, y, w, h); return; } const q = g.createLinearGradient(x, y, x + w * .4, y + h); q.addColorStop(0, '#7d95a8'); q.addColorStop(.45, '#3c4f5f'); q.addColorStop(1, '#232d38'); g.fillStyle = q; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(x + w * .5, y); g.lineTo(x + w * .8, y); g.lineTo(x + w * .35, y + h); g.lineTo(x + w * .05, y + h); g.fill(); };
facade('f0', (g, l) => { glass(g, 5, 4, 57, 106, l); glass(g, 67, 4, 57, 106, l); if (!l) { g.fillStyle = '#5b6a78'; g.fillRect(0, 112, 128, 16); } }, .45);
facade('f1', (g, l) => { glass(g, 0, 34, 128, 62, l); if (!l) { g.fillStyle = '#d9d4cc'; g.fillRect(62, 34, 4, 62); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 96, 128, 6); g.fillRect(0, 28, 128, 6); } }, .4);
facade('f2', (g, l) => { if (!l) { g.strokeStyle = 'rgba(0,0,0,.13)'; g.lineWidth = 1.5; for (let y = 0; y < 128; y += 10.66) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); for (let x = (y / 10.66 | 0) % 2 * 12; x < 128; x += 24) { g.moveTo(x, y); g.lineTo(x, y + 10.66); } g.stroke(); } g.fillStyle = '#efe6d6'; g.fillRect(28, 26, 72, 84); } glass(g, 34, 32, 28, 70, l); glass(g, 66, 32, 28, 70, l); if (!l) { g.fillStyle = '#cfc4b0'; g.fillRect(24, 106, 80, 8); } }, .35);
facade('f3', (g, l, R) => { if (!l) { g.fillStyle = 'rgba(70,40,20,.35)'; g.fillRect(18, 34, 92, 66); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(34, 100, 60, 7); } glass(g, 38, 34, 52, 64, l); if (!l) { g.fillStyle = '#f4efe4'; g.fillRect(62, 34, 4, 64); g.fillRect(38, 62, 52, 3); if (R() < .3) { g.fillStyle = '#c9c9c4'; g.fillRect(66, 78, 26, 20); g.fillStyle = '#888'; g.fillRect(69, 81, 20, 13); } } }, .3);
facade('f4', (g, l) => { if (!l) for (let x = 0; x < 128; x += 8) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, 0, 3, 128); } glass(g, 20, 16, 88, 22, l); if (!l) { g.fillStyle = 'rgba(110,50,20,.12)'; g.fillRect(rnd(100), 40, 10, 80); } }, .1);
facade('f5', (g, l) => { if (!l) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(8, 96, 112, 5); } glass(g, 16, 26, 96, 72, l); if (!l) { g.fillStyle = '#fff'; g.fillRect(62, 26, 4, 72); g.fillRect(6, 88, 116, 6); for (let x = 8; x < 122; x += 9) g.fillRect(x, 74, 2.5, 16); g.fillRect(6, 72, 116, 4); } }, .45);
// витрины: 8 штук в ряд
const SHOPS = [['ПРОДУКТЫ', '#1e7a4c'], ['ПРАЧЕЧНАЯ', '#2a6fb5'], ['ЛОМБАРД', '#a3271f'], ['КАФЕ', '#c1621a'], ['ВИДЕОПРОКАТ', '#5a2c86'], ['ПАРИКМАХЕР', '#b72a5c'], ['ТАКО', '#d39a12'], ['ЭЛЕКТРОНИКА', '#17676d']];
{
  const dr = night => (g, w) => SHOPS.forEach(([t, c], i) => {
    const x = i * 256; g.fillStyle = night ? '#000' : '#d8d0c4'; g.fillRect(x, 0, 256, 256); g.fillStyle = c; g.fillRect(x + 6, 8, 244, 58); g.fillStyle = '#fff'; g.font = '700 34px "Sofia Sans Extra Condensed","Arial Narrow",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 128, 38, 226);
    if (night) { g.fillStyle = '#ffd99a'; g.globalAlpha = .7; g.fillRect(x + 16, 84, 136, 130); g.globalAlpha = 1; } else { glass(g, x + 16, 84, 136, 130); glass(g, x + 170, 84, 66, 164); g.fillStyle = '#8c7c68'; g.fillRect(x + 6, 222, 150, 28); for (let k = 0; k < 5; k++) { g.fillStyle = pick(['#d9b13b', '#c94f4f', '#5b9bd1', '#e8e2d4']); g.fillRect(x + 26 + k * 24, 176 + rnd(12), 16, 30); } }
  });
  MATS.shop = new THREE.MeshLambertMaterial({ map: canvasTex(2048, 256, dr(false), false), emissiveMap: canvasTex(2048, 256, dr(true), false), emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true });
  const hw = l => g => { g.fillStyle = l ? '#000' : '#f3ece0'; g.fillRect(0, 0, 256, 256); if (l) { g.fillStyle = '#ffcf85'; g.fillRect(12, 12, 104, 232); return; } glass(g, 12, 14, 104, 228); g.fillStyle = '#f3ece0'; g.fillRect(60, 12, 7, 232); g.fillRect(12, 122, 104, 7); g.fillStyle = '#7a4a2c'; g.fillRect(140, 10, 104, 246); g.fillStyle = '#643a20'; g.fillRect(154, 28, 34, 84); g.fillRect(196, 28, 34, 84); g.fillRect(154, 128, 34, 104); g.fillRect(196, 128, 34, 104); g.fillStyle = '#e0b04a'; g.fillRect(228, 124, 9, 9); };
  MATS.win = new THREE.MeshLambertMaterial({ map: canvasTex(256, 256, hw(false), false), emissiveMap: canvasTex(256, 256, hw(true), false), emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true });
}
MATS.plain = new THREE.MeshLambertMaterial({ vertexColors: true });
// дорога: одна плитка 64×64 м, перекрёсток в центре
MATS.road = new THREE.MeshLambertMaterial({
  map: canvasTex(2048, 2048, (g, S) => {
    const m = S / P, c = S / 2; g.fillStyle = '#5d5c5f'; g.fillRect(0, 0, S, S); speck(g, S, S, 26000, .07);
    for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(30,30,32,.35)'; g.lineWidth = rnd(2, 5); g.beginPath(); let x = rnd(S), y = rnd(S); g.moveTo(x, y); for (let k = 0; k < 5; k++) g.lineTo(x += rnd(-50, 50), y += rnd(-50, 50)); g.stroke(); }
    for (let q = 0; q < 4; q++) {
      g.save(); g.translate(c, c); g.rotate(q * Math.PI / 2);
      g.fillStyle = 'rgba(25,25,28,.2)'; g.fillRect(1.6 * m, 7 * m, 2 * m, 26 * m); g.fillRect(-3.6 * m, 7 * m, 2 * m, 26 * m);
      g.fillStyle = '#e2b23c'; g.fillRect(-.28 * m, 13 * m, .16 * m, 20 * m); g.fillRect(.12 * m, 13 * m, .16 * m, 20 * m);
      g.fillStyle = 'rgba(235,235,228,.75)'; for (const s of [-1, 1]) for (let y = 15; y < 32; y += 6) { g.fillRect((s * 4.9 - .06) * m, y * m, .12 * m, 6 * m); g.fillRect(Math.min(s * 4.9, s * 6.9) * m, y * m, 2 * m, .1 * m); }
      g.fillStyle = 'rgba(238,238,232,.88)'; for (let x = -6.3; x < 6.4; x += 1.15) g.fillRect(x * m, 8 * m, .62 * m, 2.7 * m); g.fillRect(-6.6 * m, 11.8 * m, 6.3 * m, .38 * m);
      g.restore();
    }
    g.fillStyle = '#4b4a4d'; g.beginPath(); g.arc(c + 40, c - 30, .5 * m, 0, 7); g.fill();
  })
});
MATS.walk = new THREE.MeshLambertMaterial({ vertexColors: true, map: canvasTex(256, 256, g => { g.fillStyle = '#eceae4'; g.fillRect(0, 0, 256, 256); speck(g, 256, 256, 1500, .07); g.strokeStyle = 'rgba(60,55,50,.32)'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.strokeRect(i * 64, -4, 64, 264); g.strokeRect(-4, i * 64, 264, 64); } }) });
MATS.lawn = new THREE.MeshLambertMaterial({ vertexColors: true, map: canvasTex(256, 256, g => { g.fillStyle = '#e4e4e0'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${chance(.5) ? '20,30,0' : '255,255,220'},${rnd(.16)})`; g.fillRect(rnd(256), rnd(256), 1.5, rnd(3, 8)); } }) });

MATS.asph = new THREE.MeshLambertMaterial({ vertexColors: true, map: canvasTex(256, 256, g => { g.fillStyle = '#e6e5e2'; g.fillRect(0, 0, 256, 256); speck(g, 256, 256, 2600, .1); g.strokeStyle = 'rgba(40,38,36,.28)'; g.lineWidth = 1.5; for (let i = 0; i < 4; i++) { g.beginPath(); let x = rnd(256), y = rnd(256); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += rnd(-40, 40), y += rnd(-40, 40)); g.stroke(); } }) });

/* вывески: общий атлас */
const SIGNS = [];
const signTex = () => canvasTex(2048, 2048, g => SIGNS.forEach((s, k) => { const x = (k % 2) * 1024, y = (k >> 1) * 128; g.fillStyle = s.bg; g.fillRect(x, y, 1024, 128); g.strokeStyle = s.fg; g.lineWidth = 7; g.strokeRect(x + 11, y + 11, 1002, 106); g.fillStyle = s.fg; g.font = '400 74px "Dela Gothic One","Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.t, x + 512, y + 68, 940); }), false);
MATS.sign = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: .15 });
function sign(t, bg, fg, x, y, z, w, dir = 0) {
  let k = SIGNS.findIndex(s => s.t === t); if (k < 0) { k = SIGNS.length; SIGNS.push({ t, bg, fg }); }
  const u = (k % 2) / 2, v = 1 - ((k >> 1) + 1) / 16, h = w / 8, uv = [u, v, u + .5, v, u + .5, v + 1 / 16, u, v + 1 / 16], c = Math.cos(dir) * w / 2, s = -Math.sin(dir) * w / 2;
  quad('sign', [x - c, y, z - s], [x + c, y, z + s], [x + c, y + h, z + s], [x - c, y + h, z - s], WHITE, uv);
}
const WHITE = col('#fff'), HEDGE = col('#3f6b2c'), CONC = col('#b9b3a8'), DARK = col('#3a3835');

/* ---------- повторяющиеся предметы ---------- */
const PROP = { palm: [], tree: [], lamp: [], hydrant: [], bin: [], tlight: [], cactus: [], rock: [], pine: [], bench: [], umbrella: [], cont: [] };
const prop = (t, x, z, o = {}) => { const p = Object.assign({ t, x, z, y: groundAt(x, z, 3) + kerbAt(x, z), r: rnd(TAU), s: 1, fall: 0 }, o); PROP[t].push(p); return p; };
const rgOf = p => p.x > -480 && p.x < 480 && p.z > -640 && p.z < 700 ? 0 : p.z > 600 ? 1 : p.x > 480 ? p.z > -640 ? 2 : 3 : p.x > -420 ? 4 : p.z < -520 ? 5 : p.z < -215 ? 6 : 7; // область карты: дальние рощи не рисуем
const REGM = [];

/* ---------- кварталы ---------- */
const R = seeded(1992);
const rp = a => a[Math.floor(R() * a.length)], rr = (a, b) => a + R() * (b - a);
const snap = v => Math.max(6.4, Math.round(v / 3.2) * 3.2);
const PAL = {
  tower: ['#b8c4cc', '#d6cfc4', '#a9b7bb', '#cbb9a6', '#9fb0c0'], brick: ['#b5653f', '#a4553c', '#c98a5a', '#8f4d3b', '#d0a878'],
  stucco: ['#f0d9b0', '#e9b48a', '#f3c9a8', '#d9e0c8', '#f2e4c4', '#c8dcd8', '#efc6bd'], ware: ['#a9a59c', '#8fa0a3', '#b58c6a', '#98866f'], hotel: ['#f7c9c0', '#bfe3da', '#fbe3ae', '#f4f0e6', '#c5d6f0', '#f5b9a0']
};
function building(x, z, w, d, h, mat, tint, o = {}) {
  w = snap(w); d = snap(d); h = Math.max(3.2, Math.round(h / 3.2) * 3.2); const y = .15, c = col(tint), base = o.shop ? 3.6 : 0;
  if (o.shop) {
    box(x, y, z, w, base, d, c);
    const n = Math.round(w / 6.4), m = Math.round(d / 6.4);
    const front = (ax, az, bx, bz, k) => { for (let i = 0; i < k; i++) { const s = Math.floor(R() * 8) / 8, p = [lerp(ax, bx, i / k), lerp(az, bz, i / k)], q = [lerp(ax, bx, (i + 1) / k), lerp(az, bz, (i + 1) / k)]; quad('shop', [p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + 3.5, q[1]], [p[0], y + 3.5, p[1]], WHITE, [s, 0, s + .125, 0, s + .125, 1, s, 1]);
      if (R() < .6) { const nx = (bz - az), nz = -(bx - ax), l = Math.hypot(nx, nz), ox = nx / l * -1.3, oz = nz / l * -1.3, ac = col(rp(['#c8402f', '#2f7f6b', '#e0a030', '#35609a', '#f0ead8'])); quad('plain', [p[0] + ox, y + 2.5, p[1] + oz], [q[0] + ox, y + 2.5, q[1] + oz], [q[0], y + 3, q[1]], [p[0], y + 3, p[1]], ac); quad('plain', [q[0] + ox, y + 2.5, q[1] + oz], [p[0] + ox, y + 2.5, p[1] + oz], [p[0], y + 3, p[1]], [q[0], y + 3, q[1]], ac); } } };
    const e = .06, X0 = x - w / 2 - e, X1 = x + w / 2 + e, Z0 = z - d / 2 - e, Z1 = z + d / 2 + e;
    front(X0, Z1, X1, Z1, n); front(X1, Z0, X0, Z0, n); front(X1, Z1, X1, Z0, m); front(X0, Z0, X0, Z1, m);
  }
  box(x, y + base, z, w, h, d, c, mat, FT);
  box(x, y + base + h, z, w + .5, .5, d + .5, CONC);
  for (let i = 0, n = o.flat ? 0 : 1 + Math.floor(R() * 3); i < n; i++) { const s = rr(1.4, 3), ax = x + rr(-.32, .32) * w, az = z + rr(-.32, .32) * d, ah = rr(1, 2.2), ad = s * rr(.7, 1.3), Y = y + base + h + .5; if (Math.abs(az + 108) < ad / 2 + 2 && Math.abs(ax) < 118) continue; box(ax, Y, az, s, ah, ad, ROOF); solid(ax, az, s, ad, Y, Y + ah); } // коридор погони по крышам свободен
  solid(x, z, w, d, 0, y + base + h + .5); const T = y + base + h + .5;
  if (T > 4.5 && T < 46 && !o.flat && R() < .75) { const s = R() < .5 ? 1 : -1; if (o.side) W.lq.push([x + s * w / 2, z + rr(-.3, .3) * d, s, 0, .15, T]); else W.lq.push([x + rr(-.3, .3) * w, z + s * d / 2, 0, s, .15, T]); }
  return y + base + h + .5;
}
function winq(x, y, z, w, h, dir, door) { const c = Math.cos(dir) * w / 2, s = -Math.sin(dir) * w / 2, u = door ? .5 : 0; quad('win', [x - c, y, z - s], [x + c, y, z + s], [x + c, y + h, z + s], [x - c, y + h, z - s], WHITE, [u + .02, 0, u + .48, 0, u + .48, 1, u + .02, 1]); }
function house(x, z, f, big) { // f: 1 — фасад на юг, -1 — на север
  const w = big ? 17 : 11, d = big ? 11 : 9, h = big ? 6.2 : 3.3, y = .15, c = col(rp(PAL.stucco)), rc = col(rp(['#8a4a35', '#6d5a4e', '#a65d3d', '#55606a'])), dir = f > 0 ? 0 : Math.PI, zf = z + f * d / 2;
  (W.homes = W.homes || []).push({ x, z, f, big: !!big, dz: zf + f * 1.1 }); box(x, y, z, w, h, d, c); const hb = solid(x, z, w, d, 0, h);
  const o = .7, x0 = x - w / 2 - o, x1 = x + w / 2 + o, z0 = z - d / 2 - o, z1 = z + d / 2 + o, e = y + h - .1, t = e + (big ? 2.4 : 2.1); hb.y1 = e; hb.gable = [e, t, z, d / 2 + o]; // по скату можно ходить
 
  quad('plain', [x0, e, z1], [x1, e, z1], [x1, t, z], [x0, t, z], rc); quad('plain', [x1, e, z0], [x0, e, z0], [x0, t, z], [x1, t, z], rc);
  for (const [q, s] of [[x0 + o, -1], [x1 - o, 1]]) { const a = [q, e, z - s * -(d / 2)], b = [q, e, z + s * -(d / 2)]; quad('plain', a, b, [q, t - .2, z], [q, t - .2, z], c); }
  quad('plain', [x1, e, z1], [x0, e, z1], [x0, e, z0], [x1, e, z0], col('#d9d0c0'));
  const q = zf + f * .05; winq(x, y, q, 1.3, 2.3, dir, true);
  for (const wx of big ? [-6, -3, 3, 6] : [-3.6, 3.6]) { winq(x + wx, y + .9, q, 1.7, 1.5, dir); if (big) winq(x + wx, y + 4, q, 1.7, 1.5, dir); }
  for (const s of [-1, 1]) winq(x + s * (w / 2 + .05), y + .9, z, 1.6, 1.5, s > 0 ? Math.PI / 2 : -Math.PI / 2);
  // крыльцо
  box(x, y, zf + f * 1.1, 5, .22, 2.2, CONC); box(x, y + 2.75, zf + f * 1.1, 5.3, .16, 2.5, rc); for (const s of [-1, 1]) { box(x + s * 2.4, y + .2, zf + f * 2, .16, 2.6, .16, WHITE); solid(x + s * 2.4, zf + f * 2, .16, .16, 0, 2.7); }
}
function lawn(x, z, w, d, c, y = .165) { quad(GRASS.includes(c) ? 'lawn' : 'asph', [x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], c, [0, 0, w / 5, 0, w / 5, d / 5, 0, d / 5]); }
const PLACES = {};
const ASPH = col('#6b6967'), GRASS = [col('#6f9440'), col('#84994a'), col('#9a9a52')];
function special(k, x, z, name, sg, bg, fg, tint) {
  lawn(x, z, 42, 42, ASPH); const bz = z - 12; box(x, .15, bz, 26, 6, 14, col(tint)); solid(x, bz, 26, 14, 0, 6.6); box(x, 6.15, bz, 27, .7, 15, col(bg)); sign(sg, bg, fg, x, 6.3, bz + 7.62, 20);
  if (k === 'garage' || k.startsWith('spray')) { for (const s of [-7, 1]) { quad('plain', [x + s - 3, .17, bz + 7.05], [x + s + 3, .17, bz + 7.05], [x + s + 3, 4.4, bz + 7.05], [x + s - 3, 4.4, bz + 7.05], DARK); for (let y = .8; y < 4.4; y += .8) box(x + s, y, bz + 7.08, 6, .07, .06, ROOF); } winq(x + 9, .15, bz + 7.05, 1.4, 2.6, 0, true); }
  else { for (const s of [-9, -5.4, 5.4, 9]) winq(x + s, 1, bz + 7.05, 3.2, 3, 0); winq(x, .15, bz + 7.05, 2, 3.1, 0, true); }
  for (const s of [-1, 1]) { building(x + s * 18, z + 8, 6.4, 19.2, rp([3.2, 6.4]), 'f3', rp(PAL.stucco)); }
  PLACES[k] = { x, z: z + (k === 'garage' || k.startsWith('spray') ? 4 : 0), name };
}
const lots = []; W.lq = [];
for (let j = 0; j < 8; j++) for (let i = 0; i < 10; i++) {
  const t = PLAN[j][i], x = BX(i), z = BZ(j);
  quad('walk', [x - 25, .15, z + 25], [x + 25, .15, z + 25], [x + 25, .15, z - 25], [x - 25, .15, z - 25], col('#cfc9bd'), [0, 0, 8, 0, 8, 8, 0, 8]);
  for (const [a, b] of [[[-25, 25], [25, 25]], [[25, 25], [25, -25]], [[25, -25], [-25, -25]], [[-25, -25], [-25, 25]]]) quad('plain', [x + a[0], 0, z + a[1]], [x + b[0], 0, z + b[1]], [x + b[0], .15, z + b[1]], [x + a[0], .15, z + a[1]], col('#a9a499'));
  // фонари и пальмы вдоль тротуара
  for (const s of [-1, 1]) for (const q of [-13, 13]) { prop('lamp', x + q, z + 24.2 * s, { r: s > 0 ? 0 : Math.PI }); prop('lamp', x + 24.2 * s, z + q, { r: s * Math.PI / 2 }); }
  if ('VHOCKB'.includes(t) || j === 7) for (const s of [-1, 1]) for (const q of [-19, 1]) { prop('palm', x + q, z + 24 * s, { s: rr(.85, 1.25) }); if (t !== 'H') prop('palm', x + 24 * s, z + q, { s: rr(.85, 1.25) }); }
  else if ('ATP'.includes(t)) for (const s of [-1, 1]) for (const q of [-19, 4]) prop('tree', x + q, z + 24 * s, { s: rr(.55, .75) });
  if (R() < .6) prop('hydrant', x + 24.3, z - 14); if (R() < .7) prop('bin', x - 24, z + rr(-12, 12)); if (R() < .5) prop('bench', x + rr(-6, 6), z + 23.6, { r: 0 });
  // машины у обочины
  for (const s of [-1, 1]) { if (R() < .5) W.parked.push({ x: x + rr(-14, 14), z: z + 26.1 * s, h: s > 0 ? -Math.PI / 2 : Math.PI / 2, zone: t }); if (R() < .42) W.parked.push({ x: x + 26.1 * s, z: z + rr(-14, 14), h: s > 0 ? Math.PI : 0, zone: t }); }
  if (t === 'T') {
    const n = rp([1, 2, 1]), m = rp(['f0', 'f1', 'f0']); lawn(x, z, 42, 42, col('#bdb6a8'));
    if (n === 1) { building(x, z, 38.4, 38.4, 6.4, 'f1', rp(PAL.tower), { shop: true, flat: true }); const w = rp([22.4, 25.6]), h = rr(60, 118), c = rp(PAL.tower), top = building(x, z, w, w, h, m, c), pad = [[-32, -32], [96, 96], [32, 32]].some(q => q[0] === x && q[1] === z); if (pad) W.beacons = W.beacons.concat([[x + w / 2 - .5, top + 1, z + w / 2 - .5]]); else { box(x, top, z, w * .6, 6, w * .6, col(c)); solid(x, z, w * .6, w * .6, top, top + 6); } if (!pad && h > 85) { box(x, top + 6, z, .7, 16, .7, DARK); W.beacons = (W.beacons || []).concat([[x, top + 22, z]]); } }
    else for (const s of [-1, 1]) { building(x + s * 10.5, z + s * 7, 16, 25.6, rr(32, 74), rp(['f0', 'f1']), rp(PAL.tower), { shop: true }); }
  } else if (t === 'A' || t === 'C' || t === 'O') {
    lawn(x, z, 43, 43, t === 'O' ? GRASS[0] : ASPH);
    const hh = () => t === 'A' ? rr(12, 23) : t === 'O' ? rr(18, 38) : rr(3.2, 8), mt = () => t === 'O' ? 'f5' : rp(['f2', 'f3', 'f2']), pc = () => t === 'O' ? rp(PAL.hotel) : rp(rp([PAL.brick, PAL.stucco]));
    if (t === 'O') { building(x, z - 5, 32, 19.2, hh(), 'f5', pc(), { shop: true }); box(x, .16, z + 12, 15, .3, 8, col('#e9e4da')); box(x, .4, z + 12, 13.4, .1, 6.4, col('#38b6c9')); for (const s of [-1, 1]) for (let q = -5; q < 6; q += 5) prop('umbrella', x + s * 11, z + 10 + q); }
    else { const top = {}; for (const [a, b, w, d] of [[-13, -12.5, 16, 16], [8, -12.5, 25.6, 16], [-9, 13, 25.6, 12.8], [14, 13, 12.8, 12.8]]) if (t !== 'C' || R() < .85) top[a] = building(x + a, z + b, w, d, hh(), mt(), pc(), { shop: t === 'C' || R() < .45 });
      // мостики между крышами через двор
      for (const [n, s, bx_] of [[-13, -9, -14], [8, 14, 13]]) if (top[n] && top[s] && Math.abs(top[n] - top[s]) < 3.6) { const y = Math.min(top[n], top[s]); box(x + bx_, y - .3, z + 1.05, 1.2, .3, 11.5, col('#a5835c')); solid(x + bx_, z + 1.05, 1.2, 11.5, y - .3, y); } }
  } else if (t === 'H') {
    lawn(x, z, 43, 43, rp(GRASS));
    for (const f of [-1, 1]) for (const q of [-14, 1, 15.5]) { house(x + q - 1, z + f * 10.5, f); quad('plain', [x + q + 5 - 1.4, .18, z + f * 13 + 9], [x + q + 5 + 1.4, .18, z + f * 13 + 9], [x + q + 5 + 1.4, .18, z + f * 13 - 9], [x + q + 5 - 1.4, .18, z + f * 13 - 9], CONC); if (R() < .3) W.parked.push({ x: x + q + 5.2, z: z + f * 17.5, h: f > 0 ? 0 : Math.PI, zone: 'H' }); if (R() < .5) prop('tree', x + q - 5, z + f * 2 * rr(-1, 1), { s: rr(.6, .9) }); }
  } else if (t === 'V') {
    lawn(x, z, 43, 43, GRASS[0]); house(x - 9, z - 9, 1, true); house(x + 10, z + 11, -1, true); box(x + 11, .16, z - 11, 12, .25, 8, col('#e9e4da')); box(x + 11, .36, z - 11, 10.6, .1, 6.6, col('#38b6c9')); box(x - 12, .16, z + 12, 9, .08, 13, CONC);
    W.parked.push({ x: x - 12, z: z + 14, h: 0, zone: 'V' }); for (let q = 0; q < 4; q++) prop('palm', x + rr(-18, 18), z + rr(-2, 2), { s: rr(.9, 1.3) }); for (const s of [-1, 1]) { box(x + s * 21.3, .15, z, .8, 1.1, 40, HEDGE); solid(x + s * 21.3, z, .8, 40, 0, 1.2); }
  } else if (t === 'P') {
    lawn(x, z, 46, 46, GRASS[0]); for (const s of [0, 1]) box(x, .16, z, s ? 3 : 46, .03, s ? 46 : 3, col('#d8c49a')); for (let q = 0; q < 16; q++) { const a = rr(0, TAU), d = rr(11, 20); prop('tree', x + Math.cos(a) * d, z + Math.sin(a) * d, { s: rr(.8, 1.35) }); }
    box(x, .15, z, 9, .7, 9, CONC); box(x, .5, z, 8, .4, 8, col('#4fb3c4')); box(x, .8, z, 1.2, 2.6, 1.2, CONC); solid(x, z, 9, 9, 0, .85); solid(x, z, 1.2, 1.2, 0, 3.4); W.fountains = (W.fountains || []).concat([[x, 3.5, z]]); for (const s of [-1, 1]) prop('bench', x + s * 8, z + 3, { r: s * Math.PI / 2 });
  } else if (t === 'W') {
    lawn(x, z, 43, 43, ASPH); building(x - 6, z - 8, 25.6, 22.4, rr(6.4, 10), 'f4', rp(PAL.ware)); if (R() < .6) building(x + 14, z + 12, 12.8, 16, 6.4, 'f4', rp(PAL.ware)); for (let q = 0; q < 3; q++) prop('cont', x - 13 + q * 7, z + 14, { r: Math.PI / 2, solid: true });
  } else if (t === 'D') {
    lawn(x, z, 47, 47, ASPH); for (let q = 0; q < 9; q++) { const cx = x - 15 + (q % 3) * 14, cz = z - 14 + Math.floor(q / 3) * 13; if (R() < .72 && !(i === 9 && j === 5 && q === 4)) { const n = 1 + Math.floor(R() * 3); for (let y = 0; y < n; y++) prop('cont', cx, cz, { y: .15 + y * 2.6, r: 0, solid: y === 0, top: n }); } }
  }
  lots.push({ t, x, z });
}
special('garage', BX(2), BZ(4), 'Гараж «Вега Моторс»', 'ВЕГА МОТОРС', '#1f4f46', '#ffe2a0', '#e8d3ab');
special('burger', BX(2), BZ(5), 'Бургерная «Жирный Пеликан»', 'ЖИРНЫЙ ПЕЛИКАН', '#d6452b', '#ffe45c', '#f6e2b8');
special('clothes', BX(3), BZ(6), 'Одежда «Модный Краб»', 'МОДНЫЙ КРАБ', '#4a2368', '#ffd0ea', '#eedfe6');
special('spray', BX(4), BZ(6), 'Покраска «Свежий слой»', 'СВЕЖИЙ СЛОЙ', '#1b6fa8', '#ffffff', '#d5e4ea');
special('guns', BX(6), BZ(5), 'Оружие «Дядя Бруно»', 'ДЯДЯ БРУНО', '#2d2a26', '#f0b23a', '#b7a98f');
special('spray2', BX(8), BZ(1), 'Покраска «Свежий слой»', 'СВЕЖИЙ СЛОЙ', '#1b6fa8', '#ffffff', '#d5e4ea');
{ // телестанция
  const x = BX(6), z = BZ(2); lawn(x, z, 42, 42, col('#c9c2b2')); const top = building(x, z - 7, 32, 19.2, 32, 'f0', '#c9d3d8', { flat: true }); sign('КАНАЛ 6 · НОВОСТИ', '#b3231f', '#ffffff', x, 9, z + 2.75, 24); for (const s of [-1, 1]) for (const q of [-1, 1]) { box(x + s * 2.4, top, z - 7 + q * 2.4, .5, 26, .5, col('#c2382c')); solid(x + s * 2.4, z - 7 + q * 2.4, .5, .5, top, top + 26); } for (let y = 4; y < 26; y += 5) box(x, top + y, z - 7, 5.2, .3, 5.2, col('#eeeeee')); W.beacons.push([x, top + 27, z - 7]); PLACES.tv = { x, z: z + 12, name: 'Телестанция «Канал 6»' };
}
PLACES.hosp = { x: BX(5) - 9, z: RZ(6) - 9.3, name: 'Больница' }; PLACES.cops = { x: BX(1) - 9, z: RZ(7) - 9.3, name: 'Полиция' };
sign('БОЛЬНИЦА', '#ffffff', '#c22b2b', BX(5) - 9, 4.4, BZ(5) + 19.55, 10); sign('ПОЛИЦИЯ', '#17325c', '#ffffff', BX(1) - 9, 4.4, BZ(6) + 19.55, 10);

/* ---------- порт, пирс, колесо обозрения ---------- */
box(351, -8, 190, 48, 8.15, 262, CONC); solid(351, 190, 48, 262, -9, .15);
for (const z of [110, 210]) { const Y = col('#e0a21c'); for (const a of [-8, 8]) for (const b of [-7, 7]) { box(360 + a, .15, z + b, 1.1, 24, 1.1, Y); solid(360 + a, z + b, 1.1, 1.1, 0, 24); } box(360, 24, z, 18, 1.6, 16, Y); box(368, 25.6, z, 62, 2, 2.4, Y); box(352, 25.6, z, 5, 4, 5, col('#d9d4c8')); }
box(394, -5, 160, 17, 9, 100, col('#7c2f2a')); solid(394, 160, 17, 100, -9, 4.2); box(394, 4, 205, 14, 11, 9, WHITE); solid(394, 205, 14, 9, 0, 15); for (let q = 0; q < 8; q++) for (let y = 0; y < 2; y++) prop('cont', 394 + (q % 2 ? 3.6 : -3.6), 122 + Math.floor(q / 2) * 16, { y: 4 + y * 2.6, r: 0, solid: true });
{
  const WOOD = col('#a5835c'), x = 32; box(x, -.25, 391, 14, .4, 128, WOOD); solid(x, 391, 14, 128, -9, .15); for (let z = 336; z < 455; z += 12) for (const s of [-1, 1]) { box(x + s * 6.4, -9, z, .6, 9, .6, DARK); } for (const s of [-1, 1]) { box(x + s * 6.8, 1.05, 391, .14, .14, 128, WHITE); solid(x + s * 6.8, 391, .16, 128, 0, 1.25); for (let z = 328; z < 455; z += 4) box(x + s * 6.8, .15, z, .12, .95, .12, WHITE); for (let z = 350; z < 450; z += 30) prop('lamp', x + s * 6, z, { r: s > 0 ? -Math.PI / 2 : Math.PI / 2, y: .15 }); }
  box(x, .15, 446, 9, 4, 8, col('#e9a184')); solid(x, 446, 9, 8, 0, 5); box(x, 4.15, 446, 10, .5, 9, col('#2f7f79')); sign('ПАРОМ', '#2f7f79', '#fff3d0', x, 3, 441.9, 5, Math.PI);
  box(75, -3, 344, 44, 3.15, 32, CONC); solid(75, 344, 44, 32, -9, .15); sign('ЛУНА-ПАРК', '#c2305e', '#ffe9a8', 75, 4.4, 330.4, 14, Math.PI); for (const s of [-6.6, 6.6]) { box(75 + s, .15, 330.6, .5, 6.2, .3, col('#c2305e')); solid(75 + s, 330.6, .5, .3, 0, 6.3); } for (const a of [-9, 9]) for (const s of [-3, 3]) solid(75 + a, 345 + s, 1.3, 1, 0, 3);
}
sign('ВЕГА', '#1f4f46', '#ffe2a0', -9999, -99, -9999, 1);
// открытая вилла Барона
{
  const { x, y, z } = VILLA, w = col('#f4ece0'); lawn(x, z, 76, 62, GRASS[0], y + .06); lawn(x + 4, z + 20, 30, 24, col('#d8cdb8'), y + .1);
  const bx = (dx, dz, ww, h, d, c, y0 = 0) => { box(x + dx, y + y0, z + dz, ww, h, d, c); solid(x + dx, z + dz, ww, d, y - 3, y + y0 + h); };
  bx(-4, -16, 34, 5, 14, w); bx(-8, -17, 20, 4, 11, w, 5); box(x - 4, y + 4.9, z - 16, 35, .4, 15, col('#a24b32')); box(x - 8, y + 9, z - 17, 21.4, .5, 12.4, col('#a24b32'));
  for (let q = -18; q <= 10; q += 5.6) { box(x + q, y, z - 7.4, .7, 4.9, .7, WHITE); solid(x + q, z - 7.4, .7, .7, y - 1, y + 4.9); } box(x - 4, y + 4.6, z - 8, 32, .4, 2.6, w);
  for (let q = -17; q <= 9; q += 5.2) { winq(x + q, y + .4, z - 8.95, 3, 3.4, 0, Math.abs(q + 4) < 2); if (q < 2) winq(x + q, y + 5.8, z - 11.45, 2.6, 2.2, 0); }
  box(x - 24, y + .02, z + 6, 13, .3, 18, col('#e9e4da')); box(x - 24, y + .24, z + 6, 11.4, .12, 16.4, col('#38b6c9'));
  for (const s of [-1, 1]) bx(s * 38, 0, .8, 2.6, 60, w); bx(0, -30, 76, 2.6, .8, w); bx(-26, 30, 24, 2.6, .8, w); bx(28, 30, 20, 2.6, .8, w); // стена с широким въездом
  bx(16, 8, 3, 1.1, 1.6, CONC); bx(-8, 12, 3, 1.1, 1.6, CONC); bx(4, 2, 4, 1.1, 1.4, CONC); bx(24, -4, 3, 1.1, 1.6, CONC);
  for (const [a, b] of [[-32, -24], [30, -24], [-14, 26], [18, 26], [-33, 20], [32, 14]]) prop('palm', x + a, z + b, { s: 1.2 });
  PLACES.villa = { x: x + 2, z: z + 24, name: 'Вилла Барона' };
}
// буквы на холме
{
  const F = { 'С': '01111/10000/10000/10000/10000/10000/01111', 'А': '01110/10001/10001/11111/10001/10001/10001', 'Н': '10001/10001/10001/11111/10001/10001/10001', '-': '000/000/000/111/000/000/000', 'П': '11111/10001/10001/10001/10001/10001/10001', 'Л': '00111/01001/01001/01001/01001/01001/10001', 'О': '01110/10001/10001/10001/10001/10001/01110', 'М': '10001/11011/10101/10101/10001/10001/10001' };
  let x = -62; const z = -296, q = 1.9; for (const ch of 'САН-ПАЛОМО') { const g = F[ch].split('/'), w = g[0].length, gy = terrainH(x + w * q / 2, z) + 1.5; g.forEach((row, r) => { for (let c = 0; c < w; c++) if (row[c] === '1') box(x + c * q, gy + (6 - r) * q, z, q, q, .8, col('#fbf6ec')); }); solid(x + (w - 1) * q / 2, z, w * q, .9, gy - 1, gy + 7 * q); for (const s of [0, w - 1]) solid(x + s * q, z - .6, .4, .4, gy - 5, gy + 7), box(x + s * q, gy - 5, z - .6, .4, 12, .4, DARK); x += (w + 1.4) * q; }
}
{ // маяк-антенна на вершине
  const y = terrainH(PEAK.x, PEAK.z); for (let k = 0; k < 6; k++) box(PEAK.x, y + k * 6, PEAK.z, 3 - k * .42, 6, 3 - k * .42, k % 2 ? WHITE : col('#c2382c')); solid(PEAK.x, PEAK.z, 3, 3, y - 2, y + 36); W.beacons.push([PEAK.x, y + 37, PEAK.z]); PLACES.peak = { x: PEAK.x, z: PEAK.z + 8, name: 'Вершина' };
}
/* трамплины */
function ramp(x, z, a, l = 9, w = 5, h = 2.6, y = terrainH(x, z)) { const s = Math.sin(a), c = Math.cos(a), e = Math.abs(s) > .5; W.ramps.push({ x, z, s, c, l, w, h, y });
  for (let k = 0; k < l - .4; k++) { const t = h * k / l - .9; if (t > .45) { const f = k + .5 - l / 2; solid(x + s * f, z + c * f, e ? 1 : w - .5, e ? w - .5 : 1, y - 2, y + t); } } // сзади и сбоку трамплин твёрдый
  const p = (f, q, u) => [x + s * f * l / 2 + c * q * w / 2, y + u, z + c * f * l / 2 - s * q * w / 2], O = col('#e08a2c'), D = col('#8a5a30'); quad('plain', p(-1, 1, .05), p(-1, -1, .05), p(1, -1, h), p(1, 1, h), O); quad('plain', p(1, 1, h), p(1, -1, h), p(1, -1, 0), p(1, 1, 0), D); quad('plain', p(-1, -1, 0), p(1, -1, 0), p(1, -1, h), p(-1, -1, .05), D); quad('plain', p(1, 1, 0), p(-1, 1, 0), p(-1, 1, .05), p(1, 1, h), D); }
ramp(-100, 352, Math.PI / 2); ramp(120, 366, -Math.PI / 2); ramp(343, 60 + 40, 0, 10, 6, 3); ramp(343, 262, Math.PI, 10, 6, 3); ramp(-352, 60, 0); ramp(-352, -60, Math.PI);

/* ---------- светофоры, природа ---------- */
const NODES = [];
for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) { NODES.push({ x: RX(i), z: RZ(j), i, j, n: [] }); if (i > 0 && i < NI - 1 && j > 0 && j < NJ - 1) for (const s of [-1, 1]) prop('tlight', RX(i) + 8 * s, RZ(j) - 8 * s, { r: s > 0 ? 0 : Math.PI }); }
const nodeAt = (i, j) => NODES[j * NI + i];
NODES.forEach(n => { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = n.i + a, j = n.j + b; if (i >= 0 && j >= 0 && i < NI && j < NJ) n.n.push(j * NI + i); } });
{ let prev = 2; for (let k = 20; k < croad.length - 10; k += 20) { const id = NODES.length; NODES.push({ x: croad[k].x, z: croad[k].z, n: [prev], c: true }); NODES[prev].n.push(id); prev = id; } NODES[prev].n.push(8); NODES[8].n.push(prev); }
for (let q = 0; q < 1500; q++) {
  const x = rr(-390, 390), z = rr(-615, -206), h = terrainH(x, z), d = croadDist(x, z); if (h < .8 || d < 13 || Math.hypot(x - VILLA.x, z - VILLA.z) < 52 || (z > -315 && z < -285 && Math.abs(x) < 80)) continue;
  const k = R(); if (k < .34) prop('pine', x, z, { s: rr(.7, 1.5) }); else if (k < .5) prop('tree', x, z, { s: rr(.6, 1.1) }); else if (k < .64 && x > 60) prop('cactus', x, z, { s: rr(.8, 1.4) }); else if (k < .85) prop('rock', x, z, { s: rr(.5, 2.4) });
}
for (let x = -300; x < 300; x += rr(13, 26)) { if (x > 15 && x < 104) continue; prop('palm', x, 331 + rr(0, 5), { s: rr(.9, 1.4) }); const um = R() < .8, uz = 352 + rr(-8, 14); if (um && !(x + 7 > -245 && x + 7 < -112) && !(x + 7 > 165 && x + 7 < 202)) prop('umbrella', x + 7, uz); }
W.ped = (i, j) => ({ x: BX(i), z: BZ(j) });

/* ---------- сборка мешей ---------- */
const ground = new THREE.Group(); scene.add(ground);
function buildWorld() {
  buildTrack(); buildChapter2(); buildLands(); TR.build(); METRO.build(); W.lq.forEach(l => { if (!W.boxes.some(b => { const x = l[0] + l[2] * .6, z = l[1] + l[3] * .6; return x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 > 3; })) ladder(...l); });
  MATS.sign.map = MATS.sign.emissiveMap = signTex(); MATS.sign.needsUpdate = true;
  const rx = CITY.x1 - CITY.x0, rz = CITY.z1 - CITY.z0, uvx = v => (v + 320) / P + .5, uvz = v => -(v + 192) / P + .5;
  for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) { const x0 = CITY.x0 + rx * a / 5, x1 = CITY.x0 + rx * (a + 1) / 5, z0 = CITY.z0 + rz * b / 4, z1 = CITY.z0 + rz * (b + 1) / 4; quad('road', [x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], WHITE, [uvx(x0), uvz(z1), uvx(x1), uvz(z1), uvx(x1), uvz(z0), uvx(x0), uvz(z0)]); }
  // загородная дорога
  const AS = col('#6d6a68'), YE = col('#e2b23c'); for (const cr of [croad, ...ROADS]) for (let k = 0; k < cr.length - 1; k++) { const a = cr[k], b = cr[k + 1], p0 = cr[Math.max(0, k - 1)], p2 = cr[Math.min(cr.length - 1, k + 2)]; const n = (u, v) => { const l = Math.hypot(v.x - u.x, v.z - u.z); return [(v.z - u.z) / l, -(v.x - u.x) / l]; }, na = n(p0, b), nb = n(a, p2); const pt = (q, m, w, o) => [q.x + m[0] * w, (q.deck ? q.y : Math.max(terrainH(q.x + m[0] * w, q.z + m[1] * w), q.nd ? q.y : -9)) + o, q.z + m[1] * w]; if (cr === croad && a.z > -199 && b.z > -199) continue; for (const [w0, w1] of [[-6, -3], [-3, 0], [0, 3], [3, 6]]) quad('plain', pt(a, na, w0, .1), pt(b, nb, w0, .1), pt(b, nb, w1, .1), pt(a, na, w1, .1), AS); if (k % 4 < 2) quad('plain', pt(a, na, -.1, .14), pt(b, nb, -.1, .14), pt(b, nb, .1, .14), pt(a, na, .1, .14), YE); }
  for (const b of MB.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setIndex(b.i); const m = new THREE.Mesh(g, MATS[b.mat]); m.receiveShadow = true; m.castShadow = !['road', 'walk', 'lawn', 'asph', 'sign', 'win'].includes(b.mat); m.matrixAutoUpdate = false; ground.add(m); g.computeBoundingBox(); const bb = g.boundingBox; REGM.push({ m, x0: bb.min.x, x1: bb.max.x, z0: bb.min.z, z1: bb.max.z }); } MB.clear();
  // рельеф
  { const sand = col('#e6cf9a'), wet = col('#b39a68'), dry = col('#a08f4c'), grn = col('#66803a'), rock = col('#9a7a5c'), t = new THREE.Color(), t2 = new THREE.Color(), LC = { desert: [col('#d9a766'), col('#c98f55'), col('#a8623f')], snow: [col('#f2f6fb'), col('#dfe8f2'), col('#76777c')], town: [col('#7f9a4a'), col('#94a457'), col('#8d8068')], swamp: [col('#4a5228'), col('#37421f'), col('#4f432e')], jungle: [col('#4c8a35'), col('#3c7430'), col('#7a6a52')] }, at = (i, j) => HM[clamp(j, 0, HNZ - 1) * HNX + clamp(i, 0, HNX - 1)], Q = 40;
    for (let b = 0; b < HNZ - 1; b += Q) for (let a = 0; a < HNX - 1; a += Q) { const I = Math.min(Q, HNX - 1 - a), J = Math.min(Q, HNZ - 1 - b); let mh = -99; for (let j = b; j <= b + J; j++) for (let i = a; i <= a + I; i++) mh = Math.max(mh, HM[j * HNX + i]); if (mh < -8.4) continue; const p = [], c = [], n_ = [], id = [];
      for (let j = b; j <= b + J; j++) for (let i = a; i <= a + I; i++) { const x = HX0 + i * HC, z = HZ0 + j * HC, h = HM[j * HNX + i], hide = x > CITY.x0 && x < CITY.x1 && z > CITY.z0 && z < CITY.z1 || inTown(x, z); p.push(x, hide ? -.6 : h, z); const gx = (at(i + 1, j) - at(i - 1, j)) / 10, gz = (at(i, j + 1) - at(i, j - 1)) / 10, l = Math.hypot(gx, 1, gz); n_.push(-gx / l, 1 / l, -gz / l); const sl = Math.hypot(gx, gz), n = Math.sin(x * .05) * Math.cos(z * .043) * .5 + .5, far = x < -480 || x > 480 || z > 480 || z < -690;
        if (far && landD(x, z) < 45) { const w = landW(x, z); t.setRGB(0, 0, 0); for (const k in w) if (w[k] > 0) { const L = LC[k]; t2.copy(L[0]).lerp(L[1], n); t2.lerp(L[2], k === 'snow' ? smooth(.62, 1.05, sl) : smooth(.4, .75, sl)); if (k === 'snow' && HR[j * HNX + i] < 24 && HR[j * HNX + i] > -8) t2.lerp(rock, .12); t.r += t2.r * w[k]; t.g += t2.g * w[k]; t.b += t2.b * w[k]; } if (h < 1 && w.swamp < .5) t.lerp(sand, smooth(1.2, .1, h) * (w.snow > .5 ? .5 : 1) * smooth(-62, -30, landD(x, z))); if (h < SEA + .3) t.lerp(wet, .55); }
        else { t.copy(dry).lerp(grn, n * (x < 60 ? .9 : .25)); t.lerp(rock, smooth(.45, .85, sl)); if (h < 1.6) t.lerp(sand, smooth(1.6, .3, h)); if (h < SEA + .4) t.lerp(wet, .7); }
        if (HR[j * HNX + i] < 2 && z < -199) t.lerp(rock, .4); t.multiplyScalar(.92 + Math.random() * .16); c.push(t.r, t.g, t.b); if (i < a + I && j < b + J) { const k = (j - b) * (I + 1) + i - a, w = I + 1; id.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n_, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); const m = new THREE.Mesh(g, MATS.land || MATS.plain); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); REGM.push({ m, x0: HX0 + a * HC, x1: HX0 + (a + I) * HC, z0: HZ0 + b * HC, z1: HZ0 + (b + J) * HC }); } }
  buildProps(); buildSky(); buildFerris(); TR.make();
}

/* ---------- предметы ---------- */
function mergeGeo(parts) { // [{g,c,m?}] -> одна геометрия с цветами вершин
  const p = [], n = [], c = [], id = []; for (const q of parts) { const g = q.g; if (q.m) g.applyMatrix4(q.m); const s = p.length / 3, P0 = g.attributes.position, N0 = g.attributes.normal; for (let i = 0; i < P0.count; i++) { p.push(P0.getX(i), P0.getY(i), P0.getZ(i)); n.push(N0.getX(i), N0.getY(i), N0.getZ(i)); const cc = typeof q.c === 'function' ? q.c(P0.getX(i), P0.getY(i), P0.getZ(i)) : q.c; c.push(cc.r, cc.g, cc.b); } if (g.index) for (let i = 0; i < g.index.count; i++) id.push(s + g.index.getX(i)); else for (let i = 0; i < P0.count; i++) id.push(s + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); return g;
}
const mx = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(sx, sy, sz));
// у цилиндра с шестью и более гранями боков добавляем, чтобы круглое было круглым; 3–5 граней оставляем как задумано
const cyl = (a, b, h, n = 7) => { const r = Math.max(a, b); return new THREE.CylinderGeometry(a, b, h, n < 6 || r < .07 ? n : Math.max(n, r > .3 ? 24 : r > .12 ? 14 : 9)); }, bx3 = (a, b, c) => softBox(a, b, c), ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d && r < .8 ? d + 2 : d);
const PG = {
  palm() { const a = [], tr = col('#97795a'), t2 = col('#7d6249'), g1 = col('#4f8a35'), g2 = col('#79a944'); let x = 0; for (let k = 0; k < 6; k++) { a.push({ g: cyl(.17 - k * .012, .21 - k * .012, 1.35, 6), c: k % 2 ? tr : t2, m: mx(x, .65 + k * 1.3, 0, 0, 0, -.03 - k * .02) }); x += .05 + k * .03; } for (let f = 0; f < 11; f++) { const an = f / 11 * TAU, L = 5, dr = f % 2 ? .5 : .95, ps = [], ix = [], ns = []; for (let k = 0; k <= L; k++) { const t = k / L, d = t * 3.3, y = 8 + Math.sin(t * 2.2) * .8 - t * t * 2.6 * dr, w = Math.sin(Math.min(1, t * 1.25 + .12) * Math.PI) * .5; for (const s of [-1, 0, 1]) { ps.push(x + Math.cos(an) * d - Math.sin(an) * w * s, y - Math.abs(s) * .22, Math.sin(an) * d + Math.cos(an) * w * s); ns.push(-Math.sin(an) * s * .5, .85, Math.cos(an) * s * .5); } if (k < L) { const b = k * 3; for (const q of [0, 1]) ix.push(b + q, b + q + 1, b + q + 3, b + q + 1, b + q + 4, b + q + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(ns, 3)); g.setIndex(ix); a.push({ g, c: f % 2 ? g1 : g2 }); } return mergeGeo(a); },
  tree() { const G = [col('#4d7a34'), col('#5f8f3d'), col('#6f9c46')]; return mergeGeo([{ g: cyl(.16, .28, 3, 6), c: col('#6e5138'), m: mx(0, 1.5, 0) }, { g: ico(1.9, 1), c: G[0], m: mx(0, 4.1, 0, 0, 0, 0, 1, .85, 1) }, { g: ico(1.35, 1), c: G[1], m: mx(1.1, 4.9, .4) }, { g: ico(1.2, 1), c: G[2], m: mx(-.9, 5.1, -.5) }]); },
  pine() { const c = col('#3f5f33'), d = col('#567a3e'); return mergeGeo([{ g: cyl(.14, .24, 2, 5), c: col('#5d4532'), m: mx(0, 1, 0) }, { g: new THREE.ConeGeometry(1.7, 3, 7), c, m: mx(0, 3, 0) }, { g: new THREE.ConeGeometry(1.3, 2.6, 7), c: d, m: mx(0, 4.7, 0) }, { g: new THREE.ConeGeometry(.8, 2.2, 7), c, m: mx(0, 6.3, 0) }]); },
  cactus() { const c = col('#5e8a4a'); return mergeGeo([{ g: cyl(.24, .28, 3, 7), c, m: mx(0, 1.5, 0) }, { g: cyl(.15, .15, .8, 6), c, m: mx(.5, 1.4, 0, 0, 0, Math.PI / 2) }, { g: cyl(.15, .17, 1.2, 6), c, m: mx(.85, 1.95, 0) }, { g: cyl(.13, .13, .7, 6), c, m: mx(-.45, 1.9, 0, 0, 0, Math.PI / 2) }, { g: cyl(.13, .15, .9, 6), c, m: mx(-.75, 2.3, 0) }]); },
  rock() { return mergeGeo([{ g: new THREE.DodecahedronGeometry(.9), c: col('#a08468'), m: mx(0, .35, 0, .3, .5, 0, 1.2, .8, 1) }, { g: new THREE.DodecahedronGeometry(.5), c: col('#8d7359'), m: mx(.9, .2, .5) }]); },
  lamp() { const c = col('#5c6360'); return mergeGeo([{ g: cyl(.08, .13, 7, 6), c, m: mx(0, 3.5, 0) }, { g: bx3(.1, .1, 2.3), c, m: mx(0, 7, 1.05) }, { g: bx3(.34, .16, .75), c: col('#fff0c8'), m: mx(0, 6.95, 2.1) }]); },
  tlight() { const c = col('#4a4d4b'); return mergeGeo([{ g: cyl(.1, .13, 5.6, 6), c, m: mx(0, 2.8, 0) }, { g: bx3(.36, 1, .36), c: col('#23241f'), m: mx(0, 5, .2) }, { g: bx3(.36, 1, .36), c: col('#23241f'), m: mx(.3, 5, 0) }]); },
  hydrant() { const c = col('#c8321f'); return mergeGeo([{ g: cyl(.17, .2, .7, 8), c, m: mx(0, .35, 0) }, { g: new THREE.SphereGeometry(.18, 8, 5), c, m: mx(0, .7, 0) }, { g: cyl(.09, .09, .55, 6), c, m: mx(0, .48, 0, 0, 0, Math.PI / 2) }]); },
  bin() { return mergeGeo([{ g: cyl(.32, .28, .95, 9), c: col('#4d6b57'), m: mx(0, .48, 0) }, { g: cyl(.35, .35, .08, 9), c: col('#38493e'), m: mx(0, .98, 0) }]); },
  bench() { const w = col('#96673c'), k = col('#3d3d3d'); return mergeGeo([{ g: bx3(1.8, .08, .5), c: w, m: mx(0, .48, 0) }, { g: bx3(1.8, .45, .07), c: w, m: mx(0, .8, -.25, -.15) }, { g: bx3(.08, .48, .45), c: k, m: mx(-.7, .24, 0) }, { g: bx3(.08, .48, .45), c: k, m: mx(.7, .24, 0) }]); },
  umbrella() { const a = col('#e2543a'), b = col('#f8efdc'); return mergeGeo([{ g: cyl(.04, .04, 2.4, 5), c: b, m: mx(0, 1.2, 0) }, { g: new THREE.ConeGeometry(1.5, .6, 10, 1).toNonIndexed(), c: (x, y, z) => Math.floor((Math.atan2(z, x) + Math.PI) / TAU * 10) % 2 ? a : b, m: mx(0, 2.4, 0) }, { g: bx3(.7, .3, 1.9), c: col('#f4d9a6'), m: mx(1.5, .3, 0) }]); },
  cont() { const g = bx3(2.5, 2.6, 6.1), p = [{ g, c: col('#fff'), m: mx(0, 1.3, 0) }]; for (let z = -2.8; z < 3; z += .55) for (const s of [-1, 1]) p.push({ g: bx3(.08, 2.3, .22), c: col('#d8d8d8'), m: mx(s * 1.27, 1.3, z) }); return mergeGeo(p); }
};
const IM = {}, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = V3(0, 0, 0), _s = V3(1, 1, 1);
function setProp(p) { _e.set(p.fall, p.r, 0, 'YXZ'); if (p.fall) { _e.set(0, 0, 0); _q.setFromAxisAngle(_v.set(Math.cos(p.fd), 0, -Math.sin(p.fd)), p.fall); _q.multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), p.r)); } else _q.setFromEuler(_e); _m.compose(_v.set(p.x, p.y, p.z), _q, _s.setScalar(p.s)); if (p.im.thin) { _m.toArray(p.im.thin.A, p.k * 16); THIN.dirty = true; } else { p.im.setMatrixAt(p.k, _m); p.im.instanceMatrix.needsUpdate = true; } }
/* прореживание: видеокарте отдаём только предметы в кадре и рядом с камерой (от тех, что рядом, нужны тени) */
const THIN = {
  L: null, dirty: true, f: new THREE.Frustum(), m: new THREE.Matrix4(), old: new THREE.Matrix4(), far: 0, vis: '',
  init() { this.L = []; Object.values(IM).forEach(m => this.add(m)); },
  add(m) { this.L.push(m); { const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere, n = m.count, A = m.instanceMatrix.array.slice(); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.thin = { A, n, C: m.instanceColor && m.instanceColor.array.slice(), r: b.center.length() + b.radius }; } },
  update(cam, far) {
    if (!this.L) this.init(); cam.updateMatrixWorld(); this.m.multiplyMatrices(cam.projectionMatrix, _m.copy(cam.matrixWorld).invert()); let vis = ''; for (const m of this.L) vis += m.visible ? 1 : 0; if (!this.dirty && far === this.far && vis === this.vis && this.m.equals(this.old)) return;
    this.dirty = false; this.far = far; this.vis = vis; this.old.copy(this.m); const P = this.f.setFromProjectionMatrix(this.m).planes, cx = cam.position.x, cz = cam.position.z;
    for (const m of this.L) {
      if (!m.visible) continue; const { A, n, C, r } = m.thin, B = m.instanceMatrix.array, lim = Math.min(far * 1.05, Math.max(110, r * 230)) ** 2; let k = 0;
      for (let i = 0, o = 0; i < n; i++, o += 16) {
        const x = A[o + 12], y = A[o + 13], z = A[o + 14], d = (x - cx) ** 2 + (z - cz) ** 2; if (d > lim) continue;
        if (d > 5600) { const R_ = r * Math.hypot(A[o], A[o + 1], A[o + 2]); let out = false; for (let q = 0; q < 4; q++) { const p = P[q], v = p.normal; if (v.x * x + v.y * y + v.z * z + p.constant < -R_) { out = true; break; } } if (out) continue; }
        const w = k * 16; for (let j = 0; j < 16; j++) B[w + j] = A[o + j]; if (C) { const c = m.instanceColor.array; c[k * 3] = C[i * 3]; c[k * 3 + 1] = C[i * 3 + 1]; c[k * 3 + 2] = C[i * 3 + 2]; } k++;
      }
      m.count = k; m.instanceMatrix.updateRange.count = k * 16; m.instanceMatrix.needsUpdate = true; if (C) m.instanceColor.needsUpdate = true;
    }
  }
};
const KNOCK = { lamp: .3, tlight: .3, hydrant: .4, bin: .4, bench: .7, umbrella: .4, cactus: .4 }; const propGrid = new Map();
// твёрдые предметы: [радиус, высота]; деревья и камни машина не сносит никогда, столбы — только с разгона
const TRUNK = { palm: [.3, 8], tree: [.32, 5], pine: [.3, 7], rock: [.95, 1], cactus: [.32, 3], lamp: [.16, 7], tlight: [.16, 5.6], hydrant: [.22, .85], bin: [.35, 1], bench: [.3, .9], umbrella: [.09, 2.4] }, trunkGrid = new Map(), HARD = { palm: 1, tree: 1, pine: 1, rock: 1 };
function trunksNear(x, z, r, y, f) { // f(предмет, нормаль, глубина)
  const R_ = r + 2.4; for (let a = Math.floor((x - R_) / GC); a <= Math.floor((x + R_) / GC); a++) for (let c = Math.floor((z - R_) / GC); c <= Math.floor((z + R_) / GC); c++) { const l = trunkGrid.get(a * 1000 + c); if (l) for (const p of l) { if (p.fd || Math.abs(p.x - x) > R_ || Math.abs(p.z - z) > R_) continue; const [tr, th] = TRUNK[p.t]; if (y > p.y + th * p.s - .15 || y + 1.5 < p.y) continue; for (const o of p.t === 'bench' ? [-.55, 0, .55] : [0]) { const px = p.x + Math.cos(p.r) * o, pz = p.z - Math.sin(p.r) * o, dx = x - px, dz = z - pz, d = Math.hypot(dx, dz), m = r + tr * p.s; if (d < m) f(p, d > 1e-3 ? dx / d : 1, d > 1e-3 ? dz / d : 0, m - d); } } }
}
function buildProps() {
  TREE.init(); TREE.mats(); const mt = MATS.plain, ds = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const cc = ['#b5442f', '#2f6f9a', '#d58a2a', '#5c7f4a', '#8b8f92', '#7a3f6a'].map(col);
  for (const t in PROP) for (let rg = 0; rg < 8; rg++) { const L = PROP[t].filter(p => rgOf(p) === rg); if (!L.length) continue; const m = IM[t + rg] = new THREE.InstancedMesh(TREE.G[t] || (TREE.G[t] = PG[t]()), TREE.T[t] ? TREE.m : t === 'umbrella' ? ds : mt, L.length); if (TREE.T[t]) m.customDepthMaterial = TREE.d; m.castShadow = true; m.receiveShadow = t === 'cont' || t === 'rock'; m.frustumCulled = false; scene.add(m); if (rg) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of L) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); } REGM.push({ m, x0, x1, z0, z1 }); } L.forEach((p, k) => { p.k = k; p.im = m; setProp(p); if (t === 'cont') { m.setColorAt(k, cc[Math.floor(R() * cc.length)]); if (p.solid) { const e = Math.abs(Math.sin(p.r)) > .5; solid(p.x, p.z, e ? 6.1 : 2.5, e ? 2.5 : 6.1, p.y > 1 ? p.y : 0, p.y + 2.6 * (p.top || 1)); } } if (t in TRUNK) { const g = gk(p.x, p.z); if (!trunkGrid.has(g)) trunkGrid.set(g, []); trunkGrid.get(g).push(p); } if (t in KNOCK) { const g = gk(p.x, p.z); if (!propGrid.has(g)) propGrid.set(g, []); propGrid.get(g).push(p); } }); }
  // огни фонарей
  const L = PROP.lamp, lp = [], tex = glowTex(); L.forEach(p => lp.push(p.x + Math.sin(p.r) * 2.1, p.y + 6.8, p.z + Math.cos(p.r) * 2.1));
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); W.lampGlow = new THREE.Points(pg, new THREE.PointsMaterial({ map: tex, size: 5, color: col('#ffb45a'), fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); W.lampGlow.frustumCulled = false; scene.add(W.lampGlow);
  const pool = W.lampPool = new THREE.InstancedMesh(new THREE.PlaneGeometry(17, 17).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, color: col('#d9974f'), fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }), L.length); pool.frustumCulled = false; L.forEach((p, k) => pool.setMatrixAt(k, _m.makeTranslation(p.x + Math.sin(p.r) * 2.3, .2, p.z + Math.cos(p.r) * 2.3))); scene.add(pool);
  // светофоры: две группы огней
  W.tl = [0, 1].map(k => { const a = []; PROP.tlight.forEach(p => { const s = Math.cos(p.r); if (k === 0) a.push(p.x, 5.2, p.z + s * .45); else a.push(p.x + s * .55, 5.2, p.z); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ map: tex, size: 3.4, fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.frustumCulled = false; scene.add(m); return m; });
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(W.beacons.flat(), 3)); W.beacon = new THREE.Points(bg, new THREE.PointsMaterial({ map: tex, size: 9, color: col('#ff3020'), fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); W.beacon.frustumCulled = false; scene.add(W.beacon);
}
let _glow; function glowTex() { return _glow || (_glow = canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.45)'); q.addColorStop(.6, 'rgba(255,255,255,.1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }, false)); }
function knock(x, z, r, dir, sp) { let n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = propGrid.get(gk(x + a * GC, z + b * GC)); if (l) for (const p of l) if (!p.fd && !(sp < 9 && (p.t === 'lamp' || p.t === 'tlight')) && Math.hypot(p.x - x, p.z - z) < r + KNOCK[p.t]) { p.fd = dir || .001; p.v = .5 + sp * .1; W.props.push(p); n++; if (p.t === 'hydrant') { W.jets = W.jets || []; W.jets.push({ x: p.x, z: p.z, t: 25 }); } } } return n; }
function buildFerris() {
  const g = W.ferris = new THREE.Group(); g.position.set(75, 19, 345); const p = [], w = col('#f7f2e8'), q = col('#e2466a'); for (const s of [-1.6, 1.6]) { p.push({ g: new THREE.TorusGeometry(15, .22, 5, 40), c: w, m: mx(0, 0, s) }); for (let k = 0; k < 8; k++) p.push({ g: bx3(.16, 30, .16), c: q, m: mx(0, 0, s, 0, 0, k * Math.PI / 8) }); } g.add(new THREE.Mesh(mergeGeo(p), MATS.plain)); W.cabs = []; const cc = ['#e2466a', '#f2b134', '#3aa6a0', '#5a7fd0']; for (let k = 0; k < 12; k++) { const c = new THREE.Mesh(mergeGeo([{ g: bx3(2, .9, 2), c: col(cc[k % 4]), m: mx(0, -1.7, 0) }, { g: new THREE.ConeGeometry(1.7, .7, 6), c: col(cc[k % 4]), m: mx(0, .1, 0) }, { g: bx3(.1, 1.6, .1), c: w, m: mx(.8, -.7, 0) }, { g: bx3(.1, 1.6, .1), c: w, m: mx(-.8, -.7, 0) }]), MATS.plain); W.cabs.push(c); g.add(c); } g.children.forEach(m => m.castShadow = true); scene.add(g);
  const legs = []; for (const s of [-3, 3]) for (const a of [-1, 1]) legs.push({ g: cyl(.35, .5, 21, 6), c: w, m: mx(a * 4.5, 9.6, s, 0, 0, a * .44) }); const lm = new THREE.Mesh(mergeGeo(legs), MATS.plain); lm.position.set(75, 0, 345); lm.castShadow = true; scene.add(lm);
}

/* ---------- небо, солнце, море ---------- */
const SKY = [[0, '#0b1233', '#27305c', '#9db4ff', .5, '#56659c', .6], [5, '#0f1840', '#39406e', '#9db4ff', .5, '#56659c', .6], [6.6, '#41619e', '#f3ab7c', '#ffb27a', .75, '#a99aa6', .55], [9, '#3a80cc', '#cfe2ec', '#fff0d6', 1.15, '#b9cfe0', .62], [15.5, '#3c80c8', '#dfe2d8', '#ffedc8', 1.15, '#bccbd8', .62], [17.6, '#4b74b8', '#f6c98c', '#ffc37a', 1.1, '#c4b2ac', .58], [19.2, '#4a4c94', '#f98d55', '#ff8a48', .85, '#a98a9c', .52], [20.4, '#22265c', '#a4557a', '#ff7a5a', .28, '#7a6ea4', .8], [21.6, '#0d1438', '#2c3363', '#9db4ff', .5, '#56659c', .6], [24, '#0b1233', '#27305c', '#9db4ff', .5, '#56659c', .6]].map(k => [k[0], new THREE.Color(k[1]), new THREE.Color(k[2]), col(k[3]), k[4], col(k[5]), k[6]]);
let sun, hemi, sky, sea; const SUND = V3(0, 1, 0), _c1 = new THREE.Color(), _c2 = new THREE.Color();
function seaMap() { const d = new Uint8Array(HNX * HNZ * 4); for (let i = 0; i < HNX * HNZ; i++) d[i * 4] = clamp((HM[i] + 12) / 15 * 255, 0, 255); const t = new THREE.DataTexture(d, HNX, HNZ, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; } // глубина: мель, прибой
function buildSky() {
  scene.fog = new THREE.Fog(0xffffff, 90, OPT.hi ? 640 : 420);
  sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = c.bottom = -62; c.right = c.top = 62; c.near = 10; c.far = 330; sun.shadow.bias = -.0006; sun.shadow.normalBias = .1; scene.add(sun, sun.target); hemi = new THREE.HemisphereLight(0xffffff, 0x8a7458, .6); scene.add(hemi);
  sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 18), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { top: { value: _c1.clone() }, hor: { value: _c1.clone() }, sc: { value: _c1.clone() }, sd: { value: SUND }, t: { value: 0 }, n: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform vec3 top,hor,sc,sd;uniform float t,n;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.62,y),.62));float s=max(dot(v,sd),0.);
    c+=sc*(pow(s,6.)*.22+pow(s,90.)*.4)*(1.-n*.8);c=mix(c,vec3(1.,.97,.86),smoothstep(.9988,.9993,s)*(1.-n*.2));
    if(v.y>.01){vec2 p=v.xz/(v.y+.12)*1.25+t*.004;float k=ns(p)*.55+ns(p*2.1)*.28+ns(p*4.7)*.17;float k0=k;k=smoothstep(.5,.84,k)*smoothstep(.01,.18,v.y);vec2 q2=p+normalize(sd.xz+.001)*.16;float kl=ns(q2)*.55+ns(q2*2.1)*.28+ns(p*9.3)*.17;float lt=clamp(.55+(k0-kl)*2.6,0.,1.);vec3 cd=mix(mix(hor,top,.45)*.86,mix(hor*1.06,vec3(1.),.55)+sc*.12,lt);cd+=sc*pow(s,8.)*.5*(1.-k*.6);c=mix(c,cd*(1.-n*.72),k*.82);
    vec2 g=floor(v.xz/(v.y+.35)*150.);float q=h(g);c+=step(.9975,q)*n*(.4+.6*h(g+3.))*(1.-k)*smoothstep(.05,.3,v.y);}
    gl_FragColor=vec4(c,1.);}` })); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
  sea = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, fog: false, uniforms: { hor: { value: _c1.clone() }, top: { value: _c1.clone() }, sc: { value: _c1.clone() }, sd: { value: SUND }, t: { value: 0 }, n: { value: 0 }, fogF: { value: 640 }, hm: { value: seaMap() }, hb: { value: new THREE.Vector4(HX0, HZ0, (HNX - 1) * HC, (HNZ - 1) * HC) } },
    vertexShader: 'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec3 w;uniform vec3 top,hor,sc,sd;uniform float t,n,fogF;uniform sampler2D hm;uniform vec4 hb;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float H(vec2 p){return ns(p*.16+t*.25)+ns(p*.42-t*.4)*.5+ns(p*1.1+t*.7)*.22;}
    void main(){vec3 V=cameraPosition-w;float D=length(V);V/=D;float a=clamp(60./D,.05,1.);vec2 e=vec2(.6,0.);float b=H(w.xz);vec3 N=normalize(vec3((b-H(w.xz+e.xy))*a,1.,(b-H(w.xz+e.yx))*a));
    vec2 hu=(w.xz-hb.xy)/hb.zw;float dp=(hu.x<0.||hu.y<0.||hu.x>1.||hu.y>1.)?9.:-1.3-(texture2D(hm,hu).r*15.-12.);float sl=1.-smoothstep(0.,3.6,dp);float f=pow(1.-max(dot(N,V),0.),4.);vec3 deep=mix(vec3(.05,.36,.45),vec3(.02,.05,.12),n)*mix(vec3(1.),hor*1.3,.35);vec3 c=mix(deep,mix(hor,top,.35),f*.8+.1);
    c=mix(c,mix(vec3(.16,.62,.62),vec3(.03,.1,.17),n)*mix(vec3(1.),hor*1.25,.4),sl*.6*(1.-f*.7));vec3 R=reflect(-V,N);c+=sc*pow(max(dot(R,sd),0.),70.)*.9;c+=smoothstep(1.32,1.5,b)*.22*(1.-n*.7)*a;vec3 Ns=normalize(N+vec3(ns(w.xz*3.1+t*1.3)-.5,0.,ns(w.xz*3.4-t*1.1)-.5)*.22);c+=sc*pow(max(dot(reflect(-V,Ns),sd),0.),420.)*1.6*(1.-n*.5);float fw=sin(dp*3.4+t*.9+ns(w.xz*.22)*5.)*.5+.5,fm=smoothstep(.72,1.,fw)*smoothstep(1.5,.2,dp)+smoothstep(.42,.05,dp+ns(w.xz*.8+t*.3)*.3);fm*=step(dp,1.6)*(.55+.45*ns(w.xz*2.3+t*.2));c=mix(c,vec3(1.)*(1.-n*.62)*mix(vec3(1.),hor,.25),clamp(fm,0.,1.)*.75);c=mix(c,hor,smoothstep(min(120.,fogF*.19),fogF*mix(1.,1.6,step(200.,fogF)),D));gl_FragColor=vec4(c,mix(mix(.9,.58,sl*(1.-f)),1.,smoothstep(10.,90.,D)));}` })); sea.position.y = SEA; scene.add(sea);
}
function setSky(h, px, pz, time) {
  let k = 0; while (SKY[k + 1][0] < h) k++; const a = SKY[k], b = SKY[k + 1], t = (h - a[0]) / (b[0] - a[0]), u = sky.material.uniforms;
  u.top.value.copy(a[1]).lerp(b[1], t); u.hor.value.copy(a[2]).lerp(b[2], t); sun.color.copy(a[3]).lerp(b[3], t); sun.intensity = lerp(a[4], b[4], t) * 1.95; hemi.color.copy(a[5]).lerp(b[5], t); hemi.groundColor.set(0x9a7f62).multiplyScalar(lerp(.5, 1, 1 - W.night)); hemi.intensity = lerp(a[6], b[6], t) * (OPT.hi ? .95 : 1.5);
  const day = h > 5.6 && h < 20.6, an = day ? (h - 5.6) / 15 * Math.PI : .9, el = Math.max(.13, Math.sin(an) * .95); SUND.set(Math.cos(an) * .9, el, day ? .42 : -.3).normalize();
  const n = W.night = h < 6 ? 1 - smooth(5, 6.4, h) : smooth(18.9, 20.6, h); u.n.value = n; u.t.value = time; u.sc.value.copy(sun.color).lerp(_c2.set(0xffffff), .3);
  scene.fog.color.copy(u.hor.value); const s = sea.material.uniforms; s.hor.value.copy(u.hor.value); s.top.value.copy(u.top.value); s.sc.value.copy(u.sc.value); s.t.value = time; s.n.value = n; s.fogF.value = scene.fog.far; if (WX.m) WX.sky();
  sky.position.set(px, 0, pz); sea.position.x = Math.round(px / 50) * 50; sea.position.z = Math.round(pz / 50) * 50; const q = 124 / 2048; const sx = Math.round(px / 2) * 2, sz = Math.round(pz / 2) * 2; sun.target.position.set(sx, 0, sz); sun.position.set(sx, 0, sz).addScaledVector(SUND, 170);
  for (const f of ['f0', 'f1', 'f2', 'f3', 'f4', 'f5', 'win']) MATS[f].emissiveIntensity = n * .85; MATS.shop.emissiveIntensity = n * .95; MATS.sign.emissiveIntensity = .12 + n * .8; W.lampGlow.material.opacity = n * .9; W.lampPool.material.opacity = n * .8; W.lampGlow.visible = W.lampPool.visible = n > .02; W.beacon.material.opacity = (.25 + n) * (.5 + .5 * Math.sin(time * 3));
}
// 0 — движение север-юг, 1 — запад-восток
const TLC = ['#ff2a18', '#ffb020', '#2dff6a'].map(col);
const TL = { t: 0, state(ax) { const c = this.t % 20; return ax === 0 ? c < 8 ? 2 : c < 10 ? 1 : 0 : c < 10 ? 0 : c < 18 ? 2 : 1; } };
// всё, что целиком дальше тумана, не рисуем
function cullFar(x, z) { const f = scene.fog.far * 1.12; for (const r of REGM) r.m.visible = Math.hypot(Math.max(r.x0 - x, x - r.x1, 0), Math.max(r.z0 - z, z - r.z1, 0)) < f; }
let cullT = 0; function updateWorld(dt, time) {
  TREE.t.value += dt * (1 + TREE.gust * 1.1); TREE.g.value = 1 + TREE.gust * 2.2;
  cullT -= dt; if (cullT < 0) { cullT = .4; cullFar(cam.position.x, cam.position.z); }
  TL.t += dt; W.tl.forEach((m, k) => m.material.color.copy(TLC[TL.state(k)]));
  W.ferris.children[0].rotation.z = time * .1; W.cabs.forEach((c, k) => { const a = time * .1 + k / 12 * TAU; c.position.set(Math.cos(a) * 15, Math.sin(a) * 15, 0); });
  if (W.hlw && G.time - W.hlt > .3) W.hlw[0].visible = W.hlw[1].visible = false;
  for (let k = W.props.length; k--;) { const p = W.props[k]; p.v += dt * 5; p.fall = Math.min(1.52, p.fall + p.v * dt); setProp(p); if (p.fall >= 1.52) W.props.splice(k, 1); }
}
