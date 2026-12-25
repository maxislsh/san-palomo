'use strict';
/* Скорость: меньше обращений к видеокарте при той же картинке.
   Дальние машины рисуются цельной деталью, тени-пятна одним вызовом, а мелочь, которой вдали не разглядеть, пропускается.
   Видимостью (visible) здесь не управляем, она занята игрой: лишнее уходит на другой слой камеры */
const SWIFT = {
  g: {}, S: null, n: 0, B: null, cap: 180, ft: new Float32Array(240), fi: 0, calls: 0,
  /* ---------- машины ---------- */
  geo(det, wh, c) {
    const k = det.uuid + wh.uuid; if (this.g[k]) return this.g[k]; const L = [[det, null], ...c.wheels.map(w => [wh, new THREE.Matrix4().makeTranslation(w.position.x, w.position.y, w.position.z)])], N = {}, I = []; let o = 0;
    for (const [g, m] of L) {
      const q = g.clone(); if (m) q.applyMatrix4(m); const n = q.attributes.position.count; for (const a of ['position', 'normal', 'color']) { const s = q.attributes[a], d = N[a] = N[a] || []; for (let i = 0; i < n; i++) d.push(s.getX(i), s.getY(i), s.getZ(i)); }
      for (let i = 0, e = q.index ? q.index.count : n; i < e; i++) I.push(o + (q.index ? q.index.getX(i) : i)); o += n;
    }
    const r = new THREE.BufferGeometry(); for (const a in N) r.setAttribute(a, new THREE.Float32BufferAttribute(N[a], 3)); r.setIndex(I); r.computeBoundingSphere(); return this.g[k] = r;
  },
  // простая машина: целая, на четырёх колёсах, не под игроком
  ok(c) { return !c.dg && c !== player.car && c.wheels?.length === 4 && !c.s.bike && !c.s.boat && !c.s.heli && !c.s.plane && !c.flat && c.hp > 0 && c.det?.material === MCAR && c.wheels.every(w => w.geometry === c.wheels[0].geometry && !w.rotation.z && w.scale.x === 1); },
  full(c) { if (!c.lod) return; c.det.geometry = c.lod; c.lod = null; for (const w of c.wheels) w.layers.set(0); },
  car(c) {
    const d = Math.hypot(c.x - cam.position.x, c.z - cam.position.z), far = d > (OPT.hi ? 60 : 34) - (c.lod ? 4 : 0);
    if (far && this.ok(c)) { if (!c.lod) { c.lod = c.det.geometry; c.det.geometry = this.geo(c.lod, c.wheels[0].geometry, c); for (const w of c.wheels) w.layers.set(1); } } else this.full(c);
  },
  /* ---------- пятна теней ---------- */
  blobs() {
    if (!this.B) { const b = this.B = new THREE.InstancedMesh(LM.sg, LM.shadow, this.cap); b.frustumCulled = false; b.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(b); }
    let k = 0; const A = this.B.instanceMatrix.array, x = cam.position.x, z = cam.position.z, put = (s, root) => { if (!s || k >= this.cap) return; s.layers.set(1); if (!s.visible || !root.visible || !root.parent) return; s.updateWorldMatrix(true, false); const e = s.matrixWorld.elements; if ((e[12] - x) ** 2 + (e[14] - z) ** 2 > 8100) return; for (let j = 0; j < 16; j++) A[k * 16 + j] = e[j]; k++; };
    put(player.sd, player.root); for (const c of G.cars) put(c.shd, c.root); for (const p of G.peds) put(p.sd, p.root); this.B.count = k; this.B.visible = k > 0; this.B.instanceMatrix.needsUpdate = true;
  },
  /* ---------- мелочь вдали ---------- */
  collect() { this.S = []; for (const g of scene.children) if (g.type === 'Group' && g.children.length > 60 || g.isMesh) for (const m of g.isMesh ? [g] : g.children) { if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !m.frustumCulled || m === sky || m === sea) continue; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); this.S.push(m); } },
  small() {
    if (!this.S) this.collect(); const F = scene.fog.far, K = OPT.hi ? 130 : PERF.L > 2 ? 45 : 65, C = cam.position; for (const m of this.S) { const b = m.geometry.boundingSphere; if (!b) continue; const v = _v.copy(b.center).applyMatrix4(m.matrixWorld), d = v.distanceTo(C), e = m.matrixWorld.elements, r = b.radius * Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6])); m.layers.set(d - r > F || d > 40 && d > r * K ? 1 : 0); }
  },
  pre() { const cp = cam.position, jump = Math.abs(cp.x - this.px) + Math.abs(cp.z - this.pz) > 25; this.px = cp.x; this.pz = cp.z; if ((this.n++ % 10 === 0 || jump) && !PHOTO.on) this.small(); /* после переноса считаем сразу, иначе миг без земли */ for (const c of G.cars) this.car(c); this.blobs(); R3.info.autoReset = false; this.calls = R3.info.render.calls; R3.info.reset(); },
  /* ---------- счётчик ---------- */
  mark(raw) { if (raw > .001 && raw < .5) this.ft[this.fi++ % 240] = raw; },
  worst() { const a = [...this.ft].filter(v => v).sort((x, y) => y - x); return a.length ? Math.round(1 / a[Math.floor(a.length * .02)]) : 0; },
  text() { return `${Math.round(Math.min(fps, 999))} к/с · просадки до ${this.worst()} · чёткость ${R3.getPixelRatio().toFixed(2)} · деталей ${this.calls}${PERF.L ? ' · облегчение ' + PERF.L : ''}`; }
};
{
  const dr = draw; draw = () => { SWIFT.pre(); dr(); };
  // перед первой вмятиной машина снова собирается из частей
  const ow = DNT.own; DNT.own = function (c) { SWIFT.full(c); return ow.call(this, c); };
  /* не больше 30 кадров: телефон меньше греется и дольше держит заряд */
  let t1 = 0; const lp = loop; loop = t => { if (OPT.lim && G.on && t - t1 < 29) { requestAnimationFrame(loop); return; } SWIFT.mark((t - t1) / 1000); t1 = t; lp(t); };
  const sp = PERF.step; PERF.step = function (a) { if (OPT.lim) this.cap = 30; sp.call(this, a); };
  const sh = EASE.sharp; EASE.sharp = function (dt) { if (!OPT.lim) sh.call(this, dt); };
  let ht = 0; PERF.hud = function () { const e = $('fps'); e.hidden = !OPT.fps; if (OPT.fps && G.time - ht > .4 || G.time < ht) { ht = G.time; setT('fps', OPT.fps === 2 ? SWIFT.text() : `${Math.round(Math.min(fps, 999))} к/с`); } };
  const gx = SETT.at; SETT.at = function (t, p, rows, back) {
    if (t === 'Графика и плавность') { const re = () => SETT.gfx(back), i = rows.findIndex(r => r[0] === 'Счётчик кадров на экране'), v = +(OPT.fps || 0); if (i >= 0) rows.splice(i, 1, ['Частота кадров', OPT.lim ? '30, беречь заряд' : 'наибольшая', () => { OPT.lim = !OPT.lim; SETT.save(); PERF.reset(); re(); }], ['Счётчик кадров на экране', ['выкл', 'короткий', 'подробный'][v], () => { OPT.fps = (v + 1) % 3; SETT.save(); PERF.hud(); re(); }]); }
    return gx.call(this, t, p, rows, back);
  };
}
