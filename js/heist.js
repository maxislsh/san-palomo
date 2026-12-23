'use strict';
/* Ограбление банка: доска в гараже, разведка, команда, подготовка, три плана и три отхода */
Object.assign(WHO, { bankir: ['Управляющий', '#e8d9a8'], payal: ['Паяльник', '#9fe0b8'], kirp: ['Кирпич', '#d99a6a'], zhuk: ['Жук', '#b8c06a'] });
Object.assign(LOOKS, {
  bguard: { skin: '#d99c72', shirt: '#c9b98a', pants: '#3a3428', shoe: '#1a1612', sleeve: 1, hat: 'cap', hatc: '#3a3428', badge: 1, tie: '#3a3428' },
  bankir: { skin: '#ecc7a4', shirt: '#4a4f63', pants: '#4a4f63', shoe: '#1a1612', sleeve: 1, tie: '#c9a13a', bald: 1, glasses: 1 },
  inkas: { skin: '#e9b793', shirt: '#3f5a4a', pants: '#2c3a32', shoe: '#1a1612', sleeve: 1, vest: '#22302a', hat: 'cap', hatc: '#22302a', hair: '#4b3423', eye: '#3f7fb8', wavy: 1, stubble: 1, glove: 1 },
  payal: { skin: '#ecc7a4', shirt: '#3a5a4a', pants: '#3a3f4a', shoe: '#222', sleeve: 1, glasses: 1, hair: '#7a4a24' },
  kirp: { skin: '#c08256', shirt: '#8a3f2a', pants: '#2a2a2e', shoe: '#15171a', sleeve: 1, big: 1, bald: 1, beard: 1, hair: '#2a1d14', glove: 1 }
});
ICONS.bank = ['svc', 'Банк', g => { ring(g, 12, 12, 8.2); line(g, 2.2, [12, 5, 12, 19]); line(g, 2.2, [5, 12, 19, 12]); dot(g, 12, 12, 3); }];
ICONS.plan = ['job', 'Доска: ограбление банка', g => { g.fillRect(2.5, 4, 19, 2.4); g.fillRect(2.5, 17.6, 19, 2.4); g.fillRect(2.5, 4, 2.4, 16); g.fillRect(19.1, 4, 2.4, 16); line(g, 2, [7.5, 14.5, 11, 9.5, 14, 13, 17, 9]); }];

const BK = { x: 32, z: 32, door: { x: 32, y: .2, z: 52.7 }, back: { x: 43, y: .2, z: 11.6 } };
const PLANS = {
  quiet: { n: 'Тихо', d: 'Ночью через окно со двора. Обойти охрану и открыть замок на слух.', v: 4000, prep: 'Жучки в щитках' },
  loud: { n: 'Громко', d: 'Через парадную дверь с буром. Больше всего денег и больше всего стрельбы.', v: 5200, prep: 'Бур со стройки' },
  trick: { n: 'Хитро', d: 'В форме инкассаторов. Управляющий сам откроет хранилище, но скоро приедут настоящие.', v: 3400, prep: 'Броневик банка' }
};
const HCREW = {
  lock: ['Взломщик', [['soyka', 14, 'Замки ей поддаются быстро'], ['payal', 6, 'Дешевле, но возится дольше']]],
  gun: ['Прикрытие', [['bruno', 12, 'Охраны и подмоги будет меньше'], ['kirp', 5, 'Дешевле, но шуму от него больше']]],
  car: ['Машина для отхода', [['lola', 12, 'Быстрая и крепкая машина, меньше звёзд'], ['zhuk', 5, 'Дешевле, но машина так себе']]]
};
G.bank = { s: 0, n: 0, day: 0, plan: '', c: {} };
const BANK = {
  mode: null, alarm: false, loot: 0, seen: 0,
  good: k => G.bank.c[k] === HCREW[k][1][0][0], cut: () => Object.keys(HCREW).reduce((s, k) => s + HCREW[k][1].find(q => q[0] === G.bank.c[k])[1], 0),
  fresh() { G.bank = { s: 0, n: 0, day: 0, plan: '', c: {} }; }, load(b) { this.fresh(); Object.assign(G.bank, b); },
  gate(open) { const b = this.box; if (b) { b.y0 = open ? IY - 3 : IY; b.y1 = open ? IY - 2 : IY + IH; } this.open = open; },
  foes: () => IN.cur ? IN.cur.L.filter(p => p.foe_ && p.st !== 'dead' && !p.gone) : [],
  foe(l, x, z, o = {}) { const p = IN.cur.ped(l, x, z, o.h ?? Math.PI, Object.assign({ team: 'jack', hp: 52, w: 'pistol', acc: .18 }, o)); p.foe_ = true; if (this.alarm || o.go) { p.st = 'fight'; p.target = player; p.mk = addMark(p, 1, 0xff5a2a, { arrow: true }); } return p; },
  // поднять тревогу: охрана стреляет, конусы гаснут
  raise(t) { if (this.alarm) return; this.alarm = true; this.seen = 0; this.wt = 7; ui.bar(null); bigText('Тревога!', t || '', 'fail', 2.4); snd.tone(880, .5, .2, 'square', 660); for (const p of this.foes()) { p.st = 'fight'; p.target = player; p.pace = null; if (!p.mk) p.mk = addMark(p, 1, 0xff5a2a, { arrow: true }); } this.cones(false); },
  cones(on) { for (const m of IN.cur?.cn || []) m.visible = on; },
  sweep() { for (const p of IN.cur?.L || []) if (p.mk && p.st === 'dead') { rmMark(p.mk); p.mk = null; } },
  // охрана ходит по кругу и смотрит вперёд; камера качается
  watch(dt) {
    const I = IN.cur; if (!I || this.alarm) return; const px = player.x, pz = player.z; let up = 0;
    const look = (x, z, h, R_, y) => { const d = Math.hypot(px - x, pz - z), a = Math.abs(angDiff(h, Math.atan2(px - x, pz - z))); return d < R_ && (a < .55 || d < 1.1) && !blocked(x, y, z, px, player.y + 1.2, pz) ? d < 3 ? 2.4 : 1.05 : 0; };
    I.pt.forEach((g, i) => { const c = I.cn[i]; if (g.st === 'dead') { c.visible = false; return; } if (g.pz > 0) { g.pz -= dt; g.h += Math.sin(G.time * 1.6) * dt * .8; } else if (g.st === 'idle') { const w = g.rt[g.ri = ((g.ri ?? -1) + 1) % g.rt.length]; g.dest = { x: BK.x + w[0], z: BK.z + w[1] }; g.near_ = .4; g.pace = 1.35; g.st = 'goto'; g.pz = 0; g.wk = true; } if (g.wk && g.st === 'idle') { g.wk = false; g.pz = 1.5; } c.position.set(g.x, IY + .05, g.z); c.rotation.y = g.h; up = Math.max(up, look(g.x, g.z, g.h, 7, g.y + 1.5)); if (player.sp > 5.5 && dist2(g, player) < 5.5 && !blocked(g.x, g.y + 1.5, g.z, px, player.y + 1.2, pz)) up = Math.max(up, .8); });
    const c = I.cn[I.pt.length], h = Math.sin(G.time * .7) * .8; if (c) { c.visible = !this.cam; if (!this.cam) { c.position.set(BK.x, IY + .06, BK.z - 4.6); c.rotation.y = h; up = Math.max(up, look(BK.x, BK.z - 4.6, h, 7, IY + 2.5)); } }
    this.seen = clamp(this.seen + (up ? up * dt : -dt * .5), 0, 1); ui.bar(this.seen > 0 ? 'Тебя замечают' : null, this.seen, '#ff7a4a'); if (this.seen >= 1) this.raise('Тебя заметили');
  },
  // подмога от входа
  waves(dt, every) { this.wt -= dt; if (this.wt < 0) { this.wt = every; const n = this.foes().length; for (let k = n; k < Math.min(5, n + 2); k++) this.foe(k % 2 ? 'swat' : 'bguard', (k % 2 ? 1 : -1) * 1.6, 11 - k * .3, { go: true, w: k % 2 ? 'smg' : 'pistol', hp: 58 }); } this.sweep(); },
  pals(dt) { const I = IN.cur; this.pt_ = (this.pt_ || 0) - dt; if (this.pt_ > 0) return; this.pt_ = .5; const F = this.foes(); for (const a of I.L) if (a.pal) { const t = F.sort((p, q) => dist2(p, a) - dist2(q, a))[0]; if (t) { a.st = 'fight'; a.target = t; } else a.st = 'idle'; } }
};

/* ---------- зал банка ---------- */
const VSPOT = [[-7, -7.4], [-7, -11], [-2.6, -11.8], [2.6, -11.8], [7, -11], [7, -7.4]];
INS.push({ id: 'bank', name: 'Банк «Паломо Траст»', x: BK.x, z: BK.z, w: 18, l: 26, pal: ['#d8d0bf', '#efe6d0', '#7a5a34', '#f6f1e4', '#c2b69e'], tile: 1.5,
  build(r) {
    const wd = '#7a5a34', st = '#8f979d', gd = '#d9b45a'; r.box(-2.5, 0, 3, 13, 1.1, .8, wd, 1).box(-2.5, 1.1, 3, 13.2, .07, 1, '#f3ead6'); for (const x of [-7, -3.5, 0]) r.box(x + 1.75, 1.17, 3.1, .08, .9, .5, gd).box(x, 1.17, 2.8, .5, .35, .35, '#33383c');
    for (const x of [-5.2, 5.2]) for (const z of [8.2]) { r.box(x, 0, z, .9, IH, .9, '#e2d6bc', 1).box(x, 0, z, 1.2, .35, 1.2, gd).box(x, IH - .4, z, 1.2, .4, 1.2, gd); } r.box(0, .01, 8, 3, .02, 9, '#8a2f3a'); for (const x of [-7.8, 7.8]) r.box(x, 0, 5.6, .9, .5, 2.2, '#8a2f3a', 1).box(x + Math.sign(x) * .35, .5, 5.6, .2, .5, 2.2, '#8a2f3a'); r.plant(-8, 11.8).plant(8, 11.8);
    for (const s of [-1, 1]) { r.box(s * 5.2, 0, -5, 7.6, IH, .5, st, 1); } r.box(0, 3.1, -5, 2.8, IH - 3.1, .5, st); r.box(-4.4, 0, -.6, 2, .8, 1, wd, 1).box(-4.4, .8, -.7, .6, .45, .1, '#26272b').box(4, 0, -.6, 2, .8, 1, wd, 1).box(4, .8, -.7, .6, .45, .1, '#26272b');
    r.box(-8.75, 1, -3, .4, 1.4, 1.8, '#3a4045').box(-8.52, 1.3, -3.35, .03, .5, .6, '#7fe0c8').box(-8.52, 1.3, -2.6, .03, .5, .6, '#7fc4e8'); r.box(0, 3.3, -4.6, .25, .25, .5, '#26272b');
    r.box(0, .012, -9, 17.6, .02, 7.6, '#a9b0b4'); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) r.box(s * 8.85, .4 + j * .85, -11.8 + k * 1.75, .2, .75, 1.6, j + k & 1 ? '#c2c9cd' : '#b2babf').box(s * 8.72, .7 + j * .85, -11.8 + k * 1.75, .06, .12, .3, gd); for (const [x, z] of VSPOT) r.box(x, 0, z, 1.5, .75, 1, '#5f676d', 1);
    r.text('ПАЛОМО ТРАСТ', 0, 3.85, -4.72, 7, .8, '#2c3f36', '#f0d28a', 0, 60).text('ВАШИ ДЕНЬГИ\nУ НАС', -8.94, 2.9, 8, 3.4, 1.4, '#8a2f3a', '#fff1d2', Math.PI / 2, 58).text('КАССА', -2.5, 3.6, 3.2, 3, .6, '#2c3f36', '#f0d28a', 0, 90); BANK.box = r.solid(0, -5, 2.8, .5, 0, IH);
  },
  dyn(I) {
    const g = I.gate = new THREE.Group(); g.position.set(-1.4, 0, -4.9); const c = col('#aab2b8'), y = col('#d9b45a'); g.add(new THREE.Mesh(mergeGeo([{ g: bx3(2.8, 3.1, .3), c, m: mx(1.4, 1.55, 0) }, { g: cyl(1.05, 1.05, .16, 28), c: col('#c9d0d4'), m: mx(1.4, 1.6, .2, Math.PI / 2) }, { g: cyl(.12, .12, .3, 10), c: y, m: mx(1.4, 1.6, .38, Math.PI / 2) }, ...[0, 1, 2].map(k => ({ g: bx3(1.1, .08, .08), c: y, m: mx(1.4, 1.6, .46, 0, 0, k * Math.PI / 3) }))]), MATS.plain)); I.dg.add(g); BANK.gate(false);
    I.cash = VSPOT.map(([x, z]) => { const L = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 2 + (i + j) % 2; k++) L.push({ g: bx3(.24, .1, .24), c: col(k % 2 ? '#7fb88a' : '#5f9a6e'), m: mx(-.56 + i * .28, .8 + k * .11, -.28 + j * .28) }); const m = new THREE.Mesh(mergeGeo(L), MATS.plain); m.position.set(x, 0, z); I.dg.add(m); return m; }); I.pt = []; I.cn = [];
  },
  peds(I) {
    const m = BANK.mode, F = (x, z, h, rt, o) => { const p = BANK.foe('bguard', x, z, Object.assign({ h }, o)); if (rt) { p.rt = rt; I.pt.push(p); const h0 = p.hurt; p.hurt = function (d, by, imp) { if (by === player && !BANK.alarm && WEAP[player.w].melee) { snd.punch(this); return this.die(null); } if (by === player) BANK.raise('Охрана тебя услышала'); h0.call(this, d, by, imp); }; } return p; };
    if (m === 'quiet') { F(-3, 9, 0, [[2.5, 10], [7, 10], [7, 5.4], [-6.6, 5.4], [-2.6, 6.6]]); F(5.6, 1, 0, [[6.4, 1], [-7, 1], [-7, -3], [6.4, -3]]); if (!BANK.good('gun')) F(6.8, 4.6, Math.PI, [[6.8, 3.2], [2, 5.6]]);
      const g = new THREE.CircleGeometry(7, 14, Math.PI / 2 - .55, 1.1).rotateX(Math.PI / 2), mt = new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }); for (let i = 0; i <= I.pt.length; i++) { const c = new THREE.Mesh(g, mt); scene.add(c); M.temp.push({ m: c }); I.cn.push(c); } return; }
    if (m === 'loud') { for (const [x, z] of [[-6.5, 9.5], [-6.8, 10.8], [7, 9.8]]) { const c = I.ped(pick(CIV), x, z, 0, { god: true, friend: true }); c.mode = 'hands'; } for (const [x, h] of [[-7, 0], [-3.4, 0]]) { const c = I.ped(CIV[x & 7], x, 1.6, h, { god: true, friend: true }); c.mode = 'hands'; } F(6.4, 2, 0, null, { go: true }); F(-1, -2, 0, null, { go: true }); if (!BANK.good('gun')) F(7, 7, 0, null, { go: true }); return; }
    const calm = { god: true, friend: true }; I.ped({ ...CIV[2], tie: '#8a2f3a' }, -7, 1.7, 0, calm); I.ped({ ...CIV[5], tie: '#8a2f3a' }, -3.4, 1.7, 0, calm); I.boss = I.ped('bankir', 5.6, m === 'trick' ? 4.8 : .8, 0, { ...calm, lookP: true }); I.ped(CIV[(G.day + 3) % 18], -3.4, 4.5, Math.PI, calm); I.ped(CIV[(G.day + 9) % 18], -6.9, 5.6, Math.PI / 2, { ...calm, act: 'sit' }); if (m === 'trick') { F(7.6, 9, -Math.PI / 2); F(-7.4, -1.6, Math.PI / 2); if (!BANK.good('gun')) F(2.6, -3.4, 0); } else I.ped('bguard', 7.6, 3.4, 0, calm);
  },
  pts: [{ x: -3.4, z: 4.6, name: 'Спросить о вкладе', open: () => toast(pick(['Кассир: «Полтора процента годовых. Не смейтесь, пожалуйста».', 'Кассир: «Вклад „Надёжный“. Название придумали до ограблений».', 'Кассир: «Ваша фамилия Вега? Одну минуту, я позову охрану».'])) }],
  update(I, dt) { const t = BANK.open ? -1.9 : 0; I.gate.rotation.y = damp(I.gate.rotation.y, t, 2.2, dt); } });
{ const d = INS[INS.length - 1]; POINTS.push({ ...BK.door, r: 1.2, ic: 'bank', name: d.name, open: () => M.cur ? toast('Сначала закончи задание') : IN.enter('bank') }); }

/* ---------- фасад и доска ---------- */
BANK.init = function () {
  const L = [], c = col('#efe6d0'), g = col('#d9b45a'), Z = 51.2; for (const x of [-6, -2.4, 2.4, 6]) { L.push({ g: cyl(.34, .4, 3.9, 12), c, m: mx(BK.x + x, 2.1, Z + 2) }, { g: bx3(1, .3, 1), c: g, m: mx(BK.x + x, .3, Z + 2) }); solid(BK.x + x, Z + 2, .8, .8, 0, 4); } L.push({ g: bx3(14, 1.3, 2.9), c, m: mx(BK.x, 4.65, Z + 1.35) }, { g: bx3(14.3, .15, 3.1), c: g, m: mx(BK.x, 5.36, Z + 1.4) }, { g: bx3(2.4, 3, .16), c: col('#5a4030'), m: mx(BK.x, 1.65, Z + .1) }, { g: bx3(1, 2.7, .2), c: col('#9cc4cf'), m: mx(BK.x - .55, 1.6, Z + .12) }, { g: bx3(1, 2.7, .2), c: col('#9cc4cf'), m: mx(BK.x + .55, 1.6, Z + .12) }, { g: bx3(1.6, 1.1, .16), c: col('#5a4030'), m: mx(BK.back.x, 1.5, 12.72) }, { g: bx3(1.4, .9, .2), c: col('#26323a'), m: mx(BK.back.x, 1.5, 12.7) }); solid(BK.x, Z + 1.35, 14, 2.9, 4, 5.4);
  // доска плана у гаража
  const G_ = PLACES.garage, bx = G_.x - 11.7, bz = G_.z - 8.85; L.push({ g: bx3(2.4, 1.7, .1), c: col('#6d4a30'), m: mx(bx, 1.85, bz) }); const m = new THREE.Mesh(mergeGeo(L), MATS.plain); scene.add(m); const t = textPlane('ПАЛОМО ТРАСТ', 9, 1.05, '#2c3f36', '#f0d28a', 44); t.position.set(BK.x, 4.66, Z + 2.83); scene.add(t);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.5), new THREE.MeshLambertMaterial({ map: canvasTex(384, 250, q => { q.fillStyle = '#c79a62'; q.fillRect(0, 0, 384, 250); const N = [[20, 18, 120, 84, '#f4ead2'], [160, 26, 96, 70, '#fff6b8'], [278, 16, 88, 96, '#dfe9ee'], [34, 128, 92, 96, '#dfe9ee'], [150, 124, 130, 100, '#f4ead2'], [300, 140, 68, 70, '#fff6b8']]; for (const n of N) { q.fillStyle = n[4]; q.fillRect(...n.slice(0, 4)); q.fillStyle = '#c8402f'; q.beginPath(); q.arc(n[0] + n[2] / 2, n[1] + 6, 5, 0, 7); q.fill(); q.strokeStyle = '#4a4a44'; q.lineWidth = 3; q.strokeRect(n[0] + 14, n[1] + 20, n[2] - 28, n[3] - 34); } q.strokeStyle = '#c8402f'; q.lineWidth = 3; q.beginPath(); q.moveTo(80, 24); q.lineTo(208, 32); q.lineTo(322, 22); q.lineTo(215, 130); q.lineTo(80, 134); q.stroke(); }) })); p.position.set(bx, 1.85, bz + .06); scene.add(p);
};
{ const f = LIFE.init; LIFE.init = function () { f.call(this); BANK.init(); }; }
POINTS.push({ get x() { return PLACES.garage.x - 11.7; }, get z() { return PLACES.garage.z - 7.5; }, r: 1.1, ic: 'plan', name: 'Доска плана: ограбление банка', need: 'm10', open: () => menuBank() });

function menuBank() {
  const b = G.bank, go_ = m => () => { closeMenu(); if (G.stars) return toast('Сначала оторвись от полиции'); delete M.done[m.id]; M.start(m); }; if (M.cur) return toast('Сначала закончи задание');
  if (b.n && b.day > G.day) return openMenu('Банк «Паломо Траст»', `После прошлого раза в банке удвоили охрану. Она устанет через ${b.day - G.day} дн.`, []);
  if (!b.s) return openMenu('Банк «Паломо Траст»', 'Самый толстый сейф в городе. Сначала надо посмотреть, что внутри.', [['Начать разведку', '', go_(HEIST[0])]]);
  if (b.s === 1) return menuPlan(); const p = PLANS[b.plan], who = Object.keys(HCREW).map(k => WHO[b.c[k]][0]).join(', '), re = ['Поменять план', '', () => { b.s = 1; b.plan = ''; b.c = {}; menuPlan(); }];
  openMenu(`План: ${p.n}`, `В деле: ${who}. Команде уйдёт ${BANK.cut()}% добычи.`, [b.s === 2 ? [`Подготовка: ${p.prep}`, '', go_(HEIST[1])] : ['Начать ограбление', '', go_(HEIST[2])], re]);
}
function menuPlan() { openMenu('Как войдём?', 'От плана зависят подготовка, добыча и отход.', Object.keys(PLANS).flatMap(k => { const p = document.createElement('p'); p.textContent = PLANS[k].d; return [[PLANS[k].n, `до $${(PLANS[k].v * 6 / 1000).toFixed(0)} 000`, () => { G.bank.plan = k; menuCrewBank(0); }], p]; })); }
function menuCrewBank(i) { const k = Object.keys(HCREW)[i], b = G.bank; if (!k) { b.s = 2; save(); return menuBank(); } const [t, L] = HCREW[k]; openMenu(t, 'Хорошие люди берут больше, но с ними проще.', [...L.flatMap(([w, c, d]) => { const p = document.createElement('p'); p.textContent = d; return [[WHO[w][0], `${c}%`, () => { b.c[k] = w; menuCrewBank(i + 1); }], p]; }), ['Назад', '', () => i ? menuCrewBank(i - 1) : menuPlan()]]); }

/* ---------- шаги внутри ---------- */
function* inBank(mode, at) { BANK.mode = mode; BANK.alarm = BANK.cam = false; BANK.seen = BANK.loot = 0; BANK.wt = 9; setStars(0); G.noCrime = true; if (player.car) player.exitCar(true); let t = 9; while (IN.cur?.d.id !== 'bank') { if (t > 3) { t = 0; IN.enter('bank'); } t += yield; } IN.cur.lock = true; ui.prompt(null); if (at) placeP(BK.x + at[0], IY, BK.z + at[1], at[2]); yield; }
function* outBank() { M.clearMarks(); ui.bar(null); ui.prompt(null); IN.leave(); while (IN.cur) yield; yield* wait(.2); BANK.mode = null; }
const bankOff = function () { ui.bar(null); ui.race(null); ui.prompt(null); IN.busy = false; IN.act = null; DIAL.hide(); const I = IN.cur; if (I?.d.id === 'bank' && !player.dead) IN.leave(); BANK.mode = null; if (this.look) { player.init(this.look); this.look = null; SAVE.off = false; } };
// замок: стрелка бежит по кругу, жать на зелёном
const DIAL = {
  el: null, show() { if (!this.el) { const c = this.el = document.createElement('canvas'); c.id = 'dial'; c.width = c.height = 360; c.addEventListener('pointerdown', e => { e.preventDefault(); inp.hits.Tap = true; }); document.body.append(c); } this.el.hidden = false; }, hide() { if (this.el) this.el.hidden = true; },
  draw(a, z, w, k, n, bad) { const g = this.el.getContext('2d'), R_ = 128; g.clearRect(0, 0, 360, 360); g.lineCap = 'butt'; g.fillStyle = 'rgba(16,48,45,.88)'; g.beginPath(); g.arc(180, 180, 172, 0, 7); g.fill(); g.lineWidth = 26; g.strokeStyle = bad > 0 ? '#c8432e' : '#33504c'; g.beginPath(); g.arc(180, 180, R_, 0, 7); g.stroke(); g.strokeStyle = '#7fe0a0'; g.beginPath(); g.arc(180, 180, R_, z - w / 2, z + w / 2); g.stroke(); g.strokeStyle = '#fff1d2'; g.lineWidth = 7; g.beginPath(); g.moveTo(180 + Math.cos(a) * 92, 180 + Math.sin(a) * 92); g.lineTo(180 + Math.cos(a) * 158, 180 + Math.sin(a) * 158); g.stroke(); for (let i = 0; i < n; i++) { g.fillStyle = i < k ? '#7fe0a0' : '#4d6a66'; g.beginPath(); g.arc(180 + (i - (n - 1) / 2) * 34, 180, 11, 0, 7); g.fill(); } }
};
function* crack(p, n, w, tick, text) {
  let k = 0, a = 0, v = 2.3, z = rnd(TAU), bad = 0; const m = addMark(p, 1.1, 0x5fe08a), at = () => dist2(player, p) < 1.7; setObj(text, p); let tip = false;
  while (k < n) {
    tick(yield); if (!at()) { if (tip) { tip = false; ui.prompt(null); } continue; } if (!tip) { tip = true; ui.prompt(['Взломать замок', () => { }]); } if (!(hit('KeyE') || hit('Act'))) continue; tip = false; ui.prompt(null); IN.busy = true; IN.act = 'jog'; IN.sp = 0; inp.hits = {}; DIAL.show(); toastOnce('dial', TOUCH ? 'Касайся круга, когда стрелка на зелёном. Поведи палец слева, чтобы отойти' : 'Жми E, когда стрелка на зелёном. Отойти — любая клавиша движения');
    try { let q = 0; while (k < n) { const dt = yield; q += dt; bad -= dt; tick(dt); if (BANK.alarm && G.bank.plan === 'quiet' && !this_.al) { this_.al = true; break; } if (q > .4 && Math.hypot(inp.x, inp.y) > .5) break; a = (a + v * dt + TAU) % TAU; if (hit('Tap') | hit('KeyE') | hit('Space') | hit('Act')) { if (Math.abs(angDiff(a, z)) < w / 2 + .05) { k++; v *= -1.1; z = a + Math.PI * rnd(.6, 1.4); snd.tone(700 + k * 120, .12, .18, 'triangle'); } else { bad = .35; snd.tone(160, .2, .2, 'square'); if (!BANK.alarm && G.bank.plan === 'quiet') { BANK.seen = Math.min(.95, BANK.seen + .3); } } } DIAL.draw(a, z, w, k, n, bad); } } finally { IN.busy = false; IN.act = null; player.mode = null; DIAL.hide(); }
  } rmMark(m); setObj(null); snd.coin(); BANK.gate(true); G.shake = .3; snd.noise(1.2, 300, .8, null, 'lowpass', 60);
}
const this_ = { al: false };
// хранилище: чем дольше набираешь, тем больше добыча
function* grab(tick, exit, door) {
  const v = PLANS[G.bank.plan].v, S = VSPOT.map(([x, z], i) => ({ x: BK.x + x, y: IY + .02, z: BK.z + z + (z > -9 ? 1 : 1), i, t: 0 })), ex = { x: BK.x + exit[0], y: IY + .02, z: BK.z + exit[1] }; for (const s of S) { s.m = addMark(s, .9, 0x5fe08a); } let n = 0, om = null; const T = () => setObj(n >= 6 ? `Уходи через ${door}` : n ? `Забирай деньги или уходи через ${door}` : 'Набери денег в хранилище', n >= 6 ? ex : S.filter(s => !s.ok).sort((a, b) => dist2(a, player) - dist2(b, player))[0], n > 0); T(); ui.race('$0');
  while (true) {
    const dt = yield; tick(dt); let on = null; for (const s of S) if (!s.ok) { if (dist2(player, s) < 1.5) { on = s; s.t += dt / 1.3; } else s.t = Math.max(0, s.t - dt); if (s.t >= 1) { s.ok = true; n++; BANK.loot += v; IN.cur.cash[s.i].visible = false; rmMark(s.m); snd.coin(); ui.race('$' + BANK.loot.toLocaleString('ru')); if (!om) om = addMark(ex, 1.1, 0xffc93c); T(); on = null; ui.bar(null); } }
    if (on) ui.bar('Деньги в сумку', on.t, '#7fe0a0'); else if (this_.on) ui.bar(null); this_.on = !!on; if (n && dist2(player, ex) < 1.3) break;
  } setObj(null); ui.race(null);
}
const plate = c => { for (const s of [-1, 1]) { const t = textPlane('ПАЛОМО ТРАСТ', 2.3, .5, '#2c3f36', '#f0d28a', 70); t.position.set(s * (c.s.w + .06), 1.45, -.75); t.rotation.y = s * Math.PI / 2; c.body.add(t); } return c; };
const bankVan = (x, z, h) => plate(car('van', x, z, h, { color: '#3f5a4a' }));

/* ---------- задания ---------- */
const HEIST = [
  { id: 'b1', name: 'Присмотреться', pay: 300, run: jobEnd(function* () {
    yield* talk([['soyka', '(по рации) «Паломо Траст», центр, колонны у входа. Там лежат деньги Вельда, Барона и половины мэрии.'], ['max', 'То есть жаловаться в полицию никто не пойдёт.'], ['soyka', '(по рации) Соображаешь. Зайди как клиент и посмотри три вещи: камеры, охрану и дверь хранилища.']], player);
    yield* go(BK.door, 2.2, 'Загляни в банк «Паломо Траст» в центре', { foot: true }); yield* inBank('visit'); const P_ = (x, z) => ({ x: BK.x + x, y: IY + .02, z: BK.z + z });
    yield* plant(P_(-6.8, 7.4), 'Посмотри, куда смотрят камеры', 'Камеры', 1.8); toast('Одна камера, прямо над хранилищем. Пульт слева, за стойкой'); yield* plant(P_(6.6, 5), 'Посмотри, как ходит охрана', 'Охрана', 1.8); IN.cur.boss.say('Вам чем-нибудь помочь?'); yield* plant(P_(6.4, .6), 'Подойди ближе и рассмотри дверь хранилища', 'Хранилище', 2);
    yield* talk([['bankir', 'Молодой человек! Это служебная зона. Вы хотели открыть вклад?'], ['max', 'Скорее закрыть. Чужой.'], ['bankir', 'Простите?'], ['max', 'Говорю, красивая дверь.']], IN.cur.boss); yield* outBank();
    yield* talk([['soyka', '(по рации) Ну что?'], ['max', 'Замок старый, охраны немного, окно во двор без решётки. Жду всех у доски в гараже.']], player); G.bank.s = 1;
  }, bankOff), after() { toast('Выбери план и команду на доске у гаража', 'hint', 7); } },
  { id: 'b2', get name() { return PLANS[G.bank.plan]?.prep || ''; }, pay: 500, run: jobEnd(function* () {
    const k = G.bank.plan; G.noCrime = true; if (k === 'quiet') {
      yield* talk([['soyka', '(по рации) Сигнализация банка идёт через три щитка в соседних кварталах. Поставь жучки, и ночью она будет молчать.'], ['soyka', '(по рации) Только быстро: как тронешь первый, техники выедут проверять.']], player);
      const S = [[BX(4) + 23, BZ(3) + 12], [BX(5) + 12, BZ(2) + 23], [BX(6) - 12, BZ(4) + 23]].map(q => dry(q[0], q[1], 8)).map(q => ({ x: q[0], y: groundAt(q[0], q[1], 3), z: q[1] })); for (const s of S) M.temp.push({ m: (() => { const m = new THREE.Mesh(mergeGeo([{ g: bx3(.8, 1.3, .5), c: col('#7a8a80'), m: mx(0, .75, 0) }, { g: bx3(.3, .3, .04), c: col('#ffc93c'), m: mx(0, 1, .26) }]), MATS.plain); m.position.set(s.x + .9, s.y, s.z); scene.add(m); return m; })() });
      for (let i = 0; i < 3; i++) { yield* plant(S[i], `Поставь жучок в щиток: ${i + 1} из 3`, 'Жучок', 2.2); if (!i) { M.timer = 150; toast('Техники выехали. Успей к двум другим щиткам'); } } M.timer = null; const L = [-1, 1].map(s => npc('bguard', S[2].x + s * 9, S[2].z, { team: 'jack', hp: 50, w: 'bat', st: 'fight', target: player })); L.forEach(p => p.mk = addMark(p, 1, 0xff5a2a, { arrow: true })); L[0].say('Эй! Это щиток банка!'); yield* kill(L, 'Отбейся от техников');
    } else if (k === 'loud') {
      yield* talk([['bruno', '(по рации) Для двери хранилища нужен бур. Такой есть на стройке у пляжа, алмазный, красавец.'], ['max', 'И строители его просто отдадут?'], ['bruno', '(по рации) Там теперь не строители. Там охрана. Возьми что-нибудь погромче.']], player);
      const at = dry(CH2.x, CH2.z - 17, 14), c = { x: at[0], y: groundAt(at[0], at[1], 4), z: at[1] }, bx = new THREE.Mesh(crateG(), MATS.plain); bx.position.set(c.x + 1.2, c.y + .5, c.z); scene.add(bx); M.temp.push({ m: bx }); const L = [[-8, -3], [8, -4], [-3, 6], [5, 5], [0, -9]].map(([x, z], i) => { const q = dry(c.x + x, c.z + z, 6) || at; const p = npc('bguard', q[0], q[1], { team: 'jack', hp: 50, w: i % 2 ? 'pistol' : 'smg', acc: .18 }); p.mk = addMark(p, 1, 0xff5a2a, { arrow: true }); return p; });
      const pk = dry(c.x - 12, c.z - 8, 14), t = car('pickup', pk[0], pk[1], 0, { color: '#c8702a' }); t.armor = .5; yield* go(c, 26, 'Поезжай на стройку у пляжа'); rouse(L); L[0].say('Стройка закрыта!'); yield* kill(L, 'Разберись с охраной стройки'); yield* plant(c, 'Подними ящик с буром', 'Бур', 2); bx.visible = false; toast('Бур в кузове пикапа'); yield* getIn(t, 'Садись в пикап'); yield* go(homeCar(), 4, 'Отвези бур в гараж', { car: t, stop: true }); player.exitCar(true);
    } else {
      yield* talk([['payal', '(по рации) Инкассаторы банка кружат по центру на зелёном фургоне. Нам нужен этот фургон и их форма.'], ['max', 'И как его остановить?'], ['payal', '(по рации) Стреляй или тарань, он крепкий. Только не взорви.']], player);
      const a = LANE, R_ = [[RX(4) + a, RZ(2) + a], [RX(7) - a, RZ(2) + a], [RX(7) - a, RZ(5) - a], [RX(4) + a, RZ(5) - a]], v = bankVan(RX(4) + 40, RZ(2) + a, Math.PI / 2); v.armor = .45; v.foe = true; v.mission = 'b'; v.ai = { k: 'path', pts: R_.map(p => ({ x: p[0], z: p[1] })), i: 1, v: 11, vc: 6, r: 7, loop: true, polite: 1 }; const m = addMark(v, 1, 0x4fb4ff, { arrow: true }), h0 = v.s.hp; setObj('Останови фургон инкассаторов: стреляй или тарань', v); let st = 0; while (v.hp > h0 * .62 && st < 2.5) { const dt = yield; const d = dist2(v, player.pos()); st = d < 8 && v.speed < 1.5 ? st + dt : 0; if (v.ai) v.ai.v = d < 40 ? 15 : 11; }
      v.ai = null; v.thr = 0; v.hb = true; v.god = true; v.foe = false; rmMark(m); const L = [1, -1, 1].map((s, i) => { const h = v.h + s * Math.PI / 2; const p = npc('bguard', v.x + Math.sin(h) * 2 - Math.sin(v.h) * i, v.z + Math.cos(h) * 2 - Math.cos(v.h) * i, { y: v.y + 1, team: 'jack', hp: 50, w: i ? 'pistol' : 'shotgun', acc: .2, st: 'fight', target: player }); p.mk = addMark(p, 1, 0xff5a2a, { arrow: true }); return p; }); L[0].say('Это нападение на банк!'); yield* kill(L, 'Разберись с инкассаторами'); v.hp = h0; v.burn = 0; v.god = false; v.hb = false; yield* getIn(v, 'Садись в фургон'); G.noCrime = false; setStars(2); yield* go(homeCar(), 4, 'Отвези фургон в гараж', { car: v, stop: true, clean: true }); player.exitCar(true);
    } G.bank.s = 3;
  }, bankOff), after() { toast('Всё готово. Начинай ограбление с доски у гаража', 'hint', 7); } },
  { id: 'b3', name: 'Паломо Траст', pay: 0, run: jobEnd(function* () { this.pay = 0; this_.al = false; const k = G.bank.plan; yield* HRUN[k].call(this); const cut = BANK.cut(), all = BANK.loot; this.pay = Math.round(all * (1 - cut / 100)); const b = G.bank; b.n++; b.done = Object.assign(b.done || {}, { [k]: 1 }); if (!BANK.alarm) ACH.ev('ghost'); if (all >= PLANS[k].v * 6) ACH.ev('full'); b.s = 1; b.plan = ''; b.c = {}; b.day = G.day + 2; toast(`Добыча $${all.toLocaleString('ru')}, команде ушло ${cut}%`, 'hint', 8); }, bankOff), after() { toast('В новостях говорят только о банке. Через пару дней можно повторить', 'hint', 7); } }
];
const HRUN = {
  *quiet() {
    const w = BANK.good('lock'); yield* talk([[G.bank.c.lock, w ? 'Окно во двор я открыла. Дальше тихо: шаг, тень, шаг.' : 'Окно я открыл. Почти без шума. Ну, кот проснулся.'], ['max', 'Охрана ходит кругами?'], [G.bank.c.lock, 'Да. Не попадайся им на глаза и не беги рядом. Сзади можно подойти и уложить одним ударом.']], player);
    if (G.hour > 5 && G.hour < 21) { let ok = false; fade(() => { G.hour = 23.2; ok = true; }); while (!ok) yield; toast('Команда ждёт до ночи'); } yield* go(BK.back, 1.8, 'Подойди к окну банка со двора', { foot: true }); player.setW(player.inv.bat ? 'bat' : 'fist'); yield* inBank('quiet', [-7.6, 11.4, Math.PI]); toast(TOUCH ? 'Оранжевое на полу — то, что видит охрана' : 'Оранжевое на полу — то, что видит охрана. Shift шумит', 'hint', 7);
    const tick = dt => { if (BANK.alarm) BANK.waves(dt, w ? 11 : 9); else BANK.watch(dt); }; const pn = { x: BK.x - 7.7, y: IY + .02, z: BK.z - 3 }; yield* plantT(pn, 'Выключи камеру на пульте за стойкой', 'Пульт', 1.6, tick); BANK.cam = true; toast('Камера ослепла'); yield* crack({ x: BK.x, y: IY + .02, z: BK.z - 3.7 }, w ? 3 : 4, w ? .85 : .6, tick, 'Открой дверь хранилища'); yield* grab(tick, [-7.6, 11.4], 'окно'); const al = BANK.alarm; yield* outBank(); G.noCrime = false;
    const c = car(BANK.good('car') ? 'super' : 'enduro', BK.back.x + 5, 9.6, Math.PI / 2); c.armor = BANK.good('car') ? .3 : .7; if (al) setStars(BANK.good('car') ? 2 : 3); else toast('Ни звука. Банк узнает обо всём утром', 'hint', 5); yield* getIn(c, 'Садись на мотоцикл'); yield* go(homeCar(), 5, 'Отвези добычу в гараж', { clean: true });
  },
  *loud() {
    const w = BANK.good('lock'), g = G.bank.c; yield* talk([[g.gun, 'Бур заряжен, маски чистые. Заходим через парадную, как приличные люди.'], ['max', 'Клиентов не трогаем. Бур ставим сразу. Уходим морем.'], [g.car, 'Машина будет у входа. Катер у южного причала.']], player); player.give('smg', 180); player.arm = 100; yield* go(BK.door, 2.2, 'Начни налёт: войди в банк', { foot: true }); yield* inBank('loud', [0, 10, Math.PI]); bigText('Это ограбление!', '', 'title', 2.2); const I = IN.cur; for (const [l, x] of [[g.gun, -1.8], [g.lock, 1.8]]) { const p = I.ped(l, x, 11, Math.PI, { friend: true, god: true, crew: true, w: 'smg', acc: .3, team: 'npc' }); p.pal = true; }
    player.setW('smg'); BANK.alarm = true; BANK.wt = 12; const ev = BANK.good('gun') ? 12 : 9, tick = dt => { BANK.waves(dt, ev); BANK.pals(dt); }, at = { x: BK.x, y: IY + .02, z: BK.z - 3.5 }; yield* plantT(at, 'Поставь бур у двери хранилища', 'Бур', 1.8, tick); const d = new THREE.Mesh(mergeGeo([{ g: bx3(.9, .7, .8), c: col('#c8702a'), m: mx(0, 1.2, 0) }, { g: cyl(.12, .2, .7, 9), c: col('#8f979d'), m: mx(0, 1.3, -.6, Math.PI / 2) }, { g: bx3(.1, 1.1, .1), c: DARK, m: mx(-.35, .5, .3) }, { g: bx3(.1, 1.1, .1), c: DARK, m: mx(.35, .5, .3) }]), MATS.plain); d.position.set(0, 0, -3.75); I.dg.add(d);
    const T = w ? 34 : 50; let t = 0, jam = 0, js = [.35, .7]; const tx = 'Продержись, пока бур работает'; setObj(tx, null); while (t < T) { const dt = yield; tick(dt); if (jam > 0) { if (dist2(player, at) < 2) jam -= dt; ui.bar('Чиню бур', 1 - Math.max(0, jam) / 1.8, '#ffc93c'); if (jam <= 0) { setObj(tx, null, true); snd.coin(); } continue; } t += dt; ui.bar('Бур', t / T, '#ff9a4a'); if (chance(dt * 24)) FX.spark(at.x, IY + 1.3, at.z - 1.1, 2, [1, .8, .3]); if ((this.dn = (this.dn || 0) - dt) < 0) { this.dn = .3; snd.noise(.28, 1400, .1, null, 'bandpass'); } if (js.length && t / T > js[0]) { js.shift(); jam = 1.8; setObj('Бур заклинило! Подойди и почини', at); snd.tone(180, .4, .2, 'square'); } }
    ui.bar(null); BANK.gate(true); snd.boom(null); G.shake = .5; d.visible = false; yield* grab(tick, [0, 11.6], 'главный вход'); yield* outBank(); G.noCrime = false; const c = car(BANK.good('car') ? 'sport' : 'sedan', BK.x - 3, 61.3, -Math.PI / 2, { color: '#26262c' }); c.armor = BANK.good('car') ? .3 : .6; setStars(BANK.good('car') ? 3 : 4); player.safe = 3; yield* getIn(c, 'В машину!'); yield* go(PIER, 7, 'Прорвись к южному причалу');
    const b = keep(new Boat('boat', -54.4, 397, Math.PI / 2, { color: '#1d1f26' })); b.armor = .4; yield* getIn(b, 'Прыгай в катер у причала'); yield* go({ x: LIGHT.x, z: LIGHT.z }, 26, 'Уходи морем к маяку'); setStars(0); for (const q of [...G.cars]) if (q.ai?.k === 'seacop') q.remove();
  },
  *trick() {
    const g = G.bank.c; yield* talk([[g.lock, 'Форма сидит отлично. Только не беги и не доставай оружие, инкассаторы никогда не торопятся.'], ['max', 'Сколько у нас времени?'], [g.lock, 'Настоящие приедут примерно через минуту. Как войдёшь, так и считай.']], player); SAVE.off = true; this.look = player.look; player.init('inkas'); const v = bankVan(homeCar().x, homeCar().z, Math.PI); v.armor = BANK.good('car') ? .3 : .6; yield* getIn(v, 'Садись в фургон инкассаторов'); yield* go({ x: BK.x, z: 60.5 }, 5, 'Подъезжай к банку', { car: v, stop: true }); player.exitCar(true); yield* go(BK.door, 1.6, 'Войди в банк', { foot: true }); player.setW('fist'); yield* inBank('trick', [0, 10, Math.PI]); const I = IN.cur;
    yield* go({ x: BK.x + 5.6, y: IY + .02, z: BK.z + 6.2 }, 1.2, 'Подойди к управляющему'); yield* talk([['bankir', 'Инкассация? Вы сегодня рано.'], ['max', 'Пробок не было. Бумаги нужны?'], ['bankir', 'Что вы, форма же настоящая. Прошу, дверь я открою.']], I.boss); BANK.gate(true); snd.noise(1.2, 300, .8, null, 'lowpass', 60);
    const T = BANK.good('lock') ? 60 : 45; let s = 0; const tick = dt => { if (BANK.alarm) { BANK.waves(dt, 9); return; } const nr = I.L.some(p => p.foe_ && dist2(p, player) < 8), hot = player.armed() && (inp.aim || inp.fire); s += dt / T + (nr && player.sp > 5.5 ? dt * .16 : 0); if (I.L.some(p => p.foe_ && p.st === 'dead')) hot_(); if (hot) hot_(); $('race').hidden = false; if (!this_.on) ui.bar('Подозрения', Math.min(1, s), s > .7 ? '#ff5a3a' : '#ffc93c'); if (s >= 1) BANK.raise('Приехали настоящие инкассаторы'); }, hot_ = () => BANK.raise('Охрана всё поняла');
    yield* grab(tick, [0, 11.6], 'главный вход'); const al = BANK.alarm; yield* outBank(); G.noCrime = false; if (al) setStars(BANK.good('car') ? 2 : 3); yield* getIn(v, 'Садись в фургон'); const m = addMark(homeCar(), 4, 0xffc93c); setObj('Спокойно уезжай от банка', homeCar()); if (!al) { while (dist2(player.pos(), BK) < 95) { yield; if (v.hp <= 0) fail('Машина уничтожена'); } toast('Банк хватился денег! Фургон ищут по всему городу', 'hint', 6); setStars(BANK.good('car') ? 1 : 2); } rmMark(m); yield* go(homeCar(), 4, 'Отвези добычу в гараж', { car: v, stop: true, clean: true }); player.exitCar(true);
  }
};
// как plant, но внутри банка всё время идёт жизнь охраны
function* plantT(p, text, name, T, tick) { const m = addMark(p, 1, 0x5fe08a); setObj(text, p); let t = 0, was = false; while (t < T) { const dt = yield; tick(dt); const on = dist2(player, p) < 1.7; t = on ? t + dt : Math.max(0, t - dt); if (on) ui.bar(name, t / T, '#7fe0a0'); else if (was) ui.bar(null); was = on; } ui.bar(null); rmMark(m); setObj(null); snd.ui(); }
