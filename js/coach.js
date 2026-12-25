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
      { id: 'walk', w: new_ && !c, d: () => COACH.way > 5, t: T ? 'Веди левым пальцем, чтобы идти' : `${K('KeyW')} ${K('KeyA')} ${K('KeyS')} ${K('KeyD')} идти`, b: 'stick' },
      { id: 'look', w: new_ && !c, d: () => COACH.turn > .7, t: T ? 'Веди правым пальцем, чтобы осмотреться' : 'Двигай мышью, чтобы осмотреться' },
      { id: 'run', w: new_ && !c && M.obj?.p && dist2(M.obj.p, p) > 14, d: () => !p.car && p.sp > 5.5, t: T ? 'Отведи стик до упора, чтобы бежать' : `Держи ${K('ShiftLeft')}, чтобы бежать`, b: 'stick' },
      { id: 'car', w: new_ && !c && nearCar(), d: () => !!p.car, t: T ? 'Нажми кнопку с машиной, чтобы сесть' : `${K('KeyF')} сесть в машину`, b: 'tCar' },
      { id: 'gas', w: new_ && c && !c.s.boat, d: () => p.car?.vf > 9, t: T ? OPT.ag === false || OPT.ag === 0 ? 'Держи «Газ»' : 'Держи «Газ». Коснись дважды, и газ останется сам' : `Держи ${K('KeyW')}: газ`, b: 'tGas' },
      { id: 'steer', w: new_ && c && c.vf > 5, d: () => COACH.steer > .8, t: T ? w === 2 ? 'Наклоняй телефон, чтобы поворачивать' : w === 1 ? 'Стрелки слева поворачивают' : 'Левый палец в сторону: поворот' : `${K('KeyA')} ${K('KeyD')} руль. Сбрось газ перед поворотом`, b: w === 0 ? 'stick' : null },
      { id: 'brake', w: new_ && c && c.vf > 12 && COACH.sv.steer, d: () => p.car && p.car.thr < 0 && p.car.vf > 1, t: T ? 'Перед углом нажми «Тормоз»' : `Перед углом нажми ${K('KeyS')}: тормоз`, b: 'tBrake' },
      { id: 'hand', w: new_ && c && !c.s.bike && c.vf > 11 && COACH.sv.brake && A.drv > 25, d: () => p.car?.hb && p.car.speed > 5, t: T ? '«Р» и руль: разворот с заносом' : `${K('Space')} и руль: разворот с заносом`, b: 'tHand' },
      { id: 'map', w: M.done.m1 && new_ && !M.cur, d: () => BM.on, t: T ? 'Коснись круглой карты: там метки и маршруты' : `${K('KeyM')} большая карта`, b: 'mapbtn' },
      { id: 'hit', w: new_ && !c && !p.armed() && foes(9), d: () => A.hit > 2, t: T ? 'Бей кнопкой справа: к врагу повернёт само' : 'Левая кнопка мыши: удар', b: 'tFire' },
      { id: 'shot', w: !c && gun && foes(35), d: () => A.shot > 4, t: T ? 'Держи огонь: прицел сам найдёт врага. Стреляй короткими очередями' : 'Правая кнопка целиться, левая стрелять. Короткими очередями точнее', b: 'tFire' },
      { id: 'cov', w: !c && gun && foes(35) && A.shot > 8 && G.time - (p.lastHit || -99) < 6, d: () => CBT.cr, t: T ? 'Тебя ранят! Стрелка вниз прячет за укрытие' : `Тебя ранят! ${K('KeyX')} прячет за укрытие`, b: 'tCov' },
      { id: 'rel', w: !c && gun && CBT.left(p.w) < CBT.size(p.w) * .35 && (p.inv[p.w] | 0) > CBT.left(p.w), d: () => CBT.rl > 0, t: T ? 'Круглая стрелка перезаряжает' : `${K('KeyR')} перезарядить`, b: 'tRel' },
      { id: 'cops', w: G.stars > 0 && !G.maxStars, d: () => !G.stars, t: 'Тебя ищут. Скройся из виду: сверни за угол или во двор' },
      { id: 'tune', w: T && M.done.m1 && !M.cur && !c && COACH.sv.map, d: () => A.tune, t: 'Кнопки неудобные? Коснись здесь и расставь по-своему', go: () => { A.tune = 1; SETT.tch(); } }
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
