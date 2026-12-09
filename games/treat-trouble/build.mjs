// Builds the game into one self-contained file: games/treat-trouble/index.html
// (works when opened straight from disk, on any static host, and as a claude.ai artifact).
//   npm install && npm run build
import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const MARKER = '<!--INJECT:SCRIPT-->';

const result = await build({
  entryPoints: [join(here, 'src/main.js')],
  bundle: true,
  format: 'iife',
  minify: true,
  target: ['es2020'],
  write: false,
  legalComments: 'eof',
  logLevel: 'warning',
});

// Keep the HTML parser from ending the inline script early.
const js = result.outputFiles[0].text
  .replace(/<\/script/gi, '<\\/script')
  .replace(/<!--/g, '<\\!--');

const template = await readFile(join(here, 'src/index.template.html'), 'utf8');
if (!template.includes(MARKER)) throw new Error(`Template is missing ${MARKER}`);
const html = template.replace(MARKER, () => `<script>\n${js}</script>`);

await writeFile(join(here, 'index.html'), html);
console.log(`index.html written (${(html.length / 1024).toFixed(0)} KB)`);
