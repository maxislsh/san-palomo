'use strict';
/* Приметы: полиция ищет не игрока, а то, что видела: машину такого-то цвета и человека в такой-то одежде.
   Потеряв из виду, едет туда, где видела в последний раз, и ставит посты вокруг. Сменил машину, вывернул куртку, ушёл в толпу: пройдёшь мимо */
const EYES = {
  car: null, looks: {}, last: null, crowd: false, flip: 0, mask: 0, ch: 0, t: 0, posts: [], was: 0, calm: 0, spot: 0,
  color(c) {
    if (typeof c !== 'string') return ''; const v = parseInt(c.slice(1), 16), r = (v >> 16) / 255, g = (v >> 8 & 255) / 255, b = (v & 255) / 255, M_ = Math.max(r, g, b), m = Math.min(r, g, b), d = M_ - m, l = (M_ + m) / 2, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = d ? ((M_ === r ? (g - b) / d : M_ === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360 : 0;
    if (l < .13) return 'black'; if (l > .75 && s < .4) return 'white'; if (s < .13) return 'grey'; if (h < 15 || h >= 345) return l > .68 ? 'pink' : 'red'; if (h < 44) return l < .36 || s < .4 ? 'brown' : 'orange'; return h < 68 ? 'yellow' : h < 158 ? 'green' : h < 196 ? 'teal' : h < 255 ? 'blue' : h < 300 ? 'purple' : 'pink';
  },
  lost() { return G.stars ? G.time - G.seen : 0; },
  sigC: c => c.type + '|' + c.color, sigL() { return (HERO.was || player.look) + '|' + this.flip + '|' + this.mask; }, open: c => !!(c.s.bike || c.s.sled || c.s.boat || c.s.open),
  // похож ли игрок сейчас на приметы
  match() { const c = player.car; if (c && this.car === this.sigC(c)) return true; return (!c || this.open(c)) && !!this.looks[this.sigL()]; },
  // узнает ли полицейский с такого расстояния
  know(d) { if (!G.stars || G.time - G.seen < 1.2) return true; const m = this.match(); let r = m ? 48 : player.car ? 5.5 : 4; if (m && !player.car) { if (this.crowd) r = 9; else if (player.duck) r = 26; } if (m && W.night > .5 && !(player.car && this.car)) r *= .8; return d < r; },
  learn() { const c = player.car, p = player.pos(); this.last = { x: p.x, z: p.z, y: p.y }; if (c) { this.car = this.sigC(c); this.cd = [c.s.name, this.color(c.color)]; } if (!c || this.open(c)) { this.looks[this.sigL()] = 1; this.ld = this.color(HERO.look(player.look).vest || HERO.look(player.look).shirt); } },
  R() { return 46 + G.stars * 11 + Math.min(60, Math.max(0, this.lost() - 2) * 1.5); },
  // место поиска вокруг последней точки: у каждого своё и всё время новое
  aim(o) { const L = this.last || player.pos(); if (!o.wq || o.wt < G.time) { o.wt = G.time + rnd(7, 12); const a = rnd(TAU), r = rnd(.1, .8) * this.R(); o.wq = { x: L.x + Math.sin(a) * r, z: L.z + Math.cos(a) * r, y: L.y || 0, speed: 0 }; } return o.wq; },
  clear() { this.car = null; this.looks = {}; this.last = null; this.free(); },
  free() { for (const q of this.posts) { if (q.p && !q.p.gone && q.p.st !== 'dead') { q.p.keep = false; q.p.st = 'walk'; q.p.wp = null; } if (!q.c.gone && q.c.ai?.k === 'watch') { q.c.siren = false; q.c.ai = trafficAI(q.c); } } this.posts = []; this.cord = false; },
  // посты на перекрёстках вокруг зоны поиска
  cordon() {
    this.cord = true; const L = this.last, pp = player.pos(); if (!L || G.stars < 2 || atSea() || IN.cur || M.cur?.noBlock) return; const N = NODES.filter(n => { const d = dist2(n, L); return !n.c && d > 55 && d < 135 && dist2(n, pp) > 50 && gridAt(n.x, n.z, 0); }).sort(() => Math.random() - .5), P_ = []; for (const n of N) { if (P_.length >= Math.min(4, G.stars)) break; if (P_.every(q => dist2(q, n) > 50)) P_.push(n); }
    for (const n of P_) { const e = NODES[pick(n.n)], h = Math.atan2(e.x - n.x, e.z - n.z), S = Math.sin(h), C = Math.cos(h), x = n.x + S * 13 - C * 4.6, z = n.z + C * 13 + S * 4.6; if (G.cars.some(c => Math.hypot(c.x - x, c.z - z) < 6)) continue; const c = new Car(COPS.type(), x, z, h + .9); c.ai = { k: 'watch', t: 0 }; c.siren = true; const p = new Ped(G.stars >= 4 ? 'swat' : 'cop', x + S * 3.4 + C * 1.5, z + C * 3.4 - S * 1.5, { team: 'cop', st: 'idle', target: player, w: G.stars >= 4 ? 'smg' : 'pistol', hp: 60, acc: .2, h, keep: true }); this.posts.push({ c, p }); }
    if (this.posts.length) toast(`Police radio: "Lost him. Seal off the block, looking for: ${this.desc()}"`, 'hint', 6);
  },
  desc() { return player.car && this.car || !this.ld ? this.cd ? `"${this.cd[0]}", ${this.cd[1]}` : 'unknown suspect' : `on foot, ${this.ld} top`; },
  dress(o) { if (this.flip) { const a = ['#7a2f28', '#d9d3c4', '#2f4f7a'].find(q => this.color(q) !== this.color(o.vest || o.shirt)); o.shirt = a; o.sleeve = 1; delete o.vest; delete o.hood; delete o.text; delete o.tie; } if (this.mask) { const k = this.mask % 3; o.hair = ['#d9b15e', '#17110d', '#b9b5ac'][k]; delete o.stubble; delete o.beard; delete o.hat; o[['must', 'glasses', 'beard'][k]] = 1; } return o; },
  prompt() {
    if (!G.stars || player.car || this.ch || this.lost() < 1.6 || IN.cur || player.dead || !this.match()) return null;
    if (G.ev.c9 === 'keep' && G.ev.mk9 !== G.day) return ['Put on make-up', () => { this.ch = 2; this.as = 'mask'; }]; return this.looks[(HERO.was || player.look) + '|' + (1 - this.flip) + '|' + this.mask] ? null : ['Turn the jacket inside out', () => { this.ch = 1.4; this.as = 'flip'; }];
  },
  tick(dt) {
    const s = G.stars; if (!s) { if (this.was) this.clear(); this.was = 0; if ((this.flip || this.mask) && !G.cut && !M.cur && (this.calm += dt) > 40) { this.flip = this.mask = 0; if (!/sta|roba|jailer/.test(player.look)) player.init(); } this.hud(); return; } this.calm = 0; if (!this.was) { this.clear(); this.learn(); } this.was = s;
    if (this.ch > 0) { this.ch -= dt; const T = this.as === 'mask' ? 2 : 1.4; ui.bar(this.as === 'mask' ? 'Putting on make-up' : 'Turning the jacket inside out', 1 - this.ch / T, '#7fe0a0'); if (player.car || this.lost() < .5) { this.ch = 0; ui.bar(null); toast('No good: they can see you'); } else if (this.ch <= 0) { this.ch = 0; ui.bar(null); if (this.as === 'mask') { G.ev.mk9 = G.day; this.mask++; } else this.flip = 1 - this.flip; player.init(); snd.ui(); toast('Your description has changed. Walk calmly and don\'t get right up close', 'hint', 5); } }
    if (G.time - G.seen < .25 && !G.cut) { this.learn(); if (this.posts.length || this.cord) this.wake(); }
    if ((this.t -= dt) > 0) return; const e = .25; this.t = e; const p = player.pos(), L = this.lost();
    this.crowd = !player.car && player.sp < 2.7 && !player.aim && !(player.aimT > 0) && !IN.cur && G.peds.reduce((n, q) => n + (q.team === 'civ' && q.st !== 'dead' && q.st !== 'flee' && dist2(q, p) < 6.5 ? 1 : 0), 0) >= 3;
    if (L > 4 && !this.cord) this.cordon();
    if (L > 1.5) { const out = this.last && dist2(this.last, p) > this.R(); G.evade += e * ((this.match() ? 0 : .9) + (this.crowd ? .5 : 0) + (out ? .7 : 0)); }
    // кто смотрит: посты и пешие, которые ищут
    const eye = (o, h) => { const d = dist2(o, p); if (d > 46 || blocked(o.x, o.y + h, o.z, p.x, p.y + 1.3, p.z)) return; if (this.know(d)) { if (L > 2 && G.time > this.spot) { this.spot = G.time + 9; toast(this.match() ? 'Police: "That\'s him, same description!"' : 'You were recognized up close'); } G.seen = G.time; } else if (d < 17 && L > 2) toastOnce('wantok', this.crowd ? 'The officer looks at the crowd and doesn\'t see you' : 'The officer looks and doesn\'t recognize you. Don\'t get right up close'); };
    for (const q of this.posts) { if (q.c.gone) continue; if (q.c.ai?.k === 'watch') eye(q.c, 1.4); } for (const q of G.peds) if (q.team === 'cop' && (q.wsr || q.st === 'idle') && q.st !== 'dead') eye(q, 1.6);
    this.hud();
  },
  // нашли: посты включаются в погоню
  wake() { for (const q of this.posts) { if (!q.c.gone && q.c.ai?.k === 'watch') q.c.ai = { k: 'cop', t: 0 }; if (q.p && !q.p.gone && q.p.st === 'idle') { q.p.keep = 11; q.p.st = 'fight'; } } this.posts = []; this.cord = false; },
  hud() {
    let e = this.e; if (!e) { e = this.e = document.createElement('div'); e.id = 'want'; $('stars').after(e); } e.hidden = !G.stars || G.cut; if (e.hidden) return; const L = this.lost(), [k, t] = L < 1.5 ? ['r', 'They see you'] : !this.match() ? ['g', 'Not recognized'] : this.crowd ? ['g', 'Lost in the crowd'] : ['y', `Wanted: ${this.desc()}`]; if (e.dataset.t !== t) { e.dataset.t = t; e.textContent = t; e.className = k; }
  }
};
AI.watch = (c, a, dt) => { c.thr = 0; c.st = 0; c.hb = true; a.t += dt; if (!G.stars) { c.siren = false; c.ai = trafficAI(c); } else if (dist2(c, player.pos()) > 280) c.remove(); };
{
  // машина полиции, потерявшая игрока, едет не к нему, а в зону поиска
  const cp = AI.cop; AI.cop = (c, a, dt) => { if (EYES.lost() < 2.2 || !EYES.last) return cp(c, a, dt); const T = EYES.aim(a), own = Object.prototype.hasOwnProperty.call(player, 'pos') ? player.pos : null; if (Math.hypot(T.x - c.x, T.z - c.z) < 18) a.wt = 0; const car = player.car; player.pos = () => T; try { player.car = car || c; cp(c, a, dt); } finally { player.car = car; if (own) player.pos = own; else delete player.pos; } };
  const up = Ped.prototype.update; Ped.prototype.update = function (dt) {
    if (this.team === 'cop' && !this.held && this.st !== 'dead' && G.stars) { const lost = EYES.lost() > 3 && !!EYES.last; if (lost && !this.wsr && !this.hold && (this.st === 'fight' || this.st === 'arrest') && this.target === player) { this.wsr = this.st; this.duck = false; } if (this.wsr) { if (!lost) { this.st = this.wsr; this.wsr = null; } else { const q = EYES.aim(this); if (this.st !== 'goto' || this.dest !== q) { this.st = 'goto'; this.dest = q; this.pace = 2.6; this.near_ = 2; } } } } else if (this.wsr) this.wsr = null;
    up.call(this, dt);
  };
  const pl = COPS.plan; COPS.plan = function () { return EYES.lost() > 3 ? false : pl.call(this); };
  const lk = HERO.look; HERO.look = function (n) { const o = lk.call(this, n); return EYES.flip || EYES.mask ? EYES.dress(o) : o; };
  const st = step; step = dt => { st(dt); if (G.on) EYES.tick(dt); };
  const dz = drawZones; drawZones = g => { dz(g); const L = EYES.last; if (!G.stars || !L || EYES.lost() < 1.5) return; g.beginPath(); g.arc(L.x, L.z, EYES.R(), 0, TAU); g.fillStyle = 'rgba(255,70,50,.2)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,90,60,.85)'; g.stroke(); };
}
