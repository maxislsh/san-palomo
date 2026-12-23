// Собирает английскую версию: js/*.js + tools/en.tsv -> en/*.js
// Запуск: node tools/build-en.js [list]   (list печатает строки без перевода)
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
let acorn; try { acorn = require('acorn'); } catch (e) { acorn = require('/opt/node-tools/node_modules/acorn'); }
const CY = /[а-яё]/i, esc = s => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\t/g, '\\t'), un = s => s.replace(/\\([\\nt])/g, (m, c) => ({ '\\': '\\', n: '\n', t: '\t' })[c]);
const dict = new Map(), tsv = path.join(__dirname, 'en.tsv'); if (fs.existsSync(tsv)) for (const l of fs.readFileSync(tsv, 'utf8').split('\n')) { const i = l.indexOf('\t'); if (i > 0) dict.set(un(l.slice(0, i)), un(l.slice(i + 1))); }
const miss = new Map(), rx = [], out = path.join(root, 'en'); fs.mkdirSync(out, { recursive: true });
const tr = (s, f) => { if (dict.has(f + ':' + s)) return dict.get(f + ':' + s); if (dict.has(s)) return dict.get(s); if (!miss.has(s)) miss.set(s, f); return s; };
for (const f of fs.readdirSync(path.join(root, 'js'))) {
  const src = fs.readFileSync(path.join(root, 'js', f), 'utf8'), ast = acorn.parse(src, { ecmaVersion: 'latest' });
  const gen = (a, b, L) => { let r = '', p = a; for (const n of L.sort((x, y) => x.start - y.start)) { r += src.slice(p, n.start) + n.t; p = n.end; } return r + src.slice(p, b); };
  const kids = n => { const L = []; for (const k in n) { const v = n[k]; if (v && typeof v === 'object') for (const c of Array.isArray(v) ? v : [v]) if (c && typeof c.type === 'string') L.push(...walk(c)); } return L; };
  const walk = n => {
    if (n.type === 'Literal' && typeof n.value === 'string' && !CY.test(n.value) && /[«»]/.test(n.value)) return [{ start: n.start, end: n.end, t: JSON.stringify(n.value.replace(/[«»]/g, '"')) }];
    if (n.type === 'Literal') { if (n.regex) { if (CY.test(n.regex.pattern)) rx.push(f + ' ' + n.raw); return []; } return typeof n.value === 'string' && (CY.test(n.value) || dict.has(f + ':' + n.value)) ? [{ start: n.start, end: n.end, t: "'" + tr(n.value, f).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'" }] : []; }
    if (n.type === 'TemplateLiteral' && n.quasis.some(q => /[а-яё«»]/i.test(q.value.cooked))) { const s = n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? `{${i}}` : '')).join(''), E = n.expressions.map(e => gen(e.start, e.end, walk(e))), t = (CY.test(s) ? tr(s, f) : s.replace(/[«»]/g, '"')).split(/\{(\d+)\}/); return [{ start: n.start, end: n.end, t: '`' + t.map((q, i) => i % 2 ? '${' + E[q] + '}' : q.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${')).join('') + '`' }]; }
    return kids(n);
  };
  fs.writeFileSync(path.join(out, f), gen(0, src.length, walk(ast)));
}
if (process.argv[2] === 'list') { let k = ''; for (const [s, f] of miss) { if (f !== k) console.log('## ' + (k = f)); console.log(esc(s)); } for (const r of rx) console.log('RX ' + r); } else if (miss.size) { console.log('Без перевода:', miss.size); [...miss.keys()].slice(0, 10).forEach(s => console.log('  ' + esc(s))); }
