'use strict';
/* Сложность и контрольные точки. Повтор идёт с точки: генератор задания проматывается (CP.fast), пока не дойдёт до cp(n) */
const DIFN = ['easy', 'normal', 'hard'];
const DIF = {
  get k() { return OPT.dif ?? 1; }, get hurt() { return [.55, 1, 1.4][this.k]; }, get timer() { return [.72, 1, 1.12][this.k]; }, get pay() { return [1, 1, 1.25][this.k]; }, get race() { return [.9, 1, 1.05][this.k]; },
  set(k) { OPT.dif = k; store.set('opt', OPT); },
  // на лёгкой здоровье само поднимается до половины
  tick(dt) { if (!this.k && !player.dead && player.hp < 50 && G.time - (player.lastHit || 0) > 5) player.hp = Math.min(50, player.hp + dt * 6); },
  tip(m) { if (this.last !== m.id) { this.last = m.id; this.n = 0; } if (++this.n === 3 && this.k) setTimeout(() => toast('Tough going? There is an easy mode in the pause settings', 'hint', 8), 4500); },
  ask(go) { const o = (k, t, d) => { const p = document.createElement('p'); p.textContent = d; return [[t, '', () => { this.set(k); closeMenu(); go(); }], p]; }; openMenu('How do you want to play?', 'You can change the difficulty at any time in the settings.', [...o(0, 'Easy', 'Enemies hit softer, you get more time, and health slowly comes back.'), ...o(1, 'Normal', 'The way it was meant to be.'), ...o(2, 'Hard', 'Enemies are meaner and the clock runs faster, but missions pay a quarter more.')], 'Back'); $('ml').querySelectorAll('button')[1].focus({ preventScroll: true }); }
};
const CP = { at: 0, n: 0, fast: false, pos: null, start(at) { this.at = at; this.n = at; this.fast = at > 0; if (!at) this.pos = null; } };
// контрольная точка: o.car запоминает машину, o.sit сажает в неё
function cp(n, o = {}) {
  if (CP.fast) {
    if (n < CP.at) return; CP.fast = false; const q = CP.pos; M.timer = null; ui.bar(null); ui.race(null); $('toasts').replaceChildren(); placeP(q.x, q.y, q.z, q.h); player.safe = 2.5;
    if (o.car && q.car) { const c = o.car; c.x = q.car.x; c.y = q.car.y; c.z = q.car.z; c.h = q.car.h; c.vx = c.vz = c.vy = 0; c.sync?.(0); if (o.sit) player.enter(c); } camInit = false; return;
  }
  const c = o.car; CP.n = n; CP.pos = { x: player.x, y: player.y, z: player.z, h: player.h, car: c && { x: c.x, y: c.y, z: c.z, h: c.h } }; RETRY.before(); SAVE.mark('Checkpoint');
}
