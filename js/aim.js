'use strict';
/* Автоприцел (телефон и геймпад): держит врага, ведёт за ним камеру, рисует метку. И кнопка перезарядки на экране.
   Повёл пальцем по экрану: цель выбирается заново, та, что ближе к направлению камеры */
const AIM = {
  t: null, hid: 0, sc: 0, own: player.target,
  get on() { return OPT.aa ?? (TOUCH || PAD.on); },
  foe: o => o.damage && o.s ? o.hp > 0 && o !== player.car && (o.foe || o.s.police && o.siren) : o.wild ? o.st !== 'dead' && !!o.aggr : o.st !== 'dead' && !o.friend && !o.riding && !o.gone && (o.team === 'jack' && o.st !== 'walk' || o.team === 'cop' && G.stars > 0 || o.st === 'fight' || !!o.mk && o.team === 'jack'),
  max() { if (player.car) return 34; const r = WEAP[player.w].range; return r > 100 ? 80 : r > 5 ? 42 : 3.4; },
  see(o) { const p = player.pos(), y = p.y + 1.5; return !blocked(p.x, y, p.z, o.x, o.y + 1, o.z) || !blocked(p.x, y, p.z, o.x, o.y + 1.6, o.z); },
  pick() {
    const p = player.pos(), M_ = this.max(), drag = CAM.mt > (player.car ? 1 : 1.55), near = M_ < 5, L = [], add = (o, w, cone) => { if (o.gone) return; const d = dist2(o, p); if (d > M_ || d < .1 || Math.abs(o.y - p.y) > 24) return; const a = Math.abs(angDiff(CAM.yaw, Math.atan2(o.x - p.x, o.z - p.z))); if (a > cone && d > 2.5) return; L.push([d * .55 + a * (drag ? 42 : 13) + w - (o === this.t && !drag ? 9 : 0), o]); };
    // враги видны почти кругом, прохожие и звери только прямо по курсу
    for (const o of G.peds) if (o.st !== 'dead' && !o.friend && !o.riding) this.foe(o) ? add(o, 0, near ? 3.2 : drag ? 1.2 : 2.3) : player.car || add(o, 60, near ? 1.2 : .3); for (const o of G.cars) if (this.foe(o)) add(o, 5, 2); for (const o of G.wild) if (o.st !== 'dead') add(o, o.aggr ? 0 : 40, o.aggr ? 2.3 : .5);
    L.sort((a, b) => a[0] - b[0]); for (const [, o] of L.slice(0, 8)) if (this.see(o)) return o; return null;
  },
  ok(o) { return o && !o.gone && o.st !== 'dead' && !(o.s && o.hp <= 0) && !o.friend && dist2(o, player.pos()) < this.max() * 1.12; },
  mesh() { if (this.m) return this.m; const T = canvasTex(128, 128, g => { g.translate(64, 64); g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, 50, i * Math.PI / 2 + .35, i * Math.PI / 2 + 1.22); g.stroke(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); }, false); this.m = new THREE.Sprite(new THREE.SpriteMaterial({ map: T, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); this.m.renderOrder = 70; scene.add(this.m); return this.m; },
  update(dt) {
    const p = player, act = this.on && G.on && !G.cut && !G.menu && !p.dead && !DIVE.on && !IN.busy && !BM.on && (p.car ? !p.car.s.plane && !p.car.s.heli && (p.inv.smg > 0 || p.inv.pistol > 0 || p.inv.revolver > 0) : p.mode !== 'swim' && p.mode !== 'down' && WEAP[p.w]);
    if (!act) this.t = null; else if ((this.sc -= dt) <= 0) { this.sc = .1; const n = this.pick(); if (n) { this.t = n; this.hid = 0; } else { this.hid += .1; if (!this.ok(this.t) || this.hid > .8) this.t = null; } } if (this.t && !this.ok(this.t)) { this.t = null; this.sc = 0; }
    const t = this.t, m = this.mesh(), gun = !p.car && p.armed(), show = !!t && !PHOTO.on && !WPN.sc && (gun || p.car ? this.foe(t) || p.aimT > 0 || inp.fire : false); m.visible = show;
    if (show) { const y = t.y + (t.wild ? t.cy : t.s ? .8 : t.duck ? .6 : 1.15), d = cam.position.distanceTo(m.position.set(t.x, y, t.z)); m.scale.setScalar(d * .085 * (1 + Math.max(0, p.recoil || 0) * .15)); m.material.rotation = G.time * 1.2; m.material.color.setHex(this.foe(t) ? (t.hp / (t.hp0 = Math.max(t.hp0 || 0, t.hp))) < .4 ? 0xff5a3a : 0xffc93c : 0xffffff); }
    // пока стреляешь, камера сама идёт за врагом. Палец на экране важнее
    if (t && gun && !WPN.scope() && (inp.fire || p.aimT > 0) && CAM.mt < 1.55 && this.foe(t)) { const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz); CAM.yaw += angDiff(CAM.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 6.5); CAM.pitch = damp(CAM.pitch, clamp(Math.atan2(t.y - p.y, Math.max(d, 2)) - .13, -.7, .5), 5, dt); }
    if (t && gun && inp.fire && p.onG && !PK_.act) p.h += angDiff(p.h, Math.atan2(t.x - p.x, t.z - p.z)) * Math.min(1, dt * 14);
    this.btn();
  },
  /* ---------- кнопка перезарядки ---------- */
  btn() { if (!TOUCH) return; const w = player.w, on = !player.car && !player.dead && !!MAGS[w] && player.armed() && player.mode !== 'swim'; if (this.b0 !== on) { this.b0 = on; document.body.classList.toggle('mag', on); } if (!on) return; const k = Math.round((player.rk || 0) * 20) / 20, low = !k && CBT.left(w) <= CBT.size(w) * .34 && (player.inv[w] | 0) > CBT.left(w); if (this.bk !== k + '|' + low) { this.bk = k + '|' + low; const e = $('tRel'); e.style.setProperty('--r', k * 360 + 'deg'); e.classList.toggle('low', low); e.classList.toggle('run', k > 0); } },
  tap() { const w = player.w; if (CBT.rl > 0 || !MAGS[w]) return; const l = CBT.left(w), n = player.inv[w] | 0; if (l >= CBT.size(w)) toast('Магазин полный'); else if (n <= l) toast('Запасных патронов нет'); else CBT.reload(w); }
};
player.target = function () { if (!AIM.on) return AIM.own.call(this); if (!AIM.ok(AIM.t) || CAM.mt > 1.55) AIM.t = AIM.pick(); return AIM.t; };
{ const lu = LANDS_.update; LANDS_.update = function (dt) { lu.call(this, dt); AIM.update(dt); }; }
if (TOUCH) { const b = document.createElement('button'); b.id = 'tRel'; b.className = 'tb'; b.setAttribute('aria-label', 'Перезарядить'); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M19.500 12a7.500 7.500 0 1 1-2.600-5.700M17.500 2.500v4.300h-4.300"/><path d="M12 9v6"/></svg>'; $('tJump').after(b); b.addEventListener('touchstart', e => { e.preventDefault(); b.classList.add('on'); AIM.tap(); }, { passive: false }); for (const v of ['touchend', 'touchcancel']) b.addEventListener(v, e => { e.preventDefault(); b.classList.remove('on'); }); }
/* ---------- больше машин у обочин: по кварталам города, где не мешают другим стоянкам, постройкам и точкам ---------- */
{
  let n = 7; const r = () => (n = n * 16807 % 2147483647) / 2147483647, busy = (x, z) => W.parked.some(s => Math.hypot(s.x - x, s.z - z) < 7.5) || POINTS.some(q => Math.hypot(q.x - x, q.z - z) < 7) || Object.values(PLACES).some(q => Math.hypot(q.x - x, q.z - z) < 8) || rayBoxes(x - 3, .7, z, 1, 0, 0, 6).b !== null || rayBoxes(x, .7, z - 3, 0, 0, 1, 6).b !== null;
  for (let i = 0; i < NI - 1; i++) for (let j = 0; j < NJ - 1; j++) for (const s of [-1, 1]) for (const q of [-15, -7, 1, 9, 16]) for (const v of [0, 1]) { const u = q + r() * 1.5, k = r(); if (k > .16) continue; const x = BX(i) + (v ? 26.1 * s : u), z = BZ(j) + (v ? u : 26.1 * s); if (!busy(x, z)) W.parked.push({ x, z, h: v ? s > 0 ? 0 : Math.PI : s > 0 ? -Math.PI / 2 : Math.PI / 2, zone: '+' }); }
}
