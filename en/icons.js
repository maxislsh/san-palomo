'use strict';
/* ---------- значки карты: вид, цвет, подпись и рисунок в квадрате 24×24 ---------- */
const MAPG = { story: ['Story', '#ffc93c'], job: ['Side jobs', '#ffa24a'], shop: ['Shops', '#c9a2ff'], svc: ['Home and service', '#7fd98f'], go: ['Transport', '#79c8ff'], war: ['Danger', '#ff6a4a'] };
const ICONS = {
  story: ['story', 'Mission', g => { g.fillRect(10.2, 3, 3.6, 11); dot(g, 12, 18.8, 2.3); }],
  dest: ['story', 'Target', g => { poly(g, [5, 2, 7.4, 2, 7.4, 22, 5, 22]); poly(g, [8.4, 3, 20, 7.5, 8.4, 12.5]); }],
  way: ['story', 'Your marker', g => { g.beginPath(); g.arc(12, 9, 6.6, Math.PI * .87, Math.PI * .13); g.lineTo(12, 22.5); g.closePath(); g.arc(12, 9, 2.6, 0, 7, true); g.fill('evenodd'); }],
  race: ['job', 'Street race', g => flagChk(g)],
  track: ['job', 'Timed parkour', g => { dot(g, 15.4, 4, 2.4); line(g, 2.5, [13.4, 8, 10, 14, 14, 17, 12.5, 22]); line(g, 2.5, [10, 14, 8, 18, 3, 18]); line(g, 2.2, [6, 11, 8.6, 7.4, 13.4, 8, 16, 12, 20, 11]); }],
  sea: ['job', 'Sea race', g => { poly(g, [2, 13, 22, 13, 18.5, 18, 5, 18]); poly(g, [11, 2, 11, 11.5, 4, 11.5]); poly(g, [12.6, 4, 12.6, 11.5, 18.5, 11.5]); line(g, 1.8, [3, 21, 7, 20, 12, 21.4, 17, 20, 21, 21]); }],
  night: ['job', 'Night catch', g => { g.beginPath(); g.arc(11, 12, 9, .7, 5.2); g.quadraticCurveTo(9, 13, 17.9, 17.8); g.fill(); dot(g, 18, 6, 1.6); }],
  stunt: ['job', 'Moto freestyle', g => { ring(g, 5.6, 16.5, 3.6); ring(g, 18.4, 16.5, 3.6); line(g, 2.4, [5.6, 16.5, 10, 10.5, 15.5, 10.5, 18.4, 16.5]); line(g, 2.2, [15.8, 11, 14, 6.4, 17.6, 5.6]); line(g, 2.6, [6, 9, 11, 9.4]); }],
  jump: ['job', 'Special jump', g => { poly(g, [2, 20, 15, 20, 15, 11]); line(g, 2.2, [9, 9.5, 14.5, 4.6, 20.5, 6]); poly(g, [18, 2.2, 23, 7.6, 16.8, 9.6]); }],
  gift: ['job', 'Santa and gifts', g => { g.fillRect(3.5, 10, 17, 11.5); g.fillRect(2.4, 6.6, 19.2, 2.8); line(g, 2.2, [12, 6.4, 7, 2.2, 5.6, 5.4, 12, 6.4, 17, 2.2, 18.4, 5.4, 12, 6.4]); }],
  friend: ['svc', 'Friends and acquaintances', g => { g.beginPath(); g.moveTo(12, 20.5); g.bezierCurveTo(-1, 11.5, 4.6, 3, 12, 8.2); g.bezierCurveTo(19.4, 3, 25, 11.5, 12, 20.5); g.fill(); }],
  gold: ['job', 'Train robbery', g => { g.fillRect(2.5, 9, 19, 11); g.lineWidth = 2.4; g.strokeRect(8.6, 5, 6.8, 5); const f = g.fillStyle; g.fillStyle = '#fff1d2'; g.fillRect(10.4, 12.6, 3.2, 3.6); g.fillStyle = f; }],
  sell: ['job', 'Sell a car', g => { carI(g, 9.5); g.font = '700 10px sans-serif'; txt(g, '$', 12, 5.4); }],
  food: ['shop', 'Food: heals', g => { g.beginPath(); g.arc(12, 10, 8.4, Math.PI, 0); g.fill(); g.fillRect(3, 11.6, 18, 3); g.beginPath(); g.moveTo(3.6, 16.2); g.lineTo(20.4, 16.2); g.quadraticCurveTo(20, 20.4, 16.5, 20.4); g.lineTo(7.5, 20.4); g.quadraticCurveTo(4, 20.4, 3.6, 16.2); g.fill(); }],
  cloth: ['shop', 'Clothes', g => poly(g, [8, 3, 10, 5, 14, 5, 16, 3, 22.5, 7.5, 19.6, 12, 17.4, 10.8, 17.4, 21, 6.6, 21, 6.6, 10.8, 4.4, 12, 1.5, 7.5])],
  gun: ['shop', 'Weapons', g => poly(g, [2, 6, 21, 6, 21, 11, 13.6, 11, 12.6, 14.4, 9.2, 14.4, 7.6, 20.5, 2.8, 20.5, 5, 11, 2, 11])],
  shop: ['shop', 'Night store', g => { line(g, 2.3, [1.5, 4, 5, 4, 7.6, 15, 18.6, 15]); poly(g, [6, 6, 22, 6, 19.6, 13, 7.6, 13]); dot(g, 9, 19, 2.2); dot(g, 17.4, 19, 2.2); }],
  club: ['shop', 'Club', g => { dot(g, 7, 18, 3.3); dot(g, 17.4, 16, 3.3); g.fillRect(8.4, 5, 2, 13); g.fillRect(18.8, 3, 2, 13); poly(g, [8.4, 5, 20.8, 2, 20.8, 6.4, 8.4, 9.4]); }],
  gar: ['svc', 'Garage and tuning', g => { line(g, 4, [6, 19, 15, 9.5]); g.beginPath(); g.arc(17, 7, 5.4, 0, 7); g.fill(); const f = g.fillStyle; g.fillStyle = '#7fd98f'; poly(g, [16.5, 8, 17.4, 0, 24, 5.4]); g.fillStyle = f; }],
  mycar: ['go', 'Your car', g => carI(g, 6)],
  home: ['svc', 'Home: save the game', g => { poly(g, [12, 2, 23, 11.6, 19.6, 11.6, 19.6, 21, 14, 21, 14, 14.6, 10, 14.6, 10, 21, 4.4, 21, 4.4, 11.6, 1, 11.6]); }],
  prop: ['svc', 'Buy: income', g => { poly(g, [12, 1.5, 22, 8, 22, 10, 2, 10, 2, 8]); for (const x of [4, 10.2, 16.4]) g.fillRect(x, 11.2, 3.4, 6.6); g.fillRect(2, 19, 20, 3); }],
  own: ['svc', 'Yours: income', g => { poly(g, [12, 1.5, 22, 8, 22, 10, 2, 10, 2, 8]); for (const x of [4, 10.2, 16.4]) g.fillRect(x, 11.2, 3.4, 6.6); g.fillRect(2, 19, 20, 3); }],
  spray: ['svc', 'Repair and paint', g => { g.fillRect(8, 9, 9, 13); g.fillRect(10, 5, 5, 3); dot(g, 4.5, 4, 1.3); dot(g, 4, 8, 1.3); dot(g, 7, 6, 1.2); }],
  boat: ['go', 'Boat pier', g => { ring(g, 12, 4.6, 2.2); line(g, 2.5, [12, 7, 12, 21]); line(g, 2.3, [7.5, 10, 16.5, 10]); g.beginPath(); g.arc(12, 12.5, 8.4, .25, Math.PI - .25); g.lineWidth = 2.5; g.stroke(); }],
  heli: ['go', 'Helicopter', g => { g.fillRect(2, 3, 18, 2.2); g.fillRect(10, 4, 2.2, 4); g.beginPath(); g.ellipse(10.5, 12.4, 7, 5, 0, 0, 7); g.fill(); poly(g, [15, 10.4, 23, 9, 23, 12, 15, 13.6]); line(g, 2, [4, 20, 16.5, 20]); line(g, 1.8, [8, 17, 8, 20]); line(g, 1.8, [13, 17, 13, 20]); }],
  train: ['go', 'Elevated line', g => { g.beginPath(); g.moveTo(5, 17); g.lineTo(5, 6); g.quadraticCurveTo(5, 2, 9, 2); g.lineTo(15, 2); g.quadraticCurveTo(19, 2, 19, 6); g.lineTo(19, 17); g.closePath(); g.rect(7.4, 6, 9.2, 5); g.fill('evenodd'); line(g, 2, [8, 18, 5, 22]); line(g, 2, [16, 18, 19, 22]); }],
  metro: ['go', 'Metro', g => { line(g, 3.6, [4, 20, 7, 5, 12, 15, 17, 5, 20, 20]); }],
  ferris: ['go', 'Ferris wheel', g => { ring(g, 12, 10, 7.4); line(g, 1.6, [12, 3, 12, 17]); line(g, 1.6, [5, 10, 19, 10]); line(g, 2.2, [6, 22, 12, 10, 18, 22]); }],
  light: ['go', 'Lighthouse', g => { poly(g, [9.4, 9, 14.6, 9, 16.4, 22, 7.6, 22]); g.fillRect(9, 4, 6, 4); poly(g, [7, 4, 0, 1.6, 0, 8, 7, 6.6]); poly(g, [17, 4, 24, 1.6, 24, 8, 17, 6.6]); }],
  war: ['war', 'Take over a district', g => { line(g, 3, [4, 3, 17, 17]); line(g, 3, [20, 3, 7, 17]); line(g, 2.6, [3, 14.6, 9, 20.6]); line(g, 2.6, [21, 14.6, 15, 20.6]); }],
  def: ['war', 'District under attack!', g => { g.fillRect(10.2, 3, 3.6, 11); dot(g, 12, 18.8, 2.3); }],
  foe: ['war', 'Enemies', null], cop: ['war', 'Police', null], target: ['war', 'Mission car', null]
};
const LABEL_ONLY = { foe: '#ff7a2a', cop: '#4a7dff', target: '#ff7f9c' };
function poly(g, a) { g.beginPath(); for (let i = 0; i < a.length; i += 2) i ? g.lineTo(a[i], a[i + 1]) : g.moveTo(a[i], a[i + 1]); g.closePath(); g.fill(); }
function line(g, w, a) { g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < a.length; i += 2) i ? g.lineTo(a[i], a[i + 1]) : g.moveTo(a[i], a[i + 1]); g.stroke(); }
function dot(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function ring(g, x, y, r) { g.lineWidth = 2.2; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
function txt(g, t, x, y) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); }
function carI(g, y) { poly(g, [2, y + 5, 5.6, y + 4, 8, y, 16, y, 18.8, y + 4, 22, y + 5, 22, y + 9, 2, y + 9]); dot(g, 7, y + 9.6, 2.5); dot(g, 17, y + 9.6, 2.5); }
function flagChk(g) { g.fillRect(3, 2, 2.4, 20); g.lineWidth = 1.4; g.strokeRect(6, 3, 15, 11); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) if ((i + j) % 2 === 0) g.fillRect(6 + i * 3.75, 3 + j * 3.67, 3.75, 3.67); }
/* рисует значок: готовые картинки держим в памяти, миникарта обновляется каждый кадр */
const ICACHE = new Map();
function iconImg(k, on) {
  const id = k + (on ? 1 : 0); let c = ICACHE.get(id); if (c) return c; const [grp, , d] = ICONS[k], S = 96; c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), col_ = LABEL_ONLY[k] || MAPG[grp][1];
  if (!d) { g.fillStyle = col_; g.strokeStyle = '#10302d'; g.lineWidth = 9; g.beginPath(); g.arc(48, 48, 26, 0, 7); g.fill(); g.stroke(); ICACHE.set(id, c); return c; }
  const story = grp === 'story', r = 20, a = 6, b = 90; g.beginPath(); if (story) g.arc(48, 48, 42, 0, 7); else { g.moveTo(a + r, a); g.arcTo(b, a, b, b, r); g.arcTo(b, b, a, b, r); g.arcTo(a, b, a, a, r); g.arcTo(a, a, b, a, r); g.closePath(); }
  g.fillStyle = k === 'own' ? '#10302d' : col_; g.fill(); g.lineWidth = 7; g.strokeStyle = on ? '#ffffff' : k === 'own' ? col_ : '#10302d'; g.stroke(); g.translate(48, 48); g.scale(2.55, 2.55); g.translate(-12, -12); g.fillStyle = g.strokeStyle = k === 'own' ? col_ : '#10302d'; d(g); ICACHE.set(id, c); return c;
}
function icon(g, X, Y, k, r, on) { g.drawImage(iconImg(k, on), X - r, Y - r, r * 2, r * 2); }
