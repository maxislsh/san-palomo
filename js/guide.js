'use strict';
/* Ясность: очередь сообщений, фильтры и поиск на карте, быстрая поездка, журнал дел и короткие уроки */

/* ---------- сообщения: по одному-два, без повторов, длинная очередь не копится ---------- */
const TOAST = {
  Q: [], N: () => TOUCH ? 1 : 2, box: () => $('toasts'), has(t) { return [...this.box().children].some(e => e.textContent === t) || this.Q.some(q => q.t === t); },
  add(t, cls = '', s = 3.6, on) { t = KEYS.txt(String(t)); if (this.has(t)) return; if (cls === 'radio') { this.Q = this.Q.filter(q => q.cls !== 'radio'); if (this.box().querySelector('.radio')) this.box().querySelector('.radio').end(); } this.Q.push({ t, cls, s, on }); while (this.Q.length > 4) { const i = this.Q.findIndex(q => q.cls === 'radio' || q.cls === 'hint'); this.Q.splice(i < 0 ? 0 : i, 1); } this.next(); },
  next() {
    const b = this.box(); while (this.Q.length && b.children.length < this.N()) { const q = this.Q.shift(), e = document.createElement(q.on ? 'button' : 'div'); e.className = q.cls; e.textContent = q.t; const t0 = performance.now(); e.end = () => { clearTimeout(e.tm); e.remove(); this.next(); }; e.tm = setTimeout(e.end, q.s * 1000); e.t0 = t0; if (q.on) e.onclick = () => { e.end(); q.on(); }; b.append(e); }
    // если ждут другие, старое сообщение уходит раньше, но прочитать его успеешь
    if (this.Q.length) { const e = b.firstChild, left = Math.max(1100, Math.min(2600, 900 + e.textContent.length * 38)) - (performance.now() - e.t0); clearTimeout(e.tm); e.tm = setTimeout(e.end, Math.max(60, left)); }
  }
};
toast = (t, cls, s) => TOAST.add(t, cls, s); // eslint-disable-line no-func-assign

/* ---------- карта: что показывать ---------- */
const MF = {
  raw: false, main: ['story', 'home', 'own', 'mycar', 'gar', 'gun', 'food', 'metro', 'ferry', 'air2', 'plan', 'gift', 'crew', 'lupa'], must: ['dest', 'way', 'def', 'foe', 'cop', 'target', 'clue', 'wit', 'pap', 'crashd', 'mask', 'leg'],
  get m() { return OPT.mf || 'main'; }, // 'main' | 'all' | [скрытые виды]
  hid(k) { if (this.raw || this.must.includes(k) || BM.on && BM.pick === k) return false; const m = this.m; return m === 'main' ? !this.main.includes(k) : m === 'all' ? false : m.includes(k); },
  set(m) { OPT.mf = m; store.set('opt', OPT); BM.legend(); BM.draw(); }, list() { const m = this.m; return m === 'main' ? Object.keys(ICONS).filter(k => !this.main.includes(k) && !this.must.includes(k)) : m === 'all' ? [] : [...m]; },
  flip(K) { const L = this.list(), off = K.some(k => !L.includes(k)); this.set(off ? [...new Set([...L, ...K])] : L.filter(k => !K.includes(k))); },
  all(f) { this.raw = true; try { blips(f); } finally { this.raw = false; } },
  near(k, ok) { let q = null, d = 1e9; const p = player.pos(); this.all((x, z, c, n) => { const w = Math.hypot(x - p.x, z - p.z); if (c === k && w < d && (!ok || ok(n))) { d = w; q = { x, z, k: c, n }; } }); return q; },
  find(t) { t = t.trim().toLowerCase().replace(/ё/g, 'е'); if (!t) return []; const p = player.pos(), R = [], S = new Set(), nz = s => s.toLowerCase().replace(/ё/g, 'е'), add = (x, z, k, n) => { const a = nz(n + ' ' + (k === 'way' ? '' : ICONS[k]?.[1] || '')), i = a.split(/[\s«»:,]+/).some(w => w.startsWith(t)) ? 0 : a.includes(t) ? 1 : 2, id = n + (x | 0) + (z | 0); if (i < 2 && !S.has(id)) { S.add(id); R.push({ x, z, k, n, i, d: Math.hypot(x - p.x, z - p.z) }); } }; this.all((x, z, k, n) => { if (!['foe', 'cop', 'dest', 'way'].includes(k)) add(x, z, k, n); }); if (!NV.on) { for (const z of ZONES) add((z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2, 'way', z.name); for (const [n, x, z] of PLACENAMES) add(x, z, 'way', n); } return R.sort((a, b) => a.i - b.i || a.d - b.d).slice(0, 30); }
};
const distT = d => d > 1000 ? (d / 1000).toFixed(1) + ' км' : Math.round(d / 10) * 10 + ' м';

/* ---------- быстрая поездка: туда, где уже бывал, бесплатно и вместе с машиной ---------- */
const FAST = {
  t: 0, S: null, key: (x, z) => Math.round(x / 90) + ',' + Math.round(z / 90),
  get set() { const v = G.ev.vis || (G.ev.vis = []); if (!this.S || this.S.src !== v) { this.S = new Set(v); this.S.src = v; } return this.S; },
  been(q) { if (M.done.m2 && inCity(q.x, q.z)) return true; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (this.set.has(this.key(q.x + i * 90, q.z + j * 90))) return true; return false; },
  update(dt) { if ((this.t -= dt) > 0 || IN.cur) return; this.t = 1; const p = player.pos(); if (p.y > 200 || p.y < SEA - 3) return; const k = this.key(p.x, p.z); if (!this.set.has(k)) { this.set.add(k); G.ev.vis.push(k); } },
  why(q) { if (q.x > 1450 !== NV.on) return 'Через море только паромом или самолётом'; if (!M.done.m1) return 'Сначала помоги Марко'; const w = PHONE.why(); if (w) return w; if (dist2(q, player.pos()) < 60) return 'Это совсем рядом'; return PHONE.road(q.x, q.z) ? '' : 'Дорог там нет, только своим ходом'; },
  cost(q) { return this.been(q) ? 0 : PHONE.cost(q); },
  go(q) {
    if (this.why(q)) return; const c = this.cost(q); if (G.money < c) { snd.sad(); $('mapcd').querySelector('small').textContent = 'Не хватает денег на дорогу'; return; } const r = PHONE.road(q.x, q.z), car = player.car; BM.close(); if (c) cash(-c);
    fade(() => { GANG.stowCrew(); G.hour += dist2(q, player.pos()) / 700; if (G.hour >= 24) { G.hour -= 24; nextDay(); } const y = groundLow(r[0], r[1]) + .1, h = Math.atan2(q.x - r[0], q.z - r[1]); if (car && !car.gone && car.hp > 0) { Object.assign(car, { x: r[0], z: r[1], y, h: r[2], vx: 0, vz: 0, vy: 0, yaw: 0, thr: 0, st: 0, grounded: true }); player.x = r[0]; player.z = r[1]; player.y = y; CAM.yaw = r[2]; } else placeP(r[0], y, r[1], h); camInit = false; FAST.t = 0; NAV.way = null; NAV.path = null; NAV.t = 0; if (!TOUCH) lockMouse(); });
  }
};

/* ---------- карта: поиск, разделы, карточка места ---------- */
{
  const ui_ = $('mapui'), box = document.createElement('input'), seg = document.createElement('div'), cd = document.createElement('div'); box.id = 'mapq'; box.type = 'search'; box.placeholder = 'Найти место'; box.autocomplete = 'off'; box.setAttribute('aria-label', 'Найти место'); seg.className = 'mseg'; cd.id = 'mapcd'; cd.hidden = true; ui_.insertBefore(box, $('maplg')); ui_.insertBefore(seg, $('maplg')); $('mapv').append(cd);
  for (const t of ['keydown', 'keyup']) box.addEventListener(t, e => { e.stopPropagation(); if (t === 'keydown' && e.code === 'Escape') { if (box.value) { box.value = ''; BM.legend(); } else BM.close(); box.blur(); } if (t === 'keydown' && e.code === 'Enter') { $('maplg').querySelector('.lg')?.click(); box.blur(); } }); box.addEventListener('input', () => { $('maplg').hidden = false; BM.legend(); });
  const b0 = blips; blips = f => b0((x, z, k, n, e) => { if (!MF.hid(k)) f(x, z, k, n, e); }); // eslint-disable-line no-func-assign
  const goTo = q => { BM.x = q.x; BM.y = q.z; BM.hov = q; BM.route(q); BM.draw(); if (innerWidth < 700 || innerHeight < 430) { $('maplg').hidden = true; $('mlg').textContent = 'Значки'; } };
  BM.legend = function () {
    const L = $('maplg'), y = L.scrollTop, q = box.value; if (q.trim()) { const R = MF.find(q); L.replaceChildren(...R.map(r => { const b = document.createElement('button'); b.className = 'lg'; b.append(iconImg(r.k).cloneNode ? Object.assign(new Image(), { src: iconImg(r.k).toDataURL(), alt: '' }) : ''); const s = document.createElement('span'), i = document.createElement('b'); s.textContent = r.n; i.textContent = distT(r.d); b.append(s, i); b.onclick = () => goTo(r); return b; })); if (!R.length) { const p = document.createElement('p'); p.textContent = 'Ничего не нашлось'; L.append(p); } return; }
    const n = {}; MF.all((x, z, k) => { n[k] = (n[k] || 0) + 1; }); const off = new Set(Object.keys(ICONS).filter(k => { const p = this.pick; this.pick = null; const h = MF.hid(k); this.pick = p; return h; })), out = [];
    for (const gr in MAPG) { const K = Object.keys(ICONS).filter(k => ICONS[k][0] === gr && n[k]); if (!K.length) continue; const F = K.filter(k => !MF.must.includes(k)), h = document.createElement('button'); h.className = 'lgh'; h.innerHTML = `<span>${MAPG[gr][0]}</span>`; if (F.length) { const c = document.createElement('i'); c.className = 'eye' + (F.every(k => off.has(k)) ? ' no' : ''); h.append(c); h.onclick = () => MF.flip(F); } else h.disabled = true; out.push(h); for (const k of K) { const r = document.createElement('div'); r.className = 'lgr' + (off.has(k) ? ' no' : ''); r.innerHTML = `<button class="lg" data-k="${k}"><img alt="" src="${iconImg(k).toDataURL()}"><span>${ICONS[k][1]}</span><b>${n[k] > 1 ? n[k] : ''}</b></button>`; const b = r.firstChild; b.onpointerenter = e => { if (e.pointerType === 'mouse') { this.pick = k; this.draw(); } }; b.onpointerleave = () => { if (this.pick) { this.pick = null; this.draw(); } }; b.onclick = () => { const t = MF.near(k); if (t) k === 'way' || k === 'dest' ? (this.x = t.x, this.y = t.z, this.draw()) : goTo(t); }; if (!MF.must.includes(k)) { const e = document.createElement('button'); e.className = 'eye' + (off.has(k) ? ' no' : ''); e.setAttribute('aria-label', off.has(k) ? 'Показать' : 'Скрыть'); e.onclick = () => MF.flip([k]); r.append(e); } out.push(r); } }
    L.replaceChildren(...out); L.scrollTop = y; seg.replaceChildren(...[['main', 'Главное'], ['all', 'Всё']].map(([k, t]) => { const b = document.createElement('button'); b.textContent = t; b.classList.toggle('on', MF.m === k); b.onclick = () => MF.set(k); return b; }));
    $('mapst').textContent = `Кассеты ${G.tapes.length}/${TAPES.length}, прыжки ${G.jumps.length}/${JUMPS.length}` + (M.done.m2 ? `, районы ${ZONES.filter(zMine).length}/${ZONES.length}` : '');
  };
  // карточка выбранного места: расстояние, маршрут, быстрая поездка
  let cur = null; const card = () => {
    const w = NAV.way; if (!BM.on || !w) { cur = null; cd.hidden = true; return; } if (cur === w) return; cur = w; const near = (BM.ms || []).find(m => m.k !== 'way' && Math.hypot(m.x - w.x, m.z - w.z) < 4), n = w.n || near?.n || 'Твоя метка', why = FAST.why(w), c = FAST.cost(w), b = document.createElement('b'), s = document.createElement('small'), r = document.createElement('div'); w.n = n; b.textContent = n.split(': ')[0]; s.textContent = distT(dist2(w, player.pos())) + (why ? '. ' + why : FAST.been(w) ? ', место знакомое' : ', место новое');
    const B = (t, f, cl) => { const q = document.createElement('button'); q.textContent = t; q.onclick = f; if (cl) q.className = cl; r.append(q); }; if (!why) B(c ? `Поехать · $${c}` : 'Поехать сразу', () => FAST.go(w), 'pri'); B('Убрать метку', () => { NAV.way = null; BM.hov = null; NAV.t = 0; BM.draw(); }); cd.replaceChildren(b, s, r); cd.hidden = false;
  };
  const dr = BM.draw; BM.draw = function () { dr.call(this); card(); }; const rt = BM.route; BM.route = function (q) { rt.call(this, q); if (NAV.way) NAV.way.n = q.n; }; const op = BM.open; BM.open = function () { box.value = ''; cur = null; op.call(this); }; const cl = BM.close; BM.close = function () { cl.call(this); box.blur(); cd.hidden = true; };
}

/* ---------- короткие уроки: что нажимать. {act} и другие слова в скобках превращаются в клавиши игрока ---------- */
const LTOK = { act: ['KeyE', 'надпись внизу экрана'], jump: ['Space', 'стрелку вверх'], cov: ['KeyX', 'стрелку вниз'], grab: ['KeyG', 'надпись над кнопками'], car: ['KeyF', 'кнопку с машиной'], hand: ['Space', 'кнопку «Р»'], phone: ['KeyB', 'кнопку с телефоном'], kit: ['KeyH', 'зелёную аптечку'], run: ['ShiftLeft', 'стик до упора'], map: ['KeyM', 'круг слева вверху'], rel: ['KeyR', 'кнопку с круглой стрелкой'], aim: ['правую кнопку мыши', 'кнопку прицела'] };
const LESS = [
  { id: 'cov', n: 'Укрытия и бой', need: 'm2', L: ['У стены, машины или ящика нажми {cov}: Макс прижмётся к укрытию.', 'Держи {aim}: Макс выглянет, выстрелит и спрячется обратно.', 'Подойди к врагу сзади пригнувшись и нажми {grab}: получится захват или тихое снятие.', 'Ранили? Нажми {kit}, если есть аптечка. Их продаёт аптека.'] },
  { id: 'park', n: 'Паркур', need: 'm1', L: ['Беги: держи {run}.', 'У забора, машины или стены нажми {jump}: Макс перемахнёт или заберётся.', 'На стене нажми {jump} ещё раз, чтобы оттолкнуться в другую сторону.', 'Лестницы и мостики ведут на крыши: там спокойнее всего уходить от полиции.'] },
  { id: 'cop', n: 'Как уйти от полиции', need: 'm1', L: ['Звёзды справа показывают, как сильно тебя ищут.', 'Скройся из виду: сверни, заедь во двор, поднимись на крышу. Звёзды замигают и погаснут.', 'Не выходит? Перекрась машину в «Свежем слое»: значок с баллончиком на карте.'] },
  { id: 'lock', n: 'Взлом и ночные кражи', need: 'm2', L: ['Приходи после десяти вечера к любому дому и нажми {act} у двери.', 'Загляни в окно: видно, дома ли хозяева и богато ли там.', 'Замок: стрелка бежит по кругу. Нажимай, когда она в светлой дуге. Три ошибки, и отмычка сломана.', 'Внутри ходи пригнувшись, нажав {cov}: шум будит хозяев. Телевизор гремит, кошелёк нет.', 'Добычу купит Моль на складах.'] },
  { id: 'ven', n: 'Своё дело с нуля', need: 'm4', L: ['Осмотри один из трёх пустых участков: у шоссе, на пляже или у порта.', 'Выбери кафе, клуб или мастерскую и купи материалы. Стройка идёт в три этапа, пару дней.', 'Найми людей. Управляющий сам заказывает товар и собирает кассу.', 'Заходи иногда: можно встать на смену, забрать деньги и проверить, не кончился ли товар.'] },
  { id: 'war', n: 'Районы', need: 'm2', L: ['Красные мечи на карте: район держит банда.', 'Приди с оружием к метке и нажми {act}. Врагов будет несколько волн.', 'Твой район приносит деньги каждый час. Иногда его пытаются отбить, тогда на карте появится красный знак.'] },
  { id: 'heist', n: 'Крупные дела', need: 'm10', L: ['Доска у гаража: банк, казино и поезд.', 'Сначала разведка, потом план, потом само дело. От плана зависят добыча и отход.', 'После дела охрана злится несколько дней. Потом можно повторить: добыча будет больше.'] },
  { id: 'det', n: 'Детективное агентство', need: 'm9', L: ['Возьми папку у Ады в агентстве «Лупа».', 'Обходи места с лупой на карте, осматривай улики и говори со свидетелями.', 'Блокнот лежит в телефоне ({phone}). Когда улик хватит, вернись и назови виновного.'] },
  { id: 'fast', n: 'Быстрая поездка', need: 'm1', L: ['Открой карту ({map}) и выбери место.', 'В знакомые места можно поехать сразу и бесплатно, вместе с машиной. Дорога в новое место стоит денег.', 'Во время задания и погони не получится.'] }
];
const HOW = {
  t: 5, last: null, tx(s) { return s.replace(/\{(\w+)\}/g, (_, k) => { const q = LTOK[k]; if (!q) return ''; return TOUCH ? q[1] : /^(Key|Space|Shift)/.test(q[0]) ? KEYS.lab(q[0]) : q[0]; }); },
  open(l, back) { this.mark(l.id); if (!back) G.paused = true; const o = document.createElement('ol'); o.className = 'how'; for (const s of l.L) { const li = document.createElement('li'); li.textContent = this.tx(s); o.append(li); } openMenu(l.n, '', [o, ...(back ? [['Назад', '', back]] : [])], 'Понятно'); },
  mark(id) { const S = G.ev.how || (G.ev.how = []); if (!S.includes(id)) S.push(id); }, seen: id => (G.ev.how || []).includes(id),
  menu(back) { openMenu('Как это делается', 'Коротко, по шагам.', [...LESS.filter(l => M.done[l.need]).map(l => [l.n, this.seen(l.id) ? '' : 'новое', () => this.open(l, () => this.menu(back))]), ['Все клавиши', '', () => openMenu('Управление', '', [helpList(), ['Назад', '', () => this.menu(back)]])], ['Назад', '', back]]); },
  // урок предлагаем один раз, когда игрок впервые столкнулся с новым
  W: { cov: () => G.peds.some(p => p.team === 'jack' && p.st === 'fight' && p.w !== 'fist' && dist2(p, player) < 40), lock: () => !!DOM.near && DOM.night(), ven: () => VPLOT.some(p => dist2(p, player.pos()) < 45), war: () => WAR.z && zGang(WAR.z) && !zMine(WAR.z), heist: () => POINTS.some(p => p.ic === 'plan' && dist2(p, player) < 9), det: () => POINTS.some(p => p.ic === 'lupa' && dist2(p, player) < 9), cop: () => G.stars > 1, park: () => !!player.car === false && player.run && G.stats.km > .3 },
  update(dt) { if ((this.t -= dt) > 0) return; this.t = 1; if (OPT.tips === false || G.cut || G.menu || IN.cur || player.dead || TOAST.box().children.length) return; for (const l of LESS) if (M.done[l.need] && !this.seen(l.id) && this.W[l.id]?.()) { this.mark(l.id); this.last = l; this.until = G.time + 12; this.t = 40; TOAST.add(TOUCH ? `Новое: ${l.n.toLowerCase()}. Коснись, чтобы узнать, как это делать` : `Новое: ${l.n.toLowerCase()}. Нажми ${KEYS.lab('KeyJ')}, покажу как`, 'hint new', 9, () => this.open(l)); return; } }
};

/* ---------- журнал: одна цель сейчас и всё, что ещё можно сделать ---------- */
const TODO = {
  t: 0, on: '',
  // что дальше по сюжету: { t: текст, x, z }
  next() { const m = available()[0]; if (!m || !M.done.m1) return null; const n = NPCS[m.giver]; if (!n) return null; const x = n.x(), z = n.z(); return { t: `${WHO[m.who][0]}, «${m.name}»`, n: `${WHO[m.who][0]}: задание «${m.name}»`, x, z, k: 'story' }; },
  A: () => [
    ['Захватить районы', 'war', 'm2', ZONES.filter(zMine).length, ZONES.length], ['Купить заведения', 'prop', 'm2', BIZ.own().length, PROPS_.length], ['Построить своё дело', 'ven', 'm4', Object.keys(VEN.ev.p).length, VPLOT.length], ['Вырастить свой район на острове', 'blk', 'm4', BLK.v?.st || 0, 5], ['Помочь подземному городу под метро', 'metro', 'm2', G.ev.und?.st || 0, 6], ['Крупные дела: банк, казино, поезд', 'plan', 'm10'], ['Раскрыть дела в «Лупе»', 'lupa', 'm9', Object.values(G.ev.dt?.d || {}).filter(v => v === 1).length, CASES.length], ['Выиграть Кубок Паломо', 'cup', 'm4'], ['Тихая работа для Тени', 'quiet', 'm6'], ['Доска розыска', 'want', 'm6'], ['Собрать кассеты', 'tape', 'm1', G.tapes.length, TAPES.length], ['Особые прыжки', 'jump', 'm1', G.jumps.length, JUMPS.length], ['Легендарные звери', 'hunt', 'm1', G.hunt.leg.length, Object.keys(LEGENDS).length], ...(G.lands.includes('jungle') ? [['Золотые маски', 'mask', 'm1', G.masks.length, MASKS.length]] : []), ['Купить дома', 'house', 'm1', Object.keys(G.hs).length, HOUSES.length], ['Уличные гонки Лолы', 'race', 'm4']
  ],
  at(k) { if (k === 'tape') { const p = player.pos(); let b = null, d = 1e9; TAPES.forEach((t, i) => { const w = Math.hypot(t[0] - p.x, t[1] - p.z); if (!G.tapes.includes(i) && w < d) { d = w; b = { x: t[0], z: t[1], n: 'Кассета где-то здесь' }; } }); return b; } return MF.near(k); },
  route(q, n) { if (!q) return; NAV.way = { x: q.x, z: q.z, n: n || q.n }; NAV.t = 0; closeMenu(); toast(M.obj?.p ? 'Маршрут к метке появится после задания' : 'Маршрут на карте'); },
  open(back) {
    G.paused = true; const s = this.next(), D = (q => q ? distT(dist2(q, player.pos())) : ''), H = t => { const h = document.createElement('h3'); h.textContent = t; h.className = 'jh'; return h; }, rows = [H('Сейчас')];
    if (M.cur) rows.push([M.cur.name || 'Задание', M.obj ? M.obj.t : '', () => closeMenu()]); else if (BIZ.def) rows.push([`${BIZ.def.p.name}: налёт на кассу!`, D(BIZ.def.p), () => this.route(BIZ.def.p)]); else if (WAR.def) rows.push([`${WAR.def.z.name}: район атакуют!`, D(WAR.def.z), () => this.route(WAR.def.z)]); if (s) rows.push([s.t, M.cur ? 'потом' : s.x > 1450 !== NV.on ? 'за морем' : D(s), () => this.route(s)]); else if (M.done.m1 && !available().length) rows.push(['Сюжет пройден. Город твой', '', () => ACH.menu(() => this.open(back))]);
    for (const m of available().slice(1)) { const n = NPCS[m.giver]; if (n) { const q = { x: n.x(), z: n.z() }; rows.push([`${WHO[m.who][0]}, «${m.name}»`, q.x > 1450 !== NV.on ? 'за морем' : D(q), () => this.route(q, `${WHO[m.who][0]}: задание «${m.name}»`)]); } }
    if (M.done.m1) { rows.push(H('По городу')); const A = this.A().filter(a => M.done[a[2]]), fin = a => a[4] && a[3] >= a[4]; for (const a of [...A.filter(q => !fin(q)), ...A.filter(fin)]) { const q = fin(a) ? null : this.at(a[1]); rows.push([a[0], fin(a) ? 'готово' : a[4] ? `${a[3]} из ${a[4]}` : D(q), () => q ? this.route(q) : 0, !q]); } }
    rows.push(H('Помощь'), ['Как это делается', LESS.some(l => M.done[l.need] && !HOW.seen(l.id)) ? 'есть новое' : '', () => HOW.menu(() => this.open(back))], ['Достижения', `${Object.keys(G.ach).length} из ${ACHS.length}`, () => ACH.menu(() => this.open(back))]); openMenu('Журнал дел', 'Выбери дело, и на карте появится маршрут.', back ? [...rows, ['Назад', '', back]] : rows);
  },
  // строка под картой: одна понятная цель, пока нет задания
  hud(dt) {
    if ((this.t -= dt) > 0) return; this.t = .4; const e = $('next'), w = NAV.way, q = OPT.next === false || M.cur || M.obj || IN.cur || G.stars || !M.done.m1 || RDS.ride ? null : w ? { t: (w.n || 'Твоя метка').split(': ')[0], x: w.x, z: w.z, w: 1 } : this.next(); const s = q ? (q.w ? '' : 'Дальше: ') + q.t + '|' + (q.x > 1450 !== NV.on ? 'за морем' : distT(dist2(q, player.pos()))) : ''; if (s === this.on) return; this.on = s; e.hidden = !q; if (q) { const [a, b] = s.split('|'); e.firstChild.textContent = a; e.lastChild.textContent = b; }
  }
};
{
  const e = document.createElement('button'); e.id = 'next'; e.hidden = true; e.innerHTML = '<span></span><b></b>'; e.onclick = () => { if (!G.menu) TODO.open(); }; $('obj').after(e); $('obj').addEventListener('click', () => { if (!G.menu) TODO.open(); });
  const st = step; step = dt => { st(dt); if (!G.on) return; FAST.update(dt); HOW.update(dt); TODO.hud(dt); }; const kg = keysGame; keysGame = () => { kg(); if (!G.menu && !BM.on && !G.cut && !player.dead && !PHOTO.on && hit('KeyJ')) HOW.last && G.time < HOW.until ? (HOW.open(HOW.last), HOW.last = null) : TODO.open(); };
  const mp = menuPause; menuPause = () => { mp(); const L = $('ml').children, b = document.createElement('button'); b.textContent = 'Журнал дел'; b.onclick = () => { snd.ui(); TODO.open(menuPause); }; L[0].after(b); };
}
