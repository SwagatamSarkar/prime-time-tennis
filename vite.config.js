import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
// Relative asset paths so the build works from any folder (GitHub Pages project sites included).
// __BUILD__ is the version in package.json, so the build the game shows and puts in share links cannot drift from it.
import pkg from './package.json' with { type: 'json' };

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
/** The link preview and the credits are not needed to play. */
const NOT_CACHED = ['public/og.jpg', 'public/assets/CREDITS.md'];

/** Writes dist/sw.js from src/sw.template.js: every file of the build, so the game plays with no connection (slice 4.1). */
function offline() {
  return {
    name: 'tennis-offline', apply: 'build', enforce: 'post',
    generateBundle(_, bundle) {
      const hash = createHash('sha256'), files = [];
      for (const [name, out] of Object.entries(bundle)) { files.push('./' + name); hash.update(name).update(out.type === 'chunk' ? out.code : out.source); }
      for (const f of walk('public').map((p) => p.split('\\').join('/')).filter((p) => !NOT_CACHED.includes(p))) { files.push('./' + f.slice('public/'.length)); hash.update(f).update(readFileSync(f)); }
      if (!files.includes('./index.html')) this.error('the offline cache has no index.html');
      const template = readFileSync('src/sw.template.js', 'utf8');
      const source = template.replace('__HASH__', hash.update(template).digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(files.sort()));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({ base: './', define: { __BUILD__: JSON.stringify(pkg.version) }, plugins: [offline()] });
