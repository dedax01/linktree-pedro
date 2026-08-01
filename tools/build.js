/**
 * build.js — gera as duas saídas a partir de src/template.html
 *
 *   index.html    documento completo e autossuficiente (abre direto no navegador,
 *                 faz deploy em qualquer host estático)
 *   preview.html  só <style> + conteúdo do <body>, para publicar como Artifact
 *                 (o Artifact injeta o próprio doctype/head/body)
 *
 * As fontes entram aqui, em base64 — o CSP do Artifact bloqueia CDN de fontes,
 * e um <link> que falha em silêncio é pior do que um arquivo maior.
 *
 *   node tools/build.js
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const p = (...s) => path.join(ROOT, ...s);

const FONTS = {
  __FONT_DISPLAY__: 'assets/fonts/InstrumentSans-latin.woff2',
  __FONT_BODY__:    'assets/fonts/Manrope-latin.woff2'
};

function slice(src, tag) {
  const open = `<!--#${tag}-->`;
  const close = `<!--/#${tag}-->`;
  const a = src.indexOf(open);
  const b = src.indexOf(close);
  if (a === -1 || b === -1) throw new Error(`marcador #${tag} não encontrado no template`);
  return src.slice(a + open.length, b).trim();
}

function build() {
  let src = fs.readFileSync(p('src/template.html'), 'utf8');

  for (const [token, rel] of Object.entries(FONTS)) {
    const file = p(rel);
    if (!fs.existsSync(file)) throw new Error(`fonte ausente: ${rel}`);
    const b64 = fs.readFileSync(file).toString('base64');
    if (!src.includes(token)) throw new Error(`token ${token} não encontrado no template`);
    src = src.split(token).join(b64);
  }

  const style = slice(src, 'STYLE');
  const app = slice(src, 'APP');

  fs.writeFileSync(p('index.html'), src, 'utf8');
  fs.writeFileSync(p('preview.html'), `${style}\n\n${app}\n`, 'utf8');

  const kb = f => (fs.statSync(p(f)).size / 1024).toFixed(1) + ' KB';
  console.log(`index.html    ${kb('index.html')}`);
  console.log(`preview.html  ${kb('preview.html')}`);
}

build();
