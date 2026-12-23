'use strict';
/* Прокачка и внешность: навыки растут от дела, качалка «Железный Краб», барбершоп «Острый Макс», примерка перед камерой */
Object.assign(LOOKS, {
  leather: { skin: '#e9b793', shirt: '#241f1e', pants: '#2f3a4e', shoe: '#17130f', sleeve: 1, hood: '#3a3230', chain: 1, hair: '#4b3423', eye: '#3f7fb8', wavy: 1, stubble: 1 },
  work: { skin: '#e9b793', shirt: '#4a6f8c', pants: '#4a6f8c', shoe: '#5b3820', sleeve: 1, wide: 1, badge: 1, hair: '#4b3423', eye: '#3f7fb8', wavy: 1, stubble: 1 },
  camo: { skin: '#e9b793', shirt: '#5a6240', pants: '#4b5236', shoe: '#2c2418', sleeve: 1, vest: '#3b4129', wide: 1, glove: 1, hair: '#4b3423', eye: '#3f7fb8', wavy: 1, stubble: 1 },
  winter: { skin: '#e9b793', shirt: '#d8622a', pants: '#26303c', shoe: '#e9e4d8', sole: 1, sleeve: 1, vest: '#e8803c', glove: 1, hair: '#4b3423', eye: '#3f7fb8', wavy: 1, stubble: 1 },
  bomber: { skin: '#e9b793', shirt: '#2f8a4a', pants: '#23232a', shoe: '#f2f2ee', sole: 1, sleeve: 1, hood: '#e8b83c', chain: 1, wide: 1, hair: '#4b3423', eye: '#3f7fb8', wavy: 1, stubble: 1 },
  bare: { skin: '#e9b793', shirt: '#e9b793', pants: '#4a5f82', shoe: '#e9e4d8', tank: 1, shorts: 1, hair: '#4b3423', eye: '#3f7fb8', wavy: 1, stubble: 1 }
});
HOF.push(['bare', 'No shirt', 0], ['work', 'Mechanic\'s overalls', 250], ['camo', 'Hunter\'s camo', 450], ['winter', 'Warm vest', 500], ['leather', 'Leather jacket', 900], ['bomber', 'Fists bomber jacket', 1200], ['avia', 'Dad\'s flight jacket', 0]);

const SK = {
  str: ['Strength', 'Harder punches, broader shoulders', 'fights, barbell and punching bag', '#ff6f4e'],
  sta: ['Stamina', 'Faster running and swimming, less damage', 'running, swimming and the treadmill', '#9fe08a'],
  sho: ['Shooting', 'Tighter spread, faster fire, more damage', 'hits, hunting and the range', '#7cc7ff'],
  drv: ['Driving', 'More grip and speed, softer crashes', 'miles behind the wheel', '#ffc65c']
};
const HAIR = { wavy: 'Wavy', short: 'Short', buzz: 'Buzz cut', bald: 'Bald', tail: 'Ponytail', afro: 'Afro', mohawk: 'Mohawk', dread: 'Dreadlocks' };
const HCOL = { '#4b3423': 'Brown', '#17110d': 'Black', '#d9b15e': 'Blond', '#a8451c': 'Ginger', '#b9b5ac': 'Gray', '#2fae5a': 'Green', '#ff5fa2': 'Pink', '#3a7bff': 'Blue' };
const BEARD = { stub: 'Stubble', none: 'Clean-shaven', must: 'Mustache', goat: 'Goatee', full: 'Beard' };
const TATTOO = { 0: ['No tattoos', 0], 1: ['Forearms: waves', 150], 2: ['Shoulders: pelican', 200], 3: ['Full sleeves', 400] };
const HEAD = { auto: ['As in the outfit', 0], none: ['No hat', 0], capg: ['Fists cap', 60, 'cap', '#2f8a4a'], capb: ['Black cap', 60, 'cap', '#1d1a1a'], bang: ['Green bandana', 40, 'bandana', '#2f8a4a'], banr: ['Red bandana', 40, 'bandana', '#a32a22'], straw: ['Straw hat', 90, 'straw'] };
const EYEW = { auto: ['As in the outfit', 0], none: ['No glasses', 0], dark: ['Dark glasses', 80] };
const SETS = 4; // подходов за день

G.hero = { sk: { str: 0, sta: 0, sho: 0, drv: 0 }, lk: {}, own: [], day: 0, n: 0 };
const HERO = {
  tryK: null, side: false, cam: null, km: 0, run: 0, swim: 0,
  fresh() { G.hero = { sk: { str: 0, sta: 0, sho: 0, drv: 0 }, lk: {}, own: [], day: 0, n: 0 }; },
  load(h) { this.fresh(); if (h) { Object.assign(G.hero.sk, h.sk); G.hero.lk = h.lk || {}; G.hero.own = h.own || []; G.hero.day = h.day || 0; G.hero.n = h.n || 0; } },
  k(s) { return G.hero.sk[s] / 100; },
  up(s, n) { const S = G.hero.sk, a = S[s], m = this.mus(); if (a >= 100) return; S[s] = Math.min(100, a + n * (1 - a / 160)); if (S[s] > 99.9) S[s] = 100; if (Math.floor(S[s] / 10) > Math.floor(a / 10)) { toast(`${SK[s][0]}: ${Math.floor(S[s])} of 100. ${SK[s][1]}`, 'hint', 5); snd.coin(); } if (s === 'str' && this.mus() !== m && !player.car && !G.cut) player.init(); },
  mus() { return Math.min(4, Math.floor(G.hero.sk.str / 22)); },
  // авторитет складывается из сделанного, а не копится отдельно
  res() { return Math.min(100, MISSIONS.filter(m => M.done[m.id]).length * 3 + ZONES.filter(z => z.c && zMine(z)).length * 5 + G.boss.length * 6); },
  slots() { const r = this.res(); return r >= 80 ? 5 : r >= 45 ? 4 : 3; },
  look(name) {
    const o = Object.assign({}, LOOKS[name]), L = Object.assign({}, G.hero.lk, this.tryK?.lk); o.mus = this.mus(); if (L.hc) o.hair = L.hc;
    if (L.hs) { delete o.wavy; if (L.hs === 'bald') o.bald = 1; else o[L.hs] = 1; } if (L.bd) { delete o.stubble; if (L.bd !== 'none') o[{ stub: 'stubble', must: 'must', goat: 'goat', full: 'beard' }[L.bd]] = 1; } if (+L.tt) o.tat = +L.tt;
    if (L.hat && L.hat !== 'auto') { delete o.hat; delete o.hatc; const h = HEAD[L.hat]; if (h[2]) { o.hat = h[2]; o.hatc = h[3]; } } if (L.eye && L.eye !== 'auto') { delete o.glasses; if (L.eye === 'dark') o.glasses = 1; } return o;
  },
  update(dt) { // рост от обычной игры
    const p = player; if (p.dead || G.cut) return; if (p.car) { this.km += p.car.speed * dt; if (this.km > 250) { this.km -= 250; this.up('drv', p.car.s.boat || p.car.s.heli ? .06 : .16); } } else if (p.mode === 'swim') { this.swim += p.sp * dt; if (this.swim > 25) { this.swim = 0; this.up('sta', .3); } } else if (p.onG && p.sp > 5 && !IN.busy) { this.run += p.sp * dt; if (this.run > 60) { this.run = 0; this.up('sta', .3); } }
  },
  /* ---------- примерка: герой перед камерой, меню сбоку ---------- */
  view(face) { this.side = true; this.marks(false); document.body.classList.add('fit'); if (!this.cam) { this.cam = { h: CAM.yaw + Math.PI, d: null }; player.h = this.cam.h; } this.face = !!face; },
  unview() { if (this.tryK) { this.tryK = null; player.init(); } if (this.side) this.hide(); },
  marks(v) { IN.cur?.marks.forEach(m => m.visible = v); },
  hide() { this.marks(true); this.side = false; this.cam = null; document.body.classList.remove('fit'); camInit = false; },
  menu(dt) { // цикл игры стоит, живёт только герой
    if (!this.side) return; const p = player, port = innerWidth < innerHeight, D = this.face ? port ? 2.5 : 1.55 : port ? 4.3 : 3.1, c = this.cam; p.sp = 0; if (!p.car) { p.aim = 0; p.punch = 0; pose(p, dt); p.root.position.set(p.x, p.y, p.z); p.root.rotation.y = c.h; } const d = c.d = c.d === null ? D : damp(c.d, D, 6, dt), a = c.h + .3, ty = p.y + lerp(1.6, .98, clamp((d - 1.5) / 1.6, 0, 1)); cT.set(p.x, ty, p.z); cP.set(p.x + Math.sin(a) * d, ty + .12, p.z + Math.cos(a) * d); camCollide(cT.clone(), cP);
    cam.position.copy(cP); const w = port ? 0 : d * .3, q = port ? d * (this.face ? .13 : .2) : 0; cT.x -= Math.cos(a) * w * -1; cT.z -= Math.sin(a) * w; cT.y -= q; cam.lookAt(cT); if (cam.fov !== 50) { cam.fov = 50; cam.updateProjectionMatrix(); }
  },
  put(lk, look) { this.tryK = { lk, look }; player.init(look); }
};

/* ряды примерки: выбрал — видно сразу, оплата отдельной кнопкой */
function fitMenu(title, key, L, back, own) { // L: [код, имя, цена]
  const cur = () => key === 'look' ? HERO.was || player.look : G.hero.lk[key] ?? L[0][0], T = HERO.tryK, sel = T ? key === 'look' ? T.look : T.lk[key] : cur(), it = L.find(l => String(l[0]) === String(sel)) || L[0], has = l => !l[2] || own(l[0]);
  const drop = () => { HERO.tryK = null; if (HERO.was) { const w = HERO.was; HERO.was = null; player.init(w); } else player.init(); }, take = () => { HERO.tryK = null; if (key === 'look') { HERO.was = null; if (!player.outfits.includes(it[0])) player.outfits.push(it[0]); player.init(it[0]); } else { G.hero.lk[key] = it[0]; if (it[2] && !['hs', 'hc', 'bd'].includes(key)) G.hero.own.push(key + it[0]); player.init(); } save(); };
  const pay = T && String(sel) !== String(cur()) ? [has(it) ? ['Keep it', '', () => { take(); fitMenu(title, key, L, back, own); }] : [`Buy: ${it[1]}`, '$' + it[2], () => { if (G.money < it[2]) { snd.sad(); $('mp').hidden = false; $('mp').textContent = 'Not enough money. Taxi rides, races and missions will fix that.'; return; } cash(-it[2]); snd.coin(); take(); fitMenu(title, key, L, back, own); }]] : [];
  openMenu(title, '', [...pay, ...L.map(l => [l[1], String(l[0]) === String(cur()) ? 'current' : has(l) ? 'owned' : '$' + l[2], () => { if (key === 'look') { HERO.was = HERO.was || player.look; HERO.put({}, l[0]); } else HERO.put({ [key]: l[0] }); fitMenu(title, key, L, back, own); }]), ...(back ? [['Back', '', () => { drop(); back(); }]] : [])]); if (pay.length) $('ml').firstElementChild.className = 'pri';
  [...$('ml').children].forEach((b, i) => { const l = L[i - pay.length]; if (l && String(l[0]) === String(sel)) b.classList.add('on'); }); HERO.view(['hs', 'hc', 'bd', 'hat', 'eye'].includes(key));
}
const owned = key => k => G.hero.own.includes(key + k), never = () => false, row = o => Object.entries(o).map(([k, v]) => [k, v[0], v[1]]);
function menuBarber() { HERO.view(true); openMenu('Sharp Max', 'Same name as yours. Cuts fast, talks faster. Try it first, pay later.', [['Haircut', '$40', () => fitMenu('Haircut', 'hs', Object.entries(HAIR).map(([k, n]) => [k, n, 40]), menuBarber, never)], ['Hair color', '$30', () => fitMenu('Hair color', 'hc', Object.entries(HCOL).map(([k, n]) => [k, n, 30]), menuBarber, never)], ['Beard and mustache', '$20', () => fitMenu('Beard and mustache', 'bd', Object.entries(BEARD).map(([k, n]) => [k, n, 20]), menuBarber, never)], ['Tattoos', 'from $150', () => { fitMenu('Tattoos', 'tt', row(TATTOO), menuBarber, owned('tt')); $('mp').hidden = false; $('mp').textContent = 'They show with short sleeves.'; }]]); HERO.view(true); }
const outfits = all => HOF.filter(o => ['runner', 'avia', 'gala', 'mash', 'santa', 'medic', 'fireman', 'cop1'].includes(o[0]) ? player.outfits.includes(o[0]) : all || player.outfits.includes(o[0])).map(([k, t, p]) => [k, t, p]);
function menuClothes() { const t = G.shopT || 'Fancy Crab', b = () => { G.shopT = t; menuClothes(); }; openMenu(t, 'Trying on is free.', [['Clothes', '', () => fitMenu('Clothes', 'look', outfits(true), b, k => player.outfits.includes(k))], ['Hats', '', () => fitMenu('Hats', 'hat', row(HEAD), b, owned('hat'))], ['Glasses', '', () => fitMenu('Glasses', 'eye', row(EYEW), b, owned('eye'))]]); HERO.view(); }
function menuWardrobe() { openMenu('Wardrobe', '', [['Clothes', '', () => fitMenu('Wardrobe: clothes', 'look', outfits(), menuWardrobe, k => player.outfits.includes(k))], ['Hats', '', () => fitMenu('Wardrobe: hats', 'hat', row(HEAD).filter(l => !l[2] || owned('hat')(l[0])), menuWardrobe, owned('hat'))], ['Glasses', '', () => fitMenu('Wardrobe: glasses', 'eye', row(EYEW).filter(l => !l[2] || owned('eye')(l[0])), menuWardrobe, owned('eye'))]]); HERO.view(); }

/* ---------- окно героя ---------- */
function skillRows() { const d = document.createElement('div'); d.className = 'skl'; const R = [...Object.entries(SK).map(([k, v]) => [v[0], G.hero.sk[k], v[1], 'Grows with: ' + v[2], v[3]]), ['Respect', HERO.res(), `Crew size: up to ${HERO.slots()}. The fourth joins at 45, the fifth at 80`, 'Grows with: missions, districts and gang bosses', '#c9a2ff']]; for (const [n, v, a, b, c] of R) { const e = document.createElement('section'); e.innerHTML = `<b>${n}</b><em>${Math.floor(v)}</em><i><u style="width:${v}%;background:${c}"></u></i><p>${a}</p><small>${b}</small>`; d.append(e); } return d; }
const menuHero = back => openMenu('Max Vega', '', [skillRows(), ...(back ? [['Back', '', back]] : [])]);

/* ---------- качалка ---------- */
const GYM = { left() { if (G.hero.day !== G.day) { G.hero.day = G.day; G.hero.n = 0; } return SETS - G.hero.n; } };
const GYMK = { bar: ['Barbell', 'str', 12], bag: ['Punching bag', 'str', 12], run: ['Treadmill', 'sta', 12] };
function* gymSet(I, kind) { // бегунок ходит по шкале, жать в зелёной зоне
  const [name, sk, reps] = GYMK[kind], el = $('gym'), mk = el.querySelector('u'), gz = el.querySelector('s'), tx = el.querySelector('span'), d = I.d, P = { bar: [-4.1, -.9, 0], bag: [0, -2.6, Math.PI], run: [4.4, -2.2, Math.PI] }[kind]; const w0 = player.w; player.setW('fist'); GYM.left(); G.hero.n++; IN.busy = true; IN.act = { bar: 'bench', bag: 'box', run: 'jog' }[kind]; el.hidden = false; player.x = d.x + P[0]; player.z = d.z + P[1]; player.y = IY + (kind === 'run' ? .32 : 0); player.h = P[2]; CAM.yaw = { bar: -2.4, bag: 2.4, run: 2.5 }[kind]; CAM.pitch = kind === 'bar' ? -.35 : -.2; camInit = false; player.rep = 0; IN.sp = 0; HERO.marks(false);
  let x = 0, v = 1, n = 0, ok = 0, miss = 0, good = 0, cd = .7, gc = .5, gw = .3, pw = 0; const next = () => { gw = lerp(.32, .15, n / reps); gc = rnd(gw / 2 + .03, 1 - gw / 2 - .03); gz.style.left = (gc - gw / 2) * 100 + '%'; gz.style.width = gw * 100 + '%'; }; next(); inp.hits = {};
  try { toast(TOUCH ? 'Tap the bar or the action button when the slider is in the green zone' : 'Press Space, E or the mouse button when the slider is in the green zone', 'hint', 4.5); let fire = true;
    while (n < reps && miss < 3) { const dt = yield; cd -= dt; x += v * dt * (.62 + n * .055 + HERO.k(sk) * .15); if (x > 1) { x = 1; v = -1; } if (x < 0) { x = 0; v = 1; } mk.style.left = x * 100 + '%'; pw = Math.max(0, pw - dt * 1.5); const f = inp.fire && !fire; fire = inp.fire; const go = [hit('Space'), hit('KeyE'), hit('Act'), hit('Tap'), f].some(Boolean);
      if (kind === 'bar') player.rep = damp(player.rep, pw > .35 ? 1 : 0, 7, dt); if (kind === 'run') IN.sp = damp(IN.sp || 0, 3 + ok / reps * 5, 2, dt); I.gy?.(kind, dt);
      if (go && cd < 0) { cd = .28; n++; const e = Math.abs(x - gc); if (e < gw / 2) { ok++; if (e < gw / 5) good++; pw = 1; if (kind === 'bag') { player.punch = 1; player.combo = (player.combo || 0) + 1; I.sw = .5; snd.punch(); } else snd.tone(420 + ok * 25, .1, .14, 'triangle'); gz.className = 'ok'; } else { miss++; snd.tone(150, .2, .16, 'square'); gz.className = 'no'; } setTimeout(() => gz.className = '', 180); next(); } tx.textContent = `${name}: ${ok} of ${reps}` + (miss ? `, misses ${miss} of 3` : ''); }
    const a = G.hero.sk[sk], g = ok * .45 + good * .15; if (ok) HERO.up(sk, g); const k = G.hero.sk[sk] - a; bigText(ok > 10 ? 'Iron set!' : ok > 6 ? 'Good set' : 'Warm-up', `${SK[sk][0]} +${k.toFixed(1).replace('.', ',')}, now ${Math.floor(G.hero.sk[sk])} of 100`, 'pass', 3.2); ok > 6 ? snd.fanfare() : snd.sad(); const l = GYM.left(); toast(l ? `Sets left today: ${l}` : 'Your muscles are burning. Come back tomorrow'); save();
  } finally { IN.busy = false; IN.act = null; IN.sp = 0; el.hidden = true; player.setW(w0); player.mode = null; player.rep = 0; I.gy?.(null, 0); if (IN.cur === I) { player.y = IY + .02; player.z = d.z + P[1] + (kind === 'bar' ? 0 : 1.6); player.x = d.x + P[0] + (kind === 'bar' ? 1.7 : 0); } inp.hits = {}; HERO.marks(true); }
}
const gymPt = (x, z, k) => ({ x, z, name: `${GYMK[k][0]}: ${SK[GYMK[k][1]][0].toLowerCase()}`, open: I => GYM.left() ? I.run(gymSet(I, k)) : toast('Your muscles are burning. Come back tomorrow') });

INS.push({ id: 'gym', name: 'Iron Crab gym', x: -88, z: 147, door: { x: -92, z: 137.6 }, w: 15, l: 13, pal: ['#4a4d52', '#d9d2c0', '#c8432e', '#efeadd', '#3e4146'], tile: 1.5,
  build(r) {
    const k = '#26272b', m = '#b9bdc2'; r.text('IRON CRAB', 0, 3.7, -6.45, 7, 1, '#c8432e', '#fff1d2', 0, 58).text('DOES IT HURT?\nIT\'S GROWING', 7.45, 2.8, 1, 4, 1.3, '#26272b', '#ffc65c', -Math.PI / 2, 54);
    r.box(-4.1, .42, -.45, .42, .1, 1.5, '#c8432e', 1).box(-4.1, 0, -.1, .1, .42, .1, k).box(-4.1, 0, -.95, .1, .42, .1, k); for (const s of [-1, 1]) r.box(-4.1 + s * .62, 0, -1.25, .08, 1.1, .08, m); // скамья
    r.box(0, 4.3, -3.7, .5, .3, .5, k); // крепление груши
    for (const x of [4.4, 6.2]) { r.box(x, 0, -2.5, .95, .3, 2.1, k, 1).box(x, .3, -2.4, .7, .02, 1.8, '#5a5f66').box(x, .3, -3.45, .08, 1.15, .08, m).box(x, 1.4, -3.45, .8, .3, .1, k).box(x, 1.45, -3.39, .5, .2, .02, '#5fe0a0'); for (const s of [-1, 1]) r.box(x + s * .42, .95, -3.05, .05, .05, .8, m); }
    r.box(-6.9, 0, 2.6, .6, .7, 4, k, 1); for (let i = 0; i < 7; i++) for (const y of [.8]) r.add(cyl(.05, .05, .34, 6), m, -6.9, y, 1 + i * .53, 0, 0, Math.PI / 2).add(cyl(.11 + i * .006, .11 + i * .006, .13, 8), '#33363b', -7.08, y, 1 + i * .53, 0, 0, Math.PI / 2).add(cyl(.11 + i * .006, .11 + i * .006, .13, 8), '#33363b', -6.72, y, 1 + i * .53, 0, 0, Math.PI / 2);
    r.box(3.5, .3, -6.4, 7, 2.4, .05, '#a9c6d0').box(-3.6, .3, -6.4, 6, 2.4, .05, '#a9c6d0'); r.box(5.8, 0, 4.2, 2.2, 1.05, .8, '#c8432e', 1).box(5.8, 1.05, 4.2, 2.4, .06, 1, '#f0ead8'); r.plant(6.6, -5.4).plant(-6.6, -5.4); for (const x of [-1.6, 1.6]) r.box(x, .01, -3.2, .06, .02, 3, '#ffc65c'); },
  dyn(I) {
    const k = col('#26272b'), bar = new THREE.Mesh(mergeGeo([{ g: cyl(.018, .018, 1.9, 7), c: col('#d5d8da'), m: mx(0, 0, 0, 0, 0, Math.PI / 2) }, ...[-1, 1].flatMap(s => [.72, .8].map((x, i) => ({ g: cyl(.24 - i * .05, .24 - i * .05, .06, 14), c: i ? col('#c8432e') : k, m: mx(s * x, 0, 0, 0, 0, Math.PI / 2) })))]), MATS.plain); bar.position.set(-4.1, 1.14, -1.25); I.dg.add(bar);
    const bag = new THREE.Group(), b = new THREE.Mesh(mergeGeo([{ g: cyl(.26, .26, 1.3, 14), c: col('#8a2f24'), m: mx(0, -2.75, 0) }, { g: cyl(.265, .265, .1, 14), c: k, m: mx(0, -2.3, 0) }, { g: cyl(.265, .265, .1, 14), c: k, m: mx(0, -3.2, 0) }, { g: cyl(.015, .015, 2.1, 5), c: col('#b9bdc2'), m: mx(0, -1.05, 0) }]), MATS.plain); bag.position.set(0, 4.3, -3.4); bag.add(b); I.dg.add(bag); I.sw = 0; let t = 0;
    I.gy = (kind, dt) => { if (kind === 'bar') bar.position.set(-4.1, 1.02 + player.rep * .36, -1.02); else if (!kind) bar.position.set(-4.1, 1.14, -1.25); }; I.tick = dt => { t += dt; I.sw = Math.max(0, (I.sw || 0) - dt * .5); bag.rotation.x = Math.sin(t * 5) * I.sw * .35; }; },
  peds(I) { I.ped({ skin: '#c98d62', shirt: '#c8432e', pants: '#23232a', tank: 1, big: 1, mus: 4, bald: 1, beard: 1, hair: '#2a1d14' }, 5.8, 5.1, Math.PI, { god: true, friend: true }); I.ped({ skin: '#8a5636', shirt: '#f0ece2', pants: '#2f5a8a', tank: 1, shorts: 1, mus: 2, hair: '#17110d' }, -3.2, 3.6, .6, { act: 'push', friend: true }); if (chance(.7)) I.ped({ skin: '#e8b48c', shirt: '#5fe0c0', pants: '#23232a', fem: 1, tank: 1, hair: '#7a2f1c' }, 1.6, 4.2, -2, { act: 'dance' }); },
  pts: [gymPt(-2.8, -.4, 'bar'), gymPt(0, -1.7, 'bag'), gymPt(4.4, -.4, 'run'), { x: 5.8, z: 3, name: 'Coach Claw', open: () => { const l = GYM.left(); menuHero(); $('mp').hidden = false; $('mp').textContent = `Claw: "${l ? `${l === 1 ? 'one set' : l + ' sets'} left today. Get to work!` : 'Enough for today. Muscles grow while you sleep!'}"`; } }],
  update(I, dt) { I.tick?.(dt); } });
INS.push({ id: 'barber', name: 'Sharp Max barbershop', x: -88, z: 83, door: { x: -92, z: 73.6 }, w: 11, l: 10, pal: ['#e8e2d2', '#cfe0dc', '#1d5b54', '#f6f1e4', '#26302e'], tile: 1, lamp: '#fffbe8',
  build(r) {
    const k = '#26302e'; r.text('SHARP MAX', 0, 3.75, -4.95, 6, .9, '#1d5b54', '#ffc65c', 0, 62); for (const x of [-3, 0, 3]) { r.box(x, 1.05, -4.9, 1.7, 2, .08, '#e8b83c').box(x, 1.13, -4.85, 1.54, 1.84, .06, '#b4d3dc').box(x, .85, -4.6, 1.9, .08, .7, '#f0ead8'); for (let i = 0; i < 4; i++) r.add(cyl(.05, .06, .24, 7), ['#ff6f4e', '#7cc7ff', '#8be2a8', '#ffc65c'][i], x - .6 + i * .22, 1.02, -4.66); r.add(cyl(.34, .4, .08, 12), '#b9bdc2', x, .04, -2.7).add(cyl(.07, .07, .45, 8), '#b9bdc2', x, .3, -2.7).box(x, .5, -2.7, .62, .14, .62, '#8a2f24', 1).box(x, .64, -2.4, .6, .75, .12, '#8a2f24').box(x - .34, .68, -2.7, .07, .16, .5, k).box(x + .34, .68, -2.7, .07, .16, .5, k); }
    for (let i = 0; i < 3; i++) r.box(-4.9, 0, .6 + i * .85, .7, .45, .75, '#1d5b54', 1).box(-5.2, .45, .6 + i * .85, .12, .5, .75, '#1d5b54'); r.box(4.6, 0, 1.2, .9, 1.05, 2.4, '#1d5b54', 1).box(4.6, 1.05, 1.2, 1.1, .06, 2.6, '#f0ead8'); for (const x of [-5.1, 5.1]) for (let i = 0; i < 6; i++) r.add(cyl(.11, .11, .2, 10), ['#f6f1e4', '#c8432e', '#35609a'][i % 3], x, 1.5 + i * .2, 4.3); r.plant(-4.7, -4.2); },
  peds(I) { I.ped({ skin: '#e2ac88', shirt: '#f6f1e4', pants: '#23232a', sleeve: 1, vest: '#1d5b54', hair: '#17110d', must: 1, tail: 1, tat: 1 }, 1.4, -3, -1.9, { god: true, friend: true }); if (chance(.7)) I.ped(pick(CIV), 3, -2.7, Math.PI, { act: 'sit' }); if (chance(.6)) I.ped(pick(CIV), -4.9, 1.45, Math.PI / 2, { act: 'sit' }); },
  pts: [{ x: 0, z: -1.5, name: 'Sit in the chair', open: I => { player.x = I.d.x; player.z = I.d.z - 1.4; player.h = 0; CAM.yaw = Math.PI; menuBarber(); } }] });
for (const [id, ic] of [['gym', 'gym'], ['barber', 'barber']]) { const d = INS.find(q => q.id === id); POINTS.push({ x: d.door.x, z: d.door.z, r: 1.1, ic, name: d.name, open: () => M.cur ? toast('Finish your mission first') : IN.enter(id) }); }
Object.assign(ICONS, {
  gym: ['shop', 'Gym', g => { g.fillRect(1.5, 9, 2.6, 6); g.fillRect(4.8, 6, 3.4, 12); g.fillRect(8, 10.6, 8, 2.8); g.fillRect(15.8, 6, 3.4, 12); g.fillRect(19.9, 9, 2.6, 6); }],
  barber: ['shop', 'Barbershop', g => { ring(g, 6.4, 18, 3.2); ring(g, 17.6, 18, 3.2); line(g, 2.5, [8, 15, 17, 2.5]); line(g, 2.5, [16, 15, 7, 2.5]); }]
});
HERO.init = () => { $('gym').addEventListener('pointerdown', () => { inp.hits.Tap = true; }); for (const [t, x, z, bg, fg] of [['IRON CRAB', -92, 139.38, '#c8432e', '#fff1d2'], ['BARBERSHOP', -92, 75.38, '#1d5b54', '#ffc65c']]) { const p = textPlane(t, 6.4, .9, bg, fg, 56); p.position.set(x, 4.75, z); p.rotation.y = Math.PI; p.material.toneMapped = true; scene.add(p); } };
