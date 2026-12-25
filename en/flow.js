'use strict';
/* Умное движение: объезжают препятствия и медленных, уступают сиренам, паркуются, уезжают со стоянки, мигают поворотниками.
   a.off сдвиг от своей полосы (минус = встречная), a.pass кого объезжает, a.cap предел скорости, a.park место стоянки */
const FLOW = {
  L: [], t: 0, k: 0, st: { pass: 0, yield: 0, park: 0, go: 0 }, pk: 20, gt: 14,
  on: c => c.ai?.k === 'traffic' && c.ai.ph === 0,
  dir(a) { return [Math.sign(a.to[0] - a.from[0]), Math.sign(a.to[1] - a.from[1])]; },
  // сколько до перекрёстка
  left(c, a) { const [dx, dz] = this.dir(a); return (RX(a.to[0]) - c.x) * dx + (RZ(a.to[1]) - c.z) * dz; },
  // то же, что ahead, но того, кого объезжаем, не ждём
  see(c, range, skip) { const S = Math.sin(c.h), C = Math.cos(c.h); let m = range; const chk = (o, r, w) => { const dx = o.x - c.x, dz = o.z - c.z, f = dx * S + dz * C; if (f > 0 && f < m + r && Math.abs(dx * C - dz * S) < w) m = Math.max(0, f - r); }; for (const o of G.cars) if (o !== c && o !== skip && Math.abs(o.x - c.x) < 26 && Math.abs(o.z - c.z) < 26) chk(o, (c.s.L + o.s.L) / 2 + .8, c.s.w + o.s.w + .1); for (const p of G.peds) if (p.st !== 'dead' && !p.riding) chk(p, c.s.L / 2 + 1.2, c.s.w + .4); if (!player.car) chk(player, c.s.L / 2 + 1.4, c.s.w + .5); return m; },
  // полоса со сдвигом off свободна от a до b метров впереди (минус = позади)
  free(c, a, off, from, to, skip) {
    const [dx, dz] = this.dir(a), rx = -dz, rz = dx, X = dx ? c.x : RX(a.to[0]) + rx * (LANE + off), Z = dz ? c.z : RZ(a.to[1]) + rz * (LANE + off);
    for (const o of G.cars) { if (o === c || o === skip || Math.abs(o.x - c.x) > 75 || Math.abs(o.z - c.z) > 75 || Math.abs(o.y - c.y) > 3) continue; const f = (o.x - X) * dx + (o.z - Z) * dz, l = Math.abs((o.x - X) * rx + (o.z - Z) * rz), vo = o.vx * dx + o.vz * dz, r = (o.s.L + c.s.L) / 2; if (l < o.s.w + c.s.w + .35 && f > from - r + Math.min(0, vo * 2.2) && f < to + r + Math.max(0, -vo * 2.6)) return false; }
    for (const p of G.peds) { if (p.riding || p.st === 'dead') continue; const f = (p.x - X) * dx + (p.z - Z) * dz, l = Math.abs((p.x - X) * rx + (p.z - Z) * rz); if (l < c.s.w + .5 && f > from && f < to) return false; } return true;
  },
  // кто прямо перед носом
  front(c, R) { const S = Math.sin(c.h), C = Math.cos(c.h); let b = null, bd = R; for (const o of G.cars) { if (o === c || Math.abs(o.y - c.y) > 2) continue; const dx = o.x - c.x, dz = o.z - c.z, f = dx * S + dz * C - (o.s.L + c.s.L) / 2; if (f < -1 || f > bd || Math.abs(dx * C - dz * S) > c.s.w + o.s.w + .1) continue; b = o; bd = f; } return b && { o: b, d: Math.max(0, bd) }; },
  /* ---------- раздумья, пять раз в секунду ---------- */
  think(c) {
    const a = c.ai, s = this.left(c, a), T = this.siren(c); a.lk = 0;
    if (T) { if (a.pass) this.back(a); if (a.park) this.unpark(a); a.yh = undefined; if (!a.yl) { a.yl = 1; this.st.yield++; } a.off = this.free(c, a, 3, -1, 13) ? 2.6 : 1; a.cap = s < 12 ? 5 : a.off > 2 ? 2 : 3.2; a.lk = 1; return; }
    if (a.yl) { if ((a.yh = (a.yh ?? 1.6) - .2) > 0) return; a.yl = 0; a.yh = undefined; a.off = 0; a.cap = undefined; }
    if (a.pass) { const o = a.pass, [dx, dz] = this.dir(a), f = (o.x - c.x) * dx + (o.z - c.z) * dz, past = f < -(o.s.L + c.s.L) / 2 - 1.5; a.pt = (a.pt || 0) + .2; a.lk = past ? 1 : -1; if (o.gone || past || a.pt > 9 || s < 13) { if (!past && a.pt > 9) a.np = G.time + 8; this.back(a); return; } if (a.bk > 0) return; a.cap = o.speed < 1 ? 6.5 : 15; return; }
    if (a.park) return this.parking(c, a, s); if (a.panic) return; if (a.np > G.time) return;
    const q = this.front(c, 11); if (!q) { a.sl = 0; return; } const o = q.o, vo = o.vx * Math.sin(c.h) + o.vz * Math.cos(c.h), jam = o.ai?.k === 'traffic' && !(o.ai.park || o.hp <= 0), red = s < 30 && jam; if (vo < -1 || red || o.siren) { a.sl = 0; return; }
    const slow = o.speed < 1 ? !jam || o.ai.blk > 6 : vo < (a.v || 10) - 3.2; a.sl = slow ? (a.sl || 0) + .2 : 0; const need = o.speed < 1 ? 22 : 40; if (a.sl < (o === player.car ? 2.4 : o.speed < 1 ? .8 : 1.6) || s < need + 10) return;
    if (!this.free(c, a, -LANE * 2 + .2, -3, need, o)) return; a.pass = o; a.pt = 0; a.off = -LANE * 2 + .2; a.sl = 0; a.blk = 0; a.wait = 0; this.st.pass++; if (q.d < 3.4 && o.speed < 1 && this.behind(c)) a.bk = 1.5; if (o === player.car && c.near && chance(.6)) snd.horn(c);
  },
  back(a) { a.pass = null; a.off = 0; a.cap = undefined; a.pt = 0; a.bk = 0; },
  behind(c) { const S = Math.sin(c.h), C = Math.cos(c.h); for (const o of G.cars) { if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z, f = -(dx * S + dz * C) - (o.s.L + c.s.L) / 2; if (f > -1 && f < 4.5 && Math.abs(dx * C - dz * S) < o.s.w + c.s.w) return false; } for (const p of [...G.peds, player]) { if (p.riding) continue; const dx = p.x - c.x, dz = p.z - c.z, f = -(dx * S + dz * C); if (f > 0 && f < 6 && Math.abs(dx * C - dz * S) < 1.5) return false; } return true; },
  // сирена рядом: сзади или навстречу
  siren(c) { for (const o of this.S) { if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz); if (d > 48 || Math.abs(o.y - c.y) > 4) continue; const h = Math.atan2(-dx, -dz), v = Math.atan2(o.vx, o.vz); if (Math.abs(angDiff(h, v)) < .55 && d > 5) return o; } return null; },
  /* ---------- стоянка ---------- */
  slot(c, a) {
    const [dx, dz] = this.dir(a), rx = -dz, rz = dx, s = this.left(c, a), k = 5.9, f = rnd(18, 28); if (s < f + 13 || s > 58) return null; const w = { x: dx ? c.x + dx * f : RX(a.to[0]) + rx * k, z: dz ? c.z + dz * f : RZ(a.to[1]) + rz * k, h: Math.atan2(dx, dz), zone: '~', car: null };
    if (!inCity(w.x, w.z) || G.cars.some(o => o !== c && Math.hypot(o.x - w.x, o.z - w.z) < 6.6 && !(o.speed > 3)) || W.parked.some(o => !o.car && Math.hypot(o.x - w.x, o.z - w.z) < 5) || !this.free(c, a, k - LANE, 6, f + 3)) return null; return w;
  },
  parking(c, a, s) {
    const w = a.park, [dx, dz] = this.dir(a), f = (w.x - c.x) * dx + (w.z - c.z) * dz; a.kt = (a.kt || 0) + .2; a.lk = 1; if (a.kt > 14 || w.car || f < -3 || s < 5) return this.unpark(a); a.cap = clamp(f * .55, f < .7 ? 0 : 1.4, 6); if (f < 11) a.off = a.lt; if (f > .8 || c.speed > .5) return;
    const h = c.h + Math.PI / 2; c.ai = null; c.thr = 0; c.st = 0; c.hb = true; c.parked = true; c.slot = w; w.car = c; w.type = c.type; w.color = c.color; this.st.park++; if (!c.near) return; const p = new Ped(pick(CIV), c.x + Math.sin(h) * 1.7, c.z + Math.cos(h) * 1.7, { team: 'civ', h }); p.wp = [c.x - Math.sin(h) * 4.4 - Math.sin(c.h) * 4, c.z - Math.cos(h) * 4.4 - Math.cos(c.h) * 4]; snd.noise(.1, 420, .4, c);
  },
  unpark(a) { if (a.park) a.park.fl = 0; a.park = null; a.off = 0; a.cap = undefined; a.kt = 0; },
  // прохожий садится в свою машину и уезжает
  leave() {
    const pp = player.pos(); for (const j of [...this.L]) { const { p, c } = j; j.t += .2; const ok = c.parked && c.slot && !c.gone && c !== player.car && c.hp > 50; if (!ok || p.gone || p.st !== 'walk' || j.t > 16) { this.L.splice(this.L.indexOf(j), 1); if (p.st === 'walk') p.wp = null; continue; } const h = c.h + Math.PI / 2, x = c.x + Math.sin(h) * 1.6, z = c.z + Math.cos(h) * 1.6; if (Math.hypot(p.x - x, p.z - z) > 1.3 && dist2(p, c) > 1.9) { p.wp = [x, z]; continue; } this.L.splice(this.L.indexOf(j), 1); p.remove(); snd.noise(.1, 420, .4, c); this.go(c); }
    if (this.L.length || (this.gt -= .2) > 0 || PERF.crowd < .6) return; this.gt = rnd(9, 20); const c = G.cars.find(c => c.parked && c.slot && !c.s.bike && !c.s.police && !c.s.em && c.hp > 60 && !c.keep && !c.mission && !c.locked && dist2(c, pp) < 60 && dist2(c, pp) > 12 && inCity(c.x, c.z) && this.kerb(c)); if (!c) return; const p = G.peds.find(q => q.team === 'civ' && q.st === 'walk' && !q.keep && !q.act && !q.friend && !q.riding && q.w === 'fist' && dist2(q, c) < 16); if (p) this.L.push({ p, c, t: 0 });
  },
  // стоит у обочины и носом по движению
  kerb(c) { const a = trafficAI(c), [dx, dz] = this.dir(a), rx = -dz, rz = dx, l = (c.x - RX(a.to[0])) * rx + (c.z - RZ(a.to[1])) * rz; return l > 4 && l < 7.5 && Math.abs(angDiff(c.h, Math.atan2(dx, dz))) < .25 && this.left(c, a) > 20; },
  go(c) { const w = c.slot; w.car = null; w.t = G.time + 40; c.slot = null; c.parked = false; c.hb = false; c.ai = trafficAI(c); c.ai.out = 6; c.ai.lk = -1; this.st.go++; },
  update(dt) {
    if (!G.on || IN.cur) return; if ((this.t -= dt) <= 0) {
      this.t = .2; this.S = G.cars.filter(c => c.siren && c.speed > 4 && c.hp > 0); for (const c of G.cars) if (this.on(c) && !c.s.bike) { const a = c.ai; if (a.out > 0) { a.out -= .2; a.lk = -1; a.cap = this.free(c, a, 0, -14, 5) || a.out < .3 ? undefined : 0; if (a.cap === undefined && a.out > 2) a.out = 2; if (a.out <= 0) a.cap = undefined; continue; } this.think(c); } else if (c.ai?.k === 'traffic') { const a = c.ai; if (a.pass) this.back(a); if (a.park) this.unpark(a); a.off = 0; if (a.yl) { a.yl = 0; } a.cap = undefined; }
      this.leave(); if ((this.pk -= .2) < 0 && !G.stars) { this.pk = rnd(3, 7); const L = G.cars.filter(c => this.on(c) && !c.s.bike && !c.s.police && !c.s.em && !c.ai.pass && !c.ai.park && !c.ai.yl && !c.ai.panic && !c.ai.out && !c.gang && dist2(c, player.pos()) < 95 && dist2(c, player.pos()) > 14); for (const c of L) { const w = this.slot(c, c.ai); if (w) { const a = c.ai, [dx, dz] = this.dir(a); a.park = w; w.fl = G.time + 16; a.lt = (w.x - RX(a.to[0])) * -dz + (w.z - RZ(a.to[1])) * dx - LANE; if (Math.abs(a.lt) > 4.5) this.unpark(a); else break; } } }
    } this.blink();
  },
  /* ---------- поворотники ---------- */
  B: [], blink() {
    const on = G.time % .8 < .45; let n = 0; for (const c of G.cars) { const a = c.ai; if (a?.k !== 'traffic' || !c.near || c.hp <= 0) continue; let k = a.lk || 0; if (!k && (a.ph === 1 || this.left(c, a) < 26)) { const [dx, dz] = this.dir(a), ex = Math.sign(a.next[0] - a.to[0]), ez = Math.sign(a.next[1] - a.to[1]), r = ex * -dz + ez * dx; k = r > .5 ? 1 : r < -.5 ? -1 : 0; } if (!k || !on || n > 22) continue; for (const e of [1, -1]) { const s = this.B[n] || this.mk(n), S = Math.sin(c.h), C = Math.cos(c.h), f = c.s.L / 2 * e, l = -k * c.s.w * .82; s.visible = true; s.position.set(c.x + S * f + C * l, c.y + c.kerb + .72, c.z + C * f - S * l); n++; } } for (let i = n; i < this.B.length; i++) this.B[i].visible = false;
  },
  mk(i) { const s = new THREE.Sprite(this.M || (this.M = new THREE.SpriteMaterial({ map: glowTex(), color: 0xffa21a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }))); s.scale.setScalar(.62); scene.add(s); return this.B[i] = s; },
  S: []
};
{
  const tr = AI.traffic; AI.traffic = function (c, a, dt) { if (a.bk > 0) { a.bk -= dt; c.thr = -.55; c.st = .35; c.hb = false; if (!FLOW.behind(c)) a.bk = 0; return; } tr.call(this, c, a, dt); };
  const po = populate; populate = function (dt) { po(dt); FLOW.update(dt); }; // eslint-disable-line no-func-assign
}
