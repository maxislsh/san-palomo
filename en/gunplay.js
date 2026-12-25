'use strict';
/* Стрельба: отдача и голос у каждого ствола, гильзы, а враги чувствуют попадания:
   хромают, роняют оружие, падают от дробовика и прячутся, когда пули свистят рядом.
   u подброс, r увод вбок, c сколько прицел возвращается сам, b на сколько мажет очередь, h пинок камеры */
const GUN = {
  K: { pistol: { u: .013, r: .005, c: .8, b: .16, h: .03 }, revolver: { u: .042, r: .012, c: .75, b: .3, h: .09 }, smg: { u: .0062, r: .0062, c: .55, b: .07, h: .02 }, shotgun: { u: .06, r: .014, c: .85, b: 0, h: .14 }, mg: { u: .0068, r: .0085, c: .5, b: .055, h: .035 }, rifle: { u: .075, r: .02, c: .9, b: 0, h: .16 }, rpg: { u: .05, r: .02, c: .9, b: 0, h: .2 } },
  heat: 0, up: 0, side: 0, kb: 0, n: 0, t: 0, w: null, said: 0, sd: 1,
  /* ---------- отдача ---------- */
  shot(w) {
    const k = this.K[w]; if (!k) return; const p = player, m = (inp.aim ? 1 : .7) * (TOUCH || AIM.on && AIM.t ? .55 : 1) * (p.duck || CBT.cr ? .7 : 1) * (CBT.has(w, 'grp') ? .7 : 1) * (1 - .45 * HERO.k('sho')) * (p.car ? .3 : 1) * (OPT.rec ?? 1);
    if (G.time - this.t > .45) { this.n = 0; this.sd = chance(.5) ? 1 : -1; } this.t = G.time; this.n++; const g = Math.min(1, .55 + this.n * .12), u = k.u * m * g, s = k.r * m * (Math.sin(this.n * .7) * .8 + rnd(-.5, .5)) * this.sd; CAM.pitch = clamp(CAM.pitch + u, -1.25, .75); CAM.yaw += s; this.up += u * k.c; this.side += s * k.c; this.kb = Math.max(this.kb, k.h * (OPT.shk ?? 1)); this.heat = Math.min(1.6, this.heat + k.b);
    if (!p.car) this.brass(p, w); if (this.n > 14 && this.n % 6 === 0 && !p.car) { const o = muzzle(p); FX.smoke(o.x, o.y, o.z, 1, .75, .3); }
  },
  brass(p, w) { if (w === 'revolver' || w === 'rpg' || OPT.hi === false && chance(.5)) return; const C = Math.cos(p.h), S = Math.sin(p.h), v = rnd(1.4, 2.4), c = w === 'shotgun' ? [.85, .2, .12] : [.95, .74, .3]; FX.add(FX.b, p.x + S * .35 - C * .2, p.y + 1.4, p.z + C * .35 + S * .2, -C * v + rnd(-.3, .3), rnd(1.6, 2.6), S * v + rnd(-.3, .3), .55, w === 'shotgun' ? .1 : .065, .06, ...c, 1, 11); if (chance(.3)) setTimeout(() => snd.tone(rnd(2600, 3900), .05, .018 * snd.vol(p), 'triangle'), rnd(320, 480)); },
  mul() { return 1 + this.heat * 1.5; },
  update(dt) {
    if (G.time - this.t > .11) { const f = 1 - Math.exp(-dt * 7), u = this.up * f, s = this.side * f; if (Math.abs(inp.dy) + Math.abs(inp.dx) > 6) { this.up *= .7; this.side *= .7; } else { CAM.pitch -= u; CAM.yaw -= s; } this.up -= u; this.side -= s; this.heat = Math.max(0, this.heat - dt * 2.4); } this.kb = damp(this.kb, 0, 13, dt); this.dot();
    this.lost(dt); for (const p of G.peds) if (p.sup > 0) p.sup = Math.max(0, p.sup - dt * .55);
  },
  dot() { const v = Math.round(this.heat * 10) / 10; if (v === this.dv) return; this.dv = v; $('cross').style.setProperty('--b', (v * 9).toFixed(0) + 'px'); },
  /* ---------- попадания ---------- */
  foe: p => p.st !== 'dead' && !p.friend && !p.god && !p.riding && !p.held && p.mode !== 'swim' && !p.sit && !p.tcar,
  big: p => p.boss || p.stunless || p.hp > 170,
  react(p, e, dir, from, w) {
    if (!this.foe(p) || !p.b) return; const y = e.y - p.y, S = Math.sin(p.h), C = Math.cos(p.h), l = (e.x - p.x) * C - (e.z - p.z) * S, d = dist2(p, from.pos ? from.pos() : from), big = this.big(p), hv = w === 'rifle' || w === 'revolver' || w === 'shotgun' && d < 9;
    for (let i = 0; i < 2; i++) FX.add(FX.b, e.x, e.y, e.z, -dir.x * rnd(.5, 1.6) + rnd(-.5, .5), rnd(.2, 1.2), -dir.z * rnd(.5, 1.6) + rnd(-.5, .5), .3, .12, .3, .45, .07, .05, .55, 5);
    if (big || p.st !== 'fight' && p.st !== 'arrest' && p.st !== 'flee') return; p.pain = Math.min(3, (p.pain || 0) + (hv ? 1.2 : .45)); const now = G.time;
    if (y < .78 && !p.duck) { p.limp = now + 7; if (p.pain > 1 && !(p.fell > now)) this.fall(p, dir, 1.6); }
    else if (hv && !(p.fell > now) && (w !== 'revolver' || chance(.5))) this.fall(p, dir, w === 'shotgun' ? 4.2 : 3);
    else if (!(p.flT > now)) { p.flT = now + .9; p.cd = Math.max(p.cd || 0, .45); p.vx += dir.x * 1.6; p.vz += dir.z * 1.6; if (Math.abs(l) > .17 && y > .85 && y < 1.45) { p.armh = now + 6; if (from === player && WEAP[p.w].range > 5 && !M.cur && p.hp < 40 && chance(.3)) this.disarm(p); } }
    if (from === player && now > this.said && chance(.35)) { this.said = now + 4; p.say(pick(p.limp > now ? ['My leg!', 'I can\'t run!'] : p.team === 'cop' ? ['I\'m hit!', 'They got me!', 'I need a medic!'] : ['Ow! He got me!', 'That hurts!', 'I\'ve been shot!'])); }
  },
  fall(p, dir, v) { p.fell = G.time + 5; if (p.tc) TAC.stop(p); p.mode = 'down'; p.dn = .35; p.vx = dir.x * v; p.vz = dir.z * v; },
  disarm(p) { const w = p.w; pickup(w, p.x + .7, p.z + .3, Math.ceil((AMMO[w] || 10) * .6), 40, { y: p.y + 1 }); p.setW('fist'); if (p.tc) TAC.stop(p); p.st = 'flee'; p.fl = 10; p.h = Math.atan2(p.x - player.x, p.z - player.z); snd.crash(4, p); p.say('My arm!'); },
  // враг из задания застрял за стеной или воротами и давно не видит игрока: выводим его на открытое место
  lt: 0, lost(dt) {
    if ((this.lt -= dt) > 0) return; this.lt = 1; if (!M.cur || G.cut || IN.cur || player.dead) return; const P = player.pos(); for (const p of G.peds) {
      if (p.st !== 'fight' || !p.mk || p.friend || p.god || p.hold || p.riding || p.sit || p.tcar || p.held || this.big(p) || p.target && p.target !== player || Math.abs(p.y - P.y) > 5) { p.lz = 0; continue; } const d = dist2(p, P); if (d > 60 || !blocked(p.x, p.y + 1.5, p.z, P.x, P.y + 1.2, P.z)) { p.lz = 0; continue; }
      if (!p.lz) { p.lx = p.x; p.ly = p.z; } p.lz = (p.lz || 0) + 1; if (Math.hypot(p.x - p.lx, p.z - p.ly) > 7) { p.lz = 0; continue; } if (p.lz < 14) continue;
      for (let i = 0; i < 24; i++) { const a = CAM.yaw + Math.PI + rnd(-1.9, 1.9), r = rnd(9, 18), x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r, y = groundAt(x, z, P.y + 1); if (Math.abs(y - P.y) > 2 || y < SEA + .2 || !PK_.free(x, y, z) || !TAC.clear(P.x, P.y, P.z, x, z)) continue; if (p.tc) TAC.stop(p); p.x = x; p.z = z; p.y = y; p.vx = p.vz = 0; p.lz = 0; p.h = a + Math.PI; p.say('There you are!'); break; }
    }
  },
  // пули рядом: прижимается к земле, выглядывать страшно, целится хуже
  near(o, dir, max, from) { if (from !== player) return; for (const p of G.peds) { if (p.st !== 'fight' || p.friend || p === from) continue; const dx = p.x - o.x, dy = p.y + 1.1 - o.y, dz = p.z - o.z, t = dx * dir.x + dy * dir.y + dz * dir.z; if (t < 2 || t > max + 2) continue; if (Math.hypot(dx - dir.x * t, dy - dir.y * t, dz - dir.z * t) > 1.5) continue; p.sup = Math.min(1.5, (p.sup || 0) + .22); if (p.sup > .8 && p.tc?.m === 'peek' && !this.big(p)) { p.tc.m = 'hide'; p.tc.t = rnd(1, 2); if (chance(.3)) TAC.say(p, ['Pinned down! Can\'t peek out!', 'Can\'t raise my head!', 'He\'s got us pinned!']); } } }
};
{
  const at = player.attack; player.attack = function () { const cd = this.cd, w = this.car ? this.inv.smg > 0 ? 'smg' : this.inv.pistol > 0 ? 'pistol' : 'revolver' : this.w, n = this.inv[w]; at.call(this); if (this.cd !== cd && GUN.K[w] && (this.inv[w] | 0) < n) GUN.shot(w); };
  const fr = fireRay; fireRay = function (from, o, dir, w) { const r = fr(from, o, dir, w); GUN.near(o, dir, Math.hypot(r.e.x - o.x, r.e.y - o.y, r.e.z - o.z), from); if (r.what instanceof Ped) GUN.react(r.what, r.e, dir, from, w); return r; }; // eslint-disable-line no-func-assign
  const sh = shoot; shoot = function (from, t, acc = .5) { const k = 1 - Math.min(1, from.sup || 0) * .45 - (from.armh > G.time ? .3 : 0); return sh(from, t, acc * Math.max(.3, k)); }; // eslint-disable-line no-func-assign
  const sp = CBT.spread; CBT.spread = function (wp) { return sp.call(this, wp) * GUN.mul(); };
  // раненый в ногу не бегает
  const co = Ped.prototype.combat; Ped.prototype.combat = function (dt) { const v = co.call(this, dt); if (this.pain > 0) this.pain = Math.max(0, this.pain - dt * .4); return this.limp > G.time && v > 0 ? Math.min(v, 1.9) : v; };
  const uc = updateCam; updateCam = function (dt) { if (G.on && !G.cut) GUN.update(dt); uc(dt); if (GUN.kb > .002 && G.on && !G.cut && !WPN.sc) { const f = CAM.dir(); cam.position.addScaledVector(f, -GUN.kb); } }; // eslint-disable-line no-func-assign
  const ps = pose; pose = function (p, dt) { ps(p, dt); if (p.limp > G.time && p.b && p.sp > .3 && !p.mode) { const q = Math.max(0, Math.sin(p.ph || 0)); p.b.root.rotation.z += q * .13; p.b.root.position.y -= q * .05; p.b.torso.rotation.x += .16; } }; // eslint-disable-line no-func-assign
  /* ---------- голос каждого ствола: щелчок, тело, низ и эхо улицы ---------- */
  const V = { pistol: [.09, 5200, .55, 210, 70, .1, .34, .3], revolver: [.2, 3600, .9, 120, 38, .24, .6, .75], smg: [.065, 4600, .5, 165, 65, .07, .3, .16], shotgun: [.3, 2300, 1.1, 92, 32, .3, .7, .8], mg: [.1, 3000, .75, 112, 45, .11, .48, .26], rifle: [.24, 4200, 1.15, 78, 28, .32, .75, 1.1] };
  snd.shot = function (w, pos) {
    if (!this.ctx) return; const s = V[w] || V.pistol, v = this.vol(pos), j = rnd(.94, 1.06), t = this.ctx.currentTime; if (v < .01) return; const far = pos && v < .3; if (!far) this.noise(.022, 9000, s[2] * .8, pos, 'highpass'); this.noise(s[0], s[1] * j * (far ? .4 : 1), s[2], pos); this.tone(s[3] * j, s[5], s[6] * v, 'triangle', s[4]); if (!far) this.tone(s[3] * 2.1 * j, s[5] * .5, s[6] * .3 * v, 'square', s[4] * 1.5);
    if (t > (this.eT || 0)) { this.eT = t + .12; const d = IN.cur ? .05 : .13; setTimeout(() => this.noise(s[7] * (IN.cur ? .5 : 1), 900, s[2] * (IN.cur ? .3 : .2), pos), d * 1000); }
    if (!pos && w === 'shotgun') setTimeout(() => { this.noise(.05, 2600, .3, null, 'bandpass'); setTimeout(() => this.noise(.06, 1900, .34, null, 'bandpass'), 130); }, 330); if (!pos && w === 'rifle') setTimeout(() => { this.noise(.04, 3400, .25, null, 'bandpass'); setTimeout(() => this.noise(.05, 2200, .3, null, 'bandpass'), 210); }, 420);
  };
}
