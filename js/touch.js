'use strict';
/* Телефон: свои места и размер кнопок (LAY), руль на выбор и газ без удержания (WHL), отдача в руке (HAP) */

/* ---------- вибрация: Android умеет сам, на айфоне щёлкает только переключатель iOS ---------- */
const HAP = {
  t: 0, sh: 0, hp: 100, get on() { return TOUCH && OPT.hap !== false; },
  ios: null, init() { if (!TOUCH || navigator.vibrate) return; const l = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; l.append(i); l.setAttribute('aria-hidden', 'true'); l.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;pointer-events:none'; document.body.append(l); this.ios = l; },
  go(ms) { if (!this.on || performance.now() < this.t) return; this.t = performance.now() + Math.max(60, ms * 1.5); try { if (navigator.vibrate) navigator.vibrate(Math.round(ms)); else this.ios?.click(); } catch (e) { } },
  // удары, взрывы и выстрелы уже трясут камеру: по ней и меряем
  tick() { const s = G.shake || 0, d = s - this.sh; this.sh = s; if (G.cut || G.menu) return; if (d > .045) this.go(clamp(d * 130, 9, 90)); else if (player.hp < this.hp - 3) this.go(35); this.hp = player.hp; }
};
HAP.init();

/* ---------- руль ---------- */
const WHL = {
  N: ['стик', 'стрелки', 'наклон телефона'], l: 0, r: 0, gas: false, tap: 0, a: null, z: null, v: 0, ask: false,
  get mode() { return OPT.whl | 0; },
  // стрелки и наклон рулят машинами, мотоциклами и катерами. В небе остаётся стик
  get act() { const c = player.car; return TOUCH && !PAD.on && this.mode > 0 && !!c && !c.s.heli && !c.s.plane; },
  read(e) { const b = e.beta, g = e.gamma; if (b === null || g === null) return; const o = (screen.orientation?.angle ?? window.orientation ?? 0) | 0, D = Math.PI / 180, B = b * D, C = g * D; // где низ, если смотреть на экран
    const gx = Math.cos(B) * Math.sin(C), gy = -Math.sin(B), q = o * D, x = gx * Math.cos(q) - gy * Math.sin(q), y = gx * Math.sin(q) + gy * Math.cos(q); if (Math.hypot(x, y) < .25) return; this.a = Math.atan2(x, -y) / D; this.at = performance.now(); if (this.z === null) this.z = clamp(this.a, -25, 25); },
  tilt() { if (this.a === null) return 0; let d = ((this.a - this.z + 540) % 360) - 180; const m = Math.abs(d), f = 30 / (OPT.ts ?? 1); return m < 2.5 ? 0 : Math.sign(d) * Math.min(1, (m - 2.5) / (f - 2.5)) ** 1.15; },
  async start() { if (this.ask) return true; try { const D = window.DeviceOrientationEvent; if (!D) return false; if (D.requestPermission && await D.requestPermission() !== 'granted') return false; addEventListener('deviceorientation', e => this.read(e)); return this.ask = true; } catch (e) { return false; } },
  async set(m, cb) { OPT.whl = m; SETT.save(); this.look(); if (m === 2) { this.z = null; const ok = await this.start(); await new Promise(f => setTimeout(f, 500)); if (!ok || this.a === null) { OPT.whl = 1; SETT.save(); this.look(); cb?.('Телефон не дал доступ к датчику наклона. Поставил стрелки.'); return; } } cb?.(''); },
  steer() { return this.mode === 1 ? this.r - this.l : this.tilt(); },
  look() { document.body.classList.toggle('arrows', this.act && this.mode === 1); document.body.classList.toggle('tilt', this.act && this.mode === 2); },
  tick() { const k = (this.act ? this.mode : 0) + (player.car ? 10 : 0); if (k !== this.k) { if (k > 10 && this.k < 10) { this.z = this.a === null ? null : clamp(this.a, -25, 25); if (this.mode === 2 && !this.ask) toastOnce('tilt', 'Коснись экрана: телефон спросит доступ к наклону'); } this.k = k; this.look(); this.l = this.r = 0; } if (this.gas && (!player.car || inp.tBrake || inp.tHand || G.cut || player.dead || player.car.s.heli || player.car.s.plane)) this.lock(false); },
  // двойное касание: газ остаётся нажатым, пока не тронешь тормоз, ручник или сам газ
  lock(v) { if (this.gas === v) return; this.gas = v; $('tGas').classList.toggle('lock', v); inp.tGas = v; if (v) { HAP.go(20); toastOnce('gas', 'Газ держится сам. Сбросить: коснись газа, тормоза или ручника'); } },
  press() { const n = performance.now(); if (this.gas) { this.lock(false); this.tap = 0; this.off = true; inp.tGas = false; return; } if (OPT.ag !== false && n - this.tap < 330) { this.lock(true); this.tap = 0; } else this.tap = n; },
  up() { if (this.gas) inp.tGas = true; }
};
{ const s0 = EASY.stick.bind(EASY); EASY.stick = x => WHL.act && Math.abs(x) < .99 ? WHL.steer() : s0(x); }

/* ---------- свои места кнопок ---------- */
const LAY = {
  F: ['stick', 'tFire', 'tJump', 'tCov', 'tCar', 'tRel', 'tPhone', 'tPause'], C: ['stick', 'tL', 'tR', 'tGas', 'tBrake', 'tHand', 'tFire', 'tCar', 'tTrick', 'tRadio', 'tPhone', 'tPause'], on: false, car: false, sel: null, d: null,
  key(car = this.on ? this.car : !!player.car) { return (innerWidth > innerHeight ? 'l' : 'p') + (car ? 'c' : 'f'); },
  apply() { if (!TOUCH) return; const k = this.key(); this.k0 = k + innerWidth; const S = OPT.lay?.[k] || {}; for (const id of new Set([...this.F, ...this.C])) { const e = $(id), q = S[id]; if (!e) continue; e.style.translate = q ? `${q[0] * innerWidth}px ${q[1] * innerHeight}px` : ''; e.style.scale = q && q[2] !== 1 ? String(q[2]) : ''; } },
  tick() { if (this.k0 !== this.key() + innerWidth) this.apply(); },
  put(id, x, y, s) { const L = OPT.lay = Object.assign({}, OPT.lay), k = this.key(); L[k] = Object.assign({}, L[k], { [id]: [x, y, s] }); this.apply(); },
  get(id) { return OPT.lay?.[this.key()]?.[id] || [0, 0, 1]; },
  open(back) {
    this.back = back; this.on = true; this.car = !!player.car; this.cl = document.body.className; $('menu').hidden = true; if (!this.e) this.build(); this.e.hidden = false; $('touch').hidden = false; this.mode(this.car);
    this.h = v => { if (this.e.contains(v.target)) return; v.preventDefault(); v.stopPropagation(); this.drag(v); }; for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) document.addEventListener(n, this.h, { capture: true, passive: false });
  },
  mode(car) { this.car = car; this.pick(null); const c = document.body.classList; c.add('lay'); c.toggle('incar', car); c.toggle('inbike', car); c.toggle('mag', !car); c.toggle('arrows', car && this.w1()); this.e.querySelector('.f').classList.toggle('on', !car); this.e.querySelector('.c').classList.toggle('on', car); this.apply(); },
  w1() { return WHL.mode === 1; },
  build() {
    const e = this.e = document.createElement('div'); e.id = 'layed'; e.innerHTML = '<p>Веди кнопку пальцем. Коснись, чтобы изменить размер.</p><div><button class="f">Пешком</button><button class="c">В машине</button></div><label hidden><span>Размер</span><input type="range" min=".6" max="1.7" step=".05"></label><div><button class="z">Вернуть как было</button><button class="ok">Готово</button></div>'; document.body.append(e);
    e.querySelector('.f').onclick = () => this.mode(false); e.querySelector('.c').onclick = () => this.mode(true); e.querySelector('.z').onclick = () => { const L = Object.assign({}, OPT.lay); delete L[this.key()]; OPT.lay = L; this.pick(null); this.apply(); }; e.querySelector('.ok').onclick = () => this.close(); e.querySelector('input').oninput = v => { if (!this.sel) return; const q = this.get(this.sel); this.put(this.sel, q[0], q[1], +v.target.value); this.keep(this.sel); };
  },
  pick(id) { if (this.sel) $(this.sel).classList.remove('sel'); this.sel = id; const l = this.e.querySelector('label'); l.hidden = !id; if (id) { $(id).classList.add('sel'); l.lastChild.value = this.get(id)[2]; } },
  // кнопка не уходит за край экрана
  keep(id) { const r = $(id).getBoundingClientRect(), q = this.get(id), m = 4; let x = 0, y = 0; if (r.left < m) x = m - r.left; else if (r.right > innerWidth - m) x = innerWidth - m - r.right; if (r.top < m) y = m - r.top; else if (r.bottom > innerHeight - m) y = innerHeight - m - r.bottom; if (x || y) this.put(id, q[0] + x / innerWidth, q[1] + y / innerHeight, q[2]); },
  drag(v) {
    const t = v.changedTouches[0]; if (v.type === 'touchstart') { if (this.d) return; let b = null, bd = 1e9; for (const id of this.car ? this.C : this.F) { const e = $(id); if (!e || !e.offsetWidth) continue; const r = e.getBoundingClientRect(), d = Math.hypot(t.clientX - r.left - r.width / 2, t.clientY - r.top - r.height / 2); if (d < Math.max(30, r.width * .6) && d < bd) { bd = d; b = id; } } this.pick(b); if (b) { const q = this.get(b); this.d = { id: t.identifier, b, x: t.clientX, y: t.clientY, q }; } return; }
    const d = this.d; if (!d) return; for (const t of v.changedTouches) if (t.identifier === d.id) { if (v.type === 'touchmove') this.put(d.b, d.q[0] + (t.clientX - d.x) / innerWidth, d.q[1] + (t.clientY - d.y) / innerHeight, d.q[2]); else { this.keep(d.b); this.d = null; } }
  },
  close() { for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) document.removeEventListener(n, this.h, { capture: true }); this.pick(null); this.on = false; this.d = null; document.body.className = this.cl; this.e.hidden = true; $('touch').hidden = !G.on; AIM.b0 = null; WHL.k = null; this.apply(); SETT.save(); $('menu').hidden = false; this.back(); }
};

/* ---------- меню и подключение ---------- */
SETT.tch = function (back) {
  const re = p => this.tch(back, p), m = WHL.mode, msg = typeof arguments[1] === 'string' ? arguments[1] : ''; this.at('Телефон', msg, [['Руль', WHL.N[m], () => WHL.set((m + 1) % 3, re)], ...(m === 2 ? [this.range('Чувствительность наклона', 'ts', 1, .5, 2, .1, this.pc), ['Держу ровно: запомнить', '', () => { WHL.z = WHL.a === null ? null : clamp(WHL.a, -40, 40); re('Запомнил. Так машина едет прямо.'); }]] : []), this.flip('Двойное касание газа держит его само', 'ag', true, re), ['Свои места кнопок', OPT.lay && Object.keys(OPT.lay).some(k => Object.keys(OPT.lay[k]).length) ? 'изменены' : '', () => LAY.open(re)], ['Размер всех кнопок', EASE.SZ[OPT.btn ?? 1][0], () => { OPT.btn = ((OPT.btn ?? 1) + 1) % 3; this.save(); EASE.size(); re(); }], this.flip('Вибрация', 'hap', true, re, () => HAP.go(30))], back);
};
if (TOUCH) {
  const g = $('tGas'), h = $('tHand'), mk = (id, d, k) => { const b = document.createElement('button'); b.id = id; b.className = 'tb'; b.setAttribute('aria-label', d); b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${k}"/></svg>`; $('stick').after(b); const s = id === 'tL' ? 'l' : 'r'; b.addEventListener('touchstart', e => { e.preventDefault(); b.classList.add('on'); WHL[s] = 1; HAP.go(8); }, { passive: false }); for (const v of ['touchend', 'touchcancel']) b.addEventListener(v, e => { e.preventDefault(); b.classList.remove('on'); WHL[s] = 0; }); };
  mk('tR', 'Вправо', 'M9 4l8 8-8 8'); mk('tL', 'Влево', 'M15 4l-8 8 8 8'); h.setAttribute('aria-label', 'Ручник');
  g.addEventListener('touchstart', () => WHL.press()); for (const v of ['touchend', 'touchcancel']) g.addEventListener(v, () => WHL.up()); for (const id of ['tFire', 'tJump', 'tCar', 'tCov', 'tHand']) $(id).addEventListener('touchstart', () => HAP.go(8), { passive: true });
  // айфон отдаёт датчик только по касанию
  addEventListener('touchend', () => { if (WHL.mode === 2 && !WHL.ask && !WHL.bad && G.on) WHL.start().then(ok => { if (!ok) { WHL.bad = true; OPT.whl = 1; SETT.save(); WHL.look(); toast('Датчик наклона недоступен. Поставил стрелки'); } }); });
  const st = step; step = dt => { st(dt); if (G.on) { HAP.tick(); WHL.tick(); LAY.tick(); } };
  const ct = SETT.ctl; SETT.ctl = function (back) { ct.call(this, back); const b = [...$('ml').children].find(q => q.firstChild?.textContent === 'Размер кнопок'); if (b) { const n = document.createElement('button'); n.textContent = 'Телефон: руль, кнопки, вибрация'; n.onclick = () => { snd.ctx && snd.ui(); this.tch(() => this.ctl(back)); }; b.replaceWith(n); } };
  LAY.apply();
}
