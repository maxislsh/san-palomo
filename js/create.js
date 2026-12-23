'use strict';
/* Создание персонажа: имя, пол, лицо, волосы и одежда перед началом игры и потом из паузы */
const LOOKF = { 0: ['Обычное', 0, 0], 1: ['Стройное', -.22, 0], 2: ['Спортивное', -.05, .5], 3: ['Крупное', .6, .3] };
const FACE = { 0: ['Первый', 0, 0], 1: ['Второй', .45, 0], 2: ['Третий', 1, 0], 3: ['Четвёртый', 0, .55], 4: ['Пятый', 0, 1], 5: ['Шестой', .4, .4] };
const COAT0 = '#33513f', SKINC = ['#f3cfb4', '#e9b793', '#d9a07a', '#c98d62', '#a86f48', '#8a5636', '#6b4128', '#4c2d1c'], COATC = [COAT0, '#2f8a4a', '#c8432e', '#35609a', '#e8b83c', '#7a4aa0', '#23232a', '#ff7f9c'];
const HAIRM = { wavy: 'Волнистая', H_short02: 'Короткая', H_short04: 'Зачёс', H_short03: 'Чёлка', buzz: 'Под машинку', bald: 'Налысо', afro: 'Афро', mohawk: 'Ирокез', dread: 'Дреды' };
const HAIRF = { H_long01: 'Длинные', H_ponytail01: 'Хвост', H_Braid01: 'Коса', H_bob01: 'Каре', H_bob02: 'Короткое каре', H_short03: 'Короткая', afro: 'Афро', buzz: 'Под машинку', bald: 'Налысо', mohawk: 'Ирокез', dread: 'Дреды' };
const NICK = { m: ['Макс', 'Артём', 'Денис', 'Рико', 'Тимур', 'Стас', 'Марк', 'Илья', 'Диего'], f: ['Кира', 'Алиса', 'Мила', 'Рита', 'Ева', 'Карина', 'Лея', 'Марта', 'Яна'] };

const CHAR = {
  on: false, rot: 0, fam: 'Вега', def: 'Макс', nm: '', rx: null,
  f: () => G.hero.lk.g === 'f', name() { return G.hero.nm || this.def; }, hair() { return this.f() ? HAIRF : HAIRM; },
  clean: s => String(s || '').normalize('NFC').replace(/[^\p{L}\p{N} '\-]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, 14),
  /* внешность поверх наряда */
  dress(o, L, name) {
    if (L.g === 'f') { o.fem = 1; for (const k of ['stubble', 'beard', 'must', 'goat', 'big']) delete o[k]; if (!L.hs) { delete o.wavy; o.hm = 'H_Braid01'; } if (name === 'bare') { o.shirt = '#2a2a33'; delete o.tank; } }
    if (L.hs?.startsWith('H_')) { delete o[L.hs]; o.hm = L.hs; } o.eye = o.eye || '#3f7fb8'; if (L.ey === 'b') o.ey = 1; if (L.sk) { if (o.shirt === o.skin) o.shirt = L.sk; o.skin = L.sk; } if (L.co && L.co !== COAT0 && name === 'hero') { const c = new THREE.Color(L.co).multiplyScalar(1.35); o.shirt = '#' + c.setRGB(Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b)).getHexString(); if (o.hood) o.hood = '#' + new THREE.Color(L.co).getHexString(); }
    const b = LOOKF[L.bo || 0], c = FACE[L.fc || 0]; if (+L.bo) o.bo = [b[1], b[2]]; if (+L.fc) o.fc = [c[1], c[2]]; if (L.ag) o.ag = 1; return o;
  },
  /* тексты: имя и род меняются прямо на экране, где бы строка ни появилась */
  setup() {
    const n = this.name(), f = this.f(), P = new Map(), esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); this.rx = null; if (f) for (const l of CHART[LANG].split('\n')) { const [a, b] = l.split('|'); if (a !== b) { P.set(a, b); P.set(a[0].toUpperCase() + a.slice(1), b[0].toUpperCase() + b.slice(1)); } }
    if (n !== this.def) { if (LANG === 'ru') { const [g, d] = CHARX.decl(n, f); P.set('Макс', n); P.set('Макса', g); P.set('Максу', d); } else P.set('Max', n); }
    if (P.size) { const K = [...P.keys()].sort((a, b) => b.length - a.length); this.rx = new RegExp(`(?<![\\p{L}])(${CHARX.sh.map(esc).join('|')}|${K.map(esc).join('|')})(?![\\p{L}])`, 'gu'); } this.P = P; this.ex = n.includes(this.def) ? n : null;
  },
  text(s) { if (!this.rx) return s; const once = t => t.replace(this.rx, m => CHARX.sh.includes(m) ? m : this.P.get(m) ?? m), r = once(s); return r === s ? s : once(r); },
  fix(t) { const s = t.data; if (s.length < 3 || t._c === s) return; const r = this.text(s); if (r !== s) { t._c = r; t.data = r; } },
  init() {
    const all = e => { if (e.nodeType === 3) return this.fix(e); if (e.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA)$/.test(e.tagName)) return; const w = document.createTreeWalker(e, 4); while (w.nextNode()) this.fix(w.currentNode); };
    new MutationObserver(L => { if (this.rx && !this.on) for (const m of L) m.type === 'characterData' ? this.fix(m.target) : m.addedNodes.forEach(all); }).observe(document.body, { childList: true, characterData: true, subtree: true });
    let x = null; $('menu').addEventListener('pointerdown', e => { if (this.on && e.target === $('menu')) x = e.clientX; }); addEventListener('pointermove', e => { if (this.on && x !== null) { this.rot += (e.clientX - x) * .012; x = e.clientX; } }); addEventListener('pointerup', () => x = null);
  },
  /* ---------- окно ---------- */
  open(go) {
    const h = G.hero, was = JSON.stringify([h.nm, h.lk]); this.go = go; this.on = true; this.rot = 0; this.back = () => { [h.nm, h.lk] = JSON.parse(was); }; document.body.classList.add('mk'); if (!G.on) { G.hour = 10.5; WX.et = 0; player.root.visible = player.sd.visible = true; player.x = 32; player.z = 430; player.y = .15; CAM.yaw = 0; cullFar(player.x, player.z); $('dip').classList.remove('on'); if (go) { h.nm = ''; h.lk = {}; } }
    this.look = G.on ? player.look : 'hero'; player.init(this.look); this.face = false; this.draw();
  },
  draw() {
    const kc = HERO.cam, L = G.hero.lk, f = this.f(), E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, set = (k, v, face) => { if (v === undefined || v === 0) delete L[k]; else L[k] = v; this.face = !!face; snd.ui(); player.init(this.look); this.draw(); };
    const seg = (t, k, O, face) => { const r = E('div', 'cseg'), R = O.map(([v, n]) => { const b = E('button', (L[k] ?? 0) === v ? 'on' : '', n); b.onclick = () => set(k, v, face); return b; }); r.append(E('span', '', t), ...R); return r; };
    const roll = (t, k, O, d, face) => { const K = Object.keys(O), i = Math.max(0, K.indexOf(String(L[k] ?? d))), r = E('div', 'crow'), a = E('button', '', '‹'), b = E('button', '', '›'), n = O[K[i]], st = q => () => { const v = K[(i + q + K.length) % K.length]; set(k, /^\d+$/.test(v) ? +v : v, face); }; a.setAttribute('aria-label', t + ': назад'); b.setAttribute('aria-label', t + ': дальше'); a.onclick = st(-1); b.onclick = st(1); r.append(E('span', '', t), a, E('b', '', Array.isArray(n) ? n[0] : n), b); return r; };
    const dots = (t, k, C, d, face) => { const r = E('div', 'cdot'), w = E('div'); C.forEach(c => { const b = E('button', (L[k] ?? d) === c ? 'on' : ''); b.style.background = c; b.setAttribute('aria-label', t); b.onclick = () => set(k, c, face); w.append(b); }); r.append(E('span', '', t), w); return r; };
    const top = $('menu').firstElementChild.scrollTop, nm = E('label', 'cnm', 'Имя'), ip = E('input'); ip.type = 'text'; ip.maxLength = 14; ip.value = G.hero.nm || ''; ip.placeholder = this.def; ip.autocomplete = 'off'; ip.spellcheck = false; ip.id = 'cname'; ip.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') ip.blur(); }; ip.onkeyup = e => e.stopPropagation(); ip.oninput = () => { const v = this.clean(ip.value); if (v !== ip.value) ip.value = v; G.hero.nm = v.trim(); }; nm.append(ip, E('i', '', this.fam));
    const dice = ['Случайный персонаж', '', () => { const g = chance(.5) ? 'f' : 0, H = Object.keys(g ? HAIRF : HAIRM), q = { sk: pick(SKINC), hs: pick(H), hc: pick(Object.keys(HCOL).slice(0, chance(.8) ? 5 : 8)), fc: Math.random() * 6 | 0, bo: Math.random() * 4 | 0, co: pick(COATC) }; if (g) q.g = g; else q.bd = pick(Object.keys(BEARD)); if (chance(.5)) q.ey = 'b'; for (const k in q) if (!q[k]) delete q[k]; G.hero.lk = Object.assign({}, G.hero.lk, { g: undefined, bd: undefined, ey: undefined, fc: undefined, bo: undefined }, q); G.hero.nm = pick(NICK[g || 'm']); this.face = false; player.init(this.look); this.draw(); }];
    openMenu(this.go ? 'Создай персонажа' : 'Внешность и имя', '', [nm, seg('Пол', 'g', [[0, 'Мужской'], ['f', 'Женский']]), roll('Лицо', 'fc', FACE, 0, true), seg('Возраст', 'ag', [[0, 'Молодой'], [1, 'Зрелый']], true), dots('Кожа', 'sk', SKINC, '#e9b793', true), seg('Глаза', 'ey', [[0, 'Голубые'], ['b', 'Карие']], true), roll('Причёска', 'hs', this.hair(), f ? 'H_Braid01' : 'wavy', true), dots('Волосы', 'hc', Object.keys(HCOL), '#4b3423', true), ...(f ? [] : [roll('Борода', 'bd', BEARD, 'stub', true)]), roll('Телосложение', 'bo', LOOKF, 0), ...(this.look === 'hero' ? [dots('Худи', 'co', COATC, COAT0)] : []), dice, [this.go ? 'Начать игру' : 'Готово', '', () => this.done()]], this.go ? 'Назад' : 'Отменить');
    $('ml').lastElementChild.className = 'pri'; HERO.view(this.face); if (kc) HERO.cam.d = kc.d; $('menu').firstElementChild.scrollTop = top;
  },
  done() { const h = G.hero, go = this.go; h.nm = this.clean(h.nm).trim(); if (h.nm === this.def) h.nm = ''; for (const k in h.lk) if (h.lk[k] === undefined) delete h.lk[k]; this.keep = { nm: h.nm, lk: h.lk }; this.back = null; this.setup(); closeMenu(); if (go) { G.hero.nm = this.keep.nm; G.hero.lk = this.keep.lk; go(); this.keep = null; player.init('hero'); } else { save(); toast(`Теперь тебя зовут ${this.name()} ${this.fam}`, 'hint', 4); } },
  shut() { if (!this.on) return; this.on = false; this.rot = 0; this.back?.(); this.back = null; document.body.classList.remove('mk'); player.init(this.look); this.setup(); if (!G.on) { HERO.hide(); SHOW.t = 0; player.root.visible = player.sd.visible = false; } }
};
{
  const fr = HERO.fresh; HERO.fresh = function () { fr.call(this); const k = CHAR.keep; if (k) { G.hero.nm = k.nm; G.hero.lk = k.lk; } CHAR.setup(); };
  const ld = HERO.load; HERO.load = function (h) { ld.call(this, h); G.hero.nm = CHAR.clean(h?.nm); CHAR.setup(); };
  const lk = HERO.look; HERO.look = function (n) { return CHAR.dress(lk.call(this, n), Object.assign({}, G.hero.lk, this.tryK?.lk), n); };
  const mn = HERO.menu; HERO.menu = function (dt) { mn.call(this, dt); if (CHAR.on) player.root.rotation.y += CHAR.rot; };
  const cl = closeMenu; closeMenu = () => { cl(); CHAR.shut(); }; $('mx').onclick = () => closeMenu();
  const it = HERO.init; HERO.init = () => { it(); CHAR.init(); };
}
