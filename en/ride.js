'use strict';
/* Характер машин: вес, тормоза, как кузов кренится, как срывается корма, коробка передач и голос мотора.
   g сцепление, y как быстро слушается руля, b тормоза, s мягкость подвески, k склонность к заносу под газом, n передач,
   v голос: [высота, хрип 0..1, глухость, громкость, рокот] */
const DRV = {
  D: { g: 1, y: 9, b: 22, s: 1, k: .3, n: 4, v: [1, .5, 1, 1, .15] },
  T: {
    sedan: { s: 1.15, t: 'An ordinary sedan: steady and predictable' },
    hatch: { g: 1.06, y: 11.5, b: 24, s: .85, k: .1, v: [1.32, .35, 1.25, .8, .05], t: 'Light and nimble: great in tight corners' },
    low: { g: .9, y: 6.6, b: 19, s: 1.9, k: .8, n: 3, v: [.72, .6, .75, 1.15, .4], t: 'Long and soft: loves to slide sideways' },
    sport: { g: 1.12, y: 12, b: 28, s: .5, k: 1.4, n: 5, v: [1.25, .8, 1.5, 1.1, .1], t: 'Mean: the tail breaks loose at full throttle, ease off in corners' },
    pickup: { g: .88, y: 6.8, b: 19, s: 1.6, k: .5, v: [.78, .55, .8, 1.1, .35], t: 'Heavy with a light rear: slides on tarmac, feels at home on sand' },
    van: { g: .8, y: 4.9, b: 16, s: 2, k: .08, v: [.66, .3, .6, 1.05, .5], t: 'Heavy: brake early and avoid sharp turns' },
    bus: { g: .74, y: 3.1, b: 12.5, s: 1.7, k: 0, n: 5, v: [.45, .25, .45, 1.25, .8], t: 'A bus: think one corner ahead' },
    police: { g: 1.05, y: 10.5, b: 26, s: .75, k: .5, n: 5, v: [.95, .7, 1.2, 1.1, .2], t: 'Reinforced: strong brakes and engine' },
    swatv: { g: .86, y: 5.4, b: 19, s: 1.3, k: .1, v: [.6, .4, .65, 1.2, .6] }, ambul: { g: .88, y: 5.8, b: 19, s: 1.6, k: .1, v: [.72, .35, .7, 1.05, .5] }, firet: { g: .78, y: 3.8, b: 15, s: 1.3, k: 0, n: 5, v: [.48, .35, .5, 1.3, .8] },
    comet: { g: 1.18, y: 14, b: 31, s: .35, k: .6, n: 6, v: [1.4, .9, 1.7, 1.1, .05], t: 'A race car: sticks to the road and screams at high revs' }, norda: { g: 1.08, y: 11, b: 26, s: .75, k: .35, n: 5, v: [1.12, .65, 1.3, 1, .1], t: 'A rally car: obedient on any road' }, mam: { g: .92, y: 6.2, b: 19, s: 1.5, k: .25, v: [.68, .6, .75, 1.2, .5], t: 'A heavy off-roader: goes anywhere, in no hurry' },
    bike: { n: 5, b: 24, v: [1.5, .7, 1.4, .8, 0] }, super: { n: 6, b: 27, v: [1.9, .8, 1.8, .8, 0] }, enduro: { n: 5, b: 22, v: [1.3, .95, 1.1, .85, .1] }
  }, c: {},
  of(c) { const k = c.type; return this.c[k] || (this.c[k] = Object.assign({}, this.D, this.T[k] || this.T[c.s.base] || (c.s.bike ? this.T.bike : 0))); },
  // машины игрока слушаются характера, остальные ездят как раньше
  me: c => c === player.car && !c.s.boat && !c.s.heli && !c.s.plane && !c.s.sled,
  // корма на полном газу: сильный мотор срывает задние колёса в повороте
  kick(c, vf, dt) { const q = this.of(c), a = clamp((vf - 5) / 5, 0, 1) * clamp((30 - vf) / 12, 0, 1), st = Math.abs(c.steer); if (c.thr < .85 || st < .35 || !a || c.s.bike) return 0; return -Math.sign(c.yaw || c.steer) * q.k * a * (st - .3) * 36 * (1 + WX.wet * .8) * (1 - EASY.a * .45) * dt; },
  /* коробка: передача по скорости, на переключении тяга на миг пропадает */
  gear(c, dt) {
    const n = this.of(c).n, v = Math.abs(c.vfNow || 0) / c.s.max, up = i => ((i + 1) / n) ** 1.25 * .97; let g = c.gr ?? 0; c.gt = Math.max(0, (c.gt || 0) - dt); if (v > up(g) && g < n - 1) { c.gr = g + 1; c.gt = .16; } else if (g > 0 && v < up(g - 1) * .8) { c.gr = g - 1; c.gt = .07; } g = c.gr ?? 0;
    const lo = g ? up(g - 1) * .72 : 0, hi = up(g), r = clamp((v - lo) / (hi - lo), 0, 1.06), spin = c.hb && c.thr > .3 ? .85 : 0; c.rp = damp(c.rp || 0, Math.max(spin, .1 + r * .9) * (c.gt > .04 ? .82 : 1), c.gt > 0 ? 26 : 12, dt);
  },
  /* кузов на пружинах: крен в повороте, клевок при торможении, приседание на разгоне */
  body(c, dt) {
    if (dt <= 0) return; const q = this.of(c), v = c.vfNow || 0, ax = clamp((v - (c.pv0 ?? v)) / dt, -30, 30), ay = clamp(c.yaw * v, -16, 16); c.pv0 = v; c.axs = damp(c.axs || 0, ax, 9, dt); const S = Math.min(dt, .033), w = 95 / (.6 + q.s * .5), z = 7.5, tr = c.grounded ? clamp(ay * .0052 * q.s, -.105, .105) : 0, tp = c.grounded ? clamp(-c.axs * .0036 * q.s, -.075, .085) : 0;
    c.rv = (c.rv || 0) + ((tr - (c.rz || 0)) * w - (c.rv || 0) * z) * S; c.rz = (c.rz || 0) + c.rv * S; c.qv = (c.qv || 0) + ((tp - (c.rx || 0)) * w - (c.qv || 0) * z) * S; c.rx = (c.rx || 0) + c.qv * S; c.body.rotation.z = c.rz + (c.ln || 0); c.body.rotation.x = c.rx + (c.hopX || 0) + (c.lp || 0);
  },
  say(c) { const t = this.T[c.type]?.t; if (!t || OPT.tips === false || G.cut) return; const S = OPT.seen || (OPT.seen = {}), k = 'v_' + c.type; if (S[k]) return; S[k] = 1; store.set('opt', OPT); toast(`${c.s.name}. ${t}`, 'hint', 6); }
};
{
  const sy = Car.prototype.sync; Car.prototype.sync = function (dt) { sy.call(this, dt); if (DRV.me(this)) { DRV.gear(this, dt); if (!this.s.bike) DRV.body(this, dt); } };
  const en = player.enter; player.enter = function (c) { en.call(this, c); if (this.car === c && DRV.me(c)) { c.pv0 = c.vf; c.rz = c.rx = c.rv = c.qv = 0; setTimeout(() => { if (player.car === c) DRV.say(c); }, 2500); } };
}
