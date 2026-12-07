/* Завантажує дані курсу (data/*.js) у пісочницю Node і повертає COURSE та список файлів у порядку збірки. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

function dataFiles() {
  const files = [path.join(ROOT, 'data', 'topics.js')];
  const ctx = run(files);
  const topics = ctx.COURSE.topics.slice().sort((a, b) => a.order - b.order);
  for (const t of topics) {
    for (const kind of ['theory', 'questions']) {
      const f = path.join(ROOT, 'data', kind, t.id + '.js');
      if (fs.existsSync(f)) files.push(f);
    }
  }
  // Файли, яких немає в topics.js, теж підхоплюємо — валідатор про них повідомить.
  for (const kind of ['theory', 'questions']) {
    const dir = path.join(ROOT, 'data', kind);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir).sort()) {
      const f = path.join(dir, name);
      if (name.endsWith('.js') && files.indexOf(f) < 0) files.push(f);
    }
  }
  // Словник, дієслова, тест рівня та історія — окремі файли поза темами.
  for (const name of ['verbs', 'vocab', 'placement', 'story']) {
    const f = path.join(ROOT, 'data', name + '.js');
    if (fs.existsSync(f)) files.push(f);
  }
  return files;
}

function run(files) {
  const ctx = { console };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of files) {
    vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: path.relative(ROOT, f) });
  }
  return ctx;
}

function load() {
  const files = dataFiles();
  const ctx = run(files);
  return { COURSE: ctx.COURSE, files };
}

module.exports = { ROOT, load, dataFiles };
