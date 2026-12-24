'use strict';
/* Свой бизнес: касса, товар, улучшения, управляющий, поставки и налёты банд. Доход считается каждый игровой час */
PROPS_.push({ id: 'cafe', name: 'Кафе «Жирный Пеликан»', price: 3500, inc: 28, x: PLACES.burger.x + 6.5, z: PLACES.burger.z + 1 }, { id: 'works', name: 'Мастерская «Вега Моторс»', price: 4500, inc: 36, x: PLACES.garage.x - 13, z: PLACES.garage.z + 5 });
for (const p of PROPS_.slice(-2)) POINTS.push({ x: p.x, z: p.z, r: 1.1, ic: 'prop', name: p.name, need: 'm2', prop: p, open: () => menuProp(p) });
// t — когда людно, up — названия улучшений, sup — откуда и что везти
const BT = {
  laundry: { t: 'день', up: 'Новые машинки', sup: ['порошок со складов', () => [BX(8) + 22, BZ(2)]], v: 'Пена пошла' },
  hotel: { t: 'всегда', up: 'Ремонт номеров', sup: ['чистое бельё со склада', () => [BX(8), BZ(1) + 23]], v: 'Подушки взбиты' },
  club: { t: 'ночь', up: 'Свет и звук', sup: ['колонки и лимонад из порта', () => [BX(9) - 23, BZ(4)]], v: 'Басы на месте' },
  motel: { t: 'всегда', up: 'Ремонт номеров', sup: ['полотенца от прачки', () => [BX(-10), BZ(-10) + 23]], v: 'Полотенца хрустят' },
  cafe: { t: 'день', up: 'Большая кухня', sup: ['рыба от причала', () => [-40, 326]], v: 'Рыба ещё удивлена' },
  works: { t: 'день', up: 'Подъёмник и инструмент', sup: ['запчасти из порта', () => [BX(9) + 23, BZ(4) + 6]], v: 'Марко счастлив' }
};
G.biz = {};
const BIZ = {
  next: 420, def: null, V: {}, vt: 0, sum: 0,
  fresh() { G.biz = {}; this.sum = 0; this.def = null; this.next = 420; },
  // старые сохранения: купленное раньше приносило деньги само, поэтому управляющий там уже есть
  load(s) { G.biz = s.biz || {}; this.sum = s.bizs || 0; this.def = null; for (const p of PROPS_) if (G.props[p.id] && !G.biz[p.id]) G.biz[p.id] = this.make(1); },
  make: m => ({ eq: 0, ad: 0, sec: 0, st: 70, till: 0, m: m ? 1 : 0, cl: 0 }),
  own: () => PROPS_.filter(p => G.props[p.id]), of: p => G.biz[p.id] || (G.biz[p.id] = BIZ.make()),
  busy(p) { const t = BT[p.id].t, h = G.hour; return t === 'всегда' ? 1 : t === 'день' ? h > 8 && h < 20 ? 1.45 : .55 : h > 19 || h < 5 ? 1.8 : .45; },
  // обычный доход за час, без времени суток
  rate(p) { const b = this.of(p); return Math.round(p.inc * (1 + b.eq * .35 + b.ad * .2)); },
  cap(p) { return this.rate(p) * 24; }, cost: (p, k) => Math.round(p.price * { eq: .35, ad: .22, sec: .25 }[k] * (BIZ.of(p)[k] + 1) / 50) * 50, stock: p => Math.max(20, Math.round(p.inc * 12 * (100 - BIZ.of(p).st) / 100 / 10) * 10),
  // час прошёл: вернуть то, что управляющий принёс сразу
  hour(p) {
    if (!G.props[p.id]) return 0; const b = this.of(p); if (b.cl > 0) { b.cl--; if (!b.cl) toast(`${p.name}: снова открыто`); return 0; } const s = Math.round(this.rate(p) * this.busy(p) * (b.st > 0 ? 1 : .25)), was = b.st; b.st = Math.max(0, b.st - 4); if (was > 0 && !b.st) toast(`${p.name}: товар закончился, доход упал. Закажи или привези сам`, 'hint', 6);
    if (b.m) { this.sum += Math.round(s * .85); return Math.round(s * .85); } const c = this.cap(p); this.sum += Math.min(s, Math.max(0, c - b.till)); if (b.till < c && b.till + s >= c) toast(`${p.name}: касса полная, забери деньги`, 'hint', 6); b.till = Math.min(c, b.till + s); return 0;
  },
  bought(p) { G.biz[p.id] = this.make(); this.vt = 0; toast('Деньги копятся в кассе. Забирай сам или найми управляющего', 'hint', 7); },
  menu(p, far) {
    const b = this.of(p), T = BT[p.id], re = () => this.menu(p, far), up = (k, n, d) => { const v = b[k], c = this.cost(p, k), q = document.createElement('p'); q.textContent = d; return [[`${n}: ${'★'.repeat(v)}${'☆'.repeat(3 - v)}`, v > 2 ? 'максимум' : '$' + c.toLocaleString('ru-RU'), () => buy(c, () => { b[k]++; this.vt = 0; snd.fanfare(); ACH.update(9); re(); }), v > 2], q]; };
    const st = b.cl ? `Закрыто после налёта, откроется через ${b.cl} ч.` : `Доход около $${this.rate(p)} в час, людно: ${T.t}. Товара ${Math.round(b.st)}%.` + (b.m ? ' Деньги приносит управляющий.' : ` В кассе $${Math.round(b.till)} из ${this.cap(p)}.`), sc = this.stock(p), full = b.st > 90;
    openMenu(p.name, st, [
      ...(!far && b.till >= 1 ? [['Забрать кассу', '+$' + Math.round(b.till), () => { const t = Math.round(b.till); b.till = 0; cash(t); snd.coin(); save(); re(); }]] : []),
      ['Заказать товар', full ? 'склад полный' : '$' + sc, () => buy(sc, () => { b.st = 100; re(); }), full], ...(far ? [] : [[`Привезти самому: ${T.sup[0]}`, M.cur ? 'сначала задание' : `+$${this.trip(p)}`, () => { closeMenu(); G.stars ? toast('Сначала оторвись от полиции') : M.start(supply(p)); }, !!M.cur]]),
      ...up('eq', T.up, 'Больше дохода с каждого гостя.'), ...up('ad', 'Реклама и вывеска', 'Больше гостей, а у входа горит вывеска.'), ...up('sec', 'Охрана', 'Твои люди у дверей. Налёты реже, и часть отобьют без тебя.'),
      b.m ? ['Управляющий работает', 'берёт 15%', () => { }, true] : ['Нанять управляющего', '$' + p.inc * 40, () => buy(p.inc * 40, () => { b.m = 1; cash(Math.round(b.till)); b.till = 0; re(); })],
      ...(!far && ['hotel', 'motel'].includes(p.id) ? [['Переночевать', 'сохранение', () => menuHome()]] : []), ...(far ? [['Проложить маршрут', '', () => { NAV.way = { x: p.x, z: p.z }; NAV.t = 0; closeMenu(); }], ['Назад', '', () => this.phone()]] : [])
    ], 'Закрыть');
  },
  phone() { const L = this.own(); openMenu('Мой бизнес', L.length ? `Заработано всего: $${Math.round(this.sum).toLocaleString('ru-RU')}` : 'Пока ничего своего. Заведения на продажу отмечены на карте зелёным значком.', [...L.map(p => { const b = this.of(p); return [p.name, this.def?.p === p ? 'налёт!' : b.cl ? 'закрыто' : !b.st ? 'нет товара' : b.m ? `$${this.rate(p)} в час` : `касса $${Math.round(b.till)}`, () => this.menu(p, true)]; }), ['Назад', '', menuPhone]]); },
  trip: p => Math.round(p.inc * 7 / 10) * 10 + 150,
  lose(p) { const b = this.of(p); b.till = 0; b.st = Math.max(0, b.st - 50); b.cl = 6; this.vt = 0; save(); },
  update(dt) {
    if (IN.cur) return; this.vt -= dt; if (this.vt < 0) { this.vt = .7; this.look(); } const L = this.own(); if (!L.length || !M.done.m2 || M.cur || player.dead) return;
    if (!this.def) { if (WAR.def) return; const s = L.reduce((q, p) => q + this.of(p).sec, 0) / L.length; this.next -= dt * (1 - s * .18); if (this.next < 0) { this.next = rnd(620, 980); const p = pick(L.filter(p => !this.of(p).cl && sameSide(p))); if (!p) return; const z = zoneAt(p), g = z && !zMine(z) ? zGang(z) : pick(GK.filter(q => gZones(q).length)) || 'jack'; this.def = { p, g, t: 110 }; toast(`${p.name}: ${gName(g)} идут за твоей кассой! Метка на карте`, 'hint', 8); snd.sad(); } return; }
    const d = this.def, p = d.p; d.t -= dt; if (dist2(player.pos(), p) < 42 && player.pos().y < 20) { this.def = null; M.start(raidBiz(p, d.g)); } else if (d.t < 0) { this.def = null; if (chance(this.of(p).sec * .3)) { toast(`${p.name}: охрана отбила налёт сама`, 'hint', 6); } else { this.lose(p); toast(`${p.name}: кассу вынесли, заведение закрыто на 6 часов`, 'hint', 7); } }
  },
  // вывеска и люди у дверей, когда игрок рядом
  look() {
    const P_ = player.pos(); for (const p of this.own()) { const b = this.of(p), near = dist2(p, P_) < 110 && P_.y < 150, k = near ? b.ad + '/' + b.sec : ''; let v = this.V[p.id]; if (v && v.k !== k) { if (v.m) { scene.remove(v.m); v.m.traverse(o => o.geometry?.dispose()); } v.G.forEach(q => { if (!q.gone) q.remove(); }); v = this.V[p.id] = null; } if (!near || v) { if (v) v.glow?.forEach(s => s.material.opacity = .25 + W.night * .6); continue; }
      v = this.V[p.id] = { k, m: null, G: [], glow: [] }; const out = this.side(p); if (b.ad) { const g = v.m = new THREE.Group(), w = 2.2 + b.ad * .5, y = groundAt(p.x, p.z, p.y ?? 3), c = ['#ffb43c', '#ff6a90', '#5fe0c0'][b.ad - 1]; g.position.set(p.x + 2.1, y, p.z + out * .3); g.add(new THREE.Mesh(mergeGeo([{ g: cyl(.07, .09, 2.6, 8), c: DARK, m: mx(0, 1.3, 0) }, { g: bx3(w, 1, .16), c: col('#1f2a2c'), m: mx(0, 2.9, 0) }]), MATS.plain)); for (const s of [1, -1]) { const t = textPlane((p.name.match(/«(.+)»/)?.[1] || p.name).toUpperCase(), w - .2, .8, '#1f2a2c', c, 70); t.position.set(0, 2.9, s * .1); if (s < 0) t.rotation.y = Math.PI; g.add(t); } const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col(c), transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.set(w * 1.8, 3.4, 1); s.position.y = 2.9; g.add(s); v.glow.push(s); scene.add(g); }
      if (!M.cur) for (let i = 0; i < b.sec; i++) { const s = dry(p.x + (i - 1) * 2.4 - (i === 1 ? 3.6 : 0), p.z + out * 1.6, 5); if (s) v.G.push(new Ped('kul' + i, s[0], s[1], { team: 'ally', gang: 'kul', friend: true, god: true, keep: true, lookP: true, w: 'pistol', hold: true, h: out > 0 ? 0 : Math.PI, y: 4 })); }
    }
  },
  // с какой стороны от двери улица
  side(p) { return p.o ?? (p.o = PK_.free(p.x, .3, p.z + 4) || !PK_.free(p.x, .3, p.z - 4) ? 1 : -1); }
};
// поездка за товаром: фургон, дорога, хвост на полпути
const supply = p => ({ side: true, name: 'Поставка: ' + p.name, quiet: true, run: jobEnd(function* () {
  const T = BT[p.id], a = T.sup[1](), r = PHONE.road(a[0], a[1]) || [a[0], a[1], 0], v = car('van', r[0], r[1], r[2], { color: '#f4efe2' }); v.armor = .45; toast(`Фургон ждёт: ${T.sup[0]}`, 'hint', 6); yield* getIn(v, 'Доберись до фургона с товаром и сядь за руль'); const D0 = dist2(v, p), q = PHONE.road(p.x, p.z, 0, 40) || [p.x, p.z], D = { x: q[0], z: q[1] }, E = []; let hot = chance(.35), tail = null;
  yield* go(D, 5, `Довези товар: ${p.name}`, { car: v, stop: true, each: () => { const d = dist2(v, D); if (!hot && d < D0 * .62 && d > 70 && player.car === v) { hot = true; const z = zoneAt(p), g = z && !zMine(z) ? zGang(z) : 'jack', Q = GANGS[g], S = Math.sin(v.h), C = Math.cos(v.h), s = PHONE.road(v.x - S * 45, v.z - C * 45, 0, 30); if (s) { tail = car(Q.cars[0], s[0], s[1], v.h, { color: Q.col }); tail.foe = true; tail.ai = { k: 'foe', crew: 2, w: 'pistol', list: E }; tail.mk = addMark(tail, 1, 0xff5a2a, { arrow: true }); toast(`${gName(g)} хотят твой груз! Уходи или отстреливайся`, 'hint', 6); } } if (tail?.mk && (tail.hp <= 0 || !tail.ai)) { rmMark(tail.mk); tail.mk = null; } } });
  player.exitCar(true); const b = BIZ.of(p), f = clamp(v.hp / v.s.hp, .3, 1), pay = Math.round(BIZ.trip(p) * f); b.st = 100; cash(pay); v.keep = false; bigText(T.v, `Склад полный, +$${pay}`, 'pass', 3.4); snd.fanfare();
}, () => ui.bar(null)) });
// налёт: две волны ломятся в дверь
const raidBiz = (p, g) => ({ side: true, name: 'Налёт: ' + p.name, pay: 250 + p.inc * 9, run: jobEnd(function* () {
  G.noCrime = true; if (G.stars) setStars(0); this.p = p; const b = BIZ.of(p), out = BIZ.side(p), A = []; for (let i = 0; i < b.sec; i++) { const s = dry(p.x + (i - 1) * 2.6, p.z + out * 2, 5); if (s) A.push(npc('kul' + i, s[0], s[1], { friend: true, god: true, team: 'ally', gang: 'kul', w: i ? 'smg' : 'pistol', hold: true, acc: .3, y: 4 })); }
  let door = 1; for (let w = 0; w < 2; w++) {
    bigText(`Волна ${w + 1} из 2`, p.name, 'title', 1.8); const L = [], n = 3 + w * 2; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI + (out > 0 ? -Math.PI / 2 : Math.PI / 2), s = dry(p.x + Math.sin(a) * 20, p.z + Math.cos(a) * 20, 14); if (s) L.push(gman(g, s[0], s[1], { w: pick(GANGS[g][w ? 'big' : 'guns']), acc: .16 + w * .05, y: 4, st: 'fight', target: player })); } if (L[0]) L[0].say(pick(['Касса наша!', 'Закрываемся на учёт!', 'Вега, пора делиться!']));
    const it = kill(L, 'Отбей налёт'); while (true) { const r = it.next(); if (r.done) break; const dt = yield; allies4(A, L, dt); const k = L.filter(q => q.st !== 'dead' && !q.gone && dist2(q, p) < 7).length; door = clamp(door - k * dt * .02, 0, 1); ui.bar('Касса', door, door < .35 ? '#ff5a3a' : '#7fe0a0'); if (door <= 0) fail('Кассу вынесли'); if (dist2(player.pos(), p) > 110) fail('Ты бросил заведение'); } if (!w) { M.temp.push(pickup('hp', player.x + 2, player.z, 0, 0, { y: player.y + 1 })); yield* wait(3); }
  } this.ok = true; ACH.ev('raid');
}, function () { ui.bar(null); BIZ.vt = 0; if (!this.ok) BIZ.lose(p); }) });
