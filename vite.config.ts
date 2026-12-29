import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** Writes dist/sw.js with a precache list of everything the build produced. */
function serviceWorker(): Plugin {
  return {
    name: 'flex-tracker-service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const template = readFileSync('src/sw.js', 'utf8');
      const hash = createHash('sha256').update(template);
      const files: string[] = [];
      for (const [name, output] of Object.entries(bundle)) {
        files.push(name);
        hash.update(name).update(output.type === 'chunk' ? output.code : output.source);
      }
      for (const name of readdirSync('public')) {
        files.push(name);
        hash.update(name).update(readFileSync(`public/${name}`));
      }
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template
          .replace('__VERSION__', hash.digest('hex').slice(0, 12))
          .replace('__FILES__', JSON.stringify(files.sort().map((f) => `./${f}`))),
      });
    },
  };
}

export default defineConfig({
  // Relative URLs, so the build works under any GitHub Pages repo path.
  base: './',
  plugins: [serviceWorker()],
});
