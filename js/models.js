'use strict';
/* Машины и люди: вся геометрия строится кодом */

/* ---------- машины ---------- */
// L длина, w полуширина, hood/belt/roof высоты, zf..zr точки кабины, acc разгон, max м/с
const VT = {
  sedan: { name: 'Паломино', L: 4.7, w: .92, hood: .88, trunk: .92, roof: 1.42, zf: .95, rf: .3, rr: -1.05, zr: -1.6, wb: 2.8, acc: 8.5, max: 34, grip: 7, hp: 100, m: 1.3, price: 500, cols: ['#8d2f2b', '#2f4f7a', '#d9d3c4', '#4d6b58', '#b89a6a', '#3b3b40', '#7d8a94'] },
  hatch: { name: 'Блоха', L: 3.7, w: .82, hood: .86, trunk: 1, roof: 1.46, zf: .85, rf: .25, rr: -1.35, zr: -1.72, wb: 2.3, acc: 8, max: 30, grip: 7.5, hp: 80, m: .9, price: 300, cols: ['#d8b53a', '#c0532e', '#5a8f8a', '#e6e0d2', '#96416a'] },
  low: { name: 'Кадиета', L: 5.3, w: .98, hood: .82, trunk: .84, roof: 1.28, zf: .7, rf: .05, rr: -1, zr: -1.65, wb: 3.1, acc: 9, max: 36, grip: 6.2, hp: 115, m: 1.5, price: 900, cols: ['#7a2f8a', '#1f6f5c', '#c23b52', '#d98a1f', '#2747a0'], stripe: true, hop: true },
  sport: { name: 'Фурия', L: 4.3, w: .96, hood: .72, trunk: .86, roof: 1.16, zf: .85, rf: .1, rr: -.7, zr: -1.6, wb: 2.6, acc: 14, max: 50, grip: 8.6, hp: 95, m: 1.1, price: 2500, cols: ['#d2281e', '#f0b31a', '#1d1f26', '#e8e8e6', '#1c6fc0'], wing: true },
  pickup: { name: 'Мул', L: 5.1, w: .98, hood: 1.08, trunk: 1.05, roof: 1.8, zf: .95, rf: .5, rr: -.5, zr: -.65, wb: 3.1, acc: 8.2, max: 31, grip: 6.4, hp: 150, m: 1.9, price: 600, cols: ['#a4432b', '#5d7486', '#e2ddcf', '#6c7a3b'], bed: true, wr: .44 },
  van: { name: 'Бегемот', L: 5, w: 1.02, hood: 1.15, trunk: 1.2, roof: 2.2, zf: 1.75, rf: 1.2, rr: -2.35, zr: -2.42, wb: 3, acc: 6.8, max: 28, grip: 6, hp: 160, m: 2.2, price: 700, cols: ['#dcd7ca', '#6d8a96', '#b9743c', '#565c4c'], wr: .42 },
  taxi: { base: 'sedan', name: 'Такси', cols: ['#f0b418'], taxi: true, price: 400 },
  police: { base: 'sedan', name: 'Патруль', cols: ['#16181d'], police: true, acc: 11.5, max: 42, grip: 8, hp: 130, m: 1.6, price: 0 },
  bike: { name: 'Оса', L: 2.2, w: .3, wb: 1.45, acc: 14, max: 44, grip: 8, hp: 60, m: .35, price: 800, cols: ['#c8321f', '#1f1f24', '#2461a8', '#d9a21c'], bike: true, wr: .34 },
};
for (const k in VT) if (VT[k].base) VT[k] = Object.assign({}, VT[VT[k].base], VT[k]);
const _geo = {}, _paint = {};
const MCAR = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .25, envMapIntensity: .6, side: THREE.DoubleSide });
const paintMat = c => _paint[c] || (_paint[c] = new THREE.MeshStandardMaterial({ color: col(c), roughness: .24, metalness: .4, envMapIntensity: .75, side: THREE.DoubleSide }));
const GLASS = col('#1b2630'), CHROME = col('#c9ccd0'), BLACK = col('#17171a'), RED = col('#c51d14'), CREAM = col('#fff4d4');
function extr(shape, w, bev = .06) { const g = new THREE.ExtrudeGeometry(shape, { depth: 2 * w - 2 * bev, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 8 }); g.translate(0, 0, -(w - bev)); g.rotateY(-Math.PI / 2); return g; }
function quadGeo(a, b, c, d, ins = 0) { // четырёхугольник, ужатый к центру
  const m = [0, 1, 2].map(k => (a[k] + b[k] + c[k] + d[k]) / 4), f = p => p.map((v, k) => lerp(v, m[k], ins)), q = [a, b, c, d].map(f), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.flat(), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); return g;
}
function carGeo(type) {
  if (_geo[type]) return _geo[type]; const s = VT[type], wr = s.wr || .36;
  const wheel = mergeGeo([{ g: new THREE.CylinderGeometry(wr, wr, s.bike ? .16 : .25, 16).rotateZ(Math.PI / 2), c: BLACK }, { g: new THREE.CylinderGeometry(wr * .6, wr * .6, s.bike ? .17 : .27, 8).rotateZ(Math.PI / 2), c: CHROME }, { g: bx3(s.bike ? .18 : .28, wr * .95, .06), c: DARK }, { g: bx3(s.bike ? .18 : .28, .06, wr * .95), c: DARK }]);
  if (type === 'enduro' || type === 'super') return _geo[type] = bikeGeo(type, wheel, wr);
  if (s.bike) {
    const sh = new THREE.Shape(); sh.moveTo(-.55, .62); sh.lineTo(.3, .62); sh.quadraticCurveTo(.52, .8, .42, .95); sh.quadraticCurveTo(.1, 1.02, -.12, .84); sh.lineTo(-.85, .9); sh.lineTo(-.9, .8); sh.closePath();
    const body = extr(sh, .16, .04), nose = extr((() => { const q = new THREE.Shape(); q.moveTo(.45, .72); q.lineTo(.8, .78); q.lineTo(.62, 1.12); q.lineTo(.4, 1); q.closePath(); return q; })(), .2, .04);
    return _geo[type] = { wheel, wr, paint: mergeGeo([{ g: body, c: WHITE }, { g: nose, c: WHITE }]), det: mergeGeo([{ g: bx3(.24, .34, .5), c: DARK, m: mx(0, .48, 0) }, { g: bx3(.24, .08, .7), c: BLACK, m: mx(0, .9, -.45) }, { g: bx3(.64, .05, .05), c: BLACK, m: mx(0, 1.1, .42) }, { g: cyl(.04, .04, .85), c: CHROME, m: mx(.12, .68, .6, -.35) }, { g: cyl(.04, .04, .85), c: CHROME, m: mx(-.12, .68, .6, -.35) }, { g: cyl(.06, .07, .9), c: CHROME, m: mx(.17, .42, -.5, Math.PI / 2) }, { g: bx3(.16, .1, .05), c: CREAM, m: mx(0, .9, .79) }, { g: bx3(.14, .07, .05), c: RED, m: mx(0, .86, -.92) }, { g: bx3(.08, .08, .75), c: DARK, m: mx(.14, .36, -.42) }]), lamp: [[0, .9, .8]], tail: [[0, .86, -.92]] };
  }
  const L = s.L / 2, w = s.w, ax = s.wb / 2, ar = wr + .07, b0 = .28, sh = new THREE.Shape();
  sh.moveTo(-L + .06, b0 + .08); sh.lineTo(-ax - ar, b0); sh.absarc(-ax, wr, ar, Math.PI, 0, true); sh.lineTo(ax - ar, b0); sh.absarc(ax, wr, ar, Math.PI, 0, true); sh.lineTo(L - .08, b0 + .08); sh.lineTo(L, .52); sh.lineTo(L - .08, s.hood - .1); sh.quadraticCurveTo(L - .15, s.hood - .02, L - .4, s.hood - .01);
  sh.lineTo(s.zf, s.hood + .05); if (s.bed) { sh.lineTo(s.zr, s.trunk); sh.lineTo(s.zr - .02, .68); sh.lineTo(-L + .12, .68); sh.lineTo(-L + .12, s.trunk); sh.lineTo(-L, s.trunk); } else { sh.lineTo(s.zr, s.trunk + .02); sh.lineTo(-L + .12, s.trunk - .03); sh.lineTo(-L, s.trunk - .12); } sh.closePath();
  const bh = s.hood + .02, tp = .17, tx = y => clamp((y - bh) / (s.roof - bh), 0, 1) * tp, cw = w - .06; // завал стёкол
  const cab = new THREE.Shape(); cab.moveTo(s.zf, bh - .05); cab.lineTo(s.rf, s.roof); cab.quadraticCurveTo((s.rf + s.rr) / 2, s.roof + .05, s.rr, s.roof); cab.lineTo(s.zr, s.trunk - .05); cab.closePath();
  const cg = extr(cab, cw, .035), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) cp.setX(i, cp.getX(i) * (1 - tx(cp.getY(i)) / cw)); cg.computeVertexNormals();
  const paint = [{ g: extr(sh, w, .07), c: WHITE }, { g: cg, c: WHITE }], det = [], e = .02;
  const X = y => cw - tx(y) + e, yb = bh + .02, yt = s.roof - .06, at = (y, z0, z1, y0) => lerp(z0, z1, clamp((y - y0) / (s.roof - y0), 0, 1)), zF = y => at(y, s.zf, s.rf, bh - .05), zR = y => at(y, s.zr, s.rr, s.trunk - .05);
  const nF = V3(0, s.zf - s.rf, s.roof - bh).normalize().multiplyScalar(.055), nR = V3(0, s.rr - s.zr, -(s.roof - s.trunk)).normalize().multiplyScalar(.055);
  const G = (a, b, c, d, i, cc = GLASS) => det.push({ g: quadGeo(a, b, c, d, i), c: cc });
  { const f = (sx, y) => [sx * (X(y) - e), y + nF.y, zF(y) + nF.z], r = (sx, y) => [sx * (X(y) - e), y + nR.y, zR(y) + nR.z]; G(f(-1, yb), f(1, yb), f(1, yt), f(-1, yt), .08); const y0 = s.trunk + .03; G(r(1, y0), r(-1, y0), r(-1, yt), r(1, yt), .1); }
  const mid = s.bed ? null : (s.rf + s.rr) / 2 - .05;
  for (const sx of [-1, 1]) { const p = (y, z) => [sx * (X(y) + .02), y, z], z0 = y => zF(y) - .16, z1 = y => zR(y) + .16; if (type === 'van') G(p(yb + .15, z0(yb + .15)), p(yb + .15, .45), p(yt - .1, .45), p(yt - .1, z0(yt - .1)), .02); else if (mid === null) G(p(yb, z0(yb)), p(yb, z1(yb)), p(yt, z1(yt)), p(yt, z0(yt)), .03); else { G(p(yb, z0(yb)), p(yb, mid + .05), p(yt, mid + .05), p(yt, z0(yt)), .02); G(p(yb, mid - .05), p(yb, z1(yb)), p(yt, z1(yt)), p(yt, mid - .05), .02); }
    const D = (z, y0, y1) => det.push({ g: bx3(.012, y1 - y0, .02), c: BLACK, m: mx(sx * (w + .003), (y0 + y1) / 2, z) }); D(s.zf - .12, .42, s.hood - .04); D(mid === null ? s.zr + .08 : mid, .36, s.hood - .04); if (mid !== null && type !== 'sport') D(Math.max(s.zr + .25, -ax + ar + .02), .5, s.hood - .04);
    det.push({ g: bx3(.03, .035, .16), c: CHROME, m: mx(sx * (w + .01), s.hood - .16, (mid === null ? s.zr : mid) + .16) }, { g: bx3(.2, .13, .1), c: BLACK, m: mx(sx * (w + .08), bh + .1, s.zf - .22) }, { g: bx3(.03, .09, s.wb - 2 * ar), c: DARK, m: mx(sx * (w - .005), b0 + .06, 0) });
    det.push({ g: bx3(.36, .15, .06), c: CREAM, m: mx(sx * (w - .27), s.hood - .21, L - .03) }, { g: bx3(.34, .15, .06), c: RED, m: mx(sx * (w - .25), s.trunk - .22, -L - .01) }, { g: bx3(.1, .1, .05), c: col('#f08a1c'), m: mx(sx * (w - .05), s.hood - .21, L - .06) });
    if (s.stripe) det.push({ g: bx3(.012, .07, s.L * .86), c: col('#f2d28a'), m: mx(sx * (w + .004), s.hood - .17, 0) }); if (s.police) det.push({ g: bx3(.014, .44, 1.75), c: col('#f4f4f0'), m: mx(sx * (w + .003), .62, -.15) }); if (s.taxi) for (let q = -7; q < 7; q++) det.push({ g: bx3(.012, .07, .13), c: q % 2 ? BLACK : WHITE, m: mx(sx * (w + .004), .72 + (q % 2 ? .035 : -.035), q * .13) });
  }
  const bc = s.stripe || type === 'sedan' ? CHROME : DARK; det.push({ g: bx3(w * 2 - .04, .14, .14), c: bc, m: mx(0, .44, L) }, { g: bx3(w * 2 - .04, .14, .14), c: bc, m: mx(0, .46, -L) }, { g: bx3(w * 1.05, .15, .05), c: BLACK, m: mx(0, s.hood - .22, L - .02) }, { g: bx3(.46, .12, .03), c: WHITE, m: mx(0, .6, -L - .03) }, { g: bx3(w * 2 - .3, .1, s.L - .8), c: BLACK, m: mx(0, .27, 0) });
  if (s.wing) { paint.push({ g: bx3(1.7, .05, .32), c: WHITE, m: mx(0, 1.12, -L + .22) }); for (const q of [-.6, .6]) det.push({ g: bx3(.05, .26, .2), c: BLACK, m: mx(q, .98, -L + .24) }); det.push({ g: bx3(.7, .03, .5), c: BLACK, m: mx(0, s.hood + .02, 1.25) }); }
  if (s.taxi) det.push({ g: bx3(.62, .17, .24), c: col('#ffe07a'), m: mx(0, s.roof + .12, -.35) }); if (s.police) det.push({ g: bx3(1.15, .06, .3), c: DARK, m: mx(0, s.roof + .06, -.35) }, { g: bx3(.5, .13, .24), c: RED, m: mx(-.3, s.roof + .14, -.35) }, { g: bx3(.5, .13, .24), c: col('#1c4fd0'), m: mx(.3, s.roof + .14, -.35) }, { g: bx3(1.1, .3, .08), c: DARK, m: mx(0, .6, L + .1) });
  const lz = L + .05, ly = s.hood - .2; return _geo[type] = { wheel, wr, paint: mergeGeo(paint), det: mergeGeo(det), lamp: [[-w + .27, ly, lz], [w - .27, ly, lz]], tail: [[-w + .25, s.trunk - .22, -L - .06], [w - .25, s.trunk - .22, -L - .06]] };
}
const LM = {}; // общие материалы огней
function lightMats() {
  const t = glowTex(), o = c => ({ color: col(c), fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, map: t }); LM.head = new THREE.SpriteMaterial(o(0xfff0c8)); LM.tail = new THREE.SpriteMaterial(o(0xff2418)); LM.red = new THREE.SpriteMaterial(o(0xff2020)); LM.blue = new THREE.SpriteMaterial(o(0x3060ff));
  const beam = canvasTex(128, 256, g => { const im = g.createImageData(128, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const v = y / 255, w = .16 + v * .8, q = Math.abs(x / 64 - 1) / w, a = Math.max(0, 1 - q * q) * (1 - v) ** 1.4 * smooth(0, .08, v); const k = (y * 128 + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = a * 255; } g.putImageData(im, 0, 0); }, false);
  LM.beam = new THREE.MeshBasicMaterial({ map: beam, color: col('#d8c08c'), fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); LM.bg = new THREE.PlaneGeometry(7, 18).rotateX(-Math.PI / 2).rotateY(Math.PI); LM.bg.translate(0, 0, 9);
  const sh = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }, false); LM.shadow = new THREE.MeshBasicMaterial({ map: sh, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); LM.sg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
}
function carMesh(type, color) {
  if (VT[type].heli) return chopperMesh(color); if (VT[type].boat) return boatMesh(type, color);
  const g = carGeo(type), s = VT[type], root = new THREE.Group(), body = new THREE.Group(); root.add(body); const p = new THREE.Mesh(g.paint, paintMat(color)), d = new THREE.Mesh(g.det, MCAR); p.castShadow = d.castShadow = true; body.add(p, d);
  const wheels = [], X = s.bike ? 0 : s.w - .13; for (const [sx, sz] of s.bike ? [[0, 1], [0, -1]] : [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const w = new THREE.Mesh(g.wheel, MCAR); w.position.set(sx * X, g.wr, sz * s.wb / 2); w.rotation.order = 'YXZ'; w.castShadow = !s.bike; (s.bike ? body : root).add(w); wheels.push(w); w.userData.f = sz > 0; }
  const lights = new THREE.Group(), mk = (m, a, q) => a.forEach(v => { const x = new THREE.Sprite(m); x.position.set(...v); x.scale.setScalar(q); lights.add(x); }); mk(LM.head, g.lamp, .95); mk(LM.tail, g.tail, .6); const bm = new THREE.Mesh(LM.bg, LM.beam); bm.position.set(0, .22, s.L / 2); lights.add(bm); body.add(lights);
  const sd = new THREE.Mesh(LM.sg, LM.shadow); sd.scale.set(s.bike ? 1 : s.w * 2.9, 1, s.L * 1.25); sd.position.y = .06; root.add(sd);
  let bar = null; if (s.police) { bar = new THREE.Group(); const a = new THREE.Sprite(LM.red), b = new THREE.Sprite(LM.blue); a.position.set(-.3, s.roof + .2, -.35); b.position.set(.3, s.roof + .2, -.35); a.scale.setScalar(2.4); b.scale.setScalar(2.4); bar.add(a, b); bar.visible = false; body.add(bar); }
  return { root, body, paint: p, det: d, wheels, lights, bar, shd: sd };
}

/* ---------- люди: одна SkinnedMesh на человека ---------- */
const BONES = [['root', -1, 0, .96, 0], ['torso', 0, 0, .06, 0], ['head', 1, 0, .5, 0], ['aL', 1, .215, .41, 0], ['fL', 3, .02, -.29, 0], ['aR', 1, -.215, .41, 0], ['fR', 5, -.02, -.29, 0], ['lL', 0, .1, -.03, 0], ['sL', 7, 0, -.44, 0], ['lR', 0, -.1, -.03, 0], ['sR', 9, 0, -.44, 0]];
const BP = []; BONES.forEach(b => BP.push(b[1] < 0 ? [b[2], b[3], b[4]] : [BP[b[1]][0] + b[2], BP[b[1]][1] + b[3], BP[b[1]][2] + b[4]]));
const MPED = new THREE.MeshLambertMaterial({ vertexColors: true, skinning: true });
const _ped = {};
function pedGeo(o) {
  const key = JSON.stringify(o); if (_ped[key]) return _ped[key]; const P_ = [], N_ = [], C_ = [], I_ = [], B_ = [];
  const add = (bone, g, c, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const b = BP[bone]; g.applyMatrix4(mx(b[0] + x, b[1] + y, b[2] + z, rx, ry, rz, sx, sy, sz)); const s = P_.length / 3, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P_.push(p.getX(i), p.getY(i), p.getZ(i)); N_.push(n.getX(i), n.getY(i), n.getZ(i)); C_.push(c.r, c.g, c.b); B_.push(bone); } if (g.index) for (let i = 0; i < g.index.count; i++) I_.push(s + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I_.push(s + i); };
  const sk = col(o.skin), sh = col(o.shirt), pa = col(o.pants), ho = col(o.shoe || '#2b2622'), ha = col(o.hair || '#2a1d14'), sp = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b), F = o.fem, sl = o.sleeve ? sh : sk, bigg = o.big ? 1.18 : 1, bl = col('#1c1917');
  // торс
  add(1, cyl(F ? .19 : .235 * bigg, F ? .15 : .185 * bigg, .46, 10), sh, 0, .24, 0, 0, 0, 0, 1, 1, .62); add(1, sp(F ? .19 : .235 * bigg), sh, 0, .45, 0, 0, 0, 0, 1, .32, .6); add(0, cyl(F ? .17 : .185 * bigg, F ? .2 : .19 * bigg, .2, 10), o.skirt ? sh : pa, 0, 0, 0, 0, 0, 0, 1, 1, .68); if (F) add(1, sp(.15, 8, 6), sh, 0, .36, .06, 0, 0, 0, 1.05, .6, .62); add(0, cyl(.188 * bigg, .188 * bigg, .045, 10), bl, 0, .09, 0, 0, 0, 0, 1, 1, .69);
  if (o.hood) { add(1, sp(.15, 9, 6), sh, 0, .5, -.09, 0, 0, 0, 1.05, .6, .7); add(1, bx3(.26, .13, .04), col(o.hood), 0, .1, .125); for (const s of [-1, 1]) add(1, bx3(.014, .16, .014), WHITE, s * .05, .38, .145); }
  if (o.vest) { add(1, cyl(.25 * bigg, .22 * bigg, .4, 10), col(o.vest), 0, .26, 0, 0, 0, 0, 1, 1, .7); if (o.text) add(1, bx3(.2, .07, .02), WHITE, 0, .36, -.17); } if (o.badge) { add(1, bx3(.05, .06, .02), col('#e8c14a'), .1, .36, .145); add(1, bx3(.03, .3, .02), bl, 0, .28, .143); } if (o.chain) add(1, new THREE.TorusGeometry(.1, .013, 5, 14), col('#f0c040'), 0, .41, .1, -.5); if (o.tie) { add(1, bx3(.05, .3, .02), col(o.tie), 0, .28, .146); add(1, bx3(.15, .12, .02), WHITE, 0, .42, .125, -.25); }
  // шея и голова
  add(2, cyl(.06, .068, .12, 8), sk, 0, -.01, 0); add(2, sp(.128, 12, 9), sk, 0, .15, .005, 0, 0, 0, .88, 1.12, .98); add(2, bx3(.035, .05, .04), sk, 0, .14, .128); for (const s of [-1, 1]) { add(2, bx3(.036, .017, .012), WHITE, s * .045, .168, .117); add(2, bx3(.017, .019, .013), col(o.eye || '#3a2a1c'), s * .045, .168, .12); add(2, bx3(.05, .012, .015), ha, s * .045, .196, .117); add(2, sp(.026, 6, 5), sk, s * .113, .15, 0); } add(2, bx3(.055, .011, .012), col(F ? '#b03a48' : '#8a5a4c'), 0, .088, .115);
  const cap = (c, br) => { add(2, new THREE.SphereGeometry(.14, 11, 6, 0, TAU, 0, Math.PI * .5), c, 0, .19, 0, 0, 0, 0, .95, .85, 1.02); if (br) add(2, bx3(.19, .018, .14), c, 0, .2, .17, .12); };
  if (o.hat === 'cap') cap(col(o.hatc), true); else if (o.hat === 'cop') { cap(col('#1b2a4a'), true); add(2, cyl(.165, .14, .07, 10), col('#1b2a4a'), 0, .29, -.01, .12); add(2, bx3(.04, .04, .02), col('#e8c14a'), 0, .26, .145); } else if (o.hat === 'bandana') { cap(col(o.hatc), false); add(2, bx3(.05, .1, .03), col(o.hatc), .05, .13, -.14, .3); } else if (o.hat === 'straw') { add(2, cyl(.24, .26, .02, 14), col('#e0c078'), 0, .22, 0); add(2, cyl(.11, .135, .12, 12), col('#e0c078'), 0, .28, 0); }
  if (o.hat !== 'cop' && o.hat !== 'cap' && o.hat !== 'bandana' && !o.bald) { add(2, new THREE.SphereGeometry(.142, 11, 7, 0, TAU, 0, Math.PI * .52), ha, 0, .172, -.016, -.18, 0, 0, .95, 1, 1); if (o.wavy) for (const [x, y, z, r] of [[0, .3, .06, .06], [.07, .29, .05, .055], [-.07, .29, .05, .055], [.1, .22, -.04, .05], [-.1, .22, -.04, .05], [0, .3, -.05, .07], [.045, .19, -.095, .062], [-.045, .19, -.095, .062]]) add(2, sp(r, 7, 5), ha, x, y, z); if (o.afro) add(2, ico(.2, 1), ha, 0, .24, -.03); }
  if (F) { add(2, sp(.1, 8, 6), ha, 0, .06, -.075, 0, 0, 0, 1.05, 1.5, .6); if (o.long) add(2, cyl(.09, .05, .26, 7), ha, 0, -.08, -.1, .15); } if (o.beard) { add(2, sp(.1, 9, 6), ha, 0, .075, .035, 0, 0, 0, .92, .62, .92); } if (o.stubble) { const t = col(o.skin).lerp(ha, .4); add(2, sp(.107, 10, 6), t, 0, .082, .026, 0, 0, 0, .9, .62, .97); add(2, bx3(.055, .011, .012), col('#8a5a4c'), 0, .092, .128); } if (o.glasses) { add(2, bx3(.2, .045, .02), bl, 0, .17, .127); } if (o.cigar) add(2, cyl(.01, .01, .09, 5), col('#5b3820'), .04, .09, .16, Math.PI / 2);
  // руки и ноги
  for (const [a, f, s] of [[3, 4, 1], [5, 6, -1]]) { add(a, sp(.072 * bigg, 8, 6), sh, 0, 0, 0); add(a, cyl(.066 * bigg, .055 * bigg, .29, 8), sh, s * .008, o.tank ? 0 : -.145, 0, 0, 0, 0, 1, o.tank ? .1 : 1, 1); if (o.tank) add(a, cyl(.056 * bigg, .048, .29, 8), sk, s * .008, -.145, 0); add(f, sp(.05, 7, 5), sl, 0, 0, 0); add(f, cyl(.05, .038, .25, 8), sl, 0, -.13, 0); add(f, sp(.045, 7, 5), o.glove ? bl : sk, 0, -.285, .008, 0, 0, 0, .8, 1.25, 1); }
  for (const [a, f, s] of [[7, 8, 1], [9, 10, -1]]) { add(a, cyl(.1 * bigg, .076, .45, 9), pa, 0, -.22, 0); add(f, sp(.073, 8, 5), o.shorts ? sk : pa, 0, 0, 0); add(f, cyl(.072, o.wide ? .078 : .056, .4, 8), o.shorts ? sk : pa, 0, -.2, 0); add(f, bx3(.1, .085, .26), ho, 0, -.445, .045); add(f, bx3(.105, .03, .27), o.sole ? WHITE : bl, 0, -.475, .045); } if (o.skirt) add(0, cyl(.19, .3, .5, 12), sh, 0, -.24, 0, 0, 0, 0, 1, 1, .8);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P_, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N_, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C_, 3)); const si = new Uint16Array(B_.length * 4), sw = new Float32Array(B_.length * 4); B_.forEach((b, i) => { si[i * 4] = b; sw[i * 4] = 1; }); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(I_); g.boundingSphere = new THREE.Sphere(V3(0, .9, 0), 2); return _ped[key] = g;
}
function pedMesh(o) {
  const m = new THREE.SkinnedMesh(pedGeo(o), MPED), B = BONES.map(b => { const q = new THREE.Bone(); q.position.set(b[2], b[3], b[4]); return q; }); BONES.forEach((b, i) => { if (b[1] >= 0) B[b[1]].add(B[i]); }); m.add(B[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B)); m.castShadow = true;
  const b = {}; BONES.forEach((q, i) => b[q[0]] = B[i]); const sd = new THREE.Mesh(LM.sg, LM.shadow); sd.scale.set(1.1, 1, 1.1); sd.position.y = .04; m.add(sd); const hand = new THREE.Group(); hand.position.set(0, -.29, .02); b.fR.add(hand); return { root: m, b, hand, sd };
}
const SKINS = ['#e8b48c', '#d99c72', '#c08256', '#9a6240', '#6f452c', '#f0c4a0'];
const LOOKS = {
  hero: { skin: '#e9b793', shirt: '#33513f', pants: '#39465c', shoe: '#e9e4d8', sole: 1, sleeve: 1, hood: '#2a4435', hair: '#4b3423', eye: '#3f7fb8', wavy: 1, stubble: 1, wide: 1 },
  tank: { skin: '#e9b793', shirt: '#f2efe8', pants: '#4a5f82', shoe: '#e9e4d8', tank: 1, hair: '#4b3423', eye: '#3f7fb8', wavy: 1, stubble: 1, wide: 1, chain: 1 },
  hawaii: { skin: '#e9b793', shirt: '#e2603a', pants: '#d8c39a', shoe: '#7a4a2c', shorts: 1, hair: '#4b3423', eye: '#3f7fb8', wavy: 1, stubble: 1, glasses: 1, chain: 1 },
  suit: { skin: '#e9b793', shirt: '#26262c', pants: '#26262c', shoe: '#121212', sleeve: 1, tie: '#a3231f', hair: '#4b3423', eye: '#3f7fb8', wavy: 1, stubble: 1 },
  track: { skin: '#e9b793', shirt: '#7a1f2c', pants: '#7a1f2c', shoe: '#f2f2ee', sole: 1, sleeve: 1, hood: '#f2f2ee', hair: '#4b3423', eye: '#3f7fb8', stubble: 1, hat: 'cap', hatc: '#f2f2ee' },
  marko: { skin: '#dca57c', shirt: '#4a6f8c', pants: '#4a6f8c', sleeve: 1, hair: '#3a2718', beard: 1, big: 1, hat: 'cap', hatc: '#c9402e' },
  lola: { skin: '#c98d62', shirt: '#d8304a', pants: '#23232a', shoe: '#23232a', fem: 1, long: 1, hair: '#1c1412', sleeve: 1, glove: 1 },
  bruno: { skin: '#e2ac88', shirt: '#6d6a4a', pants: '#4b4634', hair: '#b8b2a6', beard: 1, big: 1, vest: '#3f3c2c', cigar: 1 },
  roza: { skin: '#a86f48', shirt: '#e8b730', pants: '#3a3f56', fem: 1, hair: '#4a1f1a', afro: 1, sleeve: 1 },
  baron: { skin: '#e6b594', shirt: '#f4f0e6', pants: '#f4f0e6', shoe: '#6e4526', sleeve: 1, hair: '#111', tie: '#d98a1f', big: 1, glasses: 1, cigar: 1 },
  kross: { skin: '#d8a27e', shirt: '#8a7a5e', pants: '#4a4438', sleeve: 1, hair: '#54473a', tie: '#43331f', badge: 1, glasses: 1 },
  cop: { skin: '#d99c72', shirt: '#2c4270', pants: '#1e2c4a', hat: 'cop', sleeve: 1, badge: 1, shoe: '#111' },
  swat: { skin: '#c08256', shirt: '#22262b', pants: '#22262b', hat: 'bandana', hatc: '#22262b', sleeve: 1, glove: 1, vest: '#33383e', text: 1, shoe: '#111', big: 1 },
  jack0: { skin: '#c08256', shirt: '#f0ece2', pants: '#4a3b2a', tank: 1, hat: 'bandana', hatc: '#e07a1a', chain: 1, wide: 1 },
  jack1: { skin: '#d99c72', shirt: '#e07a1a', pants: '#2a2a2e', hat: 'cap', hatc: '#2a2a2e', wide: 1, glasses: 1 },
  jack2: { skin: '#9a6240', shirt: '#3a3530', pants: '#5a5348', bald: 1, beard: 1, vest: '#e07a1a', big: 1 }
};
const RPED = seeded(5), rpk = a => a[Math.floor(RPED() * a.length)], CIV = []; // 18 прохожих
for (let k = 0; k < 18; k++) { const f = k % 2; CIV.push({ skin: rpk(SKINS), shirt: rpk(['#d95f43', '#3f7fa8', '#f2e8d0', '#6fa35c', '#e8b83c', '#8a5aa0', '#f4f4f0', '#c23b62', '#3a4a5c', '#e89aa8']), pants: rpk(['#3a4a66', '#2b2b30', '#b09a72', '#6d5a48', '#7d8a94']), hair: rpk(['#1c1412', '#4a2e1c', '#8a6236', '#d0a860', '#6a6a6a']), fem: f, long: f && RPED() < .6 ? 1 : 0, skirt: f && RPED() < .35 ? 1 : 0, shorts: RPED() < .35 ? 1 : 0, sleeve: RPED() < .35 ? 1 : 0, glasses: RPED() < .25 ? 1 : 0, hat: !f && RPED() < .35 ? rpk(['cap', 'straw']) : undefined, hatc: rpk(['#c9402e', '#2f5f9a', '#f0ece2']), afro: RPED() < .12 ? 1 : 0, beard: !f && RPED() < .2 ? 1 : 0, big: !f && RPED() < .2 ? 1 : 0 }); }

/* ---------- оружие в руке ---------- */
const WG = {}; function weaponMesh(w) {
  if (w === 'fist') return null; if (!WG[w]) { const k = col('#26272b'), s = col('#6b6e75'), wd = col('#8a5a30'), B = (a, b, c, cc, x, y, z, r = 0) => ({ g: bx3(a, b, c), c: cc, m: mx(x, y, z, r) }); WG[w] = mergeGeo(weaponGeo(w, B, k, s, wd) || { bat: [{ g: cyl(.022, .04, .75, 8), c: wd, m: mx(0, -.1, .3, 1.9) }], pistol: [B(.035, .2, .05, k, 0, -.09, .07), B(.032, .06, .12, k, 0, 0, .02)], smg: [B(.05, .34, .08, k, 0, -.12, .07), B(.03, .05, .2, s, 0, -.14, -.04), B(.035, .06, .12, k, 0, 0, .02), B(.02, .1, .02, s, 0, -.33, .07)], shotgun: [B(.045, .62, .05, s, 0, -.26, .08), B(.05, .2, .06, wd, 0, -.28, .045), B(.05, .3, .09, wd, 0, .12, .04)] }[w]); }
  const m = new THREE.Mesh(WG[w], MATS.plain); m.castShadow = true; return m;
}

/* ---------- анимация ---------- */
function pose(p, dt) { // p: {b, ph, sp, mode, aim, punch, t}
  const b = p.b, s = p.sp || 0; p.t = (p.t || 0) + dt; let A = 0, K = 0, arm = .5, lean = 0, bob = 0;
  if (s > .15) { p.ph = (p.ph || 0) + dt * (s < 3 ? 3.2 + s * 1.9 : 6.2 + s * .75); A = s < 3 ? .5 : .95; K = s < 3 ? .75 : 1.5; arm = s < 3 ? .4 : .95; lean = s < 3 ? .04 : .2; bob = s < 3 ? .025 : .06; }
  const S = Math.sin(p.ph || 0), C = Math.cos(p.ph || 0), T = { root: [0, 0, 0], torso: [lean, S * .1 * (A > 0), 0], head: [-lean * .7, 0, 0], aL: [S * arm, 0, .1], fL: [-.25 - (A > .6 ? 1.1 : 0), 0, 0], aR: [-S * arm, 0, -.1], fR: [-.25 - (A > .6 ? 1.1 : 0), 0, 0], lL: [-S * A - (A > .6 ? .15 : 0), 0, .02], sL: [Math.max(0, C) * K + .05, 0, 0], lR: [S * A - (A > .6 ? .15 : 0), 0, -.02], sR: [Math.max(0, -C) * K + .05, 0, 0] }; let y = .96 + Math.abs(C) * bob - (A > .6 ? .05 : 0), k = 16;
  if (s <= .15) { const i = Math.sin(p.t * 1.7); T.torso[0] = .02 + i * .015; T.aL[0] = i * .03; T.aR[0] = -i * .03; T.head[1] = Math.sin(p.t * .45) * .3; }
  switch (p.mode) {
    case 'talk': T.aR = [-.7 + Math.sin(p.t * 5) * .3, 0, -.15]; T.fR = [-1 + Math.sin(p.t * 6.2) * .35, 0, 0]; T.head[1] = Math.sin(p.t * 2) * .12; break;
    case 'air': T.lL = [-.75, 0, .05]; T.sL = [1.1, 0, 0]; T.lR = [.25, 0, -.05]; T.sR = [.7, 0, 0]; T.aL = [-.5, 0, .9]; T.aR = [-.5, 0, -.9]; break;
    case 'sit': y = .56; T.lL = [-1.5, 0, .08]; T.lR = [-1.5, 0, -.08]; T.sL = T.sR = [1.45, 0, 0]; T.aL = [-.5, 0, .1]; T.aR = [-.5, 0, -.1]; T.fL = T.fR = [-.7, 0, 0]; break;
    case 'dance': { const q = p.t * 5.86, a = Math.sin(q), h = Math.sin(q * .5), v = Math.floor(p.t / 4.3 + (p.seed || 0) * 7) % 3; y = .93 + Math.abs(a) * .05; T.root = [0, h * .35, a * .06]; T.torso = [.05, -h * .4, a * .12]; T.head = [Math.abs(a) * .15, 0, -a * .1]; T.lL = [-.25 - Math.max(0, a) * .5, 0, .12]; T.sL = [.45 + Math.max(0, a) * .6, 0, 0]; T.lR = [-.25 - Math.max(0, -a) * .5, 0, -.12]; T.sR = [.45 + Math.max(0, -a) * .6, 0, 0]; if (v === 0) { T.aL = [-2.6 + a * .35, 0, .35]; T.aR = [-2.6 - a * .35, 0, -.35]; T.fL = T.fR = [-.5, 0, 0]; } else if (v === 1) { T.aL = [-.9 + a * .7, 0, .3]; T.aR = [-.9 - a * .7, 0, -.3]; T.fL = T.fR = [-1.5, 0, 0]; } else { T.aL = [-.2, 0, 1.3 + a * .3]; T.aR = [-.2, 0, -1.3 + a * .3]; T.fL = [-.7 - a * .5, 0, 0]; T.fR = [-.7 + a * .5, 0, 0]; } break; }
    case 'play': T.aL = [-.75, 0, .75]; T.fL = [-1.6, 0, 0]; T.aR = [-.45, 0, -.15]; T.fR = [-1.35 + Math.sin(p.t * 13) * .16, .5, 0]; T.head = [.15 + Math.sin(p.t * 6.5) * .08, .2, 0]; T.torso[2] = Math.sin(p.t * 3.2) * .05; break;
    case 'clap': { const q = Math.abs(Math.sin(p.t * 6.5)) * .22; T.aL = [-.95, 0, -.05 + q]; T.aR = [-.95, 0, .05 - q]; T.fL = [-.75, 0, 0]; T.fR = [-.75, 0, 0]; break; }
    case 'phone': T.aR = [-1.15, 0, -.25]; T.fR = [-2.1, 0, 0]; T.head = [.12, Math.sin(p.t * .7) * .3, -.1]; break;
    case 'chat': T.torso[1] = Math.sin(p.t * .9) * .1; T.head = [Math.sin(p.t * 2.3) * .1, 0, 0]; T.aL = [-.35, 0, .1]; T.fL = [-1.7, 0, 0]; T.aR = [-.35, 0, -.1]; T.fR = [-1.7, 0, 0]; break;
    case 'push': { const q = Math.sin(p.t * 3.4) * .5 + .5; y = .3 + q * .2; T.root = [1.42 - q * .08, 0, 0]; T.head = [-.5, 0, 0]; T.aL = [-1.5 + (1 - q) * .8, 0, .25]; T.aR = [-1.5 + (1 - q) * .8, 0, -.25]; T.fL = T.fR = [-(1 - q) * 1.5, 0, 0]; T.lL = T.lR = [.05, 0, 0]; T.sL = T.sR = [.05, 0, 0]; break; }
    case 'ready': T.torso[0] = .25; T.aL = [-1.1, 0, .2]; T.aR = [-1.1, 0, -.2]; T.fL = T.fR = [-.6, 0, 0]; T.lL = [-.45, 0, .12]; T.lR = [-.45, 0, -.12]; T.sL = T.sR = [.7, 0, 0]; y = .9; break;
    case 'hail': T.aR = [-2.7 + Math.sin(p.t * 6) * .25, 0, -.35]; T.fR = [-.3, 0, 0]; break;
    case 'umb': T.aR = [-.7, 0, -.1]; T.fR = [-1.5, 0, 0]; break;
    case 'climb': { const q = p.clm || 0; T.aL = q < .55 ? [-2.9 + q, 0, .15] : [-.5, 0, .3]; T.aR = q < .55 ? [-2.7 + q, 0, -.15] : [-.6, 0, -.3]; T.fL = T.fR = [q < .55 ? -.5 : -.9, 0, 0]; T.lL = [q < .4 ? -.3 : -1.7, 0, .1]; T.sL = [q < .4 ? .5 : 1.8, 0, 0]; T.lR = [q < .7 ? .15 : -.7, 0, -.1]; T.sR = [.7, 0, 0]; T.torso[0] = q > .5 ? .5 : 0; k = 20; break; }
    case 'wall': T.root = [-.35, 0, 0]; T.lL = [-1.3, 0, 0]; T.sL = [1.2, 0, 0]; T.lR = [-.3, 0, 0]; T.sR = [.4, 0, 0]; T.aL = [-1.8, 0, .1]; T.aR = [-2.4, 0, -.1]; k = 22; break;
    case 'vault': T.root = [.35, 0, .5]; T.aL = [-.2, 0, .5]; T.fL = [0, 0, 0]; T.aR = [-.9, 0, -.9]; T.lL = [-1.6, 0, -.3]; T.sL = [.9, 0, 0]; T.lR = [-1.5, 0, -.5]; T.sR = [.7, 0, 0]; k = 22; break;
    case 'ladder': { const q = Math.sin(p.lp || 0); T.aL = [-2.3 - q * .5, 0, .05]; T.aR = [-2.3 + q * .5, 0, -.05]; T.fL = [-.5 + q * .3, 0, 0]; T.fR = [-.5 - q * .3, 0, 0]; T.lL = [-.8 + q * .5, 0, .05]; T.sL = [1.1 - q * .5, 0, 0]; T.lR = [-.8 - q * .5, 0, -.05]; T.sR = [1.1 + q * .5, 0, 0]; break; }
    case 'roll': T.torso = [.9, 0, 0]; T.head = [.6, 0, 0]; T.aL = T.aR = [-1.2, 0, 0]; T.fL = T.fR = [-1.5, 0, 0]; T.lL = T.lR = [-1.9, 0, 0]; T.sL = T.sR = [2, 0, 0]; y = .5; k = 26; break;
    case 'para': T.aL = [-2.7, 0, .3]; T.aR = [-2.7, 0, -.3]; T.fL = T.fR = [-.3, 0, 0]; T.lL = [-.35, 0, .06]; T.lR = [-.1, 0, -.06]; T.sL = [.5, 0, 0]; T.sR = [.3, 0, 0]; break;
    case 'swim': T.root = [1.25, 0, 0]; T.head = [-.9, 0, 0]; T.aL = [Math.sin(p.t * 5) * 1.6 - 1.4, 0, .3]; T.aR = [-Math.sin(p.t * 5) * 1.6 - 1.4, 0, -.3]; T.fL = T.fR = [-.2, 0, 0]; T.lL = [Math.sin(p.t * 9) * .35, 0, 0]; T.lR = [-Math.sin(p.t * 9) * .35, 0, 0]; T.sL = T.sR = [.2, 0, 0]; y = .9; break;
    case 'dead': k = 9; T.root = [p.face ? 1.52 : -1.5, .3, 0]; T.torso = [.1, .2, 0]; T.head = [0, .6, 0]; T.aL = [-.4, 0, 1.2]; T.aR = [.5, 0, -.9]; T.lL = [-.25, 0, .2]; T.sL = [.7, 0, 0]; T.lR = [.1, 0, -.2]; T.sR = [.15, 0, 0]; y = .16; break;
    case 'down': k = 10; T.root = [-1.2, 0, 0]; T.aL = [.6, 0, .8]; T.aR = [.6, 0, -.8]; T.lL = [-.9, 0, .1]; T.sL = [1, 0, 0]; T.lR = [-.6, 0, -.1]; T.sR = [.9, 0, 0]; y = .3; break;
    case 'hands': T.aL = [-2.7, 0, .35]; T.aR = [-2.7, 0, -.35]; T.fL = T.fR = [-.4, 0, 0]; break;
    case 'bike': T.root = [.35, 0, 0]; T.torso = [.35, 0, 0]; T.head = [-.55, 0, 0]; T.aL = [-1.35, 0, .12]; T.aR = [-1.35, 0, -.12]; T.fL = T.fR = [-.25, 0, 0]; T.lL = [-1.75, 0, .28]; T.lR = [-1.75, 0, -.28]; T.sL = T.sR = [1.5, 0, 0]; y = .96; break;
  }
  if (p.aim > 0 && !['dead', 'down', 'swim', 'bike', 'climb', 'wall', 'vault', 'ladder', 'roll'].includes(p.mode)) { const pt = p.pitch || 0; T.torso[1] = p.long ? -.35 : -.15; T.aR = [-1.53 - pt, p.long ? .3 : .12, 0]; T.fR = [0, 0, 0]; T.head[1] = .1; if (p.long) { T.aL = [-1.4 - pt, -.5, 0]; T.fL = [-.35, 0, 0]; } else { T.aL = [-1.42 - pt, -.42, 0]; T.fL = [-.12, 0, 0]; } k = 24; if (p.recoil > 0) { p.recoil -= dt * 6; T.aR[0] -= p.recoil * .25; } }
  if (p.fish) { const o = FISH.on, up = o && o.ph === 'reel' ? .35 + o.tn * .25 : o && o.ph === 'fly' && o.t < .25 ? 1 : 0; T.aR = [-.85 - up * .5, 0, -.05]; T.fR = [-1.15 - up * .4, 0, 0]; T.aL = [-.8 - up * .3, -.4, 0]; T.fL = [-1.1, 0, 0]; T.torso[0] = -up * .14; }
  if (p.punch > 0) { p.punch -= dt * 2.6; const q = Math.sin(clamp(1 - p.punch, 0, 1) * Math.PI); k = 30; if (p.bat) { T.aR = [-2.6 + q * 2, 0, -.2]; T.fR = [-.6 + q * .5, 0, 0]; T.torso[1] = .5 - q * 1.1; } else if (p.combo % 2) { T.aL = [-1.5 * q, 0, 0]; T.fL = [-1.5 + q * 1.5, 0, 0]; T.torso[1] = -q * .5; T.aR = [-.9, 0, -.1]; T.fR = [-1.7, 0, 0]; } else { T.aR = [-1.5 * q, 0, 0]; T.fR = [-1.5 + q * 1.5, 0, 0]; T.torso[1] = q * .5; T.aL = [-.9, 0, .1]; T.fL = [-1.7, 0, 0]; } }
  const f = 1 - Math.exp(-k * dt); for (const n in T) { const r = b[n].rotation; r.x += (T[n][0] - r.x) * f; r.y += (T[n][1] - r.y) * f; r.z += (T[n][2] - r.z) * f; } b.root.position.y += (y - b.root.position.y) * f; if (p.mode === 'roll') b.root.rotation.x = clamp(1 - PK_.roll, 0, 1) * TAU;
}
