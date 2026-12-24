'use strict';
/* Бой: приседание и укрытия, захват и живой щит, обезоруживание, тихое снятие, перезарядка, обвесы, «Тихая работа» */
const MODS = {
  sil: { n: 'Silencer', d: 'Shots are heard only up close. Bystanders don\'t run and nobody calls the police', p: 900, f: ['pistol', 'smg', 'rifle'] },
  opt: { n: 'Red dot sight', d: 'Closer aim, 40% less spread', p: 700, f: ['pistol', 'revolver', 'smg', 'shotgun', 'mg'] },
  mag: { n: 'Large magazine', d: 'Almost twice the rounds before a reload', p: 600, f: ['pistol', 'smg', 'shotgun', 'mg', 'rifle'] },
  brl: { n: 'Long barrel', d: '18% more damage, longer range', p: 1200, f: ['pistol', 'revolver', 'smg', 'shotgun', 'rifle'] },
  grp: { n: 'Grip', d: '35% tighter from the hip, reloads a quarter faster', p: 500, f: ['smg', 'shotgun', 'mg'] },
  trg: { n: 'Light trigger', d: 'Fires 18% faster', p: 800, f: ['pistol', 'revolver', 'shotgun', 'rifle'] }
};
const MAGS = { pistol: [17, 30, 1.25], revolver: [6, 6, 1.9], smg: [30, 55, 1.6], shotgun: [6, 10, 2], mg: [90, 170, 3], rifle: [5, 10, 2.2] };
const CBT = {
  cr: false, low: 0, m: {}, rl: 0, a: null, held: null, cd: 0, el: null, home: null, q: false,
  get md() { return G.ev.md || (G.ev.md = {}); }, has(w, k) { return !!this.md[w]?.includes(k); },
  /* ---------- оружие игрока с обвесами ---------- */
  wp(w) {
    const b = WEAP[w], L = this.md[w]; if (!L?.length) return b; const k = L.join() + w; if (this.wk === k) return this.wc; this.wk = k; const r = this.wc = { ...b }; if (this.has(w, 'brl')) { r.dmg = b.dmg * 1.18; r.range = b.range * 1.25; } if (this.has(w, 'trg')) r.rate = b.rate * .82; r.sil = this.has(w, 'sil'); r.opt = this.has(w, 'opt'); r.grp = this.has(w, 'grp'); return r;
  },
  // разброс: коллиматор помогает в прицеле, рукоять от бедра, вслепую из укрытия мажешь
  spread(wp) { return (inp.aim ? wp.opt ? .6 : 1 : wp.grp ? .65 : 1) * (player.duck && !inp.aim ? 2.6 : 1) * (this.held ? 1.5 : 1); },
  size(w) { return MAGS[w][this.has(w, 'mag') ? 1 : 0]; }, left(w) { return Math.min(this.m[w] ?? this.size(w), player.inv[w] | 0); },
  ammo(w) { return MAGS[w] ? `${this.rl > 0 && player.w === w ? '…' : this.left(w)} / ${Math.max(0, (player.inv[w] | 0) - this.left(w))}` : String(player.inv[w] | 0); },
  reload(w = player.w) { if (!MAGS[w] || this.rl > 0 || this.left(w) >= Math.min(this.size(w), player.inv[w] | 0)) return; this.rw = w; this.rl = this.rt = MAGS[w][2] * (this.has(w, 'grp') ? .75 : 1) * (1 - .2 * HERO.k('sho')); snd.noise(.06, 2400, .3); },
  quiet(pos) { snd.noise(.07, 2600, .22, pos); snd.tone(420, .04, .05, 'triangle', 140); },
  mesh() { // обвесы видны на оружии в руках
    const w = player.w, m = player.wm, L = this.md[w]; if (!m || !L?.length || m.md) return; m.md = 1; const T = { pistol: [-.19, .082, .1], revolver: [-.24, .08, .1], smg: [-.38, .075, .12], shotgun: [-.62, .085, .11], rifle: [-.86, .08, .11], mg: [-.76, .085, .13] }[w], k = col('#1d1e22'), P_ = [], b = (a, h, c, cc, x, y, z) => P_.push({ g: bx3(a, h, c), c: cc, m: mx(x, y, z) }); let t = T[0];
    if (L.includes('brl')) { P_.push({ g: cyl(.012, .012, .1, 8), c: CHROME, m: mx(0, t - .05, T[1]) }); t -= .1; } if (L.includes('sil')) P_.push({ g: cyl(.02, .02, .17, 10), c: k, m: mx(0, t - .08, T[1]) }); if (L.includes('opt')) { b(.03, .06, .012, k, 0, -.06, T[2] + .012); b(.034, .012, .036, k, 0, -.08, T[2] + .034); P_.push({ g: cyl(.004, .004, .02, 6), c: col('#ff3a2a'), m: mx(0, -.082, T[2] + .036) }); }
    if (L.includes('mag')) { const z = { pistol: [.03, .05, .06, 0, .02, -.08], smg: [.03, .05, .12, 0, -.15, -.17], shotgun: [.034, .16, .034, 0, -.44, .035], mg: [.12, .15, .1, .04, -.13, -.13], rifle: [.03, .08, .08, 0, -.12, .01] }[w]; if (z) b(z[0], z[1], z[2], k, z[3], z[4], z[5]); } if (L.includes('grp')) b(.028, .03, .09, k, 0, w === 'shotgun' ? -.3 : w === 'mg' ? -.34 : -.21, -.01); if (L.includes('trg')) b(.01, .008, .03, col('#c8482c'), 0, -.046, .016); m.add(new THREE.Mesh(mergeGeo(P_), MATS.plain));
  },
  refit() { this.wk = null; player.setW(player.w); },
  shop(back) {
    const G_ = Object.keys(MAGS).filter(w => player.inv[w] > 0); openMenu('Gun workshop', G_.length ? '"A mod makes the gun. A master makes the mod." What shall we work on?' : 'Nothing to work on yet: bring your own gun.', G_.map(w => [WEAP[w].name, `${(this.md[w] || []).length} of ${Object.values(MODS).filter(m => m.f.includes(w)).length}`, () => this.bench(w, back)]).concat([['Back', '', back]]));
  },
  bench(w, back) { const L = this.md[w] || []; openMenu(WEAP[w].name, 'A mod stays with the weapon forever. Taking it off and putting it back is free.', Object.entries(MODS).filter(([, m]) => m.f.includes(w)).map(([k, m]) => { const own = (G.ev.mo = G.ev.mo || {})[w + k], on = L.includes(k); return [m.n, own ? on ? 'recall' : 'fit' : '$' + m.p, () => { const put = () => { this.md[w] = on ? L.filter(q => q !== k) : [...L, k]; if (!on) snd.noise(.1, 1800, .3); this.refit(); save(); this.bench(w, back); }; if (own) put(); else buy(m.p, () => { G.ev.mo[w + k] = 1; const n = Object.keys(G.ev.mo).length; G.ev.modn = n; put(); }); }, false, m.d]; }).concat(Object.entries(MODS).filter(([, m]) => m.f.includes(w)).map(([, m]) => dtx(`${m.n}: ${m.d}.`)), [['Back', '', () => this.shop(back)]])); },
  /* ---------- приседание и укрытие ---------- */
  can() { return G.on && !G.cut && !G.menu && !player.car && !player.dead && !IN.busy && !FISH.on && !PK_.act && !PK_.lad && player.mode !== 'swim' && player.mode !== 'down' && !DIVE.on; },
  crouch(v = !this.cr) { if (v && !this.can()) return; this.cr = v; if (v) toastOnce('crouch', TOUCH ? 'Crouch behind a car or a crate: bullets won\'t reach you. Shooting means peeking out' : 'X: crouch. Behind a crate or a car bullets won\'t reach you, right button peeks out'); },
  // выглянуть сбоку, когда укрытие выше головы
  peek(dt) {
    const p = player, on = this.cr && inp.aim && p.armed() && !this.held; if (on && !this.home) { this.home = { x: p.x, z: p.z, to: null }; const S = Math.sin(CAM.yaw), C = Math.cos(CAM.yaw), see = (x, z) => !blocked(x, p.y + 1.45, z, x + S * 5, p.y + 1.45, z + C * 5); if (!see(p.x, p.z)) for (const d of [.5, -.5, .8, -.8, 1.1, -1.1, 1.4, -1.4]) { const x = p.x - C * d, z = p.z + S * d; if (see(x, z) && PK_.free(x, p.y, z) && !blocked(p.x, p.y + .9, p.z, x, p.y + .9, z)) { this.home.to = [x, z]; break; } } }
    const h = this.home; if (!h) return; const T = on ? h.to : h.to && [h.x, h.z]; if (T) { p.x = damp(p.x, T[0], 9, dt); p.z = damp(p.z, T[1], 9, dt); } if (!on && (!h.to || Math.hypot(p.x - h.x, p.z - h.z) < .08 || p.sp > .8)) this.home = null;
  },
  /* ---------- захваты ---------- */
  big: q => q.boss || q.hp > 170 || q.team === 'mission', busy() { return !!this.a; },
  tgt() {
    if (!this.can() || this.a || this.held || FAME.live) return null; let b = null, bd = 1.75; for (const q of G.peds) { if (q.st === 'dead' || q.friend || q.god || q.riding || q.keep && q.team !== 'jack' || q.mode === 'down' || q.crew || q.team === 'npc' || q.team === 'ally' || q.team === 'civ' && !(q.st === 'fight' || q.hm)) continue; const d = dist2(q, player); if (d > bd || Math.abs(q.y - player.y) > .9 || Math.abs(angDiff(player.h, Math.atan2(q.x - player.x, q.z - player.z))) > 1.3) continue; bd = d; b = q; } if (!b) return null;
    const back = Math.abs(angDiff(b.h, Math.atan2(b.x - player.x, b.z - player.z))) < 1.15, mad = b.st === 'fight' || b.st === 'arrest'; return { q: b, k: back && !this.big(b) ? 'grab' : mad ? 'counter' : null };
  },
  press() {
    if (this.held) return this.choke(); const t = this.tgt(); if (!t || !t.k || this.cd > 0) return; const q = t.q; this.cd = 1; player.h = Math.atan2(q.x - player.x, q.z - player.z);
    if (t.k === 'grab') { this.held = q; this.ht = 11 + HERO.k('str') * 8; q.held = true; q.wst = q.st; q.st = 'idle'; q.tc && TAC.stop(q); q.mode = null; q.patrol0 = q.patrol; q.patrol = false; snd.noise(.12, 700, .25); q.say(pick(['Mmf!', 'Who?..', 'Let go!'])); HERO.up('str', .3); if (player.inv.pistol > 0 && !['pistol', 'revolver', 'smg', 'knife'].includes(player.w)) player.setW('pistol'); toastOnce('held', TOUCH ? 'You\'ve got him. The grab button puts him to sleep, jump shoves him away. While you hold him, he takes the bullets' : 'You\'ve got him. G puts him to sleep, Space shoves him away. While you hold him, he takes the bullets'); return; }
    // лицом к лицу: поймать руку в момент удара надёжнее всего
    if (this.big(q)) { q.punch = 1; player.hurt(7, q); player.vx -= Math.sin(player.h) * 5; player.vz -= Math.cos(player.h) * 5; toastOnce('bigq', 'This one won\'t go down that easily: wear him out first'); return; }
    const win = q.punch > .25 || q.stun > 0, gun = q.w !== 'fist'; if (win || chance(.5 + HERO.k('str') * .4)) { this.a = { k: gun ? 'disarm' : 'throw', q, t: 0, T: gun ? .55 : .5 }; q.stun = 1; q.tc && TAC.stop(q); snd.punch(q); if (win) bigCount('Caught the arm!'); } else { q.punch = 1; player.hurt(6 * DIF.hurt, q); q.say(pick(['Hands off!', 'Missed!', 'Too slow!'])); }
  },
  choke() { const q = this.held; if (!q || this.a) return; this.a = { k: 'choke', q, t: 0, T: player.w === 'knife' || q.hp < 30 ? .55 : 1.3 - HERO.k('str') * .5 }; },
  drop(push) { const q = this.held; if (!q) return; this.held = null; q.held = false; if (q.st === 'dead' || q.gone) return; q.patrol = q.patrol0; if (push) { q.vx = Math.sin(player.h) * 6; q.vz = Math.cos(player.h) * 6; q.mode = 'down'; q.dn = 0; q.hurt(8, player); snd.punch(q); } if (q.team !== 'civ') { q.st = 'fight'; q.target = player; } else q.scare(player); },
  // тихое снятие: без звёзд, если никто не видел
  out(q) { this.q = true; q.quietly = true; try { q.hp = 0; q.lastBy = player; q.die(player); } finally { this.q = false; } G.ev.ko = (G.ev.ko || 0) + 1; HERO.up('str', .5); this.seen(q); },
  seen(q) { for (const p of G.peds) { if (p === q || p.st === 'dead' || p.friend || p.crew || p.riding || !['civ', 'cop', 'jack'].includes(p.team)) continue; const d = dist2(p, q); if (d > 11 || Math.abs(p.y - q.y) > 4 || d > 3 && Math.abs(angDiff(p.h, Math.atan2(q.x - p.x, q.z - p.z))) > 1.15 || blocked(p.x, p.y + 1.5, p.z, q.x, q.y + 1, q.z)) continue; if (p.team === 'jack') { if (p.gang === q.gang || p.gd8) { p.gd8 ? SIL.alarm(p) : (p.st = 'fight', p.target = player, p.say(pick(['They\'re hitting our guys!', 'Behind us!', 'Alarm!']))); } } else { crime(q.team === 'jack' ? .3 : .9, p); if (p.team === 'civ') p.scare(player); } } },
  // замечает ли патрульный: пригнувшись, можно пройти за спиной
  sees(q) { const d = dist2(q, player); if (this.held) return d < 9 && Math.abs(angDiff(q.h, Math.atan2(player.x - q.x, player.z - q.z))) < 1.1; if (!player.duck) return true; const a = Math.abs(angDiff(q.h, Math.atan2(player.x - q.x, player.z - q.z))); return a < 1 && d < 9 && !blocked(q.x, q.y + 1.5, q.z, player.x, player.y + .62, player.z) || d < 1; },
  // громкий выстрел слышат патрули банды
  loud() { DOM.hush(100); for (const q of G.peds) if (q.patrol && q.team === 'jack' && q.st === 'walk' && !CLAN.peace(q.gang) && dist2(q, player) < 26) { q.st = 'fight'; q.target = player; } SIL.hear(36); },
  chip(t, sub) { let e = this.el; if (!e) { e = this.el = document.createElement('button'); e.id = 'gchip'; e.type = 'button'; e.onclick = () => { inp.hits.KeyG = true; }; e.addEventListener('touchstart', v => { v.preventDefault(); inp.hits.KeyG = true; }, { passive: false }); $('prompt').parentNode.append(e); } const k = t ? t + (sub || '') : ''; if (this.ck === k) return; this.ck = k; e.hidden = !t; if (t) { e.innerHTML = TOUCH ? '<b></b>' : '<i>G</i><b></b>'; e.lastChild.textContent = t; e.className = sub || ''; } },
  update(dt) {
    this.cd -= dt; const p = player; if (hit('KeyX')) this.crouch(); if (hit('KeyG')) this.press(); if (!p.car && hit('KeyR')) this.reload();
    if (this.cr && (!this.can() && player.mode !== 'down' || p.mode === 'air' || inp.run && p.sp > 5.5 || p.car || IN.busy)) this.cr = false; if (this.cr && inp.hits.Space && !this.held) { this.cr = false; }
    p.duck = this.cr && !inp.aim && !(TOUCH && p.aimT > .2) && !this.held; this.low = damp(this.low, p.duck ? .55 : 0, 9, dt); this.peek(dt); this.mesh();
    // перезарядка
    if (this.rl > 0) { if (p.w !== this.rw && !p.car || p.dead) this.rl = 0; else if ((this.rl -= dt) <= 0) { this.m[this.rw] = Math.min(this.size(this.rw), p.inv[this.rw] | 0); snd.noise(.05, 3200, .35); } } p.rk = this.rl > 0 && !p.car ? 1 - this.rl / this.rt : 0;
    // удержание
    const q = this.held; if (q) { if (inp.hits.Space && !this.a) { inp.hits.Space = false; this.drop(true); } else if (q.st === 'dead' || q.gone || !this.can()) this.drop(); else if (!this.a) { this.ht -= dt; ui.bar('Holding', clamp(this.ht / 11, 0, 1), '#ffc93c'); if (this.ht < 0) { ui.bar(null); this.drop(); q.say('Let go, I said!'); p.hurt(8, q); q.stun = .5; } } if (p.armed()) p.aimT = Math.max(p.aimT, .15); p.h += angDiff(p.h, CAM.yaw) * Math.min(1, dt * 5); this.pin(q); this.bo = 1; } else if (this.bo) { this.bo = 0; ui.bar(null); }
    const a = this.a; if (a) { a.t += dt; const k = a.t / a.T; if (a.q.gone || p.dead) this.a = null; else if (a.k === 'choke') { ui.bar('Quiet…', clamp(k, 0, 1), '#8fd0ff'); if (k >= 1) { this.a = null; this.held = null; a.q.held = false; ui.bar(null); if (p.w === 'knife') snd.punch(a.q); this.out(a.q); } } else { const t = a.q; t.vx = t.vz = 0; t.stun = .5; const S = Math.sin(p.h), C = Math.cos(p.h); t.x = damp(t.x, p.x + S * .75, 14, dt); t.z = damp(t.z, p.z + C * .75, 14, dt); t.h = p.h + Math.PI; if (k >= 1) { this.a = null; if (a.k === 'disarm') { const w = t.w; t.setW('fist'); if (WEAP[w]) { p.give(w, WEAP[w].melee ? 1 : Math.round((AMMO[w] || 10) * .7)); if (!WEAP[w].thr) p.setW(w); toast(`${WEAP[w].name}: now it's yours`); } G.ev.dis = (G.ev.dis || 0) + 1; } t.vx = S * 6.5; t.vz = C * 6.5; t.vy = 2.4; t.y += .06; t.mode = 'down'; t.dn = 0; t.hurt(a.k === 'throw' ? 26 : 12, p, [S * 6.5, C * 6.5]); snd.punch(t); HERO.up('str', .4); if (a.k === 'disarm' && t.st !== 'dead' && t.team === 'jack' && t.hp < 30 && chance(.5) && !M.cur) setTimeout(() => { if (t.st === 'fight') TAC.yield_(t); }, 1500); } } }
    const t = !this.held && !this.a && this.cd < .4 ? this.tgt() : null; if (this.held && !this.a) this.chip('Put to sleep', TOUCH ? '' : ''); else if (t?.k === 'grab') this.chip(t.q.st === 'fight' ? 'Grab from behind' : 'Grab quietly'); else if (t?.k === 'counter') this.chip(t.q.w === 'fist' ? 'Throw' : 'Take the weapon', t.q.punch > .25 || t.q.stun > 0 ? 'hot' : ''); else this.chip(null); SIL.update(dt);
  },
  pin(q) { const p = player, S = Math.sin(p.h), C = Math.cos(p.h), d = this.a ? .36 : .4; q.x = p.x + S * d - C * -.06; q.z = p.z + C * d + S * -.06; q.y = p.y; q.h = p.h; q.vx = q.vz = 0; q.stun = .3; q.mode = null; q.sp = p.sp; q.root.position.set(q.x, q.y, q.z); q.root.rotation.y = q.h; }
};
const bigCount = t => bubble(player, t);
/* ---------- «Тихая работа»: лагеря с охраной ---------- */
const SILS = [
  { id: 'bog', n: 'Warehouse by the swamp', x: -900, z: -120, pay: 2600, g: 5, seed: 3, t: 'the briefcase with blueprints' }, { id: 'dry', n: 'Dry Yard', x: 972, z: 176, pay: 3400, g: 6, seed: 23, t: 'the box of instruments' },
  { id: 'rock', n: 'Canyon camp', x: 918, z: -470, pay: 4200, g: 7, seed: 11, t: 'the folder of debts of half the port' }, { id: 'snow', n: 'Valley base', x: -540, z: -840, pay: 5200, g: 8, seed: 37, t: 'the hard drive' }
];
const SIL = {
  on: null, see: 0,
  // замечание: полоска растёт, пока охранник видит тебя; ночью и пригнувшись медленнее
  rate(g) { const p = player.pos(), d = dist2(g, p), R = (player.duck ? 9.5 : 16) * (W.night > .5 ? .72 : 1) * (player.car ? 1.6 : 1); if (g.held || g.stun > 0) return 0; if (d < 26 && player.sp > 5.5 && !player.car && d < 8) return .8; if (d > R) return 0; const a = Math.abs(angDiff(g.h, Math.atan2(p.x - g.x, p.z - g.z))); if (a > .95 && d > 1.3 || blocked(g.x, g.y + 1.55, g.z, p.x, p.y + (player.duck ? .62 : 1.3), p.z)) return 0; return (player.duck ? .55 : 1) * (d < 5 ? 2.4 : lerp(1.5, .45, d / R)); },
  hear(r) { const o = this.on; if (!o || o.loud) return; for (const g of o.g) if (g.st !== 'dead' && dist2(g, player) < r) return this.alarm(g); },
  alarm(g) { const o = this.on; if (!o || o.loud) return; o.loud = true; g?.say(pick(['Alarm! Intruder!', 'Everybody here!', 'Over here!'])); toast('Alarm! No more doing it quietly', 'hint', 4); snd.sad?.(); for (const q of o.g) if (q.st !== 'dead' && !q.held) { q.st = 'fight'; q.target = player; } ui.bar(null); },
  update(dt) {
    const o = this.on; if (!o || o.loud || !o.g) return; let up = 0; for (const g of o.g) {
      if (g.st === 'dead' || g.held) continue; if (g.st === 'fight') { this.alarm(g); return; }
      // нашёл лежащего
      if ((g.lk = (g.lk || rnd(.5)) - dt) < 0) { g.lk = .5; const b = o.g.find(q => q.st === 'dead' && dist2(q, g) < 7 && Math.abs(angDiff(g.h, Math.atan2(q.x - g.x, q.z - g.z))) < .95 && !blocked(g.x, g.y + 1.5, g.z, q.x, q.y + .4, q.z)); if (b) { g.say('Hey, get up… Alarm!'); this.alarm(g); return; } }
      const r = this.rate(g); up = Math.max(up, r); if (r > 0 && this.see > .35) { g.h += angDiff(g.h, Math.atan2(player.pos().x - g.x, player.pos().z - g.z)) * Math.min(1, dt * 3); g.pz = Math.max(g.pz || 0, .8); if (g.st === 'goto') g.st = 'idle'; if (!(g.ay > G.time)) { g.ay = G.time + 5; g.say(pick(['Who\'s there?', 'Just my imagination?', 'Stop, who goes there?'])); } } else if (g.pz > 0) { g.pz -= dt; g.h += Math.sin(G.time * 1.3 + g.seed * 9) * dt * .9; if (g.st === 'goto') g.st = 'idle'; } else if (g.st === 'idle') { if (g.wk) { g.wk = false; g.pz = rnd(1.5, 4); } else { g.ri = ((g.ri ?? -1) + 1) % g.rt.length; const w = g.rt[g.ri]; g.dest = { x: w[0], z: w[1] }; g.near_ = .7; g.pace = 1.3; g.st = 'goto'; g.wk = true; } }
    }
    this.see = clamp(this.see + (up ? up * dt : -dt * .35), 0, 1); if (!CBT.held && !CBT.a) ui.bar(this.see > 0 ? 'You are being noticed' : null, this.see, this.see > .6 ? '#ff5a3a' : '#ffb03a'); if (this.see >= 1) this.alarm(o.g.find(g => this.rate(g) > 0));
  },
  menu() { const d = G.ev.sl = G.ev.sl || {}, nn = SILS.filter(s => d[s.id]).length; openMenu('Shadow', nn >= SILS.length ? '"You\'re already a legend among those nobody ever sees." Any camp can be done again.' : '"I need things from places that don\'t like guests. The quieter, the thicker the envelope."', SILS.map((s, i) => { const lock = i && !d[SILS[i - 1].id]; return [s.n, lock ? 'finish the previous one first' : `$${s.pay}${d[s.id] ? d[s.id] > 1 ? ', done quietly' : ', done' : ''}`, () => { if (M.cur) return; closeMenu(); M.start(SILJOB(s)); }, !!lock || !!M.cur]; }).concat([dtx('No alarm: +60%. They see worse at night. Crouch (X), come from behind, grab (G). A silencer keeps things calm.')])); },
  camp(s) { // контейнеры, ящики, столбы света, палатка с целью
    const R = rng(s.seed * 7919), g = new THREE.Group(), L = [], S_ = [], C = [['#8a4a34'], ['#3f6a7a'], ['#6a6f4a'], ['#8f8a78']].map(c => col(c[0])), y0 = (x, z) => terrainH(x, z), put = (x, z, w, h, d, c, dy = 0) => { const y = y0(x, z); L.push({ g: bx3(w, h, d), c, m: mx(x, y + h / 2 + dy, z) }); if (!dy) S_.push(solid(x, z, w, d, y - 1, y + h)); }, U = []; const fr = (x, z, r) => U.every(q => Math.hypot(q[0] - x, q[1] - z) > q[2] + r);
    U.push([s.x, s.z, 4.2]); for (let i = 0, n = 0; i < 200 && n < 6; i++) { const x = s.x + (R() - .5) * 34, z = s.z + (R() - .5) * 34, v = R() < .5; if (!fr(x, z, 4.6)) continue; n++; U.push([x, z, 4.2]); const w = v ? 2.4 : 6, d = v ? 6 : 2.4; put(x, z, w, 2.5, d, C[n % 4]); for (let k = -2; k <= 2; k++) { const q = k * 1.15; for (const e of [-1, 1]) L.push({ g: bx3(v ? .06 : .1, 2.3, v ? .1 : .06), c: col('#2c2f30'), m: mx(x + (v ? e * 1.22 : q), y0(x, z) + 1.25, z + (v ? q : e * 1.22)) }); } }
    for (let i = 0, n = 0; i < 400 && n < 13; i++) { const x = s.x + (R() - .5) * 38, z = s.z + (R() - .5) * 38; if (!fr(x, z, 1.6)) continue; n++; U.push([x, z, 1.7]); put(x, z, 1.3, 1.1, 1.3, col('#a07a4c')); L.push({ g: bx3(1.36, .08, 1.36), c: col('#6f5230'), m: mx(x, y0(x, z) + 1.1, z) }); if (R() < .5) put(x + 1.35, z, 1.2, .95, 1.2, col('#8c6a40')); }
    const y = y0(s.x, s.z); for (const [a, b] of [[-1.7, -1.5], [1.7, -1.5], [-1.7, 1.5], [1.7, 1.5]]) L.push({ g: cyl(.05, .05, 2.4, 6), c: DARK, m: mx(s.x + a, y + 1.2, s.z + b) }); L.push({ g: bx3(3.8, .06, 1.9), c: col('#59633f'), m: mx(s.x, y + 2.6, s.z - .85, .28) }, { g: bx3(3.8, .06, 1.9), c: col('#4e5838'), m: mx(s.x, y + 2.6, s.z + .85, -.28) }, { g: bx3(1.6, .08, .8), c: col('#7a5a36'), m: mx(s.x, y + .8, s.z) }, { g: bx3(.1, .8, .7), c: DARK, m: mx(s.x - .7, y + .4, s.z) }, { g: bx3(.1, .8, .7), c: DARK, m: mx(s.x + .7, y + .4, s.z) }); S_.push(solid(s.x, s.z, 1.6, .8, y - 1, y + .85));
    for (const [a, b] of [[-17, -17], [17, 17]]) { const x = s.x + a, z = s.z + b, Y = y0(x, z); L.push({ g: cyl(.09, .12, 6, 7), c: DARK, m: mx(x, Y + 3, z) }, { g: bx3(.9, .5, .25), c: CREAM, m: mx(x, Y + 6, z, .5, Math.atan2(-a, -b)) }); S_.push(solid(x, z, .3, .3, Y, Y + 6)); }
    const m = new THREE.Mesh(mergeGeo(L), MATS.plain); m.castShadow = m.receiveShadow = true; g.add(m); const cs = new THREE.Mesh(mergeGeo([{ g: bx3(.6, .36, .2), c: col('#c9a24a'), m: mx(0, .18, 0) }, { g: bx3(.2, .05, .05), c: DARK, m: mx(0, .4, 0) }]), MATS.plain); cs.position.set(s.x, y + .85, s.z); g.add(cs); scene.add(g); return { g, cs, S: S_, U };
  }
};
const rng = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const SILJOB = s => ({ side: true, quiet: true, name: 'Quiet work: ' + s.n, run: jobEnd(function* () {
  const o = SIL.on = { g: null, loud: false }, night = W.night > .5; SIL.see = 0; yield* go({ x: s.x, z: s.z }, 75, `${s.n}: drive up, but not too close`); G.noCrime = true; const c = o.c = SIL.camp(s), n = s.g + (DIF.k > 1 ? 1 : 0), LK = ['jack0', 'jack1', 'jack2'].filter(k => LOOKS[k]); o.g = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU + .4, r = i % 3 ? 9 + (i % 2) * 6 : 5, rt = [0, 1, 2, 3].map(k => { const b = a + (i % 2 ? 1 : -1) * k * .8, v = offRoad(s.x + Math.sin(b) * r, s.z + Math.cos(b) * r); return v; }); const g = new Ped(LK.length ? LK[i % LK.length] : gLook('jack'), rt[0][0], rt[0][1], { team: 'jack', st: 'idle', w: i % 3 === 2 ? 'smg' : 'pistol', hp: 55, acc: .24, keep: true, noact: true }); g.h = a; g.rt = rt; g.gd8 = true; M.temp.push(g); o.g.push(g); }
  toast(TOUCH ? 'Go in on foot. Crouch, come from behind and grab' : 'Go in on foot. X to crouch, G to grab from behind', 'hint', 6); const T = { x: s.x, z: s.z, y: terrainH(s.x, s.z) }, m = addMark(T, 1.3, 0xffc93c); setObj(`Take ${s.t} from the tent`, T); let k = 0; while (k < 1) { const dt = yield; if (dist2(player, T) < 2 && !player.car && !CBT.held) { k += dt / 1.6; ui.bar('Taking it', k, '#7fe0a0'); } else k = Math.max(0, k - dt); if (player.dead) fail('The guards won'); if (dist2(player.pos(), T) > 260) fail('The camp is too far behind'); } ui.bar(null); rmMark(m); c.cs.visible = false; snd.coin();
  while (dist2(player.pos(), T) < 62) { yield; if (player.dead) fail('The guards won'); setObj(o.loud ? 'Get out! Lose the guards' : 'Leave just as quietly', null, true); } const q = !o.loud, d = G.ev.sl = G.ev.sl || {}; d[s.id] = Math.max(d[s.id] || 0, q ? 2 : 1); if (q) G.ev.slq = (G.ev.slq || 0) + 1; const v = Math.round(s.pay * DIF.pay * (q ? 1.6 : 1) * (night ? 1.15 : 1) / 10) * 10; cash(v); bigText(q ? 'Nobody saw a thing' : 'Job done', `+$${v}${q ? ', silence bonus' : ''}`, 'pass', 4); snd.fanfare(); save();
}, function () { const o = SIL.on; SIL.on = null; ui.bar(null); G.noCrime = false; if (CBT.held?.gd8) CBT.held = null; if (o?.c) { scene.remove(o.c.g); o.c.g.traverse(q => q.geometry?.dispose()); for (const b of o.c.S) b.y0 = b.y1 = -99; } }) });
/* ---------- подключение ---------- */
{
  const at = player.attack; player.attack = function () {
    if (CBT.a) return; const w = this.car ? this.inv.smg > 0 ? 'smg' : this.inv.pistol > 0 ? 'pistol' : this.inv.revolver > 0 ? 'revolver' : null : this.w; if (CBT.held && w && WEAP[w].range < 5) return CBT.choke(); if (!w || !MAGS[w]) return at.call(this); if (CBT.rl > 0) return; if (CBT.m[w] === undefined) CBT.m[w] = CBT.size(w); const n = this.inv[w] | 0; if (n > 0 && CBT.m[w] <= 0) { CBT.rw = w; return this.car ? (CBT.m[w] = CBT.size(w), this.cd = 1.1, undefined) : CBT.reload(w); }
    const t = this.aimT; at.call(this); if ((this.inv[w] | 0) < n) { CBT.m[w]--; if (this.duck && !TOUCH) this.aimT = t; if (CBT.m[w] <= 0 && this.inv[w] > 0 && !this.car) setTimeout(() => { if (this.w === w && CBT.m[w] <= 0) CBT.reload(w); }, 180); if (!CBT.wp(w).sil) CBT.loud(); else DOM.hush(35); }
  };
  const cr = crime; crime = function (n, pos, sure) { if (!CBT.q) cr(n, pos, sure); }; // eslint-disable-line no-func-assign
  // враги не палят в своего, которым прикрываются
  const co = Ped.prototype.combat; Ped.prototype.combat = function (dt) { const h = CBT.held; if (h && h.team === this.team && (this.target || player) === player && this.cd < .1 && WEAP[this.w].range > 5) { if (this.sh === undefined || this.sh < G.time) { this.sh = G.time + rnd(1.2, 2.4); this.shy = chance(.72); if (this.shy) TAC.say(this, ['Don\'t shoot, that\'s our guy!', 'Let him go!', 'He\'s using him as a shield!']); } if (this.shy) this.cd = .15; } return co.call(this, dt); };
  const hu = Ped.prototype.hurt; Ped.prototype.hurt = function (d, by, imp) {
    // незамеченный выстрел или удар со спины бьёт втрое больнее
    if (by === player && this.st !== 'dead' && (this.team === 'jack' || this.team === 'cop') && this.st !== 'fight' && this.st !== 'arrest' && !this.boss && !this.held) { d *= 3; if (this.hp <= d && CBT.wp(player.w).sil !== undefined && CBT.wp(player.w).sil) { hu.call(this, d, by, imp); if (this.st === 'dead') CBT.seen(this); return; } } hu.call(this, d, by, imp); if (this.gd8 && this.st !== 'dead' && by === player) SIL.alarm(this);
  };
  const lu = LANDS_.update; LANDS_.update = function (dt) { lu.call(this, dt); CBT.update(dt); };
  const mg = shopRows; shopRows = () => [['Workshop: weapon mods', 'open', () => CBT.shop(() => menuGuns())], ...mg()];
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z), A = v3(0, 0, 0), H = v3(0, 0, 0); // позы захвата и перезарядки поверх остальных
  const p1 = pose; pose = function (p, dt) { // eslint-disable-line no-func-assign
    p1(p, dt); const b = p.b; if (!b?.hR || !dt || p.car || p.st === 'dead') return;
    if (p === player && CBT.held) { const c = CBT.a ? .06 : 0, long = p.w === 'smg'; BDY.arm(b, false, A.set(-.1 + c, .4, .34 - c), H.set(1, -.4, .3), null); BDY.fingers(b, 'L', 1); if (p.w === 'fist' || p.w === 'knife' || CBT.a) { BDY.arm(b, true, A.set(.12, .34, .3), H.set(-1, -.3, .3), null); BDY.fingers(b, 'R', 1); } b.torso.rotation.x -= .08; if (long) b.torso.rotation.y += .1; } else if (p.held) { const q = Math.sin((p.t || 0) * 9) * .03; BDY.arm(b, true, A.set(-.02, .42 + q, .17), H.set(-1, -.5, .4), null); BDY.arm(b, false, A.set(.06, .44 - q, .17), H.set(1, -.5, .4), null); b.head.rotation.x = -.28; b.head.rotation.z = q * 3; b.torso.rotation.x = -.14; }
    else if (p.rk > 0) { const k = p.rk, u = k < .3 ? smooth(0, .3, k) : k < .55 ? 1 : 1 - smooth(.55, .85, k); BDY.arm(b, false, A.set(lerp(.0, .24, u), lerp(.2, -.06, u), lerp(.36, .06, u)), H.set(1, -.6, -.2), null, .9); BDY.fingers(b, 'L', k > .3 && k < .85 ? .9 : .4); b.head.rotation.x += .18; }
    else if (CBT.a && (p === player || p === CBT.a.q) && CBT.a.k !== 'choke') { const k = Math.min(1, CBT.a.t / CBT.a.T), s = Math.sin(k * Math.PI); if (p === player) { BDY.arm(b, true, A.set(-.12, .28 + s * .16, .46), H.set(-1, -.6, 0), null); BDY.arm(b, false, A.set(.1, .3 + s * .1, .44), H.set(1, -.6, 0), null); b.torso.rotation.y += s * .5; BDY.fingers(b, 'R', 1); BDY.fingers(b, 'L', 1); } else { BDY.arm(b, true, A.set(-.1, .34 + s * .2, .4), H.set(-1, .3, 0), null); b.torso.rotation.x += s * .35; } }
    if (p === player && p.duck) { b.torso.rotation.x += .22; b.head.rotation.x -= .2; b.root.position.y -= .05; } if (p === player && p.duck && p.sp > .3) { const S = Math.sin(p.ph || 0), C = Math.cos(p.ph || 0); b.lL.rotation.x = -1.15 - S * .42; b.lR.rotation.x = -1.15 + S * .42; b.sL.rotation.x = 1.75 + Math.max(0, C) * .35; b.sR.rotation.x = 1.75 + Math.max(0, -C) * .35; }
  };
  const mi = M.start; M.start = function (...a) { if (CBT.held) CBT.drop(); return mi.apply(this, a); };
}
{
  const v = offRoad(PLACES.guns.x + 9, PLACES.guns.z - 6); WHO.shade = ['Shadow', '#8fa6b8']; POINTS.push({ x: v[0], z: v[1], r: 1.2, ic: 'quiet', need: 'm6', name: 'Shade: quiet work', open: () => { if (!M.cur) SIL.menu(); } }); ICONS.quiet = ['job', 'Shade: quiet work', g => { poly(g, [12, 3, 18, 9, 17, 20, 7, 20, 6, 9]); g.clearRect(9, 11, 2.2, 2); g.clearRect(13, 11, 2.2, 2); }];
}
