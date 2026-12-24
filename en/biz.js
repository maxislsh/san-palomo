'use strict';
/* Свой бизнес: касса, товар, улучшения, управляющий, поставки и налёты банд. Доход считается каждый игровой час */
PROPS_.push({ id: 'cafe', name: 'The Fat Pelican Diner', price: 3500, inc: 28, x: PLACES.burger.x + 6.5, z: PLACES.burger.z + 1 }, { id: 'works', name: 'Vega Motors Workshop', price: 4500, inc: 36, x: PLACES.garage.x - 13, z: PLACES.garage.z + 5 });
for (const p of PROPS_.slice(-2)) POINTS.push({ x: p.x, z: p.z, r: 1.1, ic: 'prop', name: p.name, need: 'm2', prop: p, open: () => menuProp(p) });
// t — когда людно, up — названия улучшений, sup — откуда и что везти
const BT = {
  laundry: { t: 'daytime', up: 'New washers', sup: ['detergent from the warehouses', () => [BX(8) + 22, BZ(2)]], v: 'Plenty of foam' },
  hotel: { t: 'always', up: 'Room renovation', sup: ['clean linen from the warehouse', () => [BX(8), BZ(1) + 23]], v: 'Pillows fluffed' },
  club: { t: 'night', up: 'Lights and sound', sup: ['speakers and lemonade from the port', () => [BX(9) - 23, BZ(4)]], v: 'The bass is in place' },
  motel: { t: 'always', up: 'Room renovation', sup: ['towels from the laundry', () => [BX(-10), BZ(-10) + 23]], v: 'Crisp, clean towels' },
  cafe: { t: 'daytime', up: 'Bigger kitchen', sup: ['fish from the pier', () => [-40, 326]], v: 'The fish still looks surprised' },
  works: { t: 'daytime', up: 'Car lift and tools', sup: ['spare parts from the port', () => [BX(9) + 23, BZ(4) + 6]], v: 'Marco is happy' }
};
G.biz = {};
const BIZ = {
  next: 420, def: null, V: {}, vt: 0, sum: 0,
  fresh() { G.biz = {}; this.sum = 0; this.def = null; this.next = 420; },
  // старые сохранения: купленное раньше приносило деньги само, поэтому управляющий там уже есть
  load(s) { G.biz = s.biz || {}; this.sum = s.bizs || 0; this.def = null; for (const p of PROPS_) if (G.props[p.id] && !G.biz[p.id]) G.biz[p.id] = this.make(1); },
  make: m => ({ eq: 0, ad: 0, sec: 0, st: 70, till: 0, m: m ? 1 : 0, cl: 0 }),
  own: () => PROPS_.filter(p => G.props[p.id]), of: p => G.biz[p.id] || (G.biz[p.id] = BIZ.make()),
  busy(p) { const t = BT[p.id].t, h = G.hour; return t === 'always' ? 1 : t === 'daytime' ? h > 8 && h < 20 ? 1.45 : .55 : h > 19 || h < 5 ? 1.8 : .45; },
  // обычный доход за час, без времени суток
  rate(p) { const b = this.of(p); return Math.round(p.inc * (1 + b.eq * .35 + b.ad * .2)); },
  cap(p) { return this.rate(p) * 24; }, cost: (p, k) => Math.round(p.price * { eq: .35, ad: .22, sec: .25 }[k] * (BIZ.of(p)[k] + 1) / 50) * 50, stock: p => Math.max(20, Math.round(p.inc * 12 * (100 - BIZ.of(p).st) / 100 / 10) * 10),
  // час прошёл: вернуть то, что управляющий принёс сразу
  hour(p) {
    if (!G.props[p.id]) return 0; const b = this.of(p); if (b.cl > 0) { b.cl--; if (!b.cl) toast(`${p.name}: open again`); return 0; } const s = Math.round(this.rate(p) * this.busy(p) * (b.st > 0 ? 1 : .25)), was = b.st; b.st = Math.max(0, b.st - 4); if (was > 0 && !b.st) toast(`${p.name}: out of stock, income is down. Order more or bring it yourself`, 'hint', 6);
    if (b.m) { this.sum += Math.round(s * .85); return Math.round(s * .85); } const c = this.cap(p); this.sum += Math.min(s, Math.max(0, c - b.till)); if (b.till < c && b.till + s >= c) toast(`${p.name}: the till is full, collect the money`, 'hint', 6); b.till = Math.min(c, b.till + s); return 0;
  },
  bought(p) { G.biz[p.id] = this.make(); this.vt = 0; toast('Money builds up in the till. Collect it yourself or hire a manager', 'hint', 7); },
  menu(p, far) {
    const b = this.of(p), T = BT[p.id], re = () => this.menu(p, far), up = (k, n, d) => { const v = b[k], c = this.cost(p, k), q = document.createElement('p'); q.textContent = d; return [[`${n}: ${'★'.repeat(v)}${'☆'.repeat(3 - v)}`, v > 2 ? 'maximum' : '$' + c.toLocaleString('ru-RU'), () => buy(c, () => { b[k]++; this.vt = 0; snd.fanfare(); ACH.update(9); re(); }), v > 2], q]; };
    const st = b.cl ? `Closed after the raid, opens in ${b.cl} h.` : `Earns about $${this.rate(p)} an hour, busy: ${T.t}. Stock ${Math.round(b.st)}%.` + (b.m ? ' The manager brings you the money.' : ` In the till: $${Math.round(b.till)} of ${this.cap(p)}.`), sc = this.stock(p), full = b.st > 90;
    openMenu(p.name, st, [
      ...(!far && b.till >= 1 ? [['Empty the till', '+$' + Math.round(b.till), () => { const t = Math.round(b.till); b.till = 0; cash(t); snd.coin(); save(); re(); }]] : []),
      ['Order stock', full ? 'stock is full' : '$' + sc, () => buy(sc, () => { b.st = 100; re(); }), full], ...(far ? [] : [[`Bring it yourself: ${T.sup[0]}`, M.cur ? 'finish your mission first' : `+$${this.trip(p)}`, () => { closeMenu(); G.stars ? toast('Lose the police first') : M.start(supply(p)); }, !!M.cur]]),
      ...up('eq', T.up, 'More income from every customer.'), ...up('ad', 'Ads and a sign', 'More customers, and a lit sign by the door.'), ...up('sec', 'Guards', 'Your people at the door. Raids are rarer, and some get beaten without you.'),
      b.m ? ['Manager is working', 'takes 15%', () => { }, true] : ['Hire a manager', '$' + p.inc * 40, () => buy(p.inc * 40, () => { b.m = 1; cash(Math.round(b.till)); b.till = 0; re(); })],
      ...(!far && ['hotel', 'motel'].includes(p.id) ? [['Stay the night', 'save game', () => menuHome()]] : []), ...(far ? [['Set a route', '', () => { NAV.way = { x: p.x, z: p.z }; NAV.t = 0; closeMenu(); }], ['Back', '', () => this.phone()]] : [])
    ], 'Close');
  },
  phone() { const L = this.own(); openMenu('My business', L.length ? `Total earned: $${Math.round(this.sum).toLocaleString('ru-RU')}` : 'Nothing of your own yet. Places for sale have a green icon on the map.', [...L.map(p => { const b = this.of(p); return [p.name, this.def?.p === p ? 'raid!' : b.cl ? 'closed' : !b.st ? 'out of stock' : b.m ? `$${this.rate(p)} an hour` : `till $${Math.round(b.till)}`, () => this.menu(p, true)]; }), ['Back', '', menuPhone]]); },
  trip: p => Math.round(p.inc * 7 / 10) * 10 + 150,
  lose(p) { const b = this.of(p); b.till = 0; b.st = Math.max(0, b.st - 50); b.cl = 6; this.vt = 0; save(); },
  update(dt) {
    if (IN.cur) return; this.vt -= dt; if (this.vt < 0) { this.vt = .7; this.look(); } const L = this.own(); if (!L.length || !M.done.m2 || M.cur || player.dead) return;
    if (!this.def) { if (WAR.def) return; const s = L.reduce((q, p) => q + this.of(p).sec, 0) / L.length; this.next -= dt * (1 - s * .18); if (this.next < 0) { this.next = rnd(620, 980); const p = pick(L.filter(p => !this.of(p).cl && sameSide(p))); if (!p) return; const z = zoneAt(p), g = z && !zMine(z) ? zGang(z) : pick(GK.filter(q => gZones(q).length)) || 'jack'; this.def = { p, g, t: 110 }; toast(`${p.name}: ${gName(g)} are coming for your till! Marked on the map`, 'hint', 8); snd.sad(); } return; }
    const d = this.def, p = d.p; d.t -= dt; if (dist2(player.pos(), p) < 42 && player.pos().y < 20) { this.def = null; M.start(raidBiz(p, d.g)); } else if (d.t < 0) { this.def = null; if (chance(this.of(p).sec * .3)) { toast(`${p.name}: the guards beat the raid on their own`, 'hint', 6); } else { this.lose(p); toast(`${p.name}: the till was robbed, closed for 6 hours`, 'hint', 7); } }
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
const supply = p => ({ side: true, name: 'Delivery: ' + p.name, quiet: true, run: jobEnd(function* () {
  const T = BT[p.id], a = T.sup[1](), r = PHONE.road(a[0], a[1]) || [a[0], a[1], 0], v = car('van', r[0], r[1], r[2], { color: '#f4efe2' }); v.armor = .45; toast(`The van is waiting: ${T.sup[0]}`, 'hint', 6); yield* getIn(v, 'Get to the van with the goods and take the wheel'); const D0 = dist2(v, p), q = PHONE.road(p.x, p.z, 0, 40) || [p.x, p.z], D = { x: q[0], z: q[1] }, E = []; let hot = chance(.35), tail = null;
  yield* go(D, 5, `Deliver the goods: ${p.name}`, { car: v, stop: true, each: () => { const d = dist2(v, D); if (!hot && d < D0 * .62 && d > 70 && player.car === v) { hot = true; const z = zoneAt(p), g = z && !zMine(z) ? zGang(z) : 'jack', Q = GANGS[g], S = Math.sin(v.h), C = Math.cos(v.h), s = PHONE.road(v.x - S * 45, v.z - C * 45, 0, 30); if (s) { tail = car(Q.cars[0], s[0], s[1], v.h, { color: Q.col }); tail.foe = true; tail.ai = { k: 'foe', crew: 2, w: 'pistol', list: E }; tail.mk = addMark(tail, 1, 0xff5a2a, { arrow: true }); toast(`${gName(g)} want your cargo! Outrun them or shoot back`, 'hint', 6); } } if (tail?.mk && (tail.hp <= 0 || !tail.ai)) { rmMark(tail.mk); tail.mk = null; } } });
  player.exitCar(true); const b = BIZ.of(p), f = clamp(v.hp / v.s.hp, .3, 1), pay = Math.round(BIZ.trip(p) * f); b.st = 100; cash(pay); v.keep = false; bigText(T.v, `Stock is full, +$${pay}`, 'pass', 3.4); snd.fanfare();
}, () => ui.bar(null)) });
// налёт: две волны ломятся в дверь
const raidBiz = (p, g) => ({ side: true, name: 'Raid: ' + p.name, pay: 250 + p.inc * 9, run: jobEnd(function* () {
  G.noCrime = true; if (G.stars) setStars(0); this.p = p; const b = BIZ.of(p), out = BIZ.side(p), A = []; for (let i = 0; i < b.sec; i++) { const s = dry(p.x + (i - 1) * 2.6, p.z + out * 2, 5); if (s) A.push(npc('kul' + i, s[0], s[1], { friend: true, god: true, team: 'ally', gang: 'kul', w: i ? 'smg' : 'pistol', hold: true, acc: .3, y: 4 })); }
  let door = 1; for (let w = 0; w < 2; w++) {
    bigText(`Wave ${w + 1} of 2`, p.name, 'title', 1.8); const L = [], n = 3 + w * 2; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI + (out > 0 ? -Math.PI / 2 : Math.PI / 2), s = dry(p.x + Math.sin(a) * 20, p.z + Math.cos(a) * 20, 14); if (s) L.push(gman(g, s[0], s[1], { w: pick(GANGS[g][w ? 'big' : 'guns']), acc: .16 + w * .05, y: 4, st: 'fight', target: player })); } if (L[0]) L[0].say(pick(['That till is ours!', 'Closing for inventory!', 'Vega, time to share!']));
    const it = kill(L, 'Beat back the raid'); while (true) { const r = it.next(); if (r.done) break; const dt = yield; allies4(A, L, dt); const k = L.filter(q => q.st !== 'dead' && !q.gone && dist2(q, p) < 7).length; door = clamp(door - k * dt * .02, 0, 1); ui.bar('Register', door, door < .35 ? '#ff5a3a' : '#7fe0a0'); if (door <= 0) fail('The till was robbed'); if (dist2(player.pos(), p) > 110) fail('You abandoned your place'); } if (!w) { M.temp.push(pickup('hp', player.x + 2, player.z, 0, 0, { y: player.y + 1 })); yield* wait(3); }
  } this.ok = true; ACH.ev('raid');
}, function () { ui.bar(null); BIZ.vt = 0; if (!this.ok) BIZ.lose(p); }) });
