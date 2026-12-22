import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';

const root = new URL('..', import.meta.url).pathname;
test('every REQUIRED path of the service worker exists in public (or is built)', () => {
  const sw = readFileSync(`${root}public/sw.js`, 'utf8'); const block = sw.slice(sw.indexOf('const REQUIRED'), sw.indexOf('const OPTIONAL'));
  for (const m of block.matchAll(/'(\/[^']*)'/g)) { const p = m[1]; if (p === '/' || p === '/index.html') continue; assert.ok(existsSync(`${root}public${p}`), `${p} is missing`); }
});
test('the three font files exist with their licence texts, and no Fredoka remains', () => {
  for (const f of ['shippori-mincho-700.woff2', 'andika-400.woff2', 'andika-700.woff2', 'OFL-shippori-mincho.txt', 'OFL-andika.txt']) assert.ok(existsSync(`${root}public/fonts/${f}`), f);
  assert.ok(!existsSync(`${root}public/fonts/fredoka-700.woff2`));
  const walk = (p, out = []) => { for (const n of readdirSync(p)) { if (n === 'voice' || n.startsWith('.')) continue; const q = `${p}/${n}`; if (statSync(q).isDirectory()) walk(q, out); else if (/\.(js|css|html|json|webmanifest|svg)$/.test(n)) out.push(q); } return out; };
  for (const f of [...walk(`${root}src`), ...walk(`${root}public`)]) assert.ok(!/fredoka/i.test(readFileSync(f, 'utf8')), `${f} mentions Fredoka`);
});
test('the dist has every REQUIRED asset after a build', { skip: !existsSync(`${root}dist/sw.js`) }, () => {
  const sw = readFileSync(`${root}dist/sw.js`, 'utf8'); const block = sw.slice(sw.indexOf('const REQUIRED'), sw.indexOf('const OPTIONAL'));
  for (const m of block.matchAll(/'(\/[^']*)'/g)) { const p = m[1]; if (p === '/' || p === '/index.html') continue; assert.ok(existsSync(`${root}dist${p}`), `${p} is missing from dist`); }
});
