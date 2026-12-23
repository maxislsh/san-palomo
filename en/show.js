'use strict';
/* Оформление: заставка с пролётом по миру, спидометр, значки оружия, экран паузы */
const SHOW = {
  t: 0, i: 0, T: 9, on: false,
  // место, час, откуда, куда, взгляд от, взгляд до
  S: [
    ['Waterfront', 18.7, [40, 7, 424], [-30, 11, 418], [58, 17, 340], [40, 20, 330]],
    ['Lighthouse', 6.9, [LIGHT.x + 58, 4, LIGHT.z + 34], [LIGHT.x + 40, 8, LIGHT.z + 52], [LIGHT.x, 13, LIGHT.z], [LIGHT.x, 15, LIGHT.z]],
    ['Downtown', 21.2, [RX(5), 3, RZ(8) - 10], [RX(5), 6, RZ(8) - 46], [RX(5) - 6, 14, RZ(3)], [RX(5) + 4, 20, RZ(3)]],
    ['White Ridge', 9.6, [SUMMIT.x + 46, SUMMIT.y + 16, SUMMIT.z + 60], [SUMMIT.x - 14, SUMMIT.y + 20, SUMMIT.z + 66], [SUMMIT.x, SUMMIT.y - 2, SUMMIT.z], [SUMMIT.x, SUMMIT.y - 2, SUMMIT.z]],
    ['Emerald Island', 17.4, [TEMPLE.x + 62, 26, TEMPLE.z - 66], [TEMPLE.x + 30, 32, TEMPLE.z - 80], [TEMPLE.x, 14, TEMPLE.z], [TEMPLE.x, 14, TEMPLE.z]]
  ],
  cam(dt) {
    const s = this.S[this.i], k = clamp(this.t / this.T, 0, 1); for (const [o, a, b] of [[cam.position, s[2], s[3]], [_gd, s[4], s[5]]]) o.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)); cam.position.y = Math.max(cam.position.y, terrainH(cam.position.x, cam.position.z) + 2, 1); if (cam.fov !== 50) { cam.fov = 50; cam.updateProjectionMatrix(); } cam.lookAt(_gd); if (cam.aspect > 1.2) cam.rotateY([.03, .32, .1, .3, .3][this.i]); cam.updateMatrixWorld(); if (this.t === 0) { cullFar(cam.position.x, cam.position.z); cullT = .4; } G.hour = s[1] + k * .12; cap.textContent = s[0];
    this.t += dt; const d = $('dip'); if (this.t > this.T - .7) d.classList.add('on'); if (this.t > this.T) { this.t = 0; this.i = (this.i + 1) % this.S.length; WX.et = 0; setTimeout(() => d.classList.remove('on'), 90); }
  },
  ready() { document.body.classList.add('ready'); player.root.visible = player.sd.visible = false; },
  end() { G.hour = 19; WX.et = 0; $('dip').classList.remove('on'); player.root.visible = player.sd.visible = true; cam.fov = 62; cam.updateProjectionMatrix(); },
  /* оружие: силуэт снимаем с настоящей модели */
  ic: {},
  icon(w) {
    if (this.ic[w] !== undefined) return this.ic[w]; const m = weaponMesh(w); if (!m) return this.ic[w] = ''; const g = new THREE.Group(), s = new THREE.Scene(), mt = new THREE.MeshBasicMaterial({ color: 0xfff1d2, toneMapped: false, side: THREE.DoubleSide }); g.add(m); s.add(g); s.overrideMaterial = mt; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), z = b.getSize(V3()), c = b.getCenter(V3()), A = ['x', 'y', 'z'].sort((p, q) => z[q] - z[p]), W_ = 192, H_ = 80, cm = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 20);
    cm.position.copy(c); cm.position[A[2]] += 5; cm.up.set(0, 0, 0); cm.up[A[1]] = 1; if (A[0] === 'y') { cm.up.set(0, 0, 0); cm.up[A[1]] = 1; } cm.lookAt(c); const hh = Math.max(z[A[1]] / 2, z[A[0]] / 2 * H_ / W_) * 1.08; cm.top = hh; cm.bottom = -hh; cm.right = hh * W_ / H_; cm.left = -cm.right; cm.updateProjectionMatrix();
    const rt = new THREE.WebGLRenderTarget(W_, H_), ca = R3.getClearAlpha(), sh = R3.shadowMap.enabled; R3.shadowMap.enabled = false; R3.setClearAlpha(0); R3.setRenderTarget(rt); R3.clear(); R3.render(s, cm); const px = new Uint8Array(W_ * H_ * 4); R3.readRenderTargetPixels(rt, 0, 0, W_, H_, px); R3.setRenderTarget(null); R3.setClearAlpha(ca); R3.shadowMap.enabled = sh; rt.dispose(); mt.dispose(); const cv = document.createElement('canvas'); cv.width = W_; cv.height = H_; const q = cv.getContext('2d'), im = q.createImageData(W_, H_); for (let y = 0; y < H_; y++) im.data.set(px.subarray((H_ - 1 - y) * W_ * 4, (H_ - y) * W_ * 4), y * W_ * 4); q.putImageData(im, 0, 0); return this.ic[w] = cv.toDataURL();
  },
  hud() {
    const w = player.car ? player.inv.smg > 0 ? 'smg' : player.inv.pistol > 0 ? 'pistol' : player.inv.revolver > 0 ? 'revolver' : player.w : player.w; if (w !== this.w) { this.w = w; const i = this.icon(w), e = $('wi'); e.hidden = !i; if (i) e.src = i; }
    const c = player.car; if (!c) return; const v = c.speed / (c.s.max || 45), e = $('gauge'), g = e.getContext('2d'), n = 240, R = 104, a0 = Math.PI * .75, L = Math.PI * 1.5; this.gv = lerp(this.gv || 0, clamp(v * .84, 0, 1), .4); g.clearRect(0, 0, n, n); g.lineCap = 'butt'; const arc = (a, b, col, w, r = R) => { g.beginPath(); g.arc(n / 2, n / 2, r, a0 + L * a, a0 + L * b); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
    g.beginPath(); g.arc(n / 2, n / 2, 117, 0, TAU); g.fillStyle = 'rgba(16,48,45,.62)'; g.fill(); arc(0, .82, 'rgba(255,241,210,.2)', 13); arc(.82, 1, 'rgba(255,111,78,.45)', 13); if (this.gv > .004) arc(0, this.gv, this.gv > .82 ? '#ff6f4e' : '#ffc65c', 13); for (let i = 0; i <= 10; i++) arc(i / 10 - .003, i / 10 + .003, '#fff1d2', i % 5 ? 7 : 14, 88); const a = a0 + L * this.gv; g.beginPath(); g.moveTo(n / 2 + Math.cos(a) * 76, n / 2 + Math.sin(a) * 76); g.lineTo(n / 2 + Math.cos(a) * 113, n / 2 + Math.sin(a) * 113); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke();
  },
  pause() {
    $('menu').classList.add('pause'); const e = $('pst'), n = (a, b) => `${a} / ${b}`, k = Object.keys(G.ach).length, L = [['Story', MISSIONS.filter(m => M.done[m.id]).length, MISSIONS.length], ['Achievements', k, ACHS.length], ['Postcards', G.photos.length, LMARK.length], ['Houses', HOUSE.count(), HOUSES.length], ['Tapes', G.tapes.length, TAPES.length], ['Special jumps', G.jumps.length, JUMPS.length], ['Legendary animals', G.hunt.leg.length, Object.keys(LEGENDS).length]]; e.replaceChildren(...L.map(([t, a, b]) => { const r = document.createElement('div'), s = document.createElement('span'), v = document.createElement('b'), i = document.createElement('i'), u = document.createElement('u'); s.textContent = t; v.textContent = n(a, b); u.style.width = a / b * 100 + '%'; i.append(u); r.append(s, v, i); return r; })); const z = document.createElement('p'); z.textContent = `Day ${G.day}, ${Math.round(G.stats.km || 0)} km driven`; e.append(z);
  }
};
const cap = $('cap');
