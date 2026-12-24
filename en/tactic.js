'use strict';
/* Живой бой: противники и полиция прячутся за укрытиями, обходят, зовут подмогу, бросают гранаты, ищут потерянного и сдаются.
   Ped.tc — что боец делает сейчас: { m: 'go' | 'hide' | 'peek' | 'flank' | 'call', p: [x, z], t } */
const TAC = {
  sr: 0, said: 0, nade: 0, help: 60, camp: 0, cx: 0, cz: 0, L: new Map(),
  smart: p => (p.team === 'jack' || p.team === 'cop') && !p.hold && !p.notac && !p.tcar && p.st === 'fight' && WEAP[p.w].range > 5,
  say(p, L, gap = 3.5) { if (G.time < this.said || dist2(p, player.pos()) > 45) return; this.said = G.time + gap; p.say(pick(L)); },
  clear: (ax, ay, az, bx, bz) => !blocked(ax, ay + .6, az, bx, ay + .6, bz),
  /* место, где пули не достают: за стеной, за ящиком или за стоящей машиной; рядом должна быть точка, откуда можно стрелять */
  find(p, T) {
    let best = null, bs = 1e9; const chk = (x, z, car) => {
      const dt_ = Math.hypot(x - T.x, z - T.z), ds = Math.hypot(x - p.x, z - p.z); if (dt_ < 7 || dt_ > 34 || ds > 14) return; const y = groundAt(x, z, p.y + 1); if (Math.abs(y - p.y) > .9 || !PK_.free(x, y, z)) return;
      const ty = (T.y || 0) + 1.3, low = blocked(x, y + .75, z, T.x, ty, T.z); if (!car && !low) return; const high = !car && blocked(x, y + 1.6, z, T.x, ty, T.z); let pk = [x, z];
      if (high) { pk = null; const a = Math.atan2(T.x - x, T.z - z), s0 = chance(.5) ? 1 : -1; for (const s of [s0, -s0]) for (const q of [1, 1.7]) { const X = x + Math.cos(a) * s * q, Z = z - Math.sin(a) * s * q; if (!pk && PK_.free(X, y, Z) && !blocked(X, y + 1.5, Z, T.x, ty, T.z)) pk = [X, Z]; } if (!pk) return; }
      if (!this.clear(p.x, p.y, p.z, x, z)) return; for (const [q, c] of this.L) if (q !== p && Math.hypot(c[0] - x, c[1] - z) < 1.5) return; const s = ds + Math.abs(dt_ - 16) * .35 + rnd(2); if (s < bs) { bs = s; best = { p: [x, z], pk, low: !high }; }
    };
    for (const c of G.cars) if (c.speed < 1 && !c.s.boat && c !== player.car && Math.abs(c.x - p.x) < 14 && Math.abs(c.z - p.z) < 14 && c.hp > c.s.hp * .3) { const a = Math.atan2(c.x - T.x, c.z - T.z), rel = Math.abs(Math.sin(a - c.h)), r = c.s.w + (1 - rel) * (c.s.L / 2 - c.s.w) + .75; chk(c.x + Math.sin(a) * r, c.z + Math.cos(a) * r, c); }
    for (let i = 0; i < 18; i++) { const a = rnd(TAU), r = rnd(1.5, 13); chk(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r); } return best;
  },
  walk(p, q, v, dt) { p.h += angDiff(p.h, Math.atan2(q[0] - p.x, q[1] - p.z)) * Math.min(1, dt * 10); p.back = 1; p.aim = 0; return v; },
  stop(p) { p.tc = null; p.duck = false; this.L.delete(p); if (p.mode === 'duck' || p.mode === 'phone') p.mode = null; },
  squad: (p, r = 40) => G.peds.filter(q => q.team === p.team && q.gang === p.gang && q.st === 'fight' && !q.riding && dist2(q, p) < r),
  act(p, dt, old) { // -> скорость или undefined, если действует обычный бой
    const t = p.target || player, T = t === player ? player.pos() : t; if (t.st === 'dead' || t === player && player.dead || Math.abs((T.y || 0) - p.y) > 12) { this.stop(p); return; }
    const d = dist2(p, T), c = p.tc, see = d < 45 && !blocked(p.x, p.y + 1.5, p.z, T.x, (T.y || 0) + eyeH(t), T.z), face = Math.atan2(T.x - p.x, T.z - p.z); if (see) { p.ls = [T.x, T.z]; p.lt = G.time; } else p.lt = p.lt || G.time;
    // не видит давно: идёт туда, где видел в последний раз, и осматривается. В заданиях враги знают дорогу
    if (!M.cur && t === player && !see && G.time - p.lt > 3 && p.ls && !c) { const L = p.ls, dl = Math.hypot(L[0] - p.x, L[1] - p.z); if (dl > 2.5 && (p.lw = (p.lw || 0) + dt) < 9) return this.walk(p, L, 4.4, dt); p.lw = 0; if (!p.lk || p.lk < G.time) { p.lk = G.time + rnd(2, 4); const a = rnd(TAU); p.ls = this.clear(p.x, p.y, p.z, p.x + Math.sin(a) * 9, p.z + Math.cos(a) * 9) ? [p.x + Math.sin(a) * 9, p.z + Math.cos(a) * 9] : p.ls; this.say(p, p.team === 'cop' ? ['Search the yard!', 'Where did he go?', 'Check behind the cars!'] : ['Vega, come out!', 'Get out here, Vega!', 'He is around here somewhere...'], 5); if (G.time - p.lt > 40 && p.team === 'jack') { p.st = 'walk'; p.target = null; p.wp = null; this.stop(p); return 0; } } p.h += dt * .9; p.aim = 1; p.pitch = 0; return 0; }
    if (!c) {
      if (d < 6 || d > 42 || !see && d > 26) return; p.tn = (p.tn ?? rnd(.2, 1.4)) - dt; if (p.tn > 0 || this.sr === G.time) return; this.sr = G.time; p.tn = rnd(.7, 1.5);
      const S = this.squad(p); if (!IN.cur && S.length > 2 && !S.some(q => q.tc?.m === 'flank') && chance(.5)) { const a = Math.atan2(p.x - T.x, p.z - T.z), s = chance(.5) ? 1 : -1; for (const k of [s, -s]) { const b = a + k * rnd(1.1, 1.8), x = T.x + Math.sin(b) * 13, z = T.z + Math.cos(b) * 13, y = groundAt(x, z, p.y + 1); if (Math.abs(y - p.y) < 1 && PK_.free(x, y, z) && this.clear(p.x, p.y, p.z, x, z)) { p.tc = { m: 'flank', p: [x, z], t: 7 }; this.say(p, ['Going around!', 'Coming from the side!', 'Distract him, I\'ll flank!']); return; } } }
      const q = chance(.92) && this.find(p, T); if (q) { p.tc = Object.assign(q, { m: 'go', t: 5, n: 0 }); this.L.set(p, q.p); if (chance(.35)) this.say(p, t === player && player.car ? ['Shoot the tires!', 'He\'s in the car!'] : p.team === 'cop' ? ['Take cover!', 'Hold the position!', 'Cover me!'] : ['Hide!', 'Behind cover!', 'Don\'t stand there!']); } return;
    }
    c.t -= dt; const P_ = c.m === 'peek' ? c.pk : c.p, dp = Math.hypot(P_[0] - p.x, P_[1] - p.z);
    if (c.m === 'flank') { if (c.t < 0 || dp < 1.4) { this.stop(p); p.tn = rnd(2, 4); return; } return this.walk(p, c.p, 5.8, dt); }
    if (c.m === 'call') { p.mode = 'phone'; p.h += angDiff(p.h, face + 2.6) * Math.min(1, dt * 3); if (c.t < 0) { this.stop(p); this.car(p); } return 0; }
    if (d < 5 || d > 44) { this.stop(p); return; }
    if (c.m === 'go') { if (c.t < 0) { this.stop(p); return; } if (dp < .5) { c.m = 'hide'; c.t = rnd(.5, 1.5); return 0; } return this.walk(p, c.p, 5.4, dt); }
    if (c.m === 'hide') {
      p.duck = c.low; p.mode = c.low ? 'duck' : null; if (dp > .5) return this.walk(p, c.p, 3.4, dt); p.h += angDiff(p.h, face) * Math.min(1, dt * 7); p.aim = 0;
      // укрытие больше не укрывает: его обошли
      if ((p.ck = (p.ck || 0) - dt) < 0) { p.ck = .4; if (!blocked(p.x, p.y + .75, p.z, T.x, (T.y || 0) + 1.3, T.z) && !G.cars.some(q => q.speed < 2 && dist2(q, p) < 3.6)) { this.stop(p); p.tn = .3; return; } }
      if (c.t < 0) { if (this.throw(p, T, t, d)) { c.t = 1.2; return 0; } c.m = 'peek'; c.t = rnd(1.5, 2.8) + (p.team === 'cop' ? .4 : 0); p.duck = false; p.mode = null; p.cd = Math.max(p.cd, .35); p.burst = undefined; } return 0;
    }
    // выглянул: стоит и стреляет обычным боем, без беготни
    if (c.t < 0) { c.m = 'hide'; c.t = rnd(.9, 2.2) * (p.hp < 25 ? 1.6 : 1); if (++c.n > 2 || !see) { this.stop(p); p.tn = see ? rnd(0, .6) : 0; } else if (chance(.2)) this.say(p, ['Reloading!', 'Cover!', 'Ammo!']); return 0; }
    if (dp > .5) return this.walk(p, c.pk, 3.6, dt); p.hold = true; try { return old.call(p, dt); } finally { p.hold = false; }
  },
  // засиделся на одном месте: выкуривают гранатой. Две секунды, чтобы отбежать
  throw(p, T, t, d) {
    if (t !== player || player.car || IN.cur || !DIF.k || this.camp < 7 || G.time < this.nade || d < 9 || d > 27 || !(p.team === 'jack' ? M.done.m10 : G.stars > 3) || p.gang === undefined && !M.cur && p.team === 'jack') return false; this.nade = G.time + (DIF.k > 1 ? 13 : 20);
    p.duck = false; p.mode = null; p.punch = 1; p.combo = 1; const o = V3(p.x, p.y + 1.8, p.z), v = WPN.lob(o, V3(T.x + rnd(-1.6, 1.6), T.y, T.z + rnd(-1.6, 1.6))), m = weaponMesh('grenade'); m.scale.setScalar(1.7); scene.add(m); WPN.L.push({ k: 'grenade', foe: true, x: o.x, y: o.y, z: o.z, vx: v[0], vy: v[1], vz: v[2], t: 3, m, by: p }); p.say('Grenade!'); toastOnce('nade', 'Grenade! Get out of cover'); return true;
  },
  // звонок удался: приезжает машина
  car(p) { const n = spawnNode(player.pos(), 70, 130); if (!n) return; const e = NODES[n.n[0]], g = GANGS[p.gang || 'jack'], c = new Car(pick(g.cars.filter(t => !VT[t].bike)), n.x, n.z, Math.atan2(e.x - n.x, e.z - n.z), { color: g.col }); c.ai = { k: 'foe', crew: 2, w: pick(g.big), gang: p.gang }; c.foe = true; toast(`${g.n} called for backup`, 'hint', 4); },
  update(dt) {
    const pp = player.pos(); if (Math.hypot(pp.x - this.cx, pp.z - this.cz) > 4) { this.cx = pp.x; this.cz = pp.z; this.camp = 0; } else this.camp += dt; for (const p of this.L.keys()) if (p.gone || p.st !== 'fight') this.stop(p); this.help -= dt; this.ut = (this.ut || 0) - dt; if (this.ut > 0) return; this.ut = .7;
    // уличная драка вне заданий: кто-то звонит своим, последний раненый сдаётся
    if (M.cur || IN.cur || G.cut || player.dead) return; const F = G.peds.filter(p => p.team === 'jack' && p.st === 'fight' && (!p.target || p.target === player) && !p.foe_ && dist2(p, pp) < 45); if (!F.length) return;
    const near = G.peds.filter(p => p.team === 'jack' && p.gang === F[0].gang && p.st === 'dead' && dist2(p, pp) < 45).length;
    if (F.length > 1 && near && this.help < 0 && M.done.m5 && !player.car && inCity(pp.x, pp.z)) { const p = F.find(p => !p.tc && dist2(p, pp) > 10) || F.find(p => p.tc?.m === 'hide'); if (p) { this.help = 150; this.stop(p); p.tc = { m: 'call', p: [p.x, p.z], t: 4 }; p.say('Hello, we\'re under attack!'); toastOnce('call', 'They\'re calling backup! Stop them while they talk'); } }
    if (F.length === 1 && near && F[0].hp < 22 && !F[0].asked) { const p = F[0]; p.asked = true; if (chance(.6)) this.yield_(p); }
  },
  yield_(p) { this.stop(p); if (p.w !== 'fist') { pickup(p.w, p.x + .8, p.z + .3, AMMO[p.w] || 10, 40, { y: p.y + 1 }); p.setW('fist'); } p.st = 'idle'; p.target = null; p.mode = 'hands'; p.lookP = true; p.say(pick(['OK, OK, I give up!', 'Don\'t shoot! I was just walking by!', 'Take the district, just don\'t hit me!'])); setTimeout(() => { if (p.gone || p.st !== 'idle') return; p.mode = null; p.lookP = false; p.st = 'flee'; p.fl = 14; p.patrol = false; p.h = Math.atan2(p.x - player.x, p.z - player.z); }, 5200); },
  // рукопашная: наседают по двое, остальные кружат
  ring(p, dt) { const t = p.target || player; if (t !== player || player.car || WEAP[p.w].range > 5 || p.team !== 'jack' || p.boss) return; const d = dist2(p, player); if (d > 6 || d < 1) return; if (this.rt !== G.time) { this.rt = G.time; this.R = G.peds.filter(q => q.team === 'jack' && q.st === 'fight' && (!q.target || q.target === player) && WEAP[q.w].range <= 5).map(q => [dist2(q, player), q]).sort((a, b) => a[0] - b[0]).slice(0, 2).map(q => q[1]); } if (this.R.includes(p)) return; const a = Math.atan2(player.x - p.x, player.z - p.z); p.h += angDiff(p.h, d < 3.4 ? a + Math.PI : a + (p.seed > .5 ? 1.35 : -1.35)) * Math.min(1, dt * 8); p.back = 1; return d < 3.4 ? 3 : 1.7; }
};
{
  const old = Ped.prototype.combat; Ped.prototype.combat = function (dt) { const r = TAC.ring(this, dt); if (r !== undefined) return r; if (TAC.smart(this)) { const v = TAC.act(this, dt, old); if (v !== undefined) return v; } return old.call(this, dt); };
  const hu = Ped.prototype.hurt; Ped.prototype.hurt = function (d, by, imp) { hu.call(this, d, by, imp); if (this.tc && this.st === 'fight' && this.tc.m !== 'go' && by && chance(.35)) { const m = this.tc.m; TAC.stop(this); this.tn = m === 'call' ? 1 : .15; } };
  const di = Ped.prototype.die; Ped.prototype.die = function (by) { this.duck = false; TAC.L.delete(this); this.tc = null; di.call(this, by); };
  const up = GANG.update; GANG.update = function (dt) { up.call(this, dt); TAC.update(dt); };
}
