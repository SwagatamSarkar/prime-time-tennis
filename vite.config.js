import { defineConfig } from 'vite';
// Relative asset paths so the build works from any folder (GitHub Pages project sites included).
// __BUILD__ is the version in package.json, so the build the game shows and puts in share links cannot drift from it.
import pkg from './package.json' with { type: 'json' };
export default defineConfig({ base: './', define: { __BUILD__: JSON.stringify(pkg.version) } });
