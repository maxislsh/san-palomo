'use strict';
/* Иконка на экран «Домой» и игра без сети (только на своём адресе, не внутри чужой страницы) */
const PWA = {
  ask: null, own: /\.github\.io$/.test(location.hostname), home: matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true, ios: /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1,
  init() {
    if (!this.own || window.top !== window) return; this.keep(); const b = $('bHome');
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); this.ask = e; b.hidden = false; }); addEventListener('appinstalled', () => b.hidden = true); if (this.ios && !this.home) b.hidden = false; b.onclick = () => this.menu();
  },
  // при первом заходе файлы загрузились ещё до помощника, поэтому складываем их сами
  async keep() {
    try {
      await navigator.serviceWorker.register('sw.js'); if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true }));
      const c = await caches.open('palomo-1'), l = [location.origin + location.pathname, ...performance.getEntriesByType('resource').map(e => e.name)].filter(u => /^https?:/.test(u) && !u.endsWith('sw.js'));
      await Promise.all([...new Set(l)].map(async u => await c.match(u, { ignoreVary: true }) || c.add(u).catch(() => { })));
    } catch { }
  },
  menu() {
    if (this.ask) { this.ask.prompt(); this.ask = null; $('bHome').hidden = true; return; }
    openMenu('На экран «Домой»', 'Игра откроется на весь экран, без строки адреса, и запустится даже без интернета.', [(() => { const o = document.createElement('ol'); for (const t of ['Нажми «Поделиться» (квадрат со стрелкой) в Safari', 'Выбери «На экран „Домой“»', 'Открывай игру с новой иконки']) { const l = document.createElement('li'); l.textContent = t; o.append(l); } return o; })(), ...(store.get('save') ? [['Сначала скопировать сохранение', '', () => SAVE.menu(() => this.menu())]] : [])]);
    if (store.get('save')) { const p = document.createElement('p'); p.textContent = 'У иконки своё сохранение. Чтобы не потерять прогресс, скопируй код здесь и вставь его в настройках после первого запуска с иконки.'; $('ml').insertBefore(p, $('ml').lastElementChild); }
  }
};
PWA.init();
