'use strict';
/* Сохранения: место в городе, автозапись раз в минуту, перенос между адресами кодом */
const SAVE = {
  t: 60, at: null, off: false, last: 0,
  can() { return M.done.m1 && !M.cur && !player.dead && !G.cut && !G.credits; },
  // где продолжить: пешком или в машине на твёрдой земле
  spot() { const p = player, c = p.car; if (IN.cur) { const b = IN.cur.back; return this.at = { x: b.x, z: b.z, y: .2, h: b.h + Math.PI }; } if (!this.can() || PARA.on) return this.at; if (c) { if (c.s.heli || c.s.boat || c.s.police || c.s.plane || !c.grounded || c.hp <= c.s.hp * .2) return this.at; return this.at = { x: c.x, y: c.y, z: c.z, h: c.h, car: c.type, col: c.color }; } if (p.onG && p.mode !== 'swim' && p.y > SEA) this.at = { x: p.x, y: p.y, z: p.z, h: p.h }; return this.at; },
  restore() { const a = this.at; if (!a || !isFinite(a.x + a.y + a.z)) return false; const p = player; p.x = a.x; p.z = a.z; p.y = a.y + .1; p.h = CAM.yaw = a.h; p.vx = p.vy = p.vz = 0; if (a.car && VT[a.car]) { const c = new Car(a.car, a.x, a.z, a.h, { color: a.col }); c.y = a.y; c.keep = true; p.enter(c); } camInit = false; return true; },
  mark(t) { const e = $('saved'); e.textContent = t; e.animate([{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .75 }, { opacity: 0 }], 2200); },
  auto(dt) { this.t -= dt; if (this.t > 0 || !this.can()) return; this.t = 60; save(); this.mark('Сохранено'); },
  now() { closeMenu(); if (!M.done.m1) return toast('Сохранение включится, когда пройдёшь первое задание'); save(); this.t = 60; this.mark('Сохранено'); toast(M.cur ? 'Сохранено. Текущее задание потом начнётся заново' : 'Сохранено. Продолжишь с этого места'); },
  /* перенос: весь прогресс одной строкой */
  code() { const o = {}; for (const k of ['save', 'tir', 'dance']) { const v = store.get(k); if (v) o[k] = v; } return o.save ? 'PALOMO1.' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))) : ''; },
  parse(t) { try { t = t.trim().replace(/\s+/g, ''); if (!t.startsWith('PALOMO1.')) return null; const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.slice(8)), c => c.charCodeAt(0)))); return o.save && typeof o.save.done === 'object' && o.save.done.m1 ? o : null; } catch (e) { return null; } },
  menu(back) {
    if (G.on) save(); const box = (v, ro, l) => { const L = document.createElement('label'), a = document.createElement('textarea'); L.className = 'code'; L.textContent = l; a.rows = 3; a.value = v; a.readOnly = ro; a.spellcheck = false; if (ro) a.onfocus = () => a.select(); a.onkeydown = e => e.stopPropagation(); L.append(a); return L; }, code = this.code(), out = box(code, true, 'Код твоего прогресса'), inn = box('', false, 'Вставить код с другого адреса'), say = t => { $('mp').hidden = false; $('mp').textContent = t; };
    openMenu('Перенос сохранения', 'Прогресс хранится в браузере отдельно для каждого адреса. Скопируй код на старой ссылке и вставь на новой.', [...(code ? [out, ['Скопировать код', '', () => { const a = out.querySelector('textarea'); a.focus(); a.select(); const ok = () => say('Код скопирован.'), no = () => { let r = false; try { r = document.execCommand('copy'); } catch (e) { } r ? ok() : say('Код выделен. Нажми Ctrl и C.'); }; navigator.clipboard?.writeText ? navigator.clipboard.writeText(code).then(ok, no) : no(); }]] : []), inn, ['Загрузить этот код', '', () => { const o = this.parse(inn.querySelector('textarea').value); if (!o) { snd.ctx && snd.sad(); return say('Код не подошёл. Скопируй его целиком, начиная с PALOMO1.'); } const go = () => { this.off = true; for (const k in o) if (['save', 'tir', 'dance'].includes(k)) store.set(k, o[k]); location.reload(); }; code ? openMenu('Заменить прогресс?', 'Здесь уже есть сохранение. Код его заменит.', [['Да, заменить', '', go]], 'Нет, оставить') : go(); }], ...(back ? [['Назад', '', back]] : [])]);
  }
};
addEventListener('pagehide', () => { if (G.on) save(); });
