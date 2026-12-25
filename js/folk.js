'use strict';
/* Жители: сорок человек с именем, домом, работой и распорядком. Они есть всегда, а на улице появляются, когда ты рядом.
   Помнят, что ты им сделал: здороваются, приносят гостинцы, шарахаются или звонят в полицию. Память лежит в G.ev.fk */
const FKN = [['Вера Кефир', 1], ['Толик Рессора'], ['Люся Полдник', 1], ['Боря Шлагбаум'], ['Нина Скрепка', 1], ['Гена Компас'], ['Рита Пуговица', 1], ['Костя Дрель'], ['Зоя Антенна', 1], ['Паша Сквозняк'], ['Тамара Борщ', 1], ['Лёня Тромбон'], ['Ася Компот', 1], ['Витя Кирпич'], ['Галя Форточка', 1], ['Сёма Парус'], ['Инга Лампа', 1], ['Федя Карамель'], ['Оля Зонтик', 1], ['Жора Вентиль'], ['Марта Вафля', 1], ['Коля Светофор'], ['Дина Бублик', 1], ['Игорь Плинтус'], ['Света Кактус', 1], ['Миша Барабан'], ['Лара Копилка', 1], ['Стас Гамак'], ['Юля Сирень', 1], ['Рома Огурец'], ['Клава Тариф', 1], ['Эдик Пломбир'], ['Варя Циркуль', 1], ['Прохор Кашалот'], ['Мила Рогалик', 1], ['Олег Подшипник'], ['Соня Метро', 1], ['Артур Лимонад'], ['Римма Тетрадь', 1], ['Глеб Самовар']];
const FKJ = { shop: ['продавец', 'продавец'], food: ['повар', 'повар'], cloth: ['портной', 'портниха'], gun: ['оружейник', 'оружейница'], bank: ['кассир', 'кассир'], club: ['бармен', 'бармен'], gym: ['тренер', 'тренер'], hair: ['парикмахер', 'парикмахер'], metro: ['дежурный по станции', 'дежурная по станции'], train: ['контролёр', 'контролёр'] };
const FKS = {
  hi: ['Привет, Макс!', 'О, Макс! Хорошего дня!', 'Здорово, сосед!', 'Макс, рад встрече! Ну, то есть взаимно!'], hi1: ['Макс! Моя лавка всегда открыта для тебя!', 'Вот и лучший человек квартала!', 'Макс, заходи на пироги!'],
  no: ['Опять ты...', 'Я тебя помню.', 'Держись от меня подальше.', 'Мимо проходи, Вега.'], run: ['Это он! Это тот самый!', 'Помогите! Он вернулся!', 'Только не ты!', 'Я ничего не видел! И тебя тоже!'], call: ['Алло, полиция? Он опять здесь!', 'Полиция? Да, Вега. Да, тот самый!'],
  back: ['Две недели в гипсе. Спасибо, Макс.', 'Врач сказал избегать нагрузок. И тебя.', 'Я выздоровел. Назло тебе.'], job: ['Работа как работа. Зато соседи хорошие.', 'Смена долгая, а чай короткий.', 'Начальник доволен. Это подозрительно.', 'Сегодня трижды спросили дорогу к морю. Оно видно отсюда.', 'Клиент всегда прав. Особенно когда уходит.'], home: ['Дом рядом, а опаздываю каждый день.', 'Соседи сверху учатся играть на барабане. Соседи снизу учатся терпеть.', 'Лифт обещали починить. Год не назвали.', 'Кошка снова заняла моё кресло. Стою.'], out: ['После работы надо постоять и помолчать.', 'Воздух вечером бесплатный. Пользуюсь.', 'Встречаемся тут каждый вечер. Кто не пришёл, про того и говорим.', 'Закат, скамейка, никаких начальников.']
};
const FOLK = {
  L: null, t: 0, fav: null, H: 88, // метров за игровой час пешком
  mem(r) { const k = G.ev.fk || (G.ev.fk = {}); return k[r.id] || (k[r.id] = { r: 0, s: 0 }); },
  rel(r) { return (G.ev.fk?.[r.id]?.r) || 0; }, add(r, n, why) { const m = this.mem(r); m.r = clamp(m.r + n, -100, 100); if (why) m.w = why; m.s = 1; if (n > 0 && m.r >= 40) { const c = this.L.filter(q => this.rel(q) >= 40).length; if (c > (G.ev.fk10 || 0)) G.ev.fk10 = c; } },
  word: v => v <= -60 ? 'боится тебя' : v < -10 ? 'обижен на тебя' : v < 10 ? 'просто знакомый' : v < 40 ? 'хорошо относится' : v < 75 ? 'друг' : 'лучший друг',
  known: () => !EYES.flip && !EYES.mask,
  /* ---------- места ---------- */
  spot(x, z) { const i = Math.floor((x + 320) / P), j = Math.floor((z + 192) / P), ex = x - BX(i), ez = z - BZ(j), h = Math.abs(ex) > Math.abs(ez), s = Math.sign(h ? ex : ez) || 1, w = h ? [BX(i) + s * 22.9, clamp(z, BZ(j) - 22, BZ(j) + 22)] : [clamp(x, BX(i) - 22, BX(i) + 22), BZ(j) + s * 22.9]; return { x, z, i, j, h, s, w, f: h ? s * Math.PI / 2 : s > 0 ? 0 : Math.PI }; },
  init() {
    let q = 7; const R_ = () => (q = (q * 16807) % 2147483647) / 2147483647, D = CROWD.doors().filter(d => FKJ[d.ic]), ok = (i, j) => i >= 0 && j >= 0 && i < NI - 1 && j < NJ - 1, food = CROWD.doors().filter(d => ['food', 'shop', 'club'].includes(d.ic)); this.L = [];
    const F = CIV.filter(c => (LOOKS[c] || c).fem), Mm = CIV.filter(c => !(LOOKS[c] || c).fem);
    FKN.forEach(([n, f], id) => {
      const d = D[Math.floor(R_() * D.length)], W_ = this.spot(d.x, d.z); let H_ = null; for (let k = 0; k < 30 && !H_; k++) { const i = W_.i + Math.floor(R_() * 3) - 1, j = W_.j + Math.floor(R_() * 3) - 1; if (!ok(i, j)) continue; const s = R_() < .5 ? -1 : 1, o = (R_() - .5) * 34, h = R_() < .5, x = BX(i) + (h ? s * 21.9 : o), z = BZ(j) + (h ? o : s * 21.9); if (Math.abs(x - d.x) + Math.abs(z - d.z) < 24) continue; if (PK_.free(x, groundAt(x, z, 3) + .1, z)) H_ = this.spot(x, z); } if (!H_) H_ = this.spot(BX(W_.i) + 21.9, BZ(W_.j) + 9);
      const nr = food.filter(e => e !== d).sort((a, b) => dist2(a, d) - dist2(b, d)), at = e => { const s = this.spot(e.x, e.z), o = 2.6 + R_() * 2.4, sg = R_() < .5 ? -1 : 1; return this.spot(s.w[0] + (s.h ? -s.s * .7 : sg * o), s.w[1] + (s.h ? sg * o : -s.s * .7)); };
      const L_ = f ? F : Mm; this.L.push({ id, n, f: !!f, look: L_[Math.floor(R_() * L_.length)], job: FKJ[d.ic][f ? 1 : 0], ic: d.ic, wn: d.name || 'город', work: W_, wout: at(d), home: H_, lunch: at(nr[0] || d), eve: at(nr[1 + Math.floor(R_() * Math.min(3, nr.length - 1))] || d), o: R_() * 1.4 - .7 + (d.ic === 'club' ? 9.5 : 0), p: null, g: null });
    });
  },
  // где человеку положено быть в этот час: [место, внутри ли, чем занят]
  plan(r, h = G.hour) {
    const m = G.ev.fk?.[r.id]; if (m?.ill > G.day) return [r.home, true, 'лечится дома']; const t = ((h - r.o) % 24 + 24) % 24; if (t < 7.6 || t >= 21.6) return [r.home, true, 'дома']; if (t < 12.5 || t >= 13.6 && t < 18) return (Math.floor(t * 2.5) + r.id) % 3 ? [r.work, true, 'на работе'] : [r.wout, false, 'вышел подышать']; return t < 13.6 ? [r.lunch, false, 'обедает'] : [r.eve, false, 'отдыхает'];
  },
  // дорога по тротуарам и переходам
  way(a, b) {
    const N = [], K = {}, add = (x, z) => { const k = Math.round(x) + ',' + Math.round(z); if (!K[k]) N.push(K[k] = { x, z, d: 1e9, e: [] }); return K[k]; }, i0 = Math.min(a.i, b.i), i1 = Math.max(a.i, b.i), j0 = Math.min(a.j, b.j), j1 = Math.max(a.j, b.j), q = 22.9, ln = (m, n) => { m.e.push(n); n.e.push(m); };
    const C = {}; for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = C[i + ',' + j] = [[-q, -q], [q, -q], [q, q], [-q, q]].map(([x, z]) => add(BX(i) + x, BZ(j) + z)); for (let k = 0; k < 4; k++) ln(c[k], c[(k + 1) % 4]); if (i > i0) { const p = C[i - 1 + ',' + j]; ln(p[1], c[0]); ln(p[2], c[3]); } if (j > j0) { const p = C[i + ',' + (j - 1)]; ln(p[3], c[0]); ln(p[2], c[1]); } }
    const s = add(...a.w), e = add(...b.w), side = (o, n) => { const c = C[o.i + ',' + o.j], k = o.h ? o.s > 0 ? [1, 2] : [0, 3] : o.s > 0 ? [2, 3] : [0, 1]; k.forEach(v => ln(n, c[v])); }; side(a, s); side(b, e); if (a.i === b.i && a.j === b.j && a.h === b.h && a.s === b.s) ln(s, e);
    s.d = 0; const O = [s]; while (O.length) { O.sort((x, y) => x.d - y.d); const u = O.shift(); if (u === e) break; for (const v of u.e) { const d = u.d + Math.hypot(u.x - v.x, u.z - v.z); if (d < v.d - .01) { v.d = d; v.v = u; if (!O.includes(v)) O.push(v); } } } const W_ = []; for (let u = e; u; u = u.v) { W_.unshift([u.x, u.z]); if (u === s) break; } return [[a.x, a.z], ...W_, [b.x, b.z]];
  },
  len(w) { let l = 0; for (let i = 1; i < w.length; i++) l += Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]); return l; },
  along(w, d) { for (let i = 1; i < w.length; i++) { const l = Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]); if (d < l) { const k = d / l; return [lerp(w[i - 1][0], w[i][0], k), lerp(w[i - 1][1], w[i][1], k), i]; } d -= l; } return [...w[w.length - 1], w.length]; },
  /* ---------- появление и жизнь на улице ---------- */
  spawn(r, x, z) {
    const p = r.p = new Ped(r.look, x, z, { team: 'civ', st: 'idle', keep: true, pace: 2.2 }); p.fk = r; p.near_ = .7; p.umb = null; const hu = p.hurt; p.hurt = function (d, by, k) { if (this.st !== 'dead' && (by === player || by === undefined) && this.runBy !== null) { if (!(this.fh > G.time)) { this.fh = G.time + 1; FOLK.add(r, -28, 'удар'); } } hu.call(this, d, by, k); };
    p.onDie = () => { if (p.lastBy === player || p.lastBy === undefined) { FOLK.add(r, -100, 'больница'); toast(`${r.n}: ${r.job}. Увезли в больницу. Это запомнят`); } FOLK.mem(r).ill = G.day + 2; }; if (this.mem_(r) && G.ev.fk[r.id].bk) p.bk = 1; return p;
  }, mem_(r) { return !!G.ev.fk?.[r.id]; },
  go(r, [T, inn, act]) { const p = r.p; r.g = T; r.inn = inn; r.act = act; r.w = this.way(this.spot(p.x, p.z), T); r.wi = 1; if (p.act) { p.mode = p.act = null; } },
  live(r, dt) {
    const p = r.p; if (p.gone) { r.p = null; return; } if (p.st === 'dead') return; if (p.fk && dist2(p, player.pos()) > 108) { p.remove(); r.p = null; return; } if (p.st === 'flee' || p.st === 'fight' || p.held) { r.w = null; return; } if (p.wait > 0) { p.wait -= dt; if (p.st === 'goto') { p.st = 'idle'; } return; }
    const pl = this.plan(r); if (r.g !== pl[0] || !r.w) this.go(r, pl); if (p.st === 'walk') p.st = 'idle'; const w = r.w[r.wi]; if (!w) { if (r.inn) { if (dist2(p, player) > 1.2 || player.car) { p.remove(); r.p = null; r.in = G.hour; } return; } if (!p.act && p.st === 'idle') { p.h = r.g.f; p.act = p.mode = r.id % 3 ? r.id % 3 > 1 ? 'talk' : 'phone' : null; if (!p.act) p.lookP = true; p.act = p.act || 'x'; } return; }
    const d = Math.hypot(w[0] - p.x, w[1] - p.z); if (d < 1) { r.wi++; r.bd = 1e9; return; } if (!(d < (r.bd ?? 1e9) - .25)) { r.sk = (r.sk || 0) + dt; if (r.sk > 3) { r.sk = 0; r.bd = 1e9; p.x = lerp(p.x, w[0], Math.min(1, 1.6 / d)); p.z = lerp(p.z, w[1], Math.min(1, 1.6 / d)); } } else { r.bd = d; r.sk = 0; } if (p.st !== 'goto' || p.dest?.x !== w[0] || p.dest?.z !== w[1]) { p.dest = { x: w[0], z: w[1] }; p.st = 'goto'; p.pace = 2.2; }
  },
  hide(x, z, pp) { return Math.abs(angDiff(CAM.yaw, Math.atan2(x - pp.x, z - pp.z))) > .85 || Math.hypot(x - pp.x, z - pp.z) > 46; },
  born(r, pp) { // человека нет на улице: пора ли ему появиться
    if (r.hold) return; const [T, inn] = this.plan(r); if (r.g0 !== T) { r.pv = r.g0; r.g0 = T; r.h0 = r.pv ? G.hour : -9; r.w0 = r.pv ? this.way(r.pv, T) : null; r.l0 = r.w0 ? this.len(r.w0) : 0; } const go = r.w0 ? ((G.hour - r.h0 + 24) % 24) * this.H : 1e9; if (go < r.l0) { const a = this.along(r.w0, go), d = Math.hypot(a[0] - pp.x, a[1] - pp.z); if (d < 80 && (d > 20 && this.hide(a[0], a[1], pp) || go < 14 && d > 6)) { this.spawn(r, a[0], a[1]); this.go(r, this.plan(r)); } return; } if (inn) return; const d = dist2(T, pp); if (d < 80 && d > 20 && this.hide(T.x, T.z, pp)) this.spawn(r, T.x, T.z);
  },
  update(dt) {
    if (!G.on || IN.cur || NV.on || !M.done.m1) { return; } if (!this.L) this.init(); this.t += dt; if (this.t < .25) return; const e = this.t; this.t = 0; const pp = player.pos(), busy = !!M.cur || G.stars > 2; let n = 0; for (const r of this.L) if (r.p) { this.live(r, e); if (r.p) n++; } const cap = PERF.crowd < .6 ? 4 : OPT.hi ? 9 : 7; if (!G.demo && Math.abs(pp.x) < 420 && pp.z > -300 && pp.z < 460) for (const r of this.L) if (!r.p && n < cap) { this.born(r, pp); if (r.p) n++; }
    if (!busy) for (const r of this.L) if (r.p && r.p.st !== 'dead') this.react(r, pp); this.errand();
  },
  // как встречают
  react(r, pp) {
    const p = r.p, d = dist2(p, pp); if (d > 9 || p.st === 'flee' || r.cd > G.time || player.car && player.car.speed > 6 || Math.abs(p.y - player.y) > 2 || G.cut || G.menu) return; const m = G.ev.fk?.[r.id], v = m?.r || 0;
    if (player.armed() && player.aim && d < 8 && Math.abs(angDiff(CAM.yaw, Math.atan2(p.x - pp.x, p.z - pp.z))) < .35) { this.add(r, -10, 'угроза'); r.cd = G.time + 12; p.act = null; p.scare(player); return; } if (!this.known() || !m || blocked(p.x, p.y + 1.5, p.z, pp.x, pp.y + 1.4, pp.z)) return; r.cd = G.time + rnd(40, 70); const face = () => { p.h = Math.atan2(pp.x - p.x, pp.z - p.z); p.mode = p.act = null; p.wait = 2.6; };
    if (v <= -60) { if (r.id % 2 && !G.stars && !player.car) { face(); p.mode = 'phone'; p.wait = 4.5; p.say(pick(FKS.call)); setTimeout(() => { if (!p.gone && p.st !== 'dead' && p.st !== 'flee' && !M.cur && !G.stars && dist2(p, player.pos()) < 60) { setStars(1); toast(`${r.n}: звонок в полицию. Старые обиды помнят долго`); } if (!p.gone && p.mode === 'phone') p.mode = null; }, 4200); } else { p.act = null; p.scare(player); p.say(pick(FKS.run)); } } else if (v < -10) { face(); p.say(pick(m.w === 'больница' && !(m.ill > G.day) ? FKS.back : FKS.no)); } else if (v >= 10) {
      face(); p.mode = 'hail'; p.say(pick(v >= 40 ? [...FKS.hi1, FKS.hi[0]] : FKS.hi.slice(0, 3))); setTimeout(() => { if (!p.gone && p.mode === 'hail') p.mode = null; }, 2300); if (v >= 60 && m.gd !== G.day && !player.car) { m.gd = G.day; setTimeout(() => { if (p.gone || p.st === 'dead') return; if (player.hp < 90) { player.hp = Math.min(100, player.hp + 40); toast(`${r.n} угощает пирогом: +40 здоровья`); } else { cash(60); toast(`${r.n} возвращает тебе долг, о котором ты забыл: +$60`); } snd.coin(); }, 1500); } }
  },
  /* ---------- разговор ---------- */
  near(pp) { if (!this.L || player.car) return null; let b = null, bd = 2.1; for (const r of this.L) { const p = r.p; if (!p || p.st === 'dead' || p.st === 'flee' || p.st === 'fight' || Math.abs(p.y - player.y) > 1.5) continue; const d = dist2(p, pp); if (d < bd) { bd = d; b = r; } } return b; },
  talk(r) {
    const p = r.p, m = this.mem(r), v = m.r, first = !m.s; m.s = 1; p.wait = 4; p.mode = p.act = null; p.h = Math.atan2(player.x - p.x, player.z - p.z); player.h = p.h + Math.PI; if (player.armed()) { p.say(pick(SAY.gun)); this.add(r, -6, 'угроза'); p.scare(player); return; } if (v <= -60) { p.say(pick(FKS.run)); }
    if (m.hd !== G.day && v > -60) { m.hd = G.day; this.add(r, 6); } const rows = [], say = t => { closeMenu(); p.wait = 4; p.say(t); }, T = this.fav;
    { const q = TALE.act(r); if (q) rows.push(q); } if (T && T.to === r.id) { rows.push([`Отдать: ${T.it}`, '', () => this.give(r)]); } rows.push(['Поболтать', '', () => { const [, inn, a] = this.plan(r); this.add(r, m.cd === G.day ? 0 : 3); m.cd = G.day; say(pick(a === 'отдыхает' || a === 'обедает' ? FKS.out : inn && a === 'дома' ? FKS.home : FKS.job)); }]);
    if (v < 0) rows.push(['Извиниться', '$50', () => buy(50, () => { this.add(r, 30); say(v < -60 ? 'Деньги возьму. Но смотреть буду издалека.' : 'Ладно. С кем не бывает. Только больше не надо.'); })]); else rows.push(['Угостить кофе', m.kd === G.day ? 'сегодня уже пили' : '$10', () => buy(10, () => { m.kd = G.day; this.add(r, 12); p.wait = 6; CROWD.item(p, 'cup'); say('Кофе! Ты читаешь мысли!'); }), m.kd === G.day]);
    if (!T && v >= 10 && !M.cur && m.fd !== G.day) rows.push(['Нужна помощь?', '', () => { const o = this.L.filter(q => q !== r && !(this.mem_(q) && (G.ev.fk[q.id].ill > G.day || G.ev.fk[q.id].r <= -60))), q = pick(o), it = pick(['обед в коробке', 'забытые ключи', 'горшок с кактусом', 'письмо', 'свежие рогалики', 'зарядка от телефона']); m.fd = G.day; this.fav = { from: r.id, to: q.id, it, t: G.time }; say(`Передай: ${it}. Кому: ${q.n}, ${q.job}.`); toast(`${q.n} сейчас: ${this.plan(q)[2]}. Метка на карте, доставь сегодня`, 'hint', 7); }]);
    { const q = TALE.row(r); if (q) rows.push(q); } if (v >= 0) rows.push(['Что слышно?', '', () => { if (chance(.5) && G.tapes.length < 20 && !NAV.way && !M.cur && tapeTip()) { say('Видел странную кассету неподалёку. Покажу на карте.'); return; } const q = pick(this.L.filter(q => q !== r)); say(`${q.n}? ${q.job[0].toUpperCase() + q.job.slice(1)}, место работы: ${q.wn}. Сейчас ${this.plan(q)[2]}.`); this.mem(q).s = 1; }]);
    if (first) p.say(`${r.n}. Будем знакомы!`); openMenu(r.n, `${r.job}, ${r.wn}. Отношение: ${this.word(this.rel(r))}.`, rows, 'Попрощаться');
  },
  // просьба: отнести вещь другому жителю
  where(r) { return r.p && !r.p.gone ? r.p : this.plan(r)[1] ? { x: this.plan(r)[0].w[0], z: this.plan(r)[0].w[1] } : this.plan(r)[0]; },
  errand() { const T = this.fav; if (!T) { if (this.mk) { scene.remove(this.mk.g); this.mk = null; } return; } const r = this.L[T.to], q = this.where(r); if (M.cur) { if (this.mk) this.mk.g.visible = false; return; } if (!this.mk) this.mk = mark(q, 1.2, 0x7fe0ff); this.mk.g.visible = true; this.mk.p = q; markUpdate(this.mk, 0); if (!r.p && this.plan(r)[1] && dist2(player.pos(), q) < 2 && !player.car) { const s = this.plan(r)[0]; this.spawn(r, s.x, s.z); r.g = s; r.w = []; r.wi = 0; r.p.wait = 9; r.p.say('Иду, иду! Кто там?'); } if (G.time - T.t > 960) { this.fav = null; this.add(this.L[T.from], -8, 'обещание'); toast('Ты так и не передал посылку. Обещание не забыли'); } },
  give(r) { const T = this.fav; this.fav = null; closeMenu(); this.add(r, 18); this.add(this.L[T.from], 22); const c = 60 + Math.floor(rnd(5)) * 10; cash(c); ACH.ev('fkh'); snd.fanfare(); r.p.wait = 4; r.p.say('Вот спасибо! А мне сказали, не донесёшь.'); toast(`Передано. +$${c}. ${this.L[T.from].n} тоже будет помнить`); },
  prompt(pp) { const r = this.near(pp); if (!r) return null; const s = this.mem_(r) && G.ev.fk[r.id].s; return [s ? `Поговорить: ${r.n}` : 'Поговорить', () => this.talk(r)]; },
  /* ---------- знакомые в телефоне ---------- */
  met() { return this.L ? this.L.filter(r => G.ev.fk?.[r.id]?.s) : []; },
  book() { const L = this.met().sort((a, b) => this.rel(b) - this.rel(a)); openMenu('Знакомые', L.length ? 'Нажми на человека, чтобы поставить метку там, где он сейчас.' : 'Пока никого. Заговори с кем-нибудь на улице.', [...TALE.open(), ...L.map(r => [`${r.n}, ${r.job}`, `${this.word(this.rel(r))}, ${this.plan(r)[2]}`, () => { const q = this.where(r); NAV.way = { x: q.x, z: q.z, n: r.n }; NAV.t = 0; closeMenu(); toast(`${r.n}: ${this.plan(r)[2]}. Метка на карте`); }]), ['Назад', '', menuPhone]]); }
};
{
  const st = step; step = dt => { st(dt); FOLK.update(dt); };
  const pr = LIFE.prompt; LIFE.prompt = function (pp) { return FOLK.prompt(pp) || pr.call(this, pp); };
  // свидетели: кто видел, тот запомнил
  const cr = crime; crime = (n, pos, sure) => { cr(n, pos, sure); if (!FOLK.L || G.noCrime || G.cut || n < .3 || !FOLK.known()) return; for (const r of FOLK.L) { const p = r.p; if (p && p.st !== 'dead' && !(r.wt > G.time) && dist2(p, player) < 22) { r.wt = G.time + 20; FOLK.add(r, -6, 'видел'); } } };
  const nd0 = nextDay; nextDay = () => { nd0(); for (const k in G.ev.fk || {}) { const m = G.ev.fk[k]; if (m.r < 0) m.r = Math.min(0, m.r + 2); else if (m.r > 0) m.r = Math.max(0, m.r - .5); } };
}
