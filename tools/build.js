/* Збірка: src/ + data/ → один самодостатній файл dist/index.html.
   Запуск: node tools/build.js */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { ROOT, dataFiles } = require('./course');

const APP_MODULES = [
  'util', 'icons', 'version', 'storage', 'tts', 'quiz-engine', 'learn', 'conj',
  'ui', 'router', 'explain', 'items', 'screens', 'train', 'quiz-view', 'story', 'intro',
  'backup', 'drive-sync', 'google', 'app'
];

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

function build() {
  const today = new Date().toISOString().slice(0, 10);
  const clientId = (process.env.GOOGLE_CLIENT_ID || read('src/google-client-id.txt')).trim();
  if (clientId && !/^\d+-[\w-]+\.apps\.googleusercontent\.com$/.test(clientId)) throw Error('Invalid public Google OAuth client ID');
  const parts = ['var APP_BUILD = ' + JSON.stringify(today) + '; var GOOGLE_CLIENT_ID = ' + JSON.stringify(clientId) + '; var APP_BUILD_ID = "%BUILD_ID%";'];
  for (const f of dataFiles()) {
    parts.push('/* ' + path.relative(ROOT, f) + ' */\n' + fs.readFileSync(f, 'utf8'));
  }
  for (const m of APP_MODULES) {
    parts.push('/* src/app/' + m + '.js */\n' + read('src/app/' + m + '.js'));
  }
  let js = parts.join('\n\n');
  // Ідентифікатор збірки: від вмісту (код, дані, стилі, Client ID) — щоб сайт помічав власні оновлення.
  const buildId = crypto.createHash('sha256').update(js).update(read('src/styles.css')).update(read('src/index.html')).digest('hex').slice(0, 16);
  js = js.replace('%BUILD_ID%', buildId);

  // Перевірка синтаксису всього скрипта.
  try { new vm.Script(js, { filename: 'bundle.js' }); }
  catch (e) { console.error('ПОМИЛКА СИНТАКСИСУ:', e.message); process.exit(1); }

  // Старі браузери: без ?. і ?? (поза рядками перевіряємо грубо).
  const stripped = js.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""');
  if (/\?\.[A-Za-z_$[(]/.test(stripped) || /\?\?/.test(stripped)) {
    console.warn('УВАГА: знайдено ?. або ?? — у старих браузерах не працюватиме.');
  }
  if (js.indexOf('<!--') >= 0) { console.error('У скрипті є «<!--» — приберіть.'); process.exit(1); }
  js = js.replace(/<\/script/gi, '<\\/script');

  let css = read('src/styles.css');
  if (/<\/style/i.test(css)) { console.error('У CSS є «</style».'); process.exit(1); }

  const svg = read('src/icon.svg').trim();
  const png = fs.readFileSync(path.join(ROOT, 'src', 'icon-180.png')).toString('base64');

  let html = read('src/index.html');
  const need = ['/*INJECT:CSS*/', '/*INJECT:JS*/', '%ICON_SVG%', '%ICON_PNG%'];
  for (const n of need) {
    if (html.split(n).length !== 2) { console.error('У src/index.html має бути рівно один маркер ' + n); process.exit(1); }
  }
  html = html
    .replace('%ICON_SVG%', () => 'data:image/svg+xml,' + encodeURIComponent(svg))
    .replace('%ICON_PNG%', () => 'data:image/png;base64,' + png)
    .replace('/*INJECT:CSS*/', () => css)
    .replace('/*INJECT:JS*/', () => js);

  if (/(src|href)=["'](https?:)?\/\//i.test(html)) { console.error('Знайдено зовнішнє посилання на ресурс.'); process.exit(1); }

  // BUILD_OUT — інша тека (для тестів із тестовим Client ID), щоб не чіпати dist/.
  const OUT = process.env.BUILD_OUT ? path.resolve(process.env.BUILD_OUT) : path.join(ROOT, 'dist');
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'index.html'), html);
  fs.copyFileSync(path.join(ROOT, 'src', 'icon.svg'), path.join(OUT, 'icon.svg'));
  fs.copyFileSync(path.join(ROOT, 'src', 'icon-180.png'), path.join(OUT, 'icon-180.png'));
  fs.copyFileSync(path.join(ROOT, 'src', 'site.webmanifest'), path.join(OUT, 'site.webmanifest'));
  fs.writeFileSync(path.join(OUT, 'sw.js'), read('src/sw.js').replace('%CACHE_VERSION%', buildId));
  const version = /APP_VERSION\s*=\s*'([^']+)'/.exec(read('src/app/version.js'))[1];
  fs.writeFileSync(path.join(OUT, 'version.json'), JSON.stringify({ version: version, build: buildId }) + '\n');
  const kb = (Buffer.byteLength(html) / 1024).toFixed(1);
  console.log(path.relative(ROOT, OUT) + '/index.html — ' + kb + ' КБ, збірка ' + today + ' (' + buildId + ')');
}

build();
