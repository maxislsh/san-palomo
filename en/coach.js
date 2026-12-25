'use strict';
/* Первые шаги: подсказка по одной, прямо когда нужна, и гаснет, как только получилось.
   На телефоне мигает та самая кнопка. S: { id, w когда показать, d получилось?, t текст, b кнопка на экране } */
const COACH = {
  el: null, cur: null, t: 0, ok: 0, gap: 1, a: {}, btn: null,
  get sv() { return G.ev.co || (G.ev.co = {}); },
  K: c => `[${KEYS.lab(c)}]`,
  // идёт ли обучение: первые задания, подсказки не выключены
  live() { return G.on && !G.cut && !G.menu && !player.dead && !BM.on && !IN.cur && OPT.tips !== false && !PHOTO.on; },
  S: () => {
    const p = player, c = p.car, T = TOUCH, K = COACH.K, A = COACH.a, new_ = !M.done.m4, foes = R => G.peds.some(q => q.team === 'jack' && q.st === 'fight' && dist2(q, p) < R), gun = p.armed() && MAGS[p.w], w = OPT.whl || 0; return [
      { id: 'walk', w: new_ && !c, d: () => COACH.way > 5, t: T ? 'Drag with your left thumb to walk' : `${K('KeyW')} ${K('KeyA')} ${K('KeyS')} ${K('KeyD')} to walk`, b: 'stick' },
      { id: 'look', w: new_ && !c, d: () => COACH.turn > .7, t: T ? 'Drag with your right thumb to look around' : 'Move the mouse to look around' },
      { id: 'run', w: new_ && !c && M.obj?.p && dist2(M.obj.p, p) > 14, d: () => !p.car && p.sp > 5.5, t: T ? 'Push the stick all the way to run' : `Hold ${K('ShiftLeft')} to run`, b: 'stick' },
      { id: 'car', w: new_ && !c && nearCar(), d: () => !!p.car, t: T ? 'Tap the car button to get in' : `${K('KeyF')} to get in the car`, b: 'tCar' },
      { id: 'gas', w: new_ && c && !c.s.boat, d: () => p.car?.vf > 9, t: T ? OPT.ag === false || OPT.ag === 0 ? 'Hold Gas' : 'Hold Gas. Double-tap and it stays on by itself' : `Hold ${K('KeyW')} for gas`, b: 'tGas' },
      { id: 'steer', w: new_ && c && c.vf > 5, d: () => COACH.steer > .8, t: T ? w === 2 ? 'Tilt your phone to steer' : w === 1 ? 'The arrows on the left steer' : 'Slide your left thumb sideways to steer' : `${K('KeyA')} ${K('KeyD')} to steer. Ease off before a corner`, b: w === 0 ? 'stick' : null },
      { id: 'brake', w: new_ && c && c.vf > 12 && COACH.sv.steer, d: () => p.car && p.car.thr < 0 && p.car.vf > 1, t: T ? 'Tap Brake before a corner' : `Press ${K('KeyS')} before a corner to brake`, b: 'tBrake' },
      { id: 'hand', w: new_ && c && !c.s.bike && c.vf > 11 && COACH.sv.brake && A.drv > 25, d: () => p.car?.hb && p.car.speed > 5, t: T ? 'Handbrake and steering: a sliding turn' : `${K('Space')} and steering: a sliding turn`, b: 'tHand' },
      { id: 'map', w: M.done.m1 && new_ && !M.cur, d: () => BM.on, t: T ? 'Tap the round map: it has markers and routes' : `${K('KeyM')} for the big map`, b: 'mapbtn' },
      { id: 'hit', w: new_ && !c && !p.armed() && foes(9), d: () => A.hit > 2, t: T ? 'Hit with the button on the right: you turn to the enemy by yourself' : 'Left mouse button to hit', b: 'tFire' },
      { id: 'shot', w: !c && gun && foes(35), d: () => A.shot > 4, t: T ? 'Hold fire: the aim finds the enemy. Shoot in short bursts' : 'Right button aims, left shoots. Short bursts are more accurate', b: 'tFire' },
      { id: 'cov', w: !c && gun && foes(35) && A.shot > 8 && G.time - (p.lastHit || -99) < 6, d: () => CBT.cr, t: T ? 'You\'re being hit! The down arrow puts you in cover' : `You're being hit! ${K('KeyX')} puts you in cover`, b: 'tCov' },
      { id: 'rel', w: !c && gun && CBT.left(p.w) < CBT.size(p.w) * .35 && (p.inv[p.w] | 0) > CBT.left(p.w), d: () => CBT.rl > 0, t: T ? 'The round arrow reloads' : `${K('KeyR')} to reload`, b: 'tRel' },
      { id: 'cops', w: G.stars > 0 && !G.maxStars, d: () => !G.stars, t: 'You\'re wanted. Get out of sight: turn a corner or into a yard' },
      { id: 'tune', w: T && M.done.m1 && !M.cur && !c && COACH.sv.map, d: () => A.tune, t: 'Buttons feel awkward? Tap here to place them your way', go: () => { A.tune = 1; SETT.tch(); } }
    ];
  },
  way: 0, turn: 0, steer: 0,
  box() { if (this.el) return this.el; const e = this.el = document.createElement('button'); e.id = 'coach'; e.type = 'button'; e.hidden = true; e.onclick = () => { const s = this.cur; if (s?.go) s.go(); }; $('prompt').parentNode.append(e); return e; },
  say(s) {
    const e = this.box(); if (this.cur?.id === s?.id && this.tx === s?.t) return; this.cur = s; this.tx = s?.t; this.btn?.classList.remove('pulse'); this.btn = null; if (!s) { e.hidden = true; return; } e.className = s.go ? 'go' : ''; e.replaceChildren(...s.t.split(/(\[[^\]]+\])/).filter(Boolean).map(q => { if (q[0] !== '[') return document.createTextNode(q); const k = document.createElement('kbd'); k.textContent = q.slice(1, -1); return k; })); e.hidden = false; if (s.b && (TOUCH || s.b === 'mapbtn')) { this.btn = $(s.b); this.btn?.classList.add('pulse'); }
  },
  done(s) { this.sv[s.id] = 1; const e = this.box(); this.btn?.classList.remove('pulse'); this.btn = null; e.className = 'ok'; this.cur = null; this.tx = null; this.ok = .8; this.gap = .7; snd.tone(880, .09, .06, 'triangle'); },
  update(dt) {
    const p = player, A = this.a; if (!this.live()) { if (this.cur && !(this.cur.id === 'map' && BM.on)) this.say(null); else if (this.cur) this.done(this.cur); if (this.ok > 0) { this.ok = 0; this.box().hidden = true; } return; }
    if (!p.car) this.way += p.sp * dt; else { A.drv = (A.drv || 0) + (p.car.speed > 4 ? dt : 0); this.steer += p.car.speed > 4 ? Math.abs(p.car.st) * dt : 0; } const y = CAM.yaw; if (!p.car && CAM.mt > 0) this.turn += Math.abs(angDiff(this.y0 ?? y, y)); this.y0 = y;
    if (this.ok > 0) { if ((this.ok -= dt) <= 0) this.box().hidden = true; return; } if ((this.t -= dt) > 0) return; this.t = .15; const V = this.sv, L = this.L_ = this.S();
    for (const s of L) if (!V[s.id] && this.cur?.id !== s.id && s.id !== 'map' && s.id !== 'cops' && s.d()) V[s.id] = 1; // умеет и без подсказки
    if (this.cur) { const s = L.find(q => q.id === this.cur.id); this.ct += .15; if (s.d()) return this.done(this.cur); if (!s.w) { if ((this.off = (this.off || 0) + .15) > .6) this.say(null); return; } this.off = 0; if (this.ct > 16) { V[s.id] = 1; this.say(null); this.gap = 4; } return; }
    if ((this.gap -= .15) > 0) return; const s = L.find(q => q.w && !V[q.id]); if (s) { this.ct = 0; this.off = 0; this.say(s); }
  }
};
{
  const st = step; step = dt => { st(dt); if (G.on) COACH.update(dt); }; // eslint-disable-line no-func-assign
  const at = player.attack; player.attack = function () { const cd = this.cd; at.call(this); if (this.cd !== cd && this.cd > 0 && !this.car) COACH.a[this.armed() ? 'shot' : 'hit'] = (COACH.a[this.armed() ? 'shot' : 'hit'] || 0) + 1; };
  const bg = begin; begin = f => { COACH.a = {}; COACH.way = COACH.turn = COACH.steer = 0; bg(f); if (!M.done.m2) LIFE.ev = 280; if (M.done.m4) for (const k of ['walk', 'look', 'run', 'car', 'gas', 'steer', 'brake', 'hand', 'map', 'hit', 'shot', 'rel', 'cops']) COACH.sv[k] = 1; }; // eslint-disable-line no-func-assign
}
