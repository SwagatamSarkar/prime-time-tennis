import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8'), man = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'));
const size = (f) => { const b = readFileSync(f); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`; };     // a PNG's width and height

test('the manifest is linked, works from any folder and names icons of the sizes it says', () => {
  assert.match(html, /<link rel="manifest" href="\/manifest\.webmanifest"/);
  for (const k of ['start_url', 'scope', 'id']) assert.equal(man[k], './', k);
  assert.equal(man.display, 'standalone');
  for (const i of man.icons) { assert.ok(!i.src.startsWith('/'), i.src); assert.equal(size('public/' + i.src), i.sizes, i.src); }
  assert.ok(man.icons.some((i) => i.purpose === 'maskable'));
  assert.ok(existsSync('public/icons/apple-touch-icon.png'));
});
test('the service worker only touches its own caches: other games share the origin', () => {
  const sw = readFileSync('src/sw.template.js', 'utf8');
  assert.match(sw, /const CACHE = 'tennis-__HASH__'/);
  assert.match(sw, /k\.startsWith\('tennis-'\) && k !== CACHE/);
  assert.equal(sw.split('__FILES__').length, 2); assert.equal(sw.split('__HASH__').length, 2);
});
