import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const meta = (name) => (new RegExp(`<meta (?:name|property)="${name}" content="([^"]+)"`).exec(html) || [])[1];

test('a shared link has a description and a preview picture that is published with the game', () => {
  for (const n of ['description', 'og:title', 'og:description', 'og:url', 'og:image', 'twitter:card', 'twitter:image']) assert.ok(meta(n), 'no ' + n);
  assert.match(meta('og:image'), /^https:\/\/.+\/og\.jpg$/);                 // previews need a full address
  assert.equal(meta('twitter:image'), meta('og:image'));
  assert.ok(existsSync('public/og.jpg'));
});
