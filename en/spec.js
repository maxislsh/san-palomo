'use strict';
/* Настройка с характером: три вида мотора, пять видов резины, четыре подвески. И трассы на время с таблицей рекордов и призраком.
   Деталь: [код, название, цена, пояснение, свойства]. Купленное остаётся навсегда, менять потом бесплатно */
const SPK = {
  mt: ['Engine character', [
    ['', 'Stock', 0, 'Even at any revs.', {}],
    ['torq', 'Torquey', 900, 'Launches hard and pulls out of slow corners, but runs out of breath on the straights.', { tq: x => lerp(1.55, .85, x), max: .94, v: [.78, .1, .8, 1.1, .3], k: .25 }],
    ['rev', 'High-revving', 1100, 'Asleep at the bottom, screaming at the top. The highest speed, if you have room to build it.', { tq: x => lerp(.78, 1.75, x * x), max: 1.13, v: [1.24, .2, 1.35, 1, 0], k: 0 }],
    ['tur', 'Turbo', 1600, 'Hold the gas: in a second it shoves you in the back. Lift off and the pressure is gone.', { tq: (x, p) => .78 + .6 * p, max: 1.06, v: [.95, .15, 1.15, 1.05, .1], k: .6 }]
  ]],
  ty: ['Tyres', [
    ['', 'Road', 0, 'For every day: a bit of everything.', { d: 1, w: .55, g: .72, s: 1 }],
    ['sl', 'Slicks', 800, 'Stick to dry asphalt. In the rain and on sand the car turns into a bar of soap.', { d: 1.32, w: .22, g: .6, s: .72 }],
    ['rn', 'Rain', 600, 'Cut water like a knife. Slightly worse than road tyres in the dry.', { d: .95, w: .9, g: .74, s: 1.12 }],
    ['of', 'Knobbly', 700, 'Sand, grass and snow feel like asphalt. And asphalt feels like sand.', { d: .86, w: .58, g: .96, s: 1.5 }],
    ['dr', 'Drift', 500, 'The rear end lives its own life. For slides and good mood.', { d: .5, w: .34, g: .7, s: .6, k: 1.3, lat: 2.1 }]
  ]],
  su: ['Suspension', [
    ['', 'Stock', 0, 'Ordinary: leans a little, tolerates a little.', {}],
    ['sf', 'Soft', 400, 'Floats over potholes and forgives jumps, but takes its time in corners.', { s: 1.9, y: .8, lat: .95, air: 1.45 }],
    ['sp', 'Sport', 700, 'The steering answers at once and the body stays flat. You feel every jump in your back.', { s: .42, y: 1.35, lat: 1.1, air: .8, g: -.04 }],
    ['ra', 'Rally', 800, 'Long travel: sand, bumps and jumps. A little lazier on asphalt.', { s: 1.35, y: 1.06, lat: .98, air: 1.9, g: .06 }]
  ]]
};
const SPEC = {
  ice: 1, at: (k, v) => SPK[k][1].find(o => o[0] === (v || '')) || SPK[k][1][0],
  mix(c, q) { // характер машины вместе с деталями
    const p = c.sp; if (!p) return q; const key = c.type + p.mt + p.ty + p.su; if (c.spK === key) return c.spQ; const m = this.at('mt', p.mt)[4], t = this.at('ty', p.ty)[4], u = this.at('su', p.su)[4], o = Object.assign({}, q); o.s = q.s * (u.s || 1); o.y = q.y * (u.y || 1); o.k = q.k + (m.k || 0) + (t.k || 0); if (m.v) o.v = q.v.map((v, i) => i === 1 || i === 4 ? v + m.v[i] : v * m.v[i]); c.spK = key; return c.spQ = o;
  },
  // сцепление: сухо, мокро, снег. В формуле машины дождь уже отнимает 45%, поэтому здесь поправка к ней
  hold(p, wet, ice = 1) { const t = this.at('ty', p.ty)[4]; return lerp(t.d, t.w / .55, wet) * (ice < 1 ? ice * t.s / t.d : 1); },
  // насколько круто машина может повернуть: в дождь формула сама отнимает 22%
  turn(p, wet, ice = 1) { const t = this.at('ty', p.ty)[4], d = t.d * (t.lat || 1); return lerp(d, .78 + (t.w - .55) * .55, wet) / (1 - .22 * wet) * (this.at('su', p.su)[4].lat || 1) * (ice < 1 ? ice * t.s / t.d : 1); },
  dirt(p) { return clamp(this.at('ty', p.ty)[4].g + (this.at('su', p.su)[4].g || 0), .5, 1); },
  update(dt) {
    const c = player.car; if (!c || !c.sp) return; const p = c.sp, m = this.at('mt', p.mt)[4], x = clamp(Math.abs(c.vfNow || 0) / c.s.max, 0, 1); if (p.mt === 'tur') { const on = c.thr > .75 && !c.hb, was = c.pr || 0; c.pr = on ? Math.min(1, was + dt / 1.3) : Math.max(0, was - dt * 2.2); if (!on && was > .7 && !(c.prT > G.time)) { c.prT = G.time + 1.2; snd.noise(.28, 3800, .22, null, 'highpass'); } if (on && c.pr >= 1 && was < 1) snd.noise(.25, 900, .16, null, 'bandpass', 2600); } else c.pr = 0;
    c.tq = m.tq ? m.tq(x, c.pr) : 1; const land = LANDS_.cur === 'snow' && !G.lap ? .8 : 1; c.gk = this.hold(p, WX.wet, Math.min(this.ice, land)); c.gl = this.turn(p, WX.wet, Math.min(this.ice, land)); c.sf = this.dirt(p); c.sa = this.at('su', p.su)[4].air || 1; c.dr = p.ty === 'dr';
  },
  /* ---------- в гараже ---------- */
  has: (e, k, v) => !v || (e.kit || []).includes(k + v),
  stat(c) { const p = c.sp || { mt: '', ty: '', su: '' }, s = c.s, q = DRV.of(c), m = this.at('mt', p.mt)[4], u = this.at('su', p.su)[4], t = this.at('ty', p.ty)[4], G_ = s.grip * q.g; let a = 0; for (let i = 0; i < 6; i++) a += m.tq ? m.tq(i / 9, i / 5) : 1; return [['Acceleration', s.acc * a / 6 / 24], ['Speed', s.max / 68], ['Dry road', G_ * (this.turn(p, 0) * .5 + this.hold(p, 0) * .5) / 15], ['Rain', G_ * (this.turn(p, 1) * .43 + this.hold(p, 1) * .25) / 11], ['Dirt and snow', G_ * (this.dirt(p) ** 2) * t.s ** .5 / 14], ['Jumps and bumps', (u.air || 1) / 2]]; },
  card(c, old) { const d = document.createElement('div'); d.className = 'spk'; this.stat(c).forEach(([n, v], i) => { const r = document.createElement('div'), b = document.createElement('b'), t = document.createElement('i'), u = document.createElement('u'), w = clamp(v, .04, 1); b.textContent = n; u.style.width = w * 100 + '%'; t.append(u); if (old) { const o = clamp(old[i][1], .04, 1), s = document.createElement('s'); s.style.left = o * 100 + '%'; t.append(s); r.className = w > o + .012 ? 'up' : w < o - .012 ? 'dn' : ''; } r.append(b, t); d.append(r); }); return d; },
  rows(c) { const e = c.own, bike = VT[c.type].bike; return ['mt', 'ty', ...(bike ? [] : ['su'])].map(k => [SPK[k][0], this.at(k, e[k])[1].toLowerCase(), () => this.menu(k)]); },
  menu(k) {
    const c = TUNE.c, e = c.own, cur = e[k] || '', T = TUNE.tr, sel = T ? T[k] || '' : cur, [title, L] = SPK[k], o = this.at(k, sel); GAR.fit(c, e); const old = this.stat(c); if (T) GAR.fit(c, Object.assign({}, e, T)); const has = this.has(e, k, sel);
    openMenu(title, o[3], [this.card(c, T ? old : null), ...(sel !== cur ? [[`Install: ${o[1].toLowerCase()}`, has ? 'owned' : '$' + o[2], () => TUNE.pay(has ? 0 : o[2], q => { q[k] = sel; if (!has) (q.kit || (q.kit = [])).push(k + sel); snd.noise(.5, 5000, .25, null, 'highpass'); }, () => this.menu(k)), false]] : []), ...L.map(l => [l[1], l[0] === cur ? 'installed' : this.has(e, k, l[0]) ? 'owned' : '$' + l[2], () => { TUNE.try({ [k]: l[0] }); this.menu(k); }]), ['Back', '', () => TUNE.main()]], 'Drive out'); if (sel !== cur) $('ml').querySelector('button').className = 'pri'; TUNE.show();
  },
  text(c) { const p = c.sp; return p ? ['mt', 'ty', 'su'].filter(k => p[k]).map(k => this.at(k, p[k])[1].toLowerCase()).join(', ') || 'no upgrades' : 'no upgrades'; }
};
{
  const ft = GAR.fit; GAR.fit = function (c, e) { ft.call(this, c, e); c.sp = { mt: e.mt || '', ty: e.ty || '', su: e.su || '' }; const m = SPEC.at('mt', c.sp.mt)[4]; c.s.max *= m.max || 1; c.max0 = c.s.max; c.pr = 0; };
  const of = DRV.of; DRV.of = function (c) { return SPEC.mix(c, of.call(this, c)); };
  const st = step; step = dt => { SPEC.update(dt); st(dt); };
}

/* ---------- трассы на время ---------- */
const LAPT = [
  { id: 'drag', name: 'The Straight', d: 'From one end of the city to the other without a single corner. The engine decides here', hour: 18, w: 'clear', v: 50, vc: 13, par: 17.1, way: [nd(0, 8), nd(10, 8)] },
  { id: 'zig', name: 'The Staircase', d: 'A corner on every block. You need torque and grippy tyres', hour: 11, w: 'clear', v: 40, vc: 13, par: 38, way: [nd(2, 1), nd(3, 1), nd(3, 2), nd(4, 2), nd(4, 3), nd(5, 3), nd(5, 4), nd(6, 4), nd(6, 5), nd(7, 5), nd(7, 6), nd(8, 6), nd(8, 7)] },
  { id: 'hill', name: 'The Serpentine', d: 'Hills above the city, cliffs without railings', hour: 8, w: 'clear', v: 42, vc: 14, par: 49, way: [nd(8, 1), { x: 190, z: -232 }, { x: 52, z: -400 }, { x: -288, z: -400 }, { x: -190, z: -232 }, nd(2, 1)] },
  { id: 'rain', name: 'Wet Night', d: 'Downpour and neon. Leave the slicks at home', hour: 22.5, w: 'rain', wet: 1, v: 38, vc: 11, par: 53, way: [nd(5, 8), nd(5, 5), nd(7, 5), nd(7, 2), nd(4, 2), nd(4, 4), nd(2, 4), nd(2, 7), nd(5, 7)] },
  { id: 'dust', name: 'Sand Ring', d: 'No road, two laps through the desert. Follow the poles', hour: 15, w: 'clear', v: 36, vc: 13, par: 38, laps: 2, raw: Array.from({ length: 20 }, (_, i) => [940 + Math.sin(i / 20 * TAU) * 95, -210 + Math.cos(i / 20 * TAU) * 60]) },
  { id: 'snow', name: 'White Road', d: 'Packed snow and not a single crash barrier', hour: 11, w: 'clear', ice: .62, v: 42, vc: 14, par: 36, way: [{ x: 640, z: -872 }, { x: 340, z: -880 }, { x: -120, z: -872 }, { x: -450, z: -948 }, { x: -700, z: -790 }] }
];
const LAPR = [['lola', .96], ['prof', 1.02], ['sahara', 1.08], ['nail', 1.15], ['olaf', 1.23]];
const LAP = {
  P: { x: PLACES.garage.x + 8.4, z: PLACES.garage.z + 3 }, g() { return G.ev.lap || (G.ev.lap = { r: {}, w: 0 }); },
  fmt: t => t.toFixed(1) + ' s', riv: st => LAPR.map(([k, m]) => [k, Math.round(st.par * m * 10) / 10]),
  route(st) { if (st.R) return st.R; if (!st.raw) return st.R = CUP.route(st); let P_ = st.raw; for (let i = 1; i < (st.laps || 1); i++) P_ = P_.concat(st.raw); P_ = P_.concat([st.raw[0], st.raw[1]]); const O = P_.map(p => ({ x: p[0], z: p[1], y: terrainH(p[0], p[1]) })); let s = 0; O.forEach((p, i) => { if (i) s += Math.hypot(p.x - O[i - 1].x, p.z - O[i - 1].z); p.s = s; }); O.V = new Float32Array(Math.ceil(s / 6) + 1).fill(22); return st.R = O; },
  place(st) { const r = this.g().r[st.id]; return r ? 1 + this.riv(st).filter(q => q[1] < r.t).length : 0; },
  menu() { const g = this.g(), L = LAPT.map(s => { const r = g.r[s.id], p = this.place(s); return [s.name, r ? `${this.fmt(r.t)}, place ${p}` : 'not finished', () => this.track(s)]; }); openMenu('Time trials', 'Just you and the clock. Every track wants its own setup: visit the tuning menu.', L); },
  table(st) { const r = this.g().r[st.id], L = this.riv(st).map(([k, t]) => [k, this.fmt(t)]); if (r) L.push(['me', `${this.fmt(r.t)} · ${r.c}`]); L.sort((a, b) => parseFloat(a[1]) - parseFloat(b[1])); return CUP.rows(L); },
  track(st) { const c = player.car || G.cars.filter(q => q.own && q.hp > 0 && dist2(q, player) < 40).sort((a, b) => dist2(a, player) - dist2(b, player))[0], ok = c && !c.s.bike && GAR.ok(c.s), r = this.g().r[st.id], p = document.createElement('p'); p.textContent = r ? `Your record: ${r.c}, ${r.s}.` : 'No record yet.'; openMenu(st.name, st.d + '.', [...(ok ? [[`Drive your own: «${c.s.name}»`, SPEC.text(c), () => this.go(st, c)]] : []), [ok ? 'Rent a Furia' : 'Drive a rented Furia', 'no upgrades', () => this.go(st, null)], this.table(st), p, ['Back', '', () => this.menu()]], 'Later'); },
  go(st, c) { closeMenu(); Object.assign(LAPRUN, { st, own: c, name: `Time trial: ${st.name}` }); M.start(LAPRUN); },
  // призрак: лучшая попытка едет рядом прозрачной машиной
  ghost(id) { const h = store.get('gh_' + id, null); if (!h || !h.p || !VT[h.t]) return null; const m = carMesh(h.t, h.c), mt = new THREE.MeshBasicMaterial({ color: 0x35b8ff, transparent: true, opacity: .42, depthWrite: false }); m.root.traverse(o => { if (o.isMesh) { o.material = Array.isArray(o.material) ? o.material.map(() => mt) : mt; o.castShadow = false; } else if (o.isLight || o.isSprite) o.visible = false; }); scene.add(m.root); return { h, r: m.root }; },
  pose(gh, t) { const P_ = gh.h.p, n = P_.length / 5, k = t * 4, i = Math.floor(k), f = k - i; if (i >= n - 1) { gh.r.visible = false; return; } const a = i * 5, b = a + 5, v = j => lerp(P_[a + j], P_[b + j], f); gh.r.visible = true; gh.r.position.set(v(0), v(1), v(2)); gh.r.rotation.set(0, P_[a + 3] + angDiff(P_[a + 3], P_[b + 3]) * f, 0); },
  when(gh, s) { const P_ = gh.h.p; for (let i = 5; i < P_.length; i += 5) if (P_[i + 4] >= s) { const a = P_[i - 1], b = P_[i + 4]; return (i / 5 - 1 + (b > a ? (s - a) / (b - a) : 0)) / 4; } return null; }
};
const LAPRUN = { side: true, quiet: true, name: 'Time trial', run: jobEnd(function* () {
  const st = this.st, g = LAP.g(), R = LAP.route(st), E = R[R.length - 1].s, S0 = st.raw ? 4 : 26; this.A = []; this.h0 = G.hour; G.lap = st; G.noCrime = true; G.traffic = false; G.maxStars = 0; GANG.stowCrew?.(); let pc = this.own, again = true;
  while (again) {
    again = false; let ok = false; const s = CUP.pt(R, st.raw ? S0 : S0 - 9);
    fade(() => {
      for (const c of [...G.cars]) if (c !== pc && c.ai?.k === 'traffic') c.remove(); G.hour = st.hour; WTH.set(st.w, 400); if (st.wet) WX.wet = 1; SPEC.ice = st.ice || 1; if (player.car && player.car !== pc) player.exitCar(true); const y = CUP.gy(s.x, s.z, s.y); if (!pc) pc = keep(new Car('sport', s.x, s.z, s.h, { color: '#e8b83c' })); else if (!M.temp.includes(pc)) M.temp.push(pc); player.x = s.x; player.z = s.z; Object.assign(pc, { x: s.x, z: s.z, y, h: s.h, vx: 0, vz: 0, vy: 0, yaw: 0, hp: pc.s.hp, flat: false }); if (!pc.sp) pc.sp = { mt: '', ty: '', su: '' }; player.y = y; if (player.car !== pc) player.enter(pc); if (pc.nos !== undefined) pc.nos = 1; CAM.yaw = s.h; camInit = false; pc.sync(0); cullFar(s.x, s.z);
      if (!this.A.length) { this.A.push(CUP.arch(CUP.pt(R, S0), 'START', 13), CUP.arch(CUP.pt(R, E), 'FINISH', 13)); if (st.raw) for (let i = 0; i < st.raw.length; i++) for (const q of [-1, 1]) { const p = CUP.side(CUP.pt(R, R[i].s + .1), q * 9), m = new THREE.Mesh(mergeGeo([{ g: cyl(.09, .09, 2.6, 6), c: col('#e8e2d0'), m: mx(0, 1.3, 0) }, { g: bx3(1.1, .6, .06), c: col(q < 0 ? '#c8281e' : '#2f74d0'), m: mx(.55, 2.3, 0) }]), MATS.plain); m.position.set(p.x, terrainH(p.x, p.z), p.z); scene.add(m); this.A.push(m); } } ok = true;
    }); while (!ok) yield; this.pc = pc; this.a0 = this.a0 ?? pc.armor ?? 0; pc.armor = Math.max(this.a0, .6); if (this.gh) scene.remove(this.gh.r); const gh = this.gh = LAP.ghost(st.id); if (gh) LAP.pose(gh, 0); yield* wait(.4); bigText(st.name, SPEC.text(pc), 'title', 2); yield* wait(1.4); yield* countdown(() => { pc.vx = pc.vz = 0; });
    const me = { i: 0, s: S0 }, rec = [], lim = LAP.riv(st)[0][1]; let T = 0, nx = 0, gate = S0, G_ = null, out = 0, dl = ''; const tow = s => { const p = CUP.pt(R, Math.max(S0, s)); Object.assign(pc, { x: p.x, z: p.z, y: CUP.gy(p.x, p.z, p.y) + .1, h: p.h, vx: 0, vz: 0, vy: 0, yaw: 0, sink: 0, ptch: 0, roll: 0, grounded: true }); CAM.yaw = p.h; camInit = false; }, nxt = () => { gate = Math.min(E, gate + (st.raw ? 60 : 110)); if (E - gate < 40) gate = E; if (G_) rmMark(G_); const p = CUP.pt(R, gate); G_ = addMark(p, 7, gate === E ? 0x5fe08a : 0xffc93c); if (gate < E) G_.next = CUP.pt(R, Math.min(E, gate + 90)); setObj(gate === E ? 'Finish ahead' : `${st.name}: ${Math.round(gate / E * 100)}%`, p, true); }; nxt();
    while (true) {
      const dt = yield; T += dt; if (pc.hp <= 0) fail('The car is wrecked'); if (pc.hp < pc.s.hp * .25) { pc.hp = pc.s.hp * .25; pc.burn = 0; } if (player.car !== pc) { ui.race('Get back in the car'); out += dt; if (out > 3) { out = 0; tow(me.s - 4); player.x = pc.x; player.z = pc.z; player.y = pc.y; player.enter(pc); } continue; } const s1 = me.s; CUP.prog(R, pc, me); if (me.s > gate + 8 && gate < E) me.s = gate + 8;
      if (T >= nx) { nx += .25; rec.push(+pc.x.toFixed(1), +pc.y.toFixed(1), +pc.z.toFixed(1), +pc.h.toFixed(2), Math.round(me.s)); if (gh) { const w = LAP.when(gh, me.s); dl = w === null || T < 2 ? '' : ` · ${T > w ? '+' : '−'}${Math.abs(T - w).toFixed(1)}`; } } if (gh) LAP.pose(gh, T);
      if (me.d > 24 || pc.sink || pc.wreck) { out += dt; if (out > 1.2) toastOnce('lapout', 'You are off the track. Get back or the tow truck will place your car'); if (out > 4 || pc.sink > .2) { out = 0; tow(s1 - 4); } } else out = 0;
      ui.race(T.toFixed(1) + dl); if (me.d < 24 && me.s >= gate - 6) { if (gate >= E) break; snd.ui(); nxt(); } if (T > 400) fail('Too slow');
    }
    if (G_) rmMark(G_); ui.race(null); setObj(null); const t = Math.round(T * 10) / 10, old = g.r[st.id], p0 = LAP.place(st), nr = !old || t < old.t; let pay = 0; if (nr) { g.r[st.id] = { t, c: pc.s.name, s: SPEC.text(pc) }; store.set('gh_' + st.id, { t: pc.type, c: pc.color, p: rec }); const p1 = LAP.place(st); for (let i = p1; i < (p0 || 7); i++) pay += [1200, 700, 400, 250, 150, 100][i - 1]; if (old && p1 === p0) pay += 80; g.w = LAPT.filter(q => LAP.place(q) === 1).length; cash(pay); save(); }
    const pl = LAP.place(st); nr ? snd.fanfare() : snd.ui(); bigText(nr ? pl === 1 ? 'Best time in the city!' : 'Your new record!' : LAP.fmt(t), nr ? `${LAP.fmt(t)}${pay ? ` · +$${pay}` : ''}` : `${(t - g.r[st.id].t).toFixed(1)} s off the record`, 'pass', 2.6); const t0 = G.time; while (G.time < t0 + 2.2) { yield; if (player.car === pc) { pc.thr = 0; pc.vx *= .97; pc.vz *= .97; } }
    let pickd = 0; openMenu(st.name, `Time: ${LAP.fmt(t)}. ${nr ? 'This is a new record.' : `Record: ${LAP.fmt(g.r[st.id].t)}.`}`, [['Once more', '', () => { pickd = 1; closeMenu(); }], LAP.table(st)], 'Back to the garage'); while (G.menu) yield; again = !!pickd;
  }
  let back = false; fade(() => { const x = PLACES.garage.x + 4, z = PLACES.garage.z + 9; G.hour = this.h0; WX.wet = 0; WTH.set('clear', 200); pc.hp = pc.s.hp; if (player.car !== pc) { if (player.car) player.exitCar(true); player.x = x; player.z = z; player.enter(pc); } Object.assign(pc, { x, z, y: groundAt(x, z, 5), h: 0, vx: 0, vz: 0, yaw: 0 }); CAM.yaw = 0; camInit = false; if (!this.own) { player.exitCar(true); placeP(LAP.P.x, groundAt(LAP.P.x, LAP.P.z + 2, 3), LAP.P.z + 2, Math.PI); pc.remove(); } cullFar(x, z); back = true; }); while (!back) yield; yield* wait(.3);
}, function () { const c = this.pc; ui.race(null); for (const a of this.A || []) scene.remove(a); this.A = []; if (this.gh) scene.remove(this.gh.r); this.gh = null; SPEC.ice = 1; if (c && !c.gone) c.armor = this.a0; this.a0 = undefined; this.pc = null; if (this.own?.own) this.own.keep = true; if (G.lap?.w !== 'clear') { WX.wet = 0; WTH.set('clear', 200); } G.lap = null; setTimeout(save, 0); }) };
POINTS.push({ x: LAP.P.x, z: LAP.P.z, r: 1.3, ic: 'lap', need: 'm4', name: 'Time trials', open: () => { if (!M.cur) LAP.menu(); } });
ICONS.lap = ['job', 'Time trials', g => { ring(g, 12, 13.6, 7.4); g.fillRect(10.4, 2, 3.2, 2.6); g.fillRect(11.1, 8.6, 1.8, 5.6); g.fillRect(11.1, 12.6, 4.6, 1.8); }];
