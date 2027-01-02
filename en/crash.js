'use strict';
/* Аварии: вмятина там, куда ударили, разбитые стёкла и фары, двери, капот и багажник болтаются и отлетают,
   простреленные колёса, водитель вылетает при сильном ударе. Кузов машины копируется только после первого удара */
const DNT = {
  C: [], F: [], ok: c => !c.s.bike && !c.s.boat && !c.s.heli && !c.s.plane && !c.s.sled && !!c.s.hood && !!c.s.zf, k0: { hood: 0, trunk: 0, dL: 0, dR: 0 },
  loc(c, x, z) { const S = Math.sin(c.h), C = Math.cos(c.h), a = x - c.x, b = z - c.z; return [a * C - b * S, a * S + b * C]; },
  wor(c, x, y, z) { const S = Math.sin(c.h), C = Math.cos(c.h); return [c.x + x * C + z * S, c.y + y, c.z - x * S + z * C]; },
  own(c) {
    if (c.dg) return c.dg; const g = [c.paint.geometry, c.det.geometry]; c.dg = { g, p0: g.map(q => q.attributes.position.array), hp: c.hp, fr: 0, rr: 0, sd: [0, 0], gl: {}, pt: { ...this.k0 }, in: [], L: {} }; c.paint.geometry = g[0].clone(); c.det.geometry = g[1].clone(); this.C.push(c);
    if (this.C.length > 14) { const p = player.pos(), q = this.C.filter(q => q !== c && q !== player.car && !q.keep).sort((a, b) => dist2(b, p) - dist2(a, p))[0]; if (q) this.fix(q); } return c.dg;
  },
  /* ---------- вмятина ---------- */
  press(c, lx, lz, f, y0 = .62) {
    const d = this.own(c), s = c.s, L = s.L / 2, w = s.w, X = clamp(lx, -w, w), Z = clamp(lz, -L, L), a = Math.abs(X / w) ** 3, b = Math.abs(Z / L) ** 3, n = Math.hypot(a, b) || 1, dx = -Math.sign(X) * a / n, dz = -Math.sign(Z) * b / n, A = Math.min(.34, (f - 3) * .017 / Math.sqrt(s.m)), R = Math.min(1.35, .55 + f * .026), nose = Math.abs(Z) > L * .6; if (A <= .01) return;
    [c.paint, c.det].forEach((m, i) => {
      const P_ = m.geometry.attributes.position, N = m.geometry.attributes.normal, p = P_.array, q = N.array, o = d.p0[i]; for (let k = 0; k < p.length; k += 3) {
        const ax = o[k] - X, ay = (o[k + 1] - y0) * .62, az = o[k + 2] - Z, D = Math.hypot(ax, ay, az); if (D >= R) continue; const u = D / R, e = 1 - u * u, F = e * e, ph = o[k] * 15 + o[k + 1] * 21 + o[k + 2] * 11, cr = 1 + .3 * Math.sin(ph), h = A * F * cr; let vx = p[k] + dx * h, vy = p[k + 1] + (nose && ay > .05 ? h * .32 : 0), vz = p[k + 2] + dz * h; const mx_ = vx - o[k], mz = vz - o[k + 2], ml = Math.hypot(mx_, mz); if (ml > .46) { vx = o[k] + mx_ * .46 / ml; vz = o[k + 2] + mz * .46 / ml; } p[k] = vx; p[k + 1] = vy; p[k + 2] = vz;
        // нормаль поворачивается вслед за складкой
        const g = -4 * e * u / R * cr / (D || 1), w2 = .3 * F * Math.cos(ph), gx = A * (g * ax + w2 * 15), gy = A * (g * ay * .62 + w2 * 21), gz = A * (g * az + w2 * 11), nd = q[k] * dx + q[k + 2] * dz; let x = q[k] - nd * gx, y = q[k + 1] - nd * gy, z = q[k + 2] - nd * gz; const l = Math.hypot(x, y, z) || 1; q[k] = x / l; q[k + 1] = y / l; q[k + 2] = z / l;
      } P_.needsUpdate = N.needsUpdate = true;
    });
    // фары и колёса рядом с ударом
    c.lights.children.slice(0, 4).forEach((l, i) => { if (l.isSprite && f > 7 && Math.hypot(l.position.x - X, l.position.z - Z) < R * .75 && !l.userData.br) { l.userData.br = 1; l.scale.setScalar(.001); this.glass(c, l.position.x, .62, l.position.z, 6); } }); if (f > 15) c.wheels.forEach((q, i) => { if (Math.hypot(q.position.x - X, q.position.z - Z) < .95) { q.rotation.z = Math.sign(q.position.x) * rnd(-.14, .2); if (f > 21 && chance(.4)) this.pop(c, i); } });
  },
  glass(c, x, y, z, n = 14) { if (c.near === false) return; const p = this.wor(c, x, y, z); for (let i = 0; i < n; i++) FX.add(FX.a, p[0] + rnd(-.3, .3), p[1], p[2] + rnd(-.3, .3), c.vx * .3 + rnd(-3, 3), rnd(.5, 3.5), c.vz * .3 + rnd(-3, 3), rnd(.3, .7), .07, .03, .75, .9, 1, .9, 12); snd.noise(.16, 5200, .4, c, 'highpass'); },
  // вырезать треугольники по условию: из краски и мелочей. Возвращает вырезанное
  cut(c, f, det = true, paint = true) { const out = []; [paint && c.paint, det && c.det].forEach((m, i) => { if (!m) return; const g = m.geometry, I = g.index.array, p = g.attributes.position.array, n = g.attributes.normal.array, k = g.attributes.color.array, o = c.dg.p0[i], L = []; for (let t = 0; t < I.length; t += 3) { if (I[t] === I[t + 1]) continue; let ok = true; for (let q = 0; q < 3 && ok; q++) { const v = I[t + q] * 3; ok = f(o[v], o[v + 1], o[v + 2], n[v], n[v + 1], n[v + 2], k[v], k[v + 2]); } if (!ok) continue; for (let q = 0; q < 3; q++) { const v = I[t + q] * 3; L.push([p[v], p[v + 1], p[v + 2], n[v], n[v + 1], n[v + 2], k[v], k[v + 1], k[v + 2]]); } I[t] = I[t + 1] = I[t + 2] = 0; } if (L.length) { g.index.needsUpdate = true; out.push([L, m.material]); } }); return out; },
  /* ---------- стёкла: f перед, r зад, L и R бока ---------- */
  shatter(c, k) {
    const d = this.own(c), s = c.s; if (d.gl[k]) return; d.gl[k] = 1; const G_ = (r, b) => Math.abs(r - GLASS.r) < .01 && Math.abs(b - GLASS.b) < .01, mid = (s.rf + s.rr) / 2, belt = s.hood + .02; const A = this.cut(c, (x, y, z, nx, ny, nz, r, b) => G_(r, b) && y > belt - .02 && (k === 'f' ? nz > .12 && z > mid : k === 'r' ? nz < -.12 && z < mid : (k === 'L' ? x > 0 : x < 0) && Math.abs(nz) < .5 && Math.abs(x) > s.w * .45), true, false); if (!A.length) return;
    if (!d.cab) { d.cab = 1; const y0 = belt - .1, y1 = s.roof - .13, z0 = Math.max(s.rr, -s.L / 2 + .3), z1 = s.rf + .12, k_ = col('#0b0c0e'), se = col('#2a2622'), P_ = [{ g: bx3(s.w * 1.42, .04, z1 - z0 + .5), c: k_, m: mx(0, y0, (z0 + z1) / 2) }, { g: bx3(s.w * 1.3, .1, .3), c: k_, m: mx(0, belt + .04, z1 + .16) }]; for (const x of [-.4, .4]) P_.push({ g: bx3(.42, .5, .12), c: se, m: mx(x, y0 + .22, mid + .12, -.18) }, { g: bx3(.2, .16, .1), c: se, m: mx(x, Math.min(y1 - .08, y0 + .56), mid + .05) }); P_.push({ g: new THREE.TorusGeometry(.15, .018, 6, 16), c: k_, m: mx(.4, belt + .08, z1 - .02, -.4) }); this.add(c, P_); }
    this.glass(c, k === 'L' ? s.w * .8 : k === 'R' ? -s.w * .8 : 0, belt + .2, k === 'f' ? s.rf + .3 : k === 'r' ? s.rr : mid, 20);
  },
  add(c, P_) { const m = new THREE.Mesh(mergeGeo(P_), MATS.plain); c.body.add(m); c.dg.in.push(m); return m; },
  /* ---------- капот, багажник, двери ---------- */
  part(c, k) {
    const s = c.s, L = s.L / 2, w = s.w, van = s.roof > 2, b0 = .24 + (s.wr ? .06 : 0), belt = s.hood + .02, mid = s.bed ? null : (s.rf + s.rr) / 2 - .05, d0 = s.zf - .1, d1 = mid === null ? s.zr + .06 : mid;
    if (k === 'hood') return { at: [0, s.hood + .03, s.zf + .07], f: (x, y, z, nx, ny) => z > s.zf + .062 && z < L - .15 && Math.abs(x) < w - .155 && y > s.hood - .25 && y < s.hood + .16 && ny > .35 }; if (k === 'trunk') return s.bed || van ? null : { at: [0, s.trunk + .02, s.zr - .07], f: (x, y, z, nx, ny) => z < s.zr - .055 && z > -L + .1 && Math.abs(x) < w - .195 && y > s.trunk - .25 && y < s.trunk + .1 && ny > .35 };
    const q = k === 'dL' ? 1 : -1; return { q, at: [q * (w - .06), belt - .3, d0], f: (x, y, z) => x * q > w * .8 && z < d0 + .004 && z > d1 - .004 && y > b0 + .15 && y < belt + .025 };
  },
  loose(c, k) {
    const d = this.own(c), R = this.part(c, k); if (d.pt[k] || !R) return; const A = this.cut(c, R.f); if (!A.length) { d.pt[k] = 2; return; } d.pt[k] = 1; const g = new THREE.Group(); g.position.set(...R.at); for (const [L, mt] of A) { // деталь с изнанкой
      const p = [], n = [], q = []; const put = (v, s, D) => { p.push(v[0] - R.at[0] - v[3] * D, v[1] - R.at[1] - v[4] * D, v[2] - R.at[2] - v[5] * D); n.push(v[3] * s, v[4] * s, v[5] * s); s > 0 ? q.push(v[6], v[7], v[8]) : q.push(.1, .1, .1); }; for (let i = 0; i < L.length; i += 3) { for (let j = 0; j < 3; j++) put(L[i + j], 1, 0); for (const j of [0, 2, 1]) put(L[i + j], -1, .03); } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); e.setAttribute('color', new THREE.Float32BufferAttribute(q, 3)); const m = new THREE.Mesh(e, mt); m.castShadow = true; g.add(m); }
    c.body.add(g); d.L[k] = { g, a: 0, t: 0, R }; const s = c.s, K = col('#0d0e10'), M_ = col('#5c6066'); // что видно под деталью
    if (k === 'hood') { const l = s.L / 2 - s.zf - .3, z = s.zf + .1 + l / 2, y = s.hood - .2; this.add(c, [{ g: bx3(s.w * 2 - .3, .03, l + .1), c: K, m: mx(0, y - .1, z) }, { g: bx3(.55, .2, .5), c: M_, m: mx(0, y, z) }, { g: bx3(.4, .06, .42), c: col('#8c2a20'), m: mx(0, y + .12, z) }, { g: bx3(.24, .16, .2), c: col('#23262a'), m: mx(.5, y, z + .1) }, { g: cyl(.09, .09, .1, 10), c: CHROME, m: mx(-.45, y + .02, z) }]); } else if (k === 'trunk') { const l = Math.max(.2, s.L / 2 + s.zr - .1); this.add(c, [{ g: bx3(s.w * 2 - .45, .03, l), c: K, m: mx(0, s.trunk - .32, s.zr - l / 2) }]); } else { const l = s.zf - .1 - (s.bed ? s.zr + .06 : (s.rf + s.rr) / 2 - .05); this.add(c, [{ g: bx3(.03, s.hood - .35, l), c: K, m: mx(R.q * (s.w - .3), .3 + (s.hood - .35) / 2, s.zf - .1 - l / 2) }, { g: bx3(.4, .16, .45), c: col('#3a332c'), m: mx(R.q * (s.w - .42), .52, s.zf - .1 - l * .62) }]); } snd.crash(8, c);
  },
  fly(c, k, boost = 0) {
    const d = c.dg, e = d?.L[k]; if (!e) return; delete d.L[k]; d.pt[k] = 2; c.root.updateMatrixWorld(true); const g = e.g; scene.attach(g); const o = k === 'dL' || k === 'dR' ? this.wor(c, e.R.q, 0, 0) : [c.x, 0, c.z], n = Math.hypot(o[0] - c.x, o[2] - c.z) || 1; g.rotation.order = 'YXZ'; this.F.push({ g, v: [c.vx * .55 + (o[0] - c.x) / n * 3, 3 + boost + rnd(2.5), c.vz * .55 + (o[2] - c.z) / n * 3], w: [rnd(-5, 5), rnd(-4, 4), rnd(-5, 5)], t: 0, door: e.R.q || 0 }); if (this.F.length > 14) this.drop(this.F.shift()); snd.crash(6, c);
  },
  drop(q) { scene.remove(q.g); q.g.children.forEach(m => m.geometry.dispose()); },
  /* ---------- удар ---------- */
  hit(c, f, x, z) {
    if (!this.ok(c) || f < 5 || c.near === false || c.god && !c.near || G.time < (c.dT || 0)) return; c.dT = G.time + .12; const [lx, lz] = this.loc(c, x, z), s = c.s, L = s.L / 2, d = this.own(c), X = clamp(lx / s.w, -1, 1), Z = clamp(lz / L, -1, 1), end = Math.abs(Z) > .72; this.press(c, lx, lz, f); d.hp = c.hp; d.at = G.time;
    if (end && Z > 0) { d.fr += f; if (f > 15) this.shatter(c, 'f'); if (d.pt.hood === 1 && f > 9) this.fly(c, 'hood', 2); else if (!d.pt.hood && d.fr > 19 && f > 8) this.loose(c, 'hood'); if (d.fr > 30) d.st = 26; } else if (end) { d.rr += f; if (f > 14) this.shatter(c, 'r'); if (d.pt.trunk === 1 && f > 9) this.fly(c, 'trunk', 2); else if (!d.pt.trunk && d.rr > 18 && f > 8) this.loose(c, 'trunk'); }
    else { const q = X > 0 ? 0 : 1, k = q ? 'dR' : 'dL'; d.sd[q] += f; if (f > 11) this.shatter(c, q ? 'R' : 'L'); if (d.pt[k] === 1 && f > 7) this.fly(c, k); else if (!d.pt[k] && d.sd[q] > 14 && f > 7) this.loose(c, k); }
    if (end && Z > 0 && f > 19) this.eject(c, f);
  },
  eject(c, f) { // через лобовое стекло
    const v = c.pv || [c.vx, c.vz], S = Math.sin(c.h), C = Math.cos(c.h), at = () => { for (const q of [c.s.L / 2 + .9, c.s.L / 2 + .3]) { const x = c.x + S * q, z = c.z + C * q; if (PK_.free(x, c.y + .3, z)) return [x, c.y + .9, z]; } return [c.x, c.y + c.s.roof + .1, c.z]; };
    if (c === player.car) { if (f < 26 - 3 * (DIF.k > 1) || M.cur && (!M.cur.side || M.cur.nocam) || c.s.police && f < 30 || player.safe > 0 || G.cut || chance(.35)) return; this.shatter(c, 'f'); const p = at(); player.exitCar(true); player.x = p[0]; player.y = p[1]; player.z = p[2]; player.vx = v[0] * .5; player.vz = v[1] * .5; player.vy = 4; player.mode = 'down'; player.dnT = 1.7; player.hurt((f - 16) * 1.7, null, true); toastOnce('eject', 'Through the windshield! Best not to hit walls at that speed'); ACH.ev('eject'); return; }
    if (c.ai?.k !== 'traffic' || c.s.police || c.s.em || chance(.5)) return; this.shatter(c, 'f'); const p = at(), q = new Ped(pick(CIV), p[0], p[2], { team: 'civ', h: c.h, hp: 60 }); q.y = p[1]; q.vx = v[0] * .5; q.vz = v[1] * .5; q.vy = 4; q.mode = 'down'; q.dn = -1; q.st = 'flee'; q.fl = 8; q.hurt(Math.min(55, (f - 12) * 3), null); q.say(pick(['My seat belt!..', 'I did buckle up… the grocery bag', 'Ohh…'])); c.ai = null;
  },
  /* ---------- колёса ---------- */
  pop(c, i) {
    if (c.arQ) return; // на арене колёса держатся
    if (!c.wheels[i] || c.s.bike) return; c.tp = c.tp || [0, 0, 0, 0]; if (c.tp[i]) return; c.tp[i] = 1; const w = c.wheels[i]; w.scale.set(1.18, .9, .9); w.position.y -= .035; this.lean(c); snd.noise(.22, 1700, .8, c, 'highpass'); const p = this.wor(c, w.position.x, .3, w.position.z); FX.smoke(...p, 5, .75, .7); if (!c.dg) c.tph = c.hp; if (c === player.car) toastOnce('tire', 'Flat tyre: the car pulls to one side and goes slower. The paint shop and the garage fix it');
  },
  lean(c) { const t = c.tp; c.tn = t[0] + t[1] + t[2] + t[3]; c.pl = (t[0] + t[2] - t[1] - t[3]) * .5; c.ln = -(t[0] + t[2] - t[1] - t[3]) * .018; c.lp = (t[0] + t[1] - t[2] - t[3]) * .01; },
  // пуля: точка на борту машины. Низко у оси колесо, выше пояса стекло
  shot(c, o, dir, from) {
    if (!this.ok(c) || c.near === false) return; const [ox, oz] = this.loc(c, o.x, o.z), S = Math.sin(c.h), C = Math.cos(c.h), dx = dir.x * C - dir.z * S, dz = dir.x * S + dir.z * C, s = c.s, L = s.L / 2; let b = null; for (const [t, k] of [[(Math.sign(ox) * s.w - ox) / dx, 's'], [(Math.sign(oz) * L - oz) / dz, 'e']]) { if (!(t > 0) || b && b.t > t) continue; const x = ox + dx * t, y = o.y + dir.y * t - c.y, z = oz + dz * t; if (Math.abs(x) < s.w + .02 && Math.abs(z) < L + .02) b = { t, x, y, z, k }; } if (!b) return; const mine = c === player.car, npc = from !== player;
    if (b.y < .8 && b.k === 's') { if (npc && (!mine || M.cur && DIF.k < 2 || chance(.7))) return; c.wheels.forEach((w, i) => { if (Math.sign(w.position.x) === Math.sign(b.x) && Math.abs(w.position.z - b.z) < .42) this.pop(c, i); }); } else if (TOUCH && !npc && chance(.05)) this.pop(c, Math.floor(rnd(4))); if (b.y > s.hood + .02 && b.y < s.roof && chance(.6)) this.shatter(c, b.k === 'e' ? b.z > 0 ? 'f' : 'r' : b.x > 0 ? 'L' : 'R');
  },
  /* ---------- ремонт ---------- */
  fix(c) {
    const d = c.dg; if (d) { c.paint.geometry.dispose(); c.det.geometry.dispose(); c.paint.geometry = d.g[0]; c.det.geometry = d.g[1]; for (const m of d.in) { c.body.remove(m); m.geometry.dispose(); } for (const k in d.L) { c.body.remove(d.L[k].g); d.L[k].g.children.forEach(m => m.geometry.dispose()); } c.dg = null; this.C = this.C.filter(q => q !== c); c.lights.children.slice(0, 4).forEach((l, i) => { if (l.userData.br) { l.userData.br = 0; l.scale.setScalar(i < 2 ? .95 : .6); } }); }
    if (c.tp) c.tp.forEach((t, i) => { if (t) { c.wheels[i].scale.set(1, 1, 1); c.wheels[i].position.y += .035; } }); c.wheels.forEach(w => { w.rotation.z = 0; }); c.tp = null; c.tn = c.pl = c.ln = c.lp = 0;
  },
  update(dt) {
    for (const c of [...G.cars]) {
      const d = c.dg, base = d ? d.hp : c.tph; if (c.flat && !(c.tn === 4) && c.wheels.length === 4 && this.ok(c)) for (let i = 0; i < 4; i++) this.pop(c, i); if ((d || c.tn) && c.hp > (base ?? 1e9) + .5 && c.hp >= c.s.hp * .79) { this.fix(c); continue; } if (d) d.hp = Math.min(d.hp, c.hp); if (c.tn) c.tph = Math.min(c.tph ?? c.hp, c.hp);
      if (c.near === false) continue; if (c.tn && c.speed > 8 && c.grounded) c.tp.forEach((t, i) => { if (t && chance(dt * 9)) { const w = c.wheels[i].position, p = this.wor(c, w.x, .06, w.z); FX.spark(...p, 2, [1, .75, .35]); } }); if (!d) continue; if (d.st > 0) { d.st -= dt; if (chance(dt * 9)) { const p = this.wor(c, 0, c.s.hood, c.s.L / 2 - .6); FX.smoke(...p, 1, .85, .7); } }
      for (const k in d.L) { const e = d.L[k], v = Math.abs(c.vfNow || 0), j = Math.sin(G.time * (7 + v * .5)) * Math.min(.14, v * .008); e.t += dt; if (k === 'hood') { e.a = damp(e.a, .3 + Math.min(.75, v * .03) + j, 6, dt); e.g.rotation.x = -e.a; } else if (k === 'trunk') { e.a = damp(e.a, .5 - Math.min(.35, v * .012) + j, 6, dt); e.g.rotation.x = e.a; } else { const o = clamp(c.yaw * e.R.q * .5, -.4, .6); e.a = damp(e.a, clamp(.55 + o - Math.min(.3, v * .014) + j, .06, 1.25), 5, dt); e.g.rotation.y = -e.R.q * e.a; } if (v > (k === 'hood' ? 19 : 27) && e.t > 2 && chance(dt * .55)) this.fly(c, k, 3); }
    }
    for (let i = this.F.length; i--;) { const q = this.F[i], g = q.g, p = g.position; q.t += dt; if (q.t > 28 || dist2(p, player.pos()) > 150) { this.drop(q); this.F.splice(i, 1); continue; } if (q.rest) continue; q.v[1] -= 16 * dt; p.x += q.v[0] * dt; p.y += q.v[1] * dt; p.z += q.v[2] * dt; const y = groundAt(p.x, p.z, p.y + .6) + .07; if (p.y < y) { p.y = y; if (q.v[1] < -2.5) snd.noise(.09, 2600, Math.min(.5, -q.v[1] * .06), { x: p.x, z: p.z }); q.v[1] *= -.32; const k = Math.exp(-dt * 6); q.v[0] *= .75 * k; q.v[2] *= .75 * k; q.w = q.w.map(a => a * .5); g.rotation.x = damp(g.rotation.x, 0, 12, dt); g.rotation.z = damp(g.rotation.z, q.door ? q.door * Math.PI / 2 : 0, 12, dt); if (Math.hypot(...q.v) < .5) { q.rest = true; g.rotation.x = 0; g.rotation.z = q.door ? q.door * Math.PI / 2 : 0; } } else { g.rotation.x += q.w[0] * dt; g.rotation.y += q.w[1] * dt; g.rotation.z += q.w[2] * dt; } }
  }
};
{
  const C = Car.prototype, up = C.update, bu = C.bump, re = C.remove, ex = C.explode; C.update = function (dt) { this.pv = [this.vx, this.vz]; up.call(this, dt); }; C.bump = function (f, x, z) { bu.call(this, f, x, z); DNT.hit(this, f, x, z); };
  C.remove = function () { if (this.dg) DNT.fix(this); re.call(this); };
  C.explode = function () { const b = this.boomed; ex.call(this); if (b || !DNT.ok(this) || this.near === false || dist2(this, player.pos()) > 90) return; for (let i = 0; i < 4; i++) DNT.press(this, rnd(-1, 1) * this.s.w, (i % 2 ? 1 : -1) * rnd(.4, 1) * this.s.L / 2, 20, rnd(.4, 1.1)); for (const k of 'frLR') DNT.shatter(this, k); for (const k of ['hood', pick(['dL', 'dR'])]) { DNT.loose(this, k); DNT.fly(this, k, 7); } for (let i = 0; i < 4; i++) DNT.pop(this, i); };
  const fr = fireRay; fireRay = function (from, o, dir, w) { const r = fr(from, o, dir, w); if (r.what?.damage && r.what.wheels) DNT.shot(r.what, o, dir, from); return r; }; // eslint-disable-line no-func-assign
  const lu = LANDS_.update; LANDS_.update = function (dt) { lu.call(this, dt); DNT.update(dt); };
}
