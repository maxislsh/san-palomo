// Собирает картинки из tools/tex в data/tex.js: так текстуры грузятся одинаково на сайте, в артефакте и с диска
const fs = require('fs'), d = __dirname + '/tex/', o = {};
for (const f of fs.readdirSync(d).sort()) o[f.replace('.webp', '')] = 'data:image/webp;base64,' + fs.readFileSync(d + f).toString('base64');
fs.writeFileSync(__dirname + '/../data/tex.js', 'const TEXD = ' + JSON.stringify(o) + ';\n');
