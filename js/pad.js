'use strict';
/* Геймпад: раскладка Xbox, PlayStation и любые «стандартные» */
const PAD = {
  on: false, p: {}, ps: false, mv: 0, x: 0, y: 0, run: false, held: {},
  get() { try { for (const g of navigator.getGamepads?.() || []) if (g && g.connected && g.buttons.length >= 12) return g; } catch (e) { } return null; },
  key(c, v) { if (v) { if (!inp.keys[c]) inp.hits[c] = true; inp.keys[c] = this.held[c] = true; } else if (this.held[c]) { inp.keys[c] = this.held[c] = false; } }, // держим только то, что нажато с геймпада
  free() { for (const c in this.held) this.key(c, false); this.x = this.y = 0; this.run = false; if (this.f) inp.fire = this.f = false; if (this.a) inp.aim = this.a = false; },
  dz(v) { const a = Math.abs(v); return a < .16 ? 0 : Math.sign(v) * (a - .16) / .84; },
  use(v) { if (v === this.on) return; this.on = v; document.body.classList.toggle('pad', v); ui.pk = null; if (!v) { this.free(); this.mark(null); } else toastOnce('pad', 'Геймпад подключён. Раскладка: пауза, «Управление»', 'hint', 6); },
  mark(b) { if (this.sel === b) return; this.sel?.classList.remove('pf'); this.sel = b; b?.classList.add('pf'); b?.scrollIntoView({ block: 'nearest' }); },
  name(c) { const X = { KeyE: ['X', '□'], KeyF: ['Y', '△'], Space: ['A', '✕'], KeyT: ['↓', '↓'] }[c]; return X ? X[this.ps ? 1 : 0] : null; },
  poll(dt) {
    const g = this.get(); if (!g) { if (this.on) this.use(false); return; }
    this.ps = /054c|playstation|dualsense|dualshock|wireless controller/i.test(g.id); const v = i => g.buttons[i]?.value || (g.buttons[i]?.pressed ? 1 : 0), dn = i => v(i) > .4, ax = i => this.dz(g.axes[i] || 0), pr = {}; for (let i = 0; i < 16; i++) { pr[i] = dn(i) && !this.p[i]; this.p[i] = dn(i); }
    const lx = ax(0), ly = ax(1), rx = ax(2), ry = ax(3); if (Object.values(pr).some(Boolean) || Math.abs(lx) + Math.abs(ly) + Math.abs(rx) + Math.abs(ry) > .3) this.use(true); if (!this.on) return;
    if (!$('menu').hidden || !G.on) { this.free(); return this.menu(dt, pr, lx, ly, v); } this.mark(null);
    if (BM.on) { this.free(); return this.map(dt, pr, lx, ly, v); }
    if (G.cut) { this.free(); if (pr[0] || pr[2]) inp.hits.Tap = true; if (pr[1]) inp.hits.Escape = true; if (pr[9]) menuPause(); return; }
    const c = player.car, air = c && (c.s.heli || c.s.plane); this.x = lx; this.y = -ly; this.run = !c && Math.hypot(lx, ly) > .92; const k = dt * 1050; inp.dx += rx * Math.abs(rx) * k * (inp.aim ? .5 : 1); inp.dy += ry * Math.abs(ry) * k * .7 * (inp.aim ? .5 : 1);
    if (c) { if (air) { this.key('Space', dn(7)); this.key('ShiftLeft', dn(6)); } else { this.y = v(7) - v(6); this.key('Space', dn(0)); this.key('ShiftLeft', dn(5) || dn(1)); } if (this.a) inp.aim = this.a = false; } else { this.key('Space', dn(0)); this.key('ShiftLeft', dn(5)); if (dn(6) !== !!this.a) inp.aim = this.a = dn(6); }
    const fire = c ? !air && dn(4) : dn(7); if (fire !== !!this.f) inp.fire = this.f = fire;
    if (pr[2]) inp.hits.KeyE = true; if (pr[3]) inp.hits.KeyF = true; if (!c && pr[4]) player.cycle(1); if (pr[10] && c) inp.hits.KeyH = true; if (pr[11]) inp.hits.KeyV = true; if (pr[12]) menuPhone(); if (pr[13]) inp.hits.KeyT = true; if (pr[14] || pr[15]) c ? inp.hits.KeyR = true : player.cycle(pr[15] ? 1 : -1); if (pr[8]) BM.open(); if (pr[9]) menuPause();
  },
  menu(dt, pr, lx, ly) {
    const root = !$('menu').hidden ? $('menu') : $('start'); if (root.hidden) return; const L = [...root.querySelectorAll('button,input')].filter(b => !b.disabled && b.offsetParent); if (!L.length) return; let i = L.indexOf(this.sel); if (i < 0) { i = 0; this.mark(L[0]); }
    this.mv -= dt; const s = Math.abs(ly) > .5 ? Math.sign(ly) : 0; if (!s) this.mv = 0; let d = pr[13] ? 1 : pr[12] ? -1 : 0; if (!d && s && this.mv <= 0) { d = s; this.mv = this.last === s ? .13 : .32; } this.last = s; if (d) { this.mark(L[(i + d + L.length) % L.length]); snd.ctx && snd.ui(); }
    const b = this.sel; if (b?.type === 'range') { const q = pr[15] ? 1 : pr[14] ? -1 : 0; if (q) { q > 0 ? b.stepUp() : b.stepDown(); b.oninput?.(); } } if (pr[0] && b?.tagName === 'BUTTON') { b.click(); } else if (pr[1] && !$('menu').hidden) { const n = [...$('ml').querySelectorAll('button')].find(q => q.textContent === 'Назад'); (n || $('mx')).click(); } else if (pr[9] && G.on && G.paused) closeMenu();
  },
  map(dt, pr, lx, ly, v) { if (lx || ly) { BM.x = clamp(BM.x + lx * dt * 620 / BM.z, WX0, WX0 + WW); BM.y = clamp(BM.y + ly * dt * 620 / BM.z, WZ0, WZ0 + WH); BM.hov = BM.at(innerWidth / 2, innerHeight / 2) || null; BM.draw(); } const z = v(7) - v(6); if (Math.abs(z) > .1) BM.zoom(1 + z * dt * 1.6); if (pr[0]) { const h = BM.at(innerWidth / 2, innerHeight / 2); if (NAV.way && Math.hypot(NAV.way.x - BM.x, NAV.way.z - BM.y) * BM.z < 24) NAV.way = null; else if (h && h.k !== 'dest' && h.k !== 'way') BM.route(h); else NAV.way = { x: BM.x, z: BM.y }; BM.draw(); } if (pr[1] || pr[8]) BM.close(); }
};
const PADHELP = [['Левый стик', 'идти, в машине — руль'], ['Правый стик', 'камера, нажать — вид'], ['RT / R2', 'стрелять, в машине — газ'], ['LT / L2', 'целиться, в машине — тормоз'], ['A / ✕', 'прыжок, в машине — ручник'], ['X / □', 'действие'], ['Y / △', 'сесть, угнать, выйти'], ['RB / R1', 'бежать, нитро, трюки'], ['LB / L1', 'сменить оружие, в машине — стрелять'], ['Крестовина', 'вверх — телефон, вбок — радио или оружие, вниз — повторить задание'], ['View / Create', 'карта: A ставит метку'], ['Menu / Options', 'пауза']];
