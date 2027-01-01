'use strict';
/* Гараж «Вега Моторс»: свои машины, тюнинг, неон и нитро */
const GAR_MAX = 6;
// таблицы: [код, название, цена]
const TCOL = [['#d2281e', 'Red'], ['#ff7a1a', 'Orange'], ['#f0c21a', 'Lemon'], ['#4fae3a', 'Lime'], ['#1f6f5c', 'Emerald'], ['#2fb8b0', 'Turquoise'], ['#2f74d0', 'Blue'], ['#1b2a5e', 'Night blue'], ['#6a3fb0', 'Purple'], ['#e85a9c', 'Pink'], ['#8a5a34', 'Bronze'], ['#d9b45a', 'Gold'], ['#eceae4', 'White'], ['#8d949b', 'Silver'], ['#16171b', 'Black']];
const TFIN = [['gloss', 'Gloss', 0], ['matte', 'Matte', 250], ['metal', 'Metallic', 400], ['cham', 'Chameleon', 900]];
const TVIN = [[0, 'No pattern', 0], [1, 'Two stripes', 200], [2, 'Wide stripe', 200], [3, 'Two-tone', 250], [5, 'Checkers', 300], [6, 'Gradient', 350], [4, 'Flames', 450], [7, 'Camouflage', 350]];
const TRIM = [['', 'Standard', 0], ['#e8b93a', 'Gold', 350], ['#1a1b1f', 'Black', 300], ['#f2efe8', 'White', 300], ['#d2281e', 'Red', 300], ['#2f74d0', 'Blue', 300], ['#e85a9c', 'Pink', 300]];
const TNEO = [['', 'No neon', 0], ['#ff2a4a', 'Red', 600], ['#ff8a1a', 'Orange', 600], ['#3aff6a', 'Green', 600], ['#2ad4ff', 'Light blue', 600], ['#3a5aff', 'Blue', 600], ['#b04aff', 'Purple', 600], ['#ff4ad0', 'Pink', 600], ['rgb', 'Rainbow', 1500]];
const TLOW = [[0, 'Standard', 0], [.06, 'Lower', 300], [-.13, 'Higher', 400]], TSPO = [[0, 'No spoiler', 0], [1, 'Low', 250], [2, 'High', 500]];
const TPERF = { eng: ['Engine', [500, 1200, 2600], 'Acceleration and speed'], tyr: ['Tires', [350, 900], 'Better grip in turns'], arm: ['Armor', [600, 1500], 'Less damage'], nos: ['Nitro', [1200], 'Shift with the gas on'] };

/* краска: свой блеск и рисунок поверх кузова */
const _tmat = {};
function tuneMat(e) {
  const fin = e.fin || 'gloss', v = e.vin || 0, key = [e.c, fin, v, e.c2].join(); if (fin === 'gloss' && !v) return paintMat(e.c); if (_tmat[key]) return _tmat[key];
  const P = { gloss: [.24, .4, .75], matte: [.85, .05, .25], metal: [.2, .8, 1.15], cham: [.2, .6, 1] }[fin], m = new THREE.MeshStandardMaterial({ color: col(e.c), roughness: P[0], metalness: P[1], envMapIntensity: P[2], side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uK = { value: v }; s.uniforms.uC = { value: col(e.c2 || '#eceae4') }; s.uniforms.uH = { value: fin === 'cham' ? 1 : 0 };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTp = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTp; uniform float uK, uH; uniform vec3 uC;').replace('#include <color_fragment>', `#include <color_fragment>
      { float ax = abs(vTp.x), k = 0.;
        if (uK > .5 && uK < 1.5) k = step(abs(ax - .24), .11);
        else if (uK > 1.5 && uK < 2.5) k = step(ax, .34);
        else if (uK > 2.5 && uK < 3.5) k = step(vTp.y, .6);
        else if (uK > 3.5 && uK < 4.5) { float t = vTp.y * 1.25 + ax, a = abs(fract(t * 2.6) - .5) * 2., b = abs(fract(t * 5.3 + .3) - .5) * 2.; k = step(.7 - a * a * 1.5 - b * .35, vTp.z); }
        else if (uK > 4.5 && uK < 5.5) { float c = mod(floor(vTp.z * 5.) + floor((vTp.y + .02) * 6.7) + floor(vTp.x * 5.), 2.); k = c * max(step(.58, vTp.y) * step(vTp.y, .88) * step(.7, ax), step(1.1, vTp.y) * step(ax, .74)); }
        else if (uK > 5.5 && uK < 6.5) k = smoothstep(1.4, -1.7, vTp.z);
        else if (uK > 6.5) k = step(.18, sin(vTp.z * 3.1 + sin(vTp.x * 4. + vTp.y * 3.) * 1.4) * sin(vTp.y * 4.2 + vTp.x * 2.6 + vTp.z * 1.7));
        diffuseColor.rgb = mix(diffuseColor.rgb, uC, k); }`).replace('#include <lights_physical_fragment>', `if (uH > .5) { float f = smoothstep(.05, .75, 1. - abs(dot(normal, normalize(vViewPosition)))); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.gbr * 1.15 + vec3(.04, .02, .07), f); }
      #include <lights_physical_fragment>`);
  };
  m.customProgramCacheKey = () => 'tune'; return _tmat[key] = m;
}
const _rim = {}; function rimGeo(type, c) { // тот же диск, другой цвет спиц
  const k = type + c; if (_rim[k]) return _rim[k]; const g = carGeo(type).wheel.clone(), a = g.attributes.color, q = col(c); for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i) - CHROME.r) < .01 && Math.abs(a.getZ(i) - CHROME.b) < .01) a.setXYZ(i, q.r, q.g, q.b); return _rim[k] = g;
}

const GAR = {
  P: { x: PLACES.garage.x - 2.6, z: PLACES.garage.z + 3 }, nos: 1,
  ok: s => !s.heli && !s.boat && !s.plane && !s.police && !s.sled, // что вообще можно держать в гараже
  seed() { if (!G.gar) G.gar = { n: 1, L: [{ id: 1, t: M.done.m3 ? 'sport' : 'low', c: M.done.m3 ? '#d2281e' : '#1f6f5c', hp: 1, spent: 0 }] }; return G.gar; },
  load(g) { G.gar = g && Array.isArray(g.L) ? { n: g.n || 9, L: g.L.filter(e => VT[e.t] && this.ok(VT[e.t])) } : null; },
  data() { for (const c of G.cars) if (c.own) c.own.hp = clamp(c.hp / c.s.hp, 0, 1); return G.gar; },
  live(e) { return G.cars.find(c => c.own === e && c.hp > 0); },
  name: e => VT[e.t].name, cost: e => Math.round((VT[e.t].price * .5 + (e.spent || 0) * .4) / 10) * 10, fix: e => Math.max(100, Math.round(((VT[e.t].price * .15) + (e.spent || 0) * .08) / 10) * 10),
  // собрать машину по записи
  spawn(e, x, z, h) { let c = this.live(e); if (!c) { c = new Car(e.t, x, z, h, { color: e.c }); c.own = e; c.keep = true; this.fit(c, e); if (e.hp > .02) c.hp = c.s.hp * e.hp; } if (c.x !== x || c.z !== z) { c.x = x; c.z = z; } c.h = h; c.y = groundLow(x, z); c.vx = c.vz = c.vy = c.yaw = 0; c.sync(0); G.gar.last = e.id; return c; },
  fit(c, e) {
    const v = VT[c.type], n = e.eng || 0, s = c.s = Object.assign({}, v); s.acc *= 1 + .13 * n; s.max *= 1 + .07 * n; s.grip += (e.tyr || 0) * .9 + (e.sp || 0) * .25; c.max0 = s.max; c.armor = e.arm ? 1 - .27 * e.arm : 0; c.color = e.c; c.low = e.low || 0; c.nos = e.nos ? c.nos ?? 1 : undefined;
    c.paint.material = tuneMat(e); for (const w of c.wheels) w.geometry = e.rim ? rimGeo(c.type, e.rim) : carGeo(c.type).wheel;
    if (c.spo) { c.body.remove(c.spo); c.spo = null; } if (e.sp && this.canSp(v)) { const L = -s.L / 2, H = e.sp > 1 ? .34 : .1, y = s.trunk - .02, g = mergeGeo([{ g: bx3(s.w * 1.8, .05, e.sp > 1 ? .34 : .22), c: WHITE, m: mx(0, y + H, L + .24, e.sp > 1 ? .12 : .2) }, ...[-1, 1].map(q => ({ g: bx3(.05, H, .16), c: WHITE, m: mx(q * s.w * .62, y + H / 2, L + .26) })), ...(e.sp > 1 ? [-1, 1].map(q => ({ g: bx3(.04, .2, .36), c: WHITE, m: mx(q * s.w * .9, y + H, L + .24) })) : [])]); c.spo = new THREE.Mesh(g, c.paint.material); c.spo.castShadow = true; c.body.add(c.spo); }
    if (c.neo) { c.root.remove(c.neo); c.neo = null; } if (e.neon) { const k = new THREE.Color(e.neon === 'rgb' ? '#ff2a4a' : e.neon), g = c.neo = new THREE.Group(), a = new THREE.Mesh(LM.sg, new THREE.MeshBasicMaterial({ map: glowTex(), color: k, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); a.scale.set(s.bike ? 3.4 : s.w * 8.5, 1, s.L * 2.3); a.position.y = .12; const t = new THREE.MeshBasicMaterial({ color: k, fog: false }); g.add(a); if (!s.bike) for (const q of [-1, 1]) { const b = new THREE.Mesh(_geo.tube || (_geo.tube = bx3(.035, .035, 1)), t); b.position.set(q * (s.w - .04), .22, 0); b.scale.z = s.wb - .95; g.add(b); } g.userData = { a, t, rgb: e.neon === 'rgb' }; c.root.add(g); }
  },
  canSp: v => !v.bike && !v.bed && !v.wing && v.roof < 1.7,
  neon(c, dt, show) { const u = c.neo.userData, on = c.hp > 0 && (show || c.near !== false); c.neo.visible = on; if (!on) return; if (u.rgb) { u.h = ((u.h || 0) + dt * .16) % 1; u.a.material.color.setHSL(u.h, 1, .55); u.t.color.copy(u.a.material.color); } u.a.material.opacity = (show ? .55 : .12) + .75 * clamp(W.night * 1.4, 0, 1); },
  update(dt) {
    for (const c of G.cars) { if (!c.own) continue; if (c.neo) this.neon(c, dt); if (c.hp <= 0) { const e = c.own; e.hp = 0; c.own = null; c.keep = false; if (c.neo) c.neo.visible = false; toast(`${this.name(e)} is wrecked. The garage will rebuild it for $${this.fix(e)}`, 'hint', 6); } }
    const c = player.car, b = $('nos'); document.body.classList.toggle('innos', c?.nos !== undefined); if (c?.nos === undefined) { b.hidden = true; return; }
    const on = c.nos > 0 && c.thr > .3 && c.grounded && STUNT.key() && !(c.nosX > G.time); if (on) { c.nos = Math.max(0, c.nos - dt / 4); if (!c.nos) c.nosX = G.time + 1.5; const S = Math.sin(c.h), C = Math.cos(c.h), l = c.s.L / 2 + .1; for (const q of [-.45, .45]) FX.fire(c.x - S * l + C * q, c.y + .38, c.z - C * l - S * q, 1, .3); G.shake = Math.max(G.shake, .1); if (!c.nosOn) snd.noise(.8, 1400, .5, null, 'bandpass', 3200); } else c.nos = Math.min(1, c.nos + dt / 14);
    c.nosOn = on; c.boost = on ? 2.1 : 1; c.s.max = c.max0 * (on ? 1.25 : 1); b.hidden = false; b.firstElementChild.style.width = c.nos * 100 + '%'; b.classList.toggle('on', on);
  },
  prompt() { const c = player.car; if (G.stars) return ['Lose the police first']; if (M.cur) return null; if (c && (c.mission || c.speed > 6)) return null; if (c && !this.ok(c.s)) return ['We don\'t take those in the garage']; return [c ? c.own ? 'Garage: tuning' : 'Garage: register this car' : 'Vega Motors garage', () => c ? c.own ? TUNE.start(c) : menuPapers(c) : menuGarage()]; },
  begin() { const e = this.seed().L.find(q => q.id === G.gar.last) || G.gar.L[0]; if (e && e.hp > 0) this.spawn(e, PLACES.garage.x + 4, PLACES.garage.z + 9, 0); },
  drop(e) { G.gar.L = G.gar.L.filter(q => q !== e); for (const c of G.cars) if (c.own === e) { c.own = null; c.keep = false; } },
  drive(e) { const c = this.live(e); closeMenu(); fade(() => { const q = this.spawn(e, this.P.x, this.P.z, 0); if (player.car && player.car !== q) player.exitCar(true); if (!player.car) player.enter(q); if (c) toast('Marko brought your car'); }); },
  blips(f) { for (const c of G.cars) if (c.own && c !== player.car && c.hp > 0) f(c.x, c.z, 'mycar', `Your car: ${c.s.name}`); }
};
POINTS.push({ get x() { return GAR.P.x; }, get z() { return GAR.P.z; }, r: 2.4, ic: 'gar', name: 'Garage: your cars and tuning', need: 'm1', gar: 1 });

function menuPapers(c) {
  GAR.seed(); const full = G.gar.L.length >= GAR_MAX, pr = Math.max(100, Math.round((c.s.price || 400) * .3 / 10) * 10);
  openMenu('Vega Motors garage', full ? `All ${GAR_MAX} spots are taken. Sell something first.` : `${c.s.name} becomes yours: it won't disappear, it gets saved and it can be tuned. Marko does the paperwork and asks no questions.`, [['Register as mine', '$' + pr, () => buy(pr, () => { const e = { id: ++G.gar.n, t: c.type, c: c.color, hp: clamp(c.hp / c.s.hp, .1, 1), spent: 0 }; G.gar.L.push(e); c.own = e; c.keep = true; c.parked = false; if (c.slot) { c.slot.car = null; c.slot = null; } GAR.fit(c, e); G.gar.last = e.id; save(); snd.fanfare(); TUNE.start(c); }), full], ['My cars', `${G.gar.L.length} of ${GAR_MAX}`, () => menuGarage()]]);
}
function menuGarage() {
  GAR.seed(); GAR.data(); const L = G.gar.L; openMenu('Vega Motors garage', L.length ? `Your cars: ${L.length} of ${GAR_MAX}. To add a new one, drive it in here.` : 'Empty. Drive in with any car and Marko will put it in your name.', L.map(e => [GAR.name(e), e.hp <= 0 ? 'wrecked' : GAR.live(e) ? 'in the city' : 'in the garage', () => menuOwn(e)]));
}
function menuOwn(e) {
  const c = GAR.live(e), dead = e.hp <= 0, f = GAR.fix(e), b = () => menuGarage(), n = GAR.name(e);
  openMenu(n, dead ? 'All that\'s left is a steering wheel and hope. We\'ll rebuild it with all the tuning.' : `Spent on tuning: $${e.spent || 0}.`, [...(dead ? [['Rebuild', '$' + f, () => buy(f, () => { e.hp = 1; save(); menuOwn(e); })]] : [[c ? 'Bring it here and get in' : 'Drive out', '', () => GAR.drive(e)], ['Tuning', '', () => TUNE.start(GAR.spawn(e, GAR.P.x, GAR.P.z, 0))]]), ['Sell', '$' + GAR.cost(e), () => openMenu(`Sell ${n}?`, 'Tuning included. You can\'t get it back.', [['Yes, sell', '$' + GAR.cost(e), () => { const q = GAR.live(e), v = GAR.cost(e); if (q) { if (player.car === q) player.exitCar(true); q.remove(); } GAR.drop(e); cash(v); snd.coin(); save(); menuGarage(); }]], 'No, keep it')], ['Back', '', b]]);
}

/* ---------- тюнинг: машина крутится перед камерой, меню сбоку ---------- */
const TUNE = {
  c: null, a: .6, d: null, tr: null,
  start(c) { if (player.car !== c) { if (player.car) player.exitCar(true); player.enter(c); } c.vx = c.vz = c.yaw = 0; this.c = c; this.d = null; this.a = .6; this.main(); },
  show() { shopMarks.forEach(m => m.g.visible = false); document.body.classList.add('fit'); G.menu = true; },
  close() { if (!this.c) return; const c = this.c; this.undo(); this.c = null; document.body.classList.remove('fit'); camInit = false; if (!player.car) player.enter(c); },
  undo() { if (this.tr) { this.tr = null; GAR.fit(this.c, this.c.own); } },
  try(o) { this.tr = o; GAR.fit(this.c, Object.assign({}, this.c.own, o)); },
  menu(dt) {
    const c = this.c; if (!c) return; this.a += dt * .28; const port = innerWidth < innerHeight, s = c.s, D = (port ? 2.15 : 1.5) * Math.max(3.4, s.L), d = this.d = this.d === null ? D * 1.3 : damp(this.d, D, 4, dt), a = this.a, y = c.y + s.L * .16; cT.set(c.x, y, c.z); cP.set(c.x + Math.sin(a) * d, y + d * .22, c.z + Math.cos(a) * d); camCollide(cT.clone(), cP); if (c.neo) GAR.neon(c, dt, true); c.sync(dt);
    cam.position.copy(cP); const w = port ? 0 : d * .33; cT.x += Math.cos(a) * w; cT.z -= Math.sin(a) * w; if (port) cT.y -= d * .24; cam.lookAt(cT); if (cam.fov !== 50) { cam.fov = 50; cam.updateProjectionMatrix(); }
  },
  note(t) { $('mp').hidden = false; $('mp').textContent = t; },
  pay(p, f, then) { const e = this.c.own; if (G.money < p) { snd.sad(); return this.note('Not enough money. Taxi rides, races and missions will fix that.'); } if (p) { cash(-p); snd.coin(); } e.spent = (e.spent || 0) + p; f(e); this.tr = null; GAR.fit(this.c, e); save(); then && then(); },
  main() {
    this.undo(); const c = this.c, e = c.own, v = VT[c.type], hurt = 1 - c.hp / c.s.hp, fx = Math.max(Math.round(hurt * 15) * 10, c.flat ? 40 : 0), R = (t, s, f) => [t, s, f], nm = (L, k) => (L.find(q => q[0] === (e[k] || L[0][0])) || L[0])[1].toLowerCase(), pf = (k, i) => { const [t, P] = TPERF[k], n = e[k] || 0; return [t, n >= P.length ? 'maximum' : P.length > 1 ? `${n} of ${P.length}` : 'none', () => this.perf(k)]; };
    openMenu(`Tuning: ${v.name}`, '', [...(fx > 0 ? [['Repair', '$' + fx, () => this.pay(fx, () => { this.c.own.spent -= fx; c.hp = c.s.hp; c.burn = 0; c.flat = false; }, () => this.main())]] : []), ...SPEC.rows(c), pf('eng'), pf('tyr'), pf('arm'), ...(v.bike ? [] : [pf('nos')]),
      R('Color', '$150', () => this.row('Color', 'c', TCOL.map(q => [q[0], q[1], 150]))), R('Finish', nm(TFIN, 'fin'), () => this.row('Finish', 'fin', TFIN)), R('Pattern', nm(TVIN, 'vin'), () => this.row('Pattern', 'vin', v.bike ? TVIN.filter(q => [0, 6, 7].includes(q[0])) : TVIN)), ...(e.vin ? [R('Pattern color', '$100', () => this.row('Pattern color', 'c2', TCOL.map(q => [q[0], q[1], 100])))] : []),
      R('Rims', nm(TRIM, 'rim'), () => this.row('Rims', 'rim', TRIM)), R('Neon', nm(TNEO, 'neon'), () => this.row('Neon', 'neon', TNEO)), ...(v.bike ? [] : [R('Landing', nm(TLOW, 'low'), () => this.row('Landing', 'low', TLOW))]), ...(GAR.canSp(v) ? [R('Spoiler', nm(TSPO, 'sp'), () => this.row('Spoiler', 'sp', TSPO))] : [])], 'Drive out'); this.show();
  },
  row(title, key, L) {
    const e = this.c.own, def = key === 'c2' ? '#eceae4' : L[0][0], cur = e[key] || (key === 'c' ? e.c : def), T = this.tr, sel = T ? T[key] : cur, it = L.find(l => l[0] === sel), ex = key === 'vin' && T && !e.c2 ? { c2: e.c === '#eceae4' ? '#16171b' : '#eceae4' } : {};
    const put = T && sel !== cur && it ? [[it[2] ? `Install: ${it[1].toLowerCase()}` : 'Put it back', it[2] ? '$' + it[2] : '', () => this.pay(it[2], e => { Object.assign(e, ex, { [key]: sel }); snd.noise(.5, 5000, .25, null, 'highpass'); }, () => this.row(title, key, L))]] : [], dot = ['c', 'c2', 'rim', 'neon'].includes(key);
    openMenu(title, it && L[0][0] !== 0 ? it[1] : '', [...(dot ? [] : put), ...(dot ? [PKT.dots(L.map(l => [l[0], l[1], l[2], l[0] === 'rgb' ? 'conic-gradient(#ff2a4a,#ffc93c,#3aff6a,#2ad4ff,#b04aff,#ff2a4a)' : l[0]]), cur, sel, k => { this.try({ [key]: k }); this.row(title, key, L); }), ...put] : L.map(l => [l[1], l[0] === cur ? 'current' : l[2] ? '$' + l[2] : '', () => { this.try(Object.assign(key === 'vin' && !e.c2 ? { c2: e.c === '#eceae4' ? '#16171b' : '#eceae4' } : {}, { [key]: l[0] })); this.row(title, key, L); }])), ['Back', '', () => this.main()]], 'Drive out'); if (T && sel !== cur && it) (dot ? $('ml').querySelector('.sw').nextElementSibling : $('ml').firstElementChild).className = 'pri'; this.show();
  },
  perf(k) {
    const e = this.c.own, [t, P, d] = TPERF[k], n = e[k] || 0, NM = { eng: ['Chip and filter', 'Turbo', 'Race engine'], tyr: ['Sport', 'Race'], arm: ['Reinforced doors', 'Bruno\'s armor'], nos: ['Nitro tank'] }[k];
    openMenu(t, d + (k === 'nos' ? '. The tank refills by itself in 14 seconds.' : '. Stages go in order.'), [...P.map((p, i) => [NM[i], i < n ? 'installed' : '$' + p, () => this.pay(p, e => { e[k] = i + 1; snd.noise(.4, 900, .5); }, () => this.perf(k)), i !== n]), ['Back', '', () => this.main()]], 'Drive out'); this.show();
  }
};
