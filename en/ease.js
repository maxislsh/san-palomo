'use strict';
/* Удобство: подсказки новичку по делу, размер кнопок, чёткость по силам телефона, загрузка и возвращение в игру */
const EASE = {
  /* чёткость: телефон начинает с экономной, а если кадров хватает, добавляет сам */
  k: 1, up: 0, tried: false,
  max() { return OPT.hi ? 2 : TOUCH ? 1.25 * this.k : 1.25; },
  sharp(dt) {
    if (OPT.hi || !TOUCH || this.tried || resK < 1 || !document.hasFocus() || devicePixelRatio < 1.5) return;
    if (this.k > 1 && fps < 50) { this.t0 = (this.t0 || 0) + dt; if (this.t0 > 2) { this.k = 1; this.tried = true; this.set(); } return; } this.t0 = 0;
    if (this.k < 1.5 && fps > 57) { this.up += dt; if (this.up > 7) { this.up = 0; this.k = this.k < 1.2 ? 1.24 : 1.5; this.set(); } } else this.up = 0;
  },
  set() { R3.setPixelRatio(Math.min(devicePixelRatio, this.max()) * resK); resize(); },
  /* размер кнопок на экране */
  SZ: [['small', .86], ['normal', 1], ['large', 1.16]],
  size() { document.documentElement.style.setProperty('--k', this.SZ[OPT.btn ?? 1][1]); },
  /* подсказки: каждая один раз, когда она к месту, и не чаще раза в 25 секунд */
  T: [
    ['cam', () => player.t0 > 0 && M.done.m1, 'Slide your right thumb across the screen to look around', 'Mouse turns the camera, V changes its distance'],
    ['mis', () => !M.cur && MISSIONS.some(m => !M.done[m.id] && (m.need || []).every(n => M.done[n])) && !player.car && EASE.free > 20, 'Not sure where to go? Open the map and tap the yellow exclamation mark: a mission is waiting there', 'Not sure where to go? Open the map with M and click the yellow exclamation mark: a mission is waiting there'],
    ['hand', () => player.car && !player.car.s.boat && player.car.wheel !== false && player.car.speed > 17, 'Hold H through a corner and the car will slide', 'Hold Space through a corner and the car will slide'],
    ['star', () => G.stars > 0 && G.stars < 4, 'The stars on the right show how hard the police are looking. Get out of sight and they fade'],
    ['hp', () => player.hp < 45 && !player.dead, 'Cafe food, first aid kits and sleep at your own place restore health'],
    ['jump', () => !player.car && player.run && EASE.free > 45, 'While running, tap the arrow at a fence or wall: Max will vault or climb it', 'Run with Shift and press Space at a fence or wall: Max will vault or climb it'],
    ['aim', () => !player.car && player.armed(), 'Hold the aim button and the gun finds the nearest enemy', 'Right mouse button aims, the wheel switches weapons'],
    ['phone', () => M.done.m3 && !M.cur, 'Your phone has a taxi, friends, skills and a to-do list. The button is at the top', 'Your phone (B) has a taxi, friends, skills and a to-do list'],
    ['radio', () => player.car && M.done.m2 && player.car.speed > 8, 'The note button changes the radio: seven stations and news about what you did', 'R changes the radio: seven stations and news about what you did'],
    ['rain', () => typeof WTH !== 'undefined' && player.car && (WX.rain || 0) > .4, 'Roads are slippery in the rain: brake early'],
    ['cash', () => G.money > 3000 && M.done.m5 && !M.cur, 'Money can work for you: green icons on the map are homes and businesses that bring income']
  ],
  free: 0, gap: 8,
  tips(dt) {
    if (OPT.tips === false || G.cut || G.menu || player.dead || IN.cur) return; this.free = M.cur ? 0 : this.free + dt; if (player.car) this.free = Math.min(this.free, 30); if ((this.gap -= dt) > 0) return; this.gap = 1; if ($('toasts').children.length) return;
    const S = OPT.seen || (OPT.seen = {}); for (const [id, ok, a, b] of this.T) if (!S[id] && ok()) { S[id] = 1; store.set('opt', OPT); toast(TOUCH || !b ? a : b, 'hint', 7); this.gap = 25; return; }
  },
  /* экран не гаснет, пока идёт игра */
  async wake() { try { if (G.on && !document.hidden && !this.lock) { this.lock = await navigator.wakeLock.request('screen'); this.lock.addEventListener('release', () => this.lock = null); } } catch (e) { } },
  /* телефон выгрузил картинку из памяти: сохраняемся и собираем город заново, игра продолжится сама */
  lost(e) { e.preventDefault(); if (this.dead) return; this.dead = true; window.STOP = true; if (G.on) { try { save(); } catch (_) { } try { sessionStorage.setItem('palomo-back', '1'); } catch (_) { } } const go = () => { if (!document.hidden) location.reload(); }; document.addEventListener('visibilitychange', go); setTimeout(go, 400); },
  back() { let b; try { b = sessionStorage.getItem('palomo-back'); sessionStorage.removeItem('palomo-back'); } catch (e) { } if (b && store.get('save')) { $('bPlay').textContent = 'Back to the game'; if ($('cap')) $('cap').textContent = ''; } }
};
EASE.size(); $('c').addEventListener('webglcontextlost', e => EASE.lost(e)); for (const v of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(v, e => { if (TOUCH) e.preventDefault(); }, { passive: false });
{
  const st = step; step = dt => { st(dt); if (G.on) { EASE.tips(dt); if (inp.y || inp.x) player.t0 = 1; } };
  const lp = loop; loop = t => { const a = last; lp(t); if (G.on && !G.paused && !window.STOP) EASE.sharp(Math.min(.05, (t - a) / 1000)); };
  const bg = begin; begin = f => { bg(f); EASE.wake(); if (f) { OPT.seen = {}; EASE.free = 0; } }; document.addEventListener('visibilitychange', () => EASE.wake());
  // в диалоге на телефоне нет клавиши Esc: кнопка пропускает сцену целиком
  const b = document.createElement('button'); b.id = 'skip'; b.textContent = 'Skip'; b.onclick = e => { e.stopPropagation(); inp.hits.Skip = true; inp.hits.Tap = true; }; $('line').append(b);
}
