'use strict';
/* Комфорт: плавность (PERF), помощь камере и рулю (EASY), свои клавиши (KEYS), стрелки на поворотах (TURN) */

/* ---------- плавность: игра сама следит за кадрами и по шагу убирает тяжёлое, а когда есть запас, возвращает ---------- */
const PERF = {
  L: 0, crowd: 1, sh: 1, n: 0, t: 0, t0: 0, warm: 0, good: 0, cap: 0, blk: {}, hist: [], avg: 60,
  // шаги по порядку: что меньше бросается в глаза, уходит первым
  S: [{}, { sh: 2 }, { sh: 2, fx: 1 }, { sh: 2, fx: 1, far: .8, crowd: .75 }, { sh: 3, fx: 1, far: .8, crowd: .75, res: .86 }, { sh: 3, fx: 1, far: .65, crowd: .55, res: .75 }, { sh: 4, fx: 1, far: .55, crowd: .45, res: .64 }],
  apply() {
    const s = this.S[this.L], r = Math.min(devicePixelRatio, EASE.max()); this.crowd = s.crowd || 1; this.sh = s.sh || 1; GFX.k = s.fx ?? 2; const F = Math.round((OPT.hi ? 640 : 400) * (s.far || 1)); if (WTH.F0 !== F) { scene.fog.far *= F / (WTH.F0 || F); WTH.F0 = F; }
    const k = s.res ? Math.max(s.res, Math.min(1, .86 / r)) : 1; if (k !== resK) { resK = k; R3.setPixelRatio(r * k); resize(); } // ниже ,86 от обычного экрана чёткость не падает: картинка пошла бы лесенкой
    if (this.sh < 2) R3.shadowMap.autoUpdate = true;
  },
  to(L) { this.L = clamp(L, 0, this.S.length - 1); this.apply(); this.warm = 1.2; this.n = this.t = this.good = 0; OPT.pl = this.L; store.set('opt', OPT); },
  reset() { this.L = 0; this.cap = 0; this.blk = {}; this.hist = []; this.good = this.n = this.t = 0; this.warm = 2; this.apply(); },
  tick(raw) {
    if (this.sh > 1 && OPT.hi) { R3.shadowMap.autoUpdate = false; if (++this.f % this.sh === 0) R3.shadowMap.needsUpdate = true; }
    if (!G.on || raw > .5 || !document.hasFocus() || G.menu || G.cut || IN.cur) { this.n = this.t = 0; return; } this.t0 += raw; if (this.t0 < 5) return; if (this.warm > 0) { this.warm -= raw; return; }
    this.n++; this.t += raw; if (this.t < 2.5) return; this.step(this.n / this.t); this.n = this.t = 0;
  }, f: 0,
  // раз в две с половиной секунды: сколько кадров вышло в среднем
  step(a) {
    this.avg = a; if (OPT.auto === false) return; if (this.cap && a > this.cap * 1.2) this.cap = 0; const low = this.cap ? this.cap * .84 : 50, h = this.hist;
    if (a < low) {
      this.good = 0; if (h.length && h[h.length - 1].L === this.L - 1 && a < h[h.length - 1].a * 1.05) h[h.length - 1].no = true; else if (h.length) h[h.length - 1].no = false;
      // два шага подряд ничего не дали: кадры держит само устройство (экономия заряда), красоту возвращаем
      if (h.length > 1 && h.slice(-2).every(q => q.no)) { this.cap = a; this.to(Math.max(0, this.L - 2)); this.hist = []; return; }
      if (this.up) { this.blk[this.L] = G.time + 240; this.up = false; }
      if (this.L < this.S.length - 1) { h.push({ L: this.L, a }); this.to(this.L + 1); } else if (a < 24 && OPT.hi) { OPT.hi = false; store.set('opt', OPT); applyGfx(); toast('Включил быструю графику, чтобы игра шла плавно. Вернуть можно в настройках', '', 6); }
    } else if (a > (this.cap ? this.cap * .95 : 57)) { this.up = this.up && this.good < 3; if (++this.good > 5 && this.L > 0 && !(this.blk[this.L - 1] > G.time)) { this.to(this.L - 1); this.up = true; this.hist = []; } } else this.good = 0;
  },
  hud() { const e = $('fps'); e.hidden = !OPT.fps; if (OPT.fps) setT('fps', `${Math.round(Math.min(fps, 999))} к/с${this.L ? ' · облегчение ' + this.L : ''}`); }
};

/* ---------- камера и руль ---------- */
const EASY = {
  A: [0, .55, 1], N: ['выкл', 'лёгкая', 'сильная'], get a() { return this.A[OPT.dh ?? (TOUCH ? 2 : 1)]; },
  // на скорости руль поворачивается мягче, а в середину возвращается быстро
  wheel(c) { return c.s.boat || c.s.heli || c.s.plane ? 6 : c.st * c.steer < 0 || Math.abs(c.st) < Math.abs(c.steer) ? 6 + 4 * this.a : 6 - 2.6 * this.a * clamp(c.speed / 32, 0, 1); },
  // палец на экране никогда не стоит ровно: у середины руль не трогаем
  stick(x) { if (!TOUCH || PAD.on || Math.abs(x) === 1) return x; const a = Math.abs(x); return a < .15 ? 0 : Math.sign(x) * ((a - .15) / .85) ** 1.25; },
  // 0..1: насколько крепче держать дорогу. Заодно ровняет машину вдоль улицы, если руль отпущен
  drive(c, vf, dt) { const a = this.a; if (!a || c.s.boat || c.s.sled || c.s.heli || c.s.plane) return 0; if (Math.abs(c.st) < .05 && vf > 8 && c.grounded && inCity(c.x, c.z)) { const d = angDiff(c.h, Math.round(c.h / (Math.PI / 2)) * Math.PI / 2); if (Math.abs(d) < .03) { c.h += d * Math.min(1, dt * 1.7 * a); c.yaw *= 1 - Math.min(1, dt * 3 * a); } } return a; },
  // маршрут для водителя: если почти так же близко можно доехать вперёд, назад не разворачиваем
  route(p, d) { const A = findPath(p, d), c = player.car; if (!c || !A.length) return A; const S = Math.sin(c.h), C = Math.cos(c.h), beh = q => (q.x - p.x) * S + (q.z - p.z) * C < 0; if (!beh(A[0])) return A; const a = { x: p.x + S * 38, z: p.z + C * 38 }; if (!isRoad(a.x, a.z)) return A; const B = findPath(a, d); if (!B.length || beh(B[0])) return A; const len = L => { let n = 0, o = p; for (const q of [...L, d]) { n += dist2(o, q); o = q; } return n; }; return len(B) < len(A) + 75 ? B : A; },
  // пешком: если мышь не трогают, камера не спеша заходит за спину
  follow(dt) { if (OPT.fol === false || player.sp < 1.6 || player.dead || PK_.act) return; const d = angDiff(CAM.yaw, Math.atan2(player.vx, player.vz)); if (Math.abs(d) < 2.2) CAM.yaw += d * Math.min(1, dt * (.25 + player.sp * .12) * (TOUCH || PAD.on ? .9 : .35)); CAM.pitch = damp(CAM.pitch, -.18, .7, dt); }
};

/* ---------- свои клавиши: OPT.keys = { клавиша игры: клавиша игрока }, занятые меняются местами ---------- */
const KEYS = {
  L: [['KeyW', 'Вперёд, газ'], ['KeyS', 'Назад, тормоз'], ['KeyA', 'Влево'], ['KeyD', 'Вправо'], ['ShiftLeft', 'Бежать, нитро'], ['Space', 'Прыжок, ручник'], ['KeyE', 'Действие'], ['KeyF', 'Сесть в машину, выйти'], ['KeyX', 'Пригнуться, укрытие'], ['KeyG', 'Захват'], ['KeyR', 'Перезарядка, радио'], ['KeyQ', 'Следующее оружие'], ['KeyH', 'Аптечка, клаксон'], ['KeyB', 'Телефон'], ['KeyM', 'Карта'], ['KeyJ', 'Журнал дел'], ['KeyV', 'Дальность камеры'], ['KeyC', 'Фото'], ['KeyT', 'Повторить задание'], ['KeyP', 'Пауза']],
  phys(c) { return OPT.keys?.[c] || c; },
  lab(c) { return this.nm(this.phys(c)); },
  nm(p) { return { Space: 'Пробел', ShiftLeft: 'Shift', ShiftRight: 'Shift справа', ControlLeft: 'Ctrl', ControlRight: 'Ctrl справа', AltLeft: 'Alt', AltRight: 'Alt справа', CapsLock: 'Caps Lock', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Backslash: '\\', Comma: ',', Period: '.', Slash: '/', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' }[p] || p.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num '); },
  build() { const K = OPT.keys || {}, m = {}; for (const c in K) m[K[c]] = c; for (const c in K) if (!(c in m)) m[c] = null; KB.m = m; inp.keys = {}; inp.up = {}; inp.nw = {}; },
  set(c, p) { const K = Object.assign({}, OPT.keys), old = this.phys(c), other = this.L.map(q => q[0]).find(q => q !== c && this.phys(q) === p); K[c] = p; if (other) K[other] = old; for (const k in K) if (K[k] === k) delete K[k]; OPT.keys = K; store.set('opt', OPT); this.build(); },
  // буквы в подсказках: «жми E» показываем той клавишей, что выбрал игрок
  txt(t) { if (typeof t !== 'string' || TOUCH || !OPT.keys || !Object.keys(OPT.keys).length) return t; return t.replace(/(^|[\s(«])([B-HJ-Z])(?=[\s,.:;)»!?]|$)/g, (s, a, b) => 'Key' + b in OPT.keys ? a + this.lab('Key' + b) : s); },
  // живая проверка: показывает всё, что клавиатура отдаёт прямо сейчас
  test(back) {
    const H = new Set(), o = document.createElement('div'), n = document.createElement('p'); o.className = 'ktest'; let best = 0;
    const draw_ = () => { o.replaceChildren(...[...H].map(c => { const s = document.createElement('span'); s.textContent = this.nm(c); return s; })); if (!H.size) o.textContent = 'Зажми несколько клавиш разом'; n.textContent = `Больше всего сразу: ${best}`; };
    const dn = e => { if (!n.isConnected || $('menu').hidden) return off(); if (e.code === 'Escape') return off(); e.preventDefault(); e.stopImmediatePropagation(); H.add(e.code); best = Math.max(best, H.size); draw_(); }, up = e => { e.preventDefault(); H.delete(e.code); draw_(); }, bl = () => { H.clear(); draw_(); };
    const off = () => { removeEventListener('keydown', dn, true); removeEventListener('keyup', up, true); removeEventListener('blur', bl); };
    addEventListener('keydown', dn, true); addEventListener('keyup', up, true); addEventListener('blur', bl);
    const p = document.createElement('p'); p.textContent = 'Если клавиша здесь не появляется, пока держишь другие, её не пропускает сама клавиатура. Поменяй это действие на другую клавишу.';
    openMenu('Проверка клавиш', 'Нажимай так же, как в игре.', [o, n, p, ['Назад', '', () => { off(); this.menu(back); }]]); draw_();
  },
  menu(back) {
    let w = null; const off = () => { removeEventListener('keydown', cap, true); w = null; }, rows = () => this.L.map(([c, n]) => { const b = document.createElement('button'), s = document.createElement('span'); b.textContent = n; s.textContent = this.lab(c); b.append(s); b.onclick = () => { off(); draw_(); const i = this.L.findIndex(q => q[0] === c), B = $('ml').querySelector('.keys').children[i]; B.classList.add('on'); B.lastChild.textContent = 'нажми клавишу…'; w = c; addEventListener('keydown', cap, true); }; return b; });
    const cap = e => { if (!w || $('menu').hidden) return off(); e.preventDefault(); e.stopImmediatePropagation(); const c = w; off(); if (e.code !== 'Escape' && !/^(Tab|Enter|F\d+|Meta.*|Digit\d)$/.test(e.code)) { this.set(c, e.code); snd.ctx && snd.ui(); } else if (e.code !== 'Escape') { $('mp').hidden = false; $('mp').textContent = 'Эта клавиша занята игрой или браузером. Выбери другую.'; } draw_(); };
    const draw_ = () => { $('ml').querySelector('.keys').replaceChildren(...rows()); }, d = document.createElement('div'); d.className = 'keys';
    openMenu('Клавиши', 'Нажми на строку, потом на новую клавишу. Если она занята, действия поменяются местами.', [d, ['Проверка клавиш', 'сколько нажатий видно разом', () => { off(); this.test(back); }], ['Вернуть как было', '', () => { off(); OPT.keys = null; store.set('opt', OPT); this.build(); draw_(); }], ['Назад', '', () => { off(); back(); }]]); draw_();
  }
};
KEYS.build();

/* ---------- стрелки на поворотах: по маршруту на карте ---------- */
const TURN = {
  t: 0, c: null, m: null,
  // ближайший поворот по пути: {x, z, d, s: 1 налево, -1 направо, out: курс после поворота} или разворот
  find() {
    const c = player.car, P = NAV.path, D = NAV.dest(); if (!c || !P || !P.length || !D || c.s.boat || c.s.heli || c.s.plane || !c.grounded && c.air > 1) return null;
    const L = [{ x: c.x, z: c.z }, ...P, D].filter((q, i, A) => !i || Math.hypot(q.x - A[i - 1].x, q.z - A[i - 1].z) > 5), h = (a, b) => Math.atan2(b.x - a.x, b.z - a.z); if (L.length < 2) return null; const h0 = h(L[0], L[1]), l0 = dist2(L[0], L[1]);
    if (l0 > 22 && Math.abs(angDiff(c.h, h0)) > 2.2) return { back: true, d: 0, s: angDiff(c.h, h0) > 0 ? 1 : -1 };
    let d = l0; for (let i = 1; i < L.length - 1 && d < 170; i++) { const a = i === 1 && l0 < 26 ? c.h : h(L[i - 1], L[i]), out = h(L[i], L[i + 1]), q = angDiff(a, out); if (Math.abs(q) > .62 && dist2(L[i], L[i + 1]) > 8) return { x: L[i].x, z: L[i].z, d, s: Math.sign(q), a, out, sharp: Math.abs(q) > 2.2 }; d += dist2(L[i], L[i + 1]); } return null;
  },
  mesh() {
    if (this.m) return this.m; const T = s => { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d'); g.fillStyle = 'rgba(16,48,45,.82)'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#ffc93c'; for (let i = 0; i < 3; i++) { const x = 84 + i * 144; g.beginPath(); for (const [a, b] of [[-46, 22], [6, 22], [58, 80], [6, 138], [-46, 138], [6, 80]]) g.lineTo(x + a * s + (s < 0 ? 56 : 0), b); g.closePath(); g.fill(); } const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
    this.tx = { 1: T(-1), '-1': T(1) }; const m = this.m = new THREE.Mesh(new THREE.PlaneGeometry(8, 2.5), new THREE.MeshBasicMaterial({ map: this.tx[1], transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); m.renderOrder = 60; m.visible = false; scene.add(m); return m;
  },
  update(dt) {
    if ((this.t -= dt) <= 0) { this.t = .12; const q = OPT.arr === false || G.cut || IN.cur ? null : this.find(), e = $('nav'); this.c = q; e.hidden = !q; if (q) { const m = Math.max(10, Math.round(q.d / 10) * 10); e.className = q.back ? 'back' : q.s > 0 ? 'left' : 'right'; setT('navt', q.back ? 'Развернись' : q.d < 14 ? q.s > 0 ? 'Налево' : 'Направо' : m + ' м'); } }
    const q = this.c, m = this.mesh(), near = q && !q.back && q.d < 110; m.visible = !!near && !PHOTO.on; if (near) { const o = 11, y = groundAt(q.x, q.z, player.pos().y + 6); m.position.set(q.x + Math.sin(q.a) * o, y + 4.6, q.z + Math.cos(q.a) * o); m.rotation.y = q.a + Math.PI; m.material.map = this.tx[q.s]; m.material.opacity = (.7 + .3 * Math.sin(G.time * 6)) * clamp((110 - q.d) / 20, 0, 1); }
  }
};

{
  const nav = document.createElement('div'); nav.id = 'nav'; nav.hidden = true; nav.innerHTML = '<svg viewBox="0 0 48 48"><path d="M17 44V24q0-7 7-7h8M25 7l11 10-11 10"/></svg><b id="navt"></b>'; $('hud').append(nav); const f = document.createElement('div'); f.id = 'fps'; f.hidden = true; document.body.append(f);
  $('tl').append($('toasts')); // короткие сообщения живут в левом столбце, а не посреди дороги
  const st = step; step = dt => { st(dt); if (G.on) TURN.update(dt); }; const h = hud; hud = dt => { h(dt); PERF.hud(); };
  const ag = applyGfx; applyGfx = () => { ag(); PERF.reset(); };
  const bg = begin; begin = f => { bg(f); if (OPT.auto !== false && OPT.pl) { PERF.L = clamp(OPT.pl, 0, 6); PERF.apply(); } PERF.t0 = 0; };
  const so = setObj; setObj = (t, p, s) => so(KEYS.txt(t), p, s); const hl = helpList; helpList = () => { const d = hl(); if (OPT.keys && !TOUCH && !PAD.on) for (const e of d.querySelectorAll('dt')) e.textContent = KEYS.txt(e.textContent); return d; };
}
