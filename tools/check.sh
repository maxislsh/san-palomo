#!/bin/bash
# синтаксис всех файлов и общие имена: все скрипты вместе должны собираться в один
cd "$(dirname "$0")/.."; for f in js/*.js en/*.js data/*.js; do node --check $f || exit 1; done
L=$(grep -o "'core icons[^']*'" lang.js | tr -d "'"); for n in $L; do cat js/$n.js; echo; done > /tmp/all.js; node --check /tmp/all.js 2>&1 | grep -a "Error" ; true
