'use strict';
/* Меню под большой палец: шапка не уезжает, «Назад» и «Закрыть» всегда сверху, список помнит место, телефон из плиток.
   Цвета и диски в гараже выбираются кружками. Для мыши меню остаётся прежним, кроме плиток и кружков */
const PKT = {
  t: '', mh: null, bk: null,
  init() {
    const card = $('menu').firstElementChild, h = this.mh = document.createElement('div'), b = this.bk = document.createElement('button'); h.id = 'mh'; b.id = 'mbk'; b.hidden = true; b.setAttribute('aria-label', 'Back'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8"/></svg>'; card.prepend(h); h.append(b, $('mt'), $('mx')); card.addEventListener('scroll', () => this.more(), { passive: true }); addEventListener('resize', () => this.more());
  },
  // есть ли что-то ниже края: край списка тает
  more() { const c = $('menu').firstElementChild; c.classList.toggle('more', c.scrollHeight - c.clientHeight - c.scrollTop > 14); },
  back() { const L = [...$('ml').children].filter(b => b.tagName === 'BUTTON'), q = L.reverse().find(b => b.textContent === 'Back'); this.bk.hidden = !q; if (q) { q.hidden = true; this.bk.onclick = () => q.click(); } },
  /* кружки: L = [[код, название, цена, цвет]], cur сейчас стоит, sel выбран на примерку */
  dots(L, cur, sel, f) { const d = document.createElement('div'); d.className = 'sw'; for (const [k, n, p, c] of L) { const b = document.createElement('button'), i = document.createElement('i'), s = document.createElement('small'); i.style.background = c || 'none'; if (!c) i.className = 'no'; s.textContent = k === cur ? 'current' : p ? '$' + p : 'free'; b.className = k === sel ? 'on' : ''; b.setAttribute('aria-label', n); b.title = n; b.append(i, s); b.onclick = () => { snd.ui(); f(k); }; d.append(b); } return d; },
  /* ---------- плитки телефона ---------- */
  I: [ // начало строки, цвет, рисунок
    ['Fame', '#e85a9c', g => poly(g, [12, 1.5, 15, 8.6, 22.6, 9.2, 16.8, 14.2, 18.6, 21.8, 12, 17.7, 5.4, 21.8, 7.2, 14.2, 1.4, 9.2, 9, 8.6])], ['Taxi', '#f0c21a', g => { g.fillRect(9.4, 4, 5.2, 3); carI(g, 7); }], ['Marko', '#ff8f5a', g => carI(g, 7)],
    ['Camera', '#8fd3e8', g => { g.fillRect(2, 6.4, 20, 13.6); g.fillRect(8, 3.4, 8, 4); g.globalCompositeOperation = 'destination-out'; dot(g, 12, 13, 5); g.globalCompositeOperation = 'source-over'; dot(g, 12, 13, 2.8); }], ['My district', '#f2a65a', g => ICONS.blk[2](g)], ['My business', '#7fd08a', g => { g.font = '700 23px Arial'; txt(g, '$', 12, 12.6); }], ['Dog', '#d9a766', g => { dot(g, 5, 10, 2.6); dot(g, 19, 10, 2.6); dot(g, 9, 5.6, 2.6); dot(g, 15, 5.6, 2.6); g.beginPath(); g.ellipse(12, 16, 5.8, 4.8, 0, 0, 7); g.fill(); }],
    ['Friends', '#b9a4f0', g => { dot(g, 8, 8, 3.8); dot(g, 17, 9, 3); g.beginPath(); g.arc(8, 21, 7, Math.PI, 0); g.fill(); g.beginPath(); g.arc(18, 21, 5, Math.PI, 0); g.fill(); }], ['Acquaintances', '#f2b8a0', g => { g.fillRect(4, 2.5, 16, 19); g.globalCompositeOperation = 'destination-out'; dot(g, 12, 9, 2.7); g.beginPath(); g.arc(12, 17.6, 4.6, Math.PI, 0); g.fill(); g.globalCompositeOperation = 'source-over'; }],
    ['Weather', '#9fd0f5', g => { dot(g, 16.4, 7.6, 4.6); g.fillStyle = '#10302d'; dot(g, 7.4, 15, 4.8); dot(g, 13.4, 12.8, 5.6); dot(g, 18, 16, 3.8); g.fillRect(7, 14.4, 11, 5.4); }], ['Radio', '#58c8d0', g => { line(g, 2.4, [9, 18, 9, 5, 19, 3, 19, 16]); dot(g, 6.6, 18.4, 3.2); dot(g, 16.6, 16.4, 3.2); }], ['Achievements', '#ffc65c', g => ICONS.cup[2](g)], ['Crew', '#9fe08a', g => { for (const x of [5, 12, 19]) { dot(g, x, x === 12 ? 6 : 8.6, 3); g.beginPath(); g.arc(x, x === 12 ? 17 : 19, 4.6, Math.PI, 0); g.fill(); } }],
    ['Medic', '#ff8a7a', g => { g.fillRect(9, 3, 6, 18); g.fillRect(3, 9, 18, 6); }], ['Captain', '#8fb4ff', g => { poly(g, [12, 1.5, 21, 5, 20, 14, 12, 22.5, 4, 14, 3, 5]); }], ['What\'s next', '#ffd98a', g => { g.font = '700 23px Arial'; txt(g, '!', 12, 12.6); }], ['Notebook', '#e8dcc0', g => { g.fillRect(4, 2, 16, 20); g.globalCompositeOperation = 'destination-out'; for (const y of [7, 11, 15]) g.fillRect(7, y, 10, 1.6); g.globalCompositeOperation = 'source-over'; }]
  ], C: {},
  pic(q) { let u = this.C[q[0]]; if (u) return u; const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 96; g.translate(12, 12); g.scale(3, 3); g.fillStyle = g.strokeStyle = '#10302d'; q[2](g); u = this.C[q[0]] = c.toDataURL(); return u; },
  tiles() { const m = $('ml'); m.classList.add('tiles'); for (const b of m.querySelectorAll('button')) { if (b.querySelector('img')) continue; const t = b.firstChild.textContent, q = this.I.find(i => t.startsWith(i[0])) || ['', '#cfe0d6', g => dot(g, 12, 12, 6)], i = document.createElement('img'); i.alt = ''; i.src = this.pic(q); i.style.background = q[1]; const w = document.createElement('b'); w.textContent = this.short(t); b.firstChild.replaceWith(w); b.prepend(i); } },
  short: t => ({ 'Fame and newspaper': 'Fame', 'Marko: bring my car': 'Bring my car', 'Camera: take a photo': 'Camera', 'Medic on a moped: health': 'Medic', 'Captain Lenz: close the case': 'Close the case', 'What\'s next in the story?': 'What\'s next?' })[t] || t
};
{
  if (TOUCH) PKT.init();
  const om = openMenu; openMenu = function (t, p, items, close) {
    const c = $('menu').firstElementChild, same = PKT.t === t && !$('menu').hidden, y = c.scrollTop; $('ml').className = ''; PKT.t = t; om(t, p, items, close); if (TOUCH) { PKT.back(); $('mx').blur(); } if (same) c.scrollTop = y; if (TOUCH) PKT.more();
  };
  const mp = menuPhone; menuPhone = () => { mp(); if ($('menu').hidden || !M.done.m1) return; PKT.tiles(); if (TOUCH) PKT.more(); };
}
