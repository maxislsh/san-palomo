'use strict';
/* Катание на колесе обозрения: билет, кабинка, вид из неё, выход в любой момент */
const WHEEL = {
  on: null, X: 75, Y: 19, Z: 345, out: { x: 75, z: 339.5 }, price: 5,
  board() {
    if (G.stars) return toast('Lose the police first'); if (G.money < this.price) return toast(`A ticket costs $${this.price}`);
    cash(-this.price); snd.coin(); fade(() => {
      let c = 0, b = 99; W.cabs.forEach((m, i) => { if (m.position.y < b) { b = m.position.y; c = i; } }); this.on = { c, t: 0, top: 0 }; player.vx = player.vz = player.vy = player.sp = 0; player.mode = 'sit'; if (player.wm) player.wm.visible = false; player.sd.visible = false; CAM.yaw = Math.PI; CAM.pitch = -.05; camInit = false; if (G.crew.length) GANG.stowCrew(); this.tick(0);
      toast(TOUCH ? 'Drag to look around. You can leave at any time' : 'Mouse to look, V changes the view, C takes a photo, E to leave', 'hint', 7);
    });
  },
  leave() { if (!this.on) return; const p = player; this.on = null; p.mode = null; p.x = this.out.x; p.z = this.out.z; p.y = groundAt(p.x, p.z, 3) + .05; p.h = CAM.yaw = Math.PI; CAM.pitch = -.1; p.vx = p.vz = p.vy = 0; if (p.wm) p.wm.visible = true; p.sd.visible = true; p.root.visible = true; camInit = false; },
  tick(dt) {
    const r = this.on, p = player, m = W.cabs[r.c].position; r.t += dt; p.x = this.X + m.x; p.y = this.Y + m.y - 1.98; p.z = this.Z; p.h += angDiff(p.h, CAM.yaw) * Math.min(1, dt * 5); p.mode = 'sit'; p.vy = 0; p.aim = 0; p.root.position.set(p.x, p.y, p.z); p.root.rotation.set(0, p.h, 0); pose(p, dt); p.root.visible = CAM.far === 1;
    if (m.y > 14.6 && !r.top) { r.top = 1; toast(pick(W.night > .5 ? ['“The whole city is lit up. You can barely see who is robbing whom”', '“From up here even downtown looks pretty at night”'] : ['“I can see both home and the police from here. Handy”', '“Sea, city, not a single Jackal. Beautiful”'])); }
    if (m.y < -14.4 && r.top) { r.top = 0; toast('That was a full turn. Get off or go round again for free', 'hint', 5); }
  },
  // вид: из кабинки или со стороны
  cam(dt) {
    const s = OPT.sens * .0023, p = player; CAM.yaw -= inp.dx * s; CAM.pitch = clamp(CAM.pitch - inp.dy * s, -1.1, .6); inp.dx = inp.dy = 0; const cy = Math.cos(CAM.pitch), dx = Math.sin(CAM.yaw) * cy, dy = Math.sin(CAM.pitch), dz = Math.cos(CAM.yaw) * cy, d = CAM.far === 1 ? 9 : 0, q = d ? 0 : .75;
    cam.position.set(p.x - dx * d + Math.sin(CAM.yaw) * q, p.y + (d ? 1.9 : 1.32) - dy * d, p.z - dz * d + Math.cos(CAM.yaw) * q); cT.set(cam.position.x + dx, cam.position.y + dy, cam.position.z + dz); cam.lookAt(cT); if (Math.abs(cam.fov - 66) > .1) { cam.fov = damp(cam.fov, 66, 6, dt); cam.updateProjectionMatrix(); }
  }
};
POINTS.push({ x: WHEEL.out.x, z: WHEEL.out.z, r: 1.3, ic: 'ferris', name: 'Ferris wheel', open: () => WHEEL.board() });
{
  const up = player.update, pt = updatePoints, uc = updateCam, why = PHONE.why, can = SAVE.can; SAVE.can = function () { return !WHEEL.on && can.call(this); };
  player.update = function (dt) { if (!WHEEL.on) return up.call(this, dt); if (this.dead || G.cut || this.car) return WHEEL.leave(); WHEEL.tick(dt); };
  updatePoints = dt => { if (!WHEEL.on) return pt(dt); ui.prompt(['Leave the cabin', () => { }]); if (hit('KeyE') || hit('Act')) { ui.prompt(null); fade(() => WHEEL.leave()); } };
  updateCam = dt => WHEEL.on && G.on && !G.cut && !G.credits ? WHEEL.cam(dt) : uc(dt);
  PHONE.why = function () { return WHEEL.on ? 'Get off the wheel first.' : why.call(this); };
}
