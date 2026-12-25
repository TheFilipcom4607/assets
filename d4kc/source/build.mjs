// node build.mjs <out.html> : puts everything into one file
import fs from 'fs'; import path from 'path';
const S = path.dirname(new URL(import.meta.url).pathname) + '/', r = f => fs.readFileSync(S + f, 'utf8'), b = f => fs.readFileSync(S + f).toString('base64');
const js = `const WASM={shipped:'${b('host/build/shipped.wasm')}',latest:'${b('host/build/latest.wasm')}'};\nconst LUMENS=${r('src/lumens.json')};\n` + ['engine', 'planner', 'manual', 'app', 'setup', 'blinks', 'pages'].map(f => r(`src/${f}.js`)).join('\n');
const html = r('src/page.html').replace('/*STYLE*/', () => r('src/style.css').replace('/*FONT*/', () => b('font/latin.woff2'))).replace('/*SCRIPT*/', () => js);
fs.writeFileSync(process.argv[2], html); console.log(process.argv[2], (html.length / 1024).toFixed(0) + ' KB');
