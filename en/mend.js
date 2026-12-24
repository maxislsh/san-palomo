'use strict';
/* Город чинит сломанное: фонари, светофоры, гидранты, урны, лавки встают на место, пока игрок не видит, а иногда приезжает бригада.
   Ничего не сохраняется: после перезагрузки всё и так целое */
const MEND = {
  L: [], t: 0, job: null, next: 0, AGE: 60, X: null, ap: null,
  // видно ли место игроку
  sees(q, r = 150) { const d = Math.hypot(q.x - cam.position.x, q.z - cam.position.z); return d < 14 || d < r && !IN.cur && Math.abs(angDiff(CAM.yaw, Math.atan2(q.x - cam.position.x, q.z - cam.position.z))) < 1.05; },
  free(p) { const u = player.pos(); return Math.hypot(u.x - p.x, u.z - p.z) > 2.5 && !G.cars.some(c => Math.hypot(c.x - p.x, c.z - p.z) < 3.2); },
  add() { for (const p of W.props) if (!p.md) { p.md = 1; this.L.push({ p, x: p.x, z: p.z, t: G.time }); this.glow(p, false); } },
  // свет сбитого фонаря гаснет вместе с ним
  glow(p, on) {
    if (p.t !== 'lamp' && p.t !== 'tlight') return; const i = PROP[p.t].indexOf(p); if (i < 0) return; const set = g => { const a = g.geometry.attributes.position; g.userData.y0 = g.userData.y0 || a.array.slice(); a.setY(i, on ? g.userData.y0[i * 3 + 1] : -500); a.needsUpdate = true; };
    if (p.t === 'lamp') { set(W.lampGlow); W.lampPool.getMatrixAt(i, _m); _m.elements[13] = on ? .2 : -500; W.lampPool.setMatrixAt(i, _m); W.lampPool.instanceMatrix.needsUpdate = true; } else W.tl.forEach(set);
  },
  fix(e) { const p = e.p, k = W.props.indexOf(p); if (k >= 0) W.props.splice(k, 1); p.fd = p.fall = p.v = p.md = 0; setProp(p); this.glow(p, true); const i = this.L.indexOf(e); if (i >= 0) this.L.splice(i, 1); W.jets = (W.jets || []).filter(j => j.x !== p.x || j.z !== p.z); },
  all() { for (const e of [...this.L]) if (e !== this.job?.e && !this.sees(e, 90) && this.free(e.p)) this.fix(e); },
  update(dt) {
    this.crew(dt); if ((this.t -= dt) > 0) return; this.t = .5; const u = player.pos(), quiet = !M.cur && !G.stars && !player.dead && G.traffic && !IN.cur && !NV.on;
    for (const e of [...this.L]) {
      if (e === this.job?.e) continue; const a = G.time - e.t, d = Math.hypot(e.x - u.x, e.z - u.z), see = this.sees(e); if (a < 25 || see) continue;
      if (quiet && !this.job && G.time > this.next && d > 32 && d < 95 && Math.abs(u.y - e.p.y) < 8 && this.start(e)) continue;
      if ((a > this.AGE && d > 45 || a > 240 && d > 16) && this.free(e.p)) this.fix(e);
    }
  },
  /* ---------- бригада: фургон, конусы и рабочий, который поднимает сбитое ---------- */
  start(e) {
    this.next = G.time + 12; const r = PHONE.road(e.x, e.z, 2, 16); if (!r || this.sees({ x: r[0], z: r[1] })) return false; const p = e.p, a = Math.atan2(r[0] - e.x, r[1] - e.z), at = (q, w) => [e.x + Math.sin(a + q) * w, e.z + Math.cos(a + q) * w], w = at(1.1, 1.1); if (blocked(e.x, 1.4, e.z, w[0], 1.4, w[1])) return false;
    const c = new Car('van', r[0], r[1], r[2], { color: '#e8862c' }); c.keep = true; c.ai = { k: 'hold' }; const m = new Ped({ skin: '#c98d66', shirt: '#2f4a5a', pants: '#2b3038', shoe: '#1c1512', sleeve: 1, vest: '#ff8a1e', hat: 'cap', hatc: '#ffd23a', stubble: 1, glove: 1 }, w[0], w[1], { team: 'civ', keep: true, st: 'idle', h: Math.atan2(e.x - w[0], e.z - w[1]) }); m.st = 'idle';
    if (!this.X) { const L = []; for (let i = 0; i < 4; i++) L.push({ g: new THREE.ConeGeometry(.2, .62, 12), c: col('#ff6a1e'), m: mx(i * 1.5, .34, 0) }, { g: bx3(.46, .05, .46), c: col('#22262a'), m: mx(i * 1.5, .03, 0) }, { g: cyl(.1, .14, .13, 12), c: WHITE, m: mx(i * 1.5, .36, 0) }); this.X = new THREE.Mesh(mergeGeo(L), MATS.plain); this.X.castShadow = true; scene.add(this.X); }
    const S = Math.sin(r[2]), C = Math.cos(r[2]); this.X.visible = true; this.X.rotation.y = r[2] - Math.PI / 2 + Math.PI; this.X.position.set(r[0] - S * 3.6, groundAt(r[0], r[1], p.y + 3), r[1] - C * 3.6); this.job = { e, c, m, t: 0, h: m.h, done: 0 }; return true;
  },
  crew(dt) {
    const j = this.job; if (!j) return; const { e, c, m } = j, p = e.p, d = Math.hypot(e.x - player.pos().x, e.z - player.pos().z); j.t += dt; const lost = m.gone || m.st !== 'idle' || c.gone || c.hp <= 0 || c === player.car;
    if (lost || d > 150 || M.cur && !M.cur.side && d > 60) { if (!j.done && !lost) this.fix(e); return this.end(); }
    if (j.done) { m.mode = j.done < 3 ? 'hail' : null; j.done += dt; if ((j.done > 5 || d > 60) && !this.sees(c) && !this.sees(e)) this.end(); return; }
    m.mode = 'duck'; m.h = j.h; if (d < 45 && chance(dt * 5)) { FX.spark(p.x, p.y + .25, p.z, 2, [1, .85, .5]); if (chance(.3)) snd.noise(.06, 3600, .12, p, 'bandpass'); } if (d < 12 && !j.say) { j.say = 1; m.say(pick(['Who keeps knocking these over?', 'The third one this week. The third!', 'Careful, wet paint. Later.', 'The city pays. The city weeps.', 'Stay there, I have sparks here.'])); }
    if (j.t > 9) { const k = W.props.indexOf(p); if (k >= 0) W.props.splice(k, 1); if (!this.free(p) && p.fall > .4) { j.t = 9; return; } p.fall = Math.max(0, p.fall - dt * .55); if (p.fall > 0) setProp(p); else { this.fix(e); j.done = .01; snd.noise(.12, 900, .4, p); } }
  },
  end() { const { e, c, m } = this.job; this.job = null; this.X.visible = false; if (this.L.includes(e)) { e.t = G.time; if (e.p.fall > 0 && e.p.fall < 1.5) { e.p.v = .5; W.props.push(e.p); } } if (!m.gone) { m.keep = false; m.mode = null; if (m.st === 'idle') this.sees(m) ? m.st = 'walk' : m.remove(); } if (!c.gone && c !== player.car) { c.keep = false; if (c.hp > 0) this.sees(c) ? c.ai = trafficAI(c) : c.remove(); } this.next = G.time + rnd(25, 60); }
};
{
  const k0 = knock; knock = (...a) => { const n = k0(...a); if (n) MEND.add(); return n; }; // eslint-disable-line no-func-assign
  const st = step; step = dt => { st(dt); if (G.on) MEND.update(dt); }; const nd0 = nextDay; nextDay = () => { nd0(); MEND.all(); };
}
