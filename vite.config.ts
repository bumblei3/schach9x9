import { defineConfig, type Plugin } from 'vite';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * Größer als das geht nicht in den Precache: das 3D-Modul (three.js) wird erst
 * bei aktiviertem 3D-Modus geladen und ist allein 595 KiB. Alles andere gehört
 * in den Offline-Shell.
 */
const MAX_PRECACHE_BYTES = 256 * 1024;

/**
 * Fills `BUILD_PRECACHE` in the shipped service worker with the asset URLs this
 * build actually emitted.
 *
 * `public/service-worker.js` is copied verbatim into `dist/`, so a hardcoded
 * precache list would go stale on every content-hash change. Reading the emitted
 * `dist/` directory keeps the worker's install step in sync with the bundle
 * without pulling in a PWA plugin.
 */
function injectServiceWorkerPrecache(): Plugin {
  return {
    name: 'schach9x9-sw-precache',
    apply: 'build',
    enforce: 'post',
    closeBundle() {
      const distDir = resolve(__dirname, 'dist');
      const swPath = join(distDir, 'service-worker.js');

      // Rekursiv: `assets/` wurde früher einzeln behandelt, `fonts/` (die
      // selbst gehostete Outfit) wäre mit einer flachen Liste außen vor
      // geblieben — und dann offline ohne Schrift. Alles, was nicht der
      // Service Worker selbst ist, gehört in den Offline-Shell.
      const walk = (dir: string, prefix: string): string[] => {
        const found: string[] = [];
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
          if (entry.name === 'service-worker.js') continue;
          const relative = `${prefix}${entry.name}`;
          if (entry.isDirectory()) {
            found.push(...walk(join(dir, entry.name), `${relative}/`));
            continue;
          }
          if (!/\.(js|css|json|png|woff2)$/i.test(entry.name)) continue;
          if (statSync(join(dir, entry.name)).size > MAX_PRECACHE_BYTES) continue;
          found.push(`./${relative}`);
        }
        return found;
      };
      const urls = walk(distDir, '');

      // Direkt lesen statt existsSync + readFileSync: CodeQL meldet sonst eine
      // Race zwischen "existiert die Datei?" und "schreibe sie".
      let worker: string;
      try {
        worker = readFileSync(swPath, 'utf8');
      } catch {
        return; // kein Worker in dist/ — nichts zu injizieren
      }
      const marker = 'const BUILD_PRECACHE = [];';
      if (!worker.includes(marker)) return;

      const unique = [...new Set(urls)].sort();
      const list = unique.map(url => `  '${url}'`).join(',\n');
      writeFileSync(swPath, worker.replace(marker, `const BUILD_PRECACHE = [\n${list},\n];`));
    },
  };
}

/**
 * Schlankt das ausgelieferte HTML ab, ohne das Rendering zu ändern:
 * Whitespace-Zeichenfolgen zwischen zwei Tags kollabieren nur, wenn
 * mindestens eine Seite ein Block-Element ist — dort entfernt der Browser
 * den Leerraum ohnehin (Blockgrenzen). Zwischen Inline-Elementen
 * (Buttons, Spans) bleibt alles stehen. Script-/Style-Inhalte werden
 * nicht angefasst. Gemessen (Lighthouse lokal, 5 Läufe): HTML 83,7 →
 * 73,1 KiB, FCP-Median 1,35 s → 1,20 s (5/5 Läufe konstant vor und nach,
 * tools/lighthouse-local.mjs). Bytes gesamt 693 → 683 KiB.
 */
const BLOCK_TAGS = new Set([
  'address',
  'article',
  'aside',
  'blockquote',
  'body',
  'caption',
  'colgroup',
  'dd',
  'details',
  'div',
  'dl',
  'dt',
  'fieldset',
  'figcaption',
  'figure',
  'footer',
  'form',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'head',
  'header',
  'hr',
  'html',
  'li',
  'main',
  'nav',
  'ol',
  'p',
  'section',
  'table',
  'tbody',
  'td',
  'tfoot',
  'th',
  'thead',
  'title',
  'tr',
  'ul',
]);

function minifyHtml(): Plugin {
  return {
    name: 'schach9x9-html-minify',
    apply: 'build',
    transformIndexHtml(html: string): string {
      // Kommentare per Hand-Scan entfernen (kein Regex-Replace — CodeQL
      // meldet das als unvollstaendige Multi-Char-Sanitisierung).
      const stripComments = (segment: string): string => {
        let out = '';
        let rest = segment;
        for (;;) {
          const start = rest.indexOf('<!--');
          if (start === -1) {
            out += rest;
            break;
          }
          const end = rest.indexOf('-->', start + 4);
          if (end === -1) {
            out += rest;
            break;
          }
          out += rest.slice(0, start);
          rest = rest.slice(end + 3);
        }
        return out;
      };
      const collapseSegment = (segment: string): string =>
        stripComments(segment).replace(
          /(<\/?([a-zA-Z][\w-]*)(?:[^>"']|"[^"]*"|'[^']*')*>)\s+<(\/?)([a-zA-Z][\w-]*)/g,
          (match, prevTag: string, prevName: string, nextSlash: string, nextName: string) =>
            BLOCK_TAGS.has(prevName.toLowerCase()) || BLOCK_TAGS.has(nextName.toLowerCase())
              ? `${prevTag}<${nextSlash}${nextName}`
              : match
        );
      // Script-/Style-Bloecke unveraendert durchreichen (deren Inhalte sind
      // Code bzw. CSS, kein Markup — ein Tag-artiges Muster darin ist Text).
      // Manueller Scan statt Backreference-Regex (CodeQL).
      let out = '';
      let rest = html;
      for (;;) {
        const open = /<(script|style)\b[^>]*>/i.exec(rest);
        if (!open) {
          out += collapseSegment(rest);
          break;
        }
        out += collapseSegment(rest.slice(0, open.index));
        const tag = open[1].toLowerCase();
        const closeIdx = rest.toLowerCase().indexOf(`</${tag}>`, open.index + open[0].length);
        if (closeIdx === -1) {
          out += rest.slice(open.index);
          break;
        }
        const end = closeIdx + tag.length + 3;
        out += rest.slice(open.index, end);
        rest = rest.slice(end);
      }
      return out;
    },
  };
}

export default defineConfig({
  base: './',
  publicDir: 'public',
  worker: {
    format: 'es',
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './js'),
    },
  },
  plugins: [minifyHtml(), injectServiceWorkerPrecache()],
});
