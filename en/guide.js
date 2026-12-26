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
const distT = d => d > 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 10) * 10 + ' m';

/* ---------- быстрая поездка: туда, где уже бывал, бесплатно и вместе с машиной ---------- */
const FAST = {
  t: 0, S: null, key: (x, z) => Math.round(x / 90) + ',' + Math.round(z / 90),
  get set() { const v = G.ev.vis || (G.ev.vis = []); if (!this.S || this.S.src !== v) { this.S = new Set(v); this.S.src = v; } return this.S; },
  been(q) { if (M.done.m2 && inCity(q.x, q.z)) return true; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (this.set.has(this.key(q.x + i * 90, q.z + j * 90))) return true; return false; },
  update(dt) { if ((this.t -= dt) > 0 || IN.cur) return; this.t = 1; const p = player.pos(); if (p.y > 200 || p.y < SEA - 3) return; const k = this.key(p.x, p.z); if (!this.set.has(k)) { this.set.add(k); G.ev.vis.push(k); } },
  why(q) { if (q.x > 1450 !== NV.on) return 'Only the ferry or the plane crosses the sea'; if (!M.done.m1) return 'Help Marko first'; const w = PHONE.why(); if (w) return w; if (dist2(q, player.pos()) < 60) return 'It is right here'; return PHONE.road(q.x, q.z) ? '' : 'No roads there, you have to make your own way'; },
  cost(q) { return this.been(q) ? 0 : PHONE.cost(q); },
  go(q) {
    if (this.why(q)) return; const c = this.cost(q); if (G.money < c) { snd.sad(); $('mapcd').querySelector('small').textContent = 'Not enough money for the trip'; return; } const r = PHONE.road(q.x, q.z), car = player.car; BM.close(); if (c) cash(-c);
    fade(() => { GANG.stowCrew(); G.hour += dist2(q, player.pos()) / 700; if (G.hour >= 24) { G.hour -= 24; nextDay(); } const y = groundLow(r[0], r[1]) + .1, h = Math.atan2(q.x - r[0], q.z - r[1]); if (car && !car.gone && car.hp > 0) { Object.assign(car, { x: r[0], z: r[1], y, h: r[2], vx: 0, vz: 0, vy: 0, yaw: 0, thr: 0, st: 0, grounded: true }); player.x = r[0]; player.z = r[1]; player.y = y; CAM.yaw = r[2]; } else placeP(r[0], y, r[1], h); camInit = false; FAST.t = 0; NAV.way = null; NAV.path = null; NAV.t = 0; if (!TOUCH) lockMouse(); });
  }
};

/* ---------- карта: поиск, разделы, карточка места ---------- */
{
  const ui_ = $('mapui'), box = document.createElement('input'), seg = document.createElement('div'), cd = document.createElement('div'); box.id = 'mapq'; box.type = 'search'; box.placeholder = 'Find a place'; box.autocomplete = 'off'; box.setAttribute('aria-label', 'Find a place'); seg.className = 'mseg'; cd.id = 'mapcd'; cd.hidden = true; ui_.insertBefore(box, $('maplg')); ui_.insertBefore(seg, $('maplg')); $('mapv').append(cd);
  for (const t of ['keydown', 'keyup']) box.addEventListener(t, e => { e.stopPropagation(); if (t === 'keydown' && e.code === 'Escape') { if (box.value) { box.value = ''; BM.legend(); } else BM.close(); box.blur(); } if (t === 'keydown' && e.code === 'Enter') { $('maplg').querySelector('.lg')?.click(); box.blur(); } }); box.addEventListener('input', () => { $('maplg').hidden = false; BM.legend(); });
  const b0 = blips; blips = f => b0((x, z, k, n, e) => { if (!MF.hid(k)) f(x, z, k, n, e); }); // eslint-disable-line no-func-assign
  const goTo = q => { BM.x = q.x; BM.y = q.z; BM.hov = q; BM.route(q); BM.draw(); if (innerWidth < 700 || innerHeight < 430) { $('maplg').hidden = true; $('mlg').textContent = 'Icons'; } };
  BM.legend = function () {
    const L = $('maplg'), y = L.scrollTop, q = box.value; if (q.trim()) { const R = MF.find(q); L.replaceChildren(...R.map(r => { const b = document.createElement('button'); b.className = 'lg'; b.append(iconImg(r.k).cloneNode ? Object.assign(new Image(), { src: iconImg(r.k).toDataURL(), alt: '' }) : ''); const s = document.createElement('span'), i = document.createElement('b'); s.textContent = r.n; i.textContent = distT(r.d); b.append(s, i); b.onclick = () => goTo(r); return b; })); if (!R.length) { const p = document.createElement('p'); p.textContent = 'Nothing found'; L.append(p); } return; }
    const n = {}; MF.all((x, z, k) => { n[k] = (n[k] || 0) + 1; }); const off = new Set(Object.keys(ICONS).filter(k => { const p = this.pick; this.pick = null; const h = MF.hid(k); this.pick = p; return h; })), out = [];
    for (const gr in MAPG) { const K = Object.keys(ICONS).filter(k => ICONS[k][0] === gr && n[k]); if (!K.length) continue; const F = K.filter(k => !MF.must.includes(k)), h = document.createElement('button'); h.className = 'lgh'; h.innerHTML = `<span>${MAPG[gr][0]}</span>`; if (F.length) { const c = document.createElement('i'); c.className = 'eye' + (F.every(k => off.has(k)) ? ' no' : ''); h.append(c); h.onclick = () => MF.flip(F); } else h.disabled = true; out.push(h); for (const k of K) { const r = document.createElement('div'); r.className = 'lgr' + (off.has(k) ? ' no' : ''); r.innerHTML = `<button class="lg" data-k="${k}"><img alt="" src="${iconImg(k).toDataURL()}"><span>${ICONS[k][1]}</span><b>${n[k] > 1 ? n[k] : ''}</b></button>`; const b = r.firstChild; b.onpointerenter = e => { if (e.pointerType === 'mouse') { this.pick = k; this.draw(); } }; b.onpointerleave = () => { if (this.pick) { this.pick = null; this.draw(); } }; b.onclick = () => { const t = MF.near(k); if (t) k === 'way' || k === 'dest' ? (this.x = t.x, this.y = t.z, this.draw()) : goTo(t); }; if (!MF.must.includes(k)) { const e = document.createElement('button'); e.className = 'eye' + (off.has(k) ? ' no' : ''); e.setAttribute('aria-label', off.has(k) ? 'Show' : 'Hide'); e.onclick = () => MF.flip([k]); r.append(e); } out.push(r); } }
    L.replaceChildren(...out); L.scrollTop = y; seg.replaceChildren(...[['main', 'Main'], ['all', 'All']].map(([k, t]) => { const b = document.createElement('button'); b.textContent = t; b.classList.toggle('on', MF.m === k); b.onclick = () => MF.set(k); return b; }));
    $('mapst').textContent = `Tapes ${G.tapes.length}/${TAPES.length}, jumps ${G.jumps.length}/${JUMPS.length}` + (M.done.m2 ? `, districts ${ZONES.filter(zMine).length}/${ZONES.length}` : '');
  };
  // карточка выбранного места: расстояние, маршрут, быстрая поездка
  let cur = null; const card = () => {
    const w = NAV.way; if (!BM.on || !w) { cur = null; cd.hidden = true; return; } if (cur === w) return; cur = w; const near = (BM.ms || []).find(m => m.k !== 'way' && Math.hypot(m.x - w.x, m.z - w.z) < 4), n = w.n || near?.n || 'Your marker', why = FAST.why(w), c = FAST.cost(w), b = document.createElement('b'), s = document.createElement('small'), r = document.createElement('div'); w.n = n; b.textContent = n.split(': ')[0]; s.textContent = distT(dist2(w, player.pos())) + (why ? '. ' + why : FAST.been(w) ? ', you know this place' : ', a new place');
    const B = (t, f, cl) => { const q = document.createElement('button'); q.textContent = t; q.onclick = f; if (cl) q.className = cl; r.append(q); }; if (!why) B(c ? `Travel · $${c}` : 'Travel now', () => FAST.go(w), 'pri'); B('Remove marker', () => { NAV.way = null; BM.hov = null; NAV.t = 0; BM.draw(); }); cd.replaceChildren(b, s, r); cd.hidden = false;
  };
  const dr = BM.draw; BM.draw = function () { dr.call(this); card(); }; const rt = BM.route; BM.route = function (q) { rt.call(this, q); if (NAV.way) NAV.way.n = q.n; }; const op = BM.open; BM.open = function () { box.value = ''; cur = null; op.call(this); }; const cl = BM.close; BM.close = function () { cl.call(this); box.blur(); cd.hidden = true; };
}

/* ---------- короткие уроки: что нажимать. {act} и другие слова в скобках превращаются в клавиши игрока ---------- */
const LTOK = { act: ['KeyE', 'the label at the bottom'], jump: ['Space', 'the up arrow'], cov: ['KeyX', 'the down arrow'], grab: ['KeyG', 'the label above the buttons'], car: ['KeyF', 'the car button'], hand: ['Space', 'the H button'], phone: ['KeyB', 'the phone button'], kit: ['KeyH', 'the green medkit'], run: ['ShiftLeft', 'the stick all the way'], map: ['KeyM', 'the circle at the top left'], rel: ['KeyR', 'the circular arrow button'], aim: ['the right mouse button', 'the aim button'] };
const LESS = [
  { id: 'cov', n: 'Cover and combat', need: 'm2', L: ['Next to a wall, a car or a crate press {cov}: Max takes cover.', 'Hold {aim}: Max leans out, shoots and hides again.', 'Crouch up behind an enemy and press {grab} for a hold or a quiet takedown.', 'Hurt? Press {kit} if you have a medkit. The pharmacy sells them.'] },
  { id: 'park', n: 'Parkour', need: 'm1', L: ['Run: hold {run}.', 'At a fence, a car or a wall press {jump}: Max vaults it or climbs up.', 'On a wall press {jump} again to kick off the other way.', 'Ladders and planks lead to the roofs, the calmest way to lose the police.'] },
  { id: 'cop', n: 'How to lose the police', need: 'm1', L: ['The stars on the right show how badly they want you.', 'Break the line of sight: turn off, use a yard, go up on a roof. The stars blink and fade.', 'Not working? Respray the car at Fresh Coat: the spray can on the map.'] },
  { id: 'lock', n: 'Lockpicking and night burglary', need: 'm2', L: ['Come to any house after ten at night and press {act} at the door.', 'Look through the window to see if anyone is home and how rich the place is.', 'The lock: an arrow runs in a circle. Press when it is inside the light arc. Three mistakes break the pick.', 'Inside, stay crouched with {cov}: noise wakes the owners. A TV rattles, a wallet does not.', 'Moth at the warehouses buys the loot.'] },
  { id: 'ven', n: 'Starting a business', need: 'm4', L: ['Look at one of three empty plots: by the highway, on the beach or by the port.', 'Choose a café, a club or a workshop and buy materials. Building takes three stages, a couple of days.', 'Hire people. A manager orders stock and collects the till for you.', 'Drop by sometimes: work a shift, take the money and check that the stock has not run out.'] },
  { id: 'war', n: 'Districts', need: 'm2', L: ['Red swords on the map mean a gang holds the district.', 'Bring a weapon to the marker and press {act}. Enemies come in several waves.', 'Your district pays every hour. Sometimes a gang tries to take it back, and a red sign appears on the map.'] },
  { id: 'heist', n: 'Big jobs', need: 'm10', L: ['The board by the garage: the bank, the casino and the train.', 'First scout, then plan, then the job itself. The plan decides the loot and the getaway.', 'Security stays angry for a few days. After that you can do it again for more loot.'] },
  { id: 'det', n: 'Detective agency', need: 'm9', L: ['Take a folder from Ada at the Loupe agency.', 'Visit the magnifier marks on the map, examine clues and talk to witnesses.', 'The notebook is in your phone ({phone}). With enough clues, come back and name the culprit.'] },
  { id: 'fast', n: 'Fast travel', need: 'm1', L: ['Open the map ({map}) and choose a place.', 'Travel to places you know at once and for free, with your car. A trip to a new place costs money.', 'It does not work during a mission or a chase.'] }
];
const HOW = {
  t: 5, last: null, tx(s) { return s.replace(/\{(\w+)\}/g, (_, k) => { const q = LTOK[k]; if (!q) return ''; return TOUCH ? q[1] : /^(Key|Space|Shift)/.test(q[0]) ? KEYS.lab(q[0]) : q[0]; }); },
  open(l, back) { this.mark(l.id); if (!back) G.paused = true; const o = document.createElement('ol'); o.className = 'how'; for (const s of l.L) { const li = document.createElement('li'); li.textContent = this.tx(s); o.append(li); } openMenu(l.n, '', [o, ...(back ? [['Back', '', back]] : [])], 'Got it'); },
  mark(id) { const S = G.ev.how || (G.ev.how = []); if (!S.includes(id)) S.push(id); }, seen: id => (G.ev.how || []).includes(id),
  menu(back) { openMenu('How it works', 'Short, step by step.', [...LESS.filter(l => M.done[l.need]).map(l => [l.n, this.seen(l.id) ? '' : 'new', () => this.open(l, () => this.menu(back))]), ['All keys', '', () => openMenu('Controls', '', [helpList(), ['Back', '', () => this.menu(back)]])], ['Back', '', back]]); },
  // урок предлагаем один раз, когда игрок впервые столкнулся с новым
  W: { cov: () => G.peds.some(p => p.team === 'jack' && p.st === 'fight' && p.w !== 'fist' && dist2(p, player) < 40), lock: () => !!DOM.near && DOM.night(), ven: () => VPLOT.some(p => dist2(p, player.pos()) < 45), war: () => WAR.z && zGang(WAR.z) && !zMine(WAR.z), heist: () => POINTS.some(p => p.ic === 'plan' && dist2(p, player) < 9), det: () => POINTS.some(p => p.ic === 'lupa' && dist2(p, player) < 9), cop: () => G.stars > 1, park: () => !!player.car === false && player.run && G.stats.km > .3 },
  update(dt) { if ((this.t -= dt) > 0) return; this.t = 1; if (OPT.tips === false || G.cut || G.menu || IN.cur || player.dead || TOAST.box().children.length) return; for (const l of LESS) if (M.done[l.need] && !this.seen(l.id) && this.W[l.id]?.()) { this.mark(l.id); this.last = l; this.until = G.time + 12; this.t = 40; TOAST.add(TOUCH ? `New: ${l.n.toLowerCase()}. Tap to see how it works` : `New: ${l.n.toLowerCase()}. Press ${KEYS.lab('KeyJ')} and I will show you`, 'hint new', 9, () => this.open(l)); return; } }
};

/* ---------- журнал: одна цель сейчас и всё, что ещё можно сделать ---------- */
const TODO = {
  t: 0, on: '',
  // что дальше по сюжету: { t: текст, x, z }
  next() { const m = available()[0]; if (!m || !M.done.m1) return null; const n = NPCS[m.giver]; if (!n) return null; const x = n.x(), z = n.z(); return { t: `${WHO[m.who][0]}, "${m.name}"`, n: `${WHO[m.who][0]}: mission "${m.name}"`, x, z, k: 'story' }; },
  A: () => [
    ['Take the districts', 'war', 'm2', ZONES.filter(zMine).length, ZONES.length], ['Buy businesses', 'prop', 'm2', BIZ.own().length, PROPS_.length], ['Build your own business', 'ven', 'm4', Object.keys(VEN.ev.p).length, VPLOT.length], ['Grow your district on the island', 'blk', 'm4', BLK.v?.st || 0, 5], ['Help the underground city below the metro', 'metro', 'm2', G.ev.und?.st || 0, 6], ['Big jobs: bank, casino, train', 'plan', 'm10'], ['Solve cases at the Loupe', 'lupa', 'm9', Object.values(G.ev.dt?.d || {}).filter(v => v === 1).length, CASES.length], ['Win the Palomo Cup', 'cup', 'm4'], ['Quiet work for Shade', 'quiet', 'm6'], ['Wanted board', 'want', 'm6'], ['Collect the tapes', 'tape', 'm1', G.tapes.length, TAPES.length], ['Special jumps', 'jump', 'm1', G.jumps.length, JUMPS.length], ['Legendary animals', 'hunt', 'm1', G.hunt.leg.length, Object.keys(LEGENDS).length], ...(G.lands.includes('jungle') ? [['Golden masks', 'mask', 'm1', G.masks.length, MASKS.length]] : []), ['Buy homes', 'house', 'm1', Object.keys(G.hs).length, HOUSES.length], ['Lola\'s street races', 'race', 'm4']
  ],
  at(k) { if (k === 'tape') { const p = player.pos(); let b = null, d = 1e9; TAPES.forEach((t, i) => { const w = Math.hypot(t[0] - p.x, t[1] - p.z); if (!G.tapes.includes(i) && w < d) { d = w; b = { x: t[0], z: t[1], n: 'There is a tape around here' }; } }); return b; } return MF.near(k); },
  route(q, n) { if (!q) return; NAV.way = { x: q.x, z: q.z, n: n || q.n }; NAV.t = 0; closeMenu(); toast(M.obj?.p ? 'The route to your marker will show after the mission' : 'Route is on the map'); },
  open(back) {
    G.paused = true; const s = this.next(), D = (q => q ? distT(dist2(q, player.pos())) : ''), H = t => { const h = document.createElement('h3'); h.textContent = t; h.className = 'jh'; return h; }, rows = [H('Now')];
    if (M.cur) rows.push([M.cur.name || 'Mission', M.obj ? M.obj.t : '', () => closeMenu()]); else if (BIZ.def) rows.push([`${BIZ.def.p.name}: the till is being raided!`, D(BIZ.def.p), () => this.route(BIZ.def.p)]); else if (WAR.def) rows.push([`${WAR.def.z.name}: district under attack!`, D(WAR.def.z), () => this.route(WAR.def.z)]); if (s) rows.push([s.t, M.cur ? 'later' : s.x > 1450 !== NV.on ? 'overseas' : D(s), () => this.route(s)]); else if (M.done.m1 && !available().length) rows.push(['Story complete. The city is yours', '', () => ACH.menu(() => this.open(back))]);
    for (const m of available().slice(1)) { const n = NPCS[m.giver]; if (n) { const q = { x: n.x(), z: n.z() }; rows.push([`${WHO[m.who][0]}, "${m.name}"`, q.x > 1450 !== NV.on ? 'overseas' : D(q), () => this.route(q, `${WHO[m.who][0]}: mission "${m.name}"`)]); } }
    if (M.done.m1) { rows.push(H('Around the city')); const A = this.A().filter(a => M.done[a[2]]), fin = a => a[4] && a[3] >= a[4]; for (const a of [...A.filter(q => !fin(q)), ...A.filter(fin)]) { const q = fin(a) ? null : this.at(a[1]); rows.push([a[0], fin(a) ? 'done' : a[4] ? `${a[3]} of ${a[4]}` : D(q), () => q ? this.route(q) : 0, !q]); } }
    rows.push(H('Help'), ['How it works', LESS.some(l => M.done[l.need] && !HOW.seen(l.id)) ? 'something new' : '', () => HOW.menu(() => this.open(back))], ['Achievements', `${Object.keys(G.ach).length} of ${ACHS.length}`, () => ACH.menu(() => this.open(back))]); openMenu('Journal', 'Choose a thing to do and the route appears on the map.', back ? [...rows, ['Back', '', back]] : rows);
  },
  // строка под картой: одна понятная цель, пока нет задания
  hud(dt) {
    if ((this.t -= dt) > 0) return; this.t = .4; const e = $('next'), w = NAV.way, q = OPT.next === false || M.cur || M.obj || IN.cur || G.stars || !M.done.m1 || RDS.ride ? null : w ? { t: (w.n || 'Your marker').split(': ')[0], x: w.x, z: w.z, w: 1 } : this.next(); const s = q ? (q.w ? '' : 'Next: ') + q.t + '|' + (q.x > 1450 !== NV.on ? 'overseas' : distT(dist2(q, player.pos()))) : ''; if (s === this.on) return; this.on = s; e.hidden = !q; if (q) { const [a, b] = s.split('|'); e.firstChild.textContent = a; e.lastChild.textContent = b; }
  }
};
{
  const e = document.createElement('button'); e.id = 'next'; e.hidden = true; e.innerHTML = '<span></span><b></b>'; e.onclick = () => { if (!G.menu) TODO.open(); }; $('obj').after(e); $('obj').addEventListener('click', () => { if (!G.menu) TODO.open(); });
  const st = step; step = dt => { st(dt); if (!G.on) return; FAST.update(dt); HOW.update(dt); TODO.hud(dt); }; const kg = keysGame; keysGame = () => { kg(); if (!G.menu && !BM.on && !G.cut && !player.dead && !PHOTO.on && hit('KeyJ')) HOW.last && G.time < HOW.until ? (HOW.open(HOW.last), HOW.last = null) : TODO.open(); };
  const mp = menuPause; menuPause = () => { mp(); const L = $('ml').children, b = document.createElement('button'); b.textContent = 'Journal'; b.onclick = () => { snd.ui(); TODO.open(menuPause); }; L[0].after(b); };
}
