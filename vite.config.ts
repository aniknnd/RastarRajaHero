import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    // Serve the app under /bikeracingnnd (dev + build), e.g. http://127.0.0.1:3005/bikeracingnnd
    base: '/bikeracingnnd/',
    plugins: [
      {
        // Redirect the slash-less base URL to the trailing-slash form in dev.
        name: 'redirect-base-no-slash',
        configureServer(server): void {
          server.middlewares.use((req, _res, next) => {
            if (req.url === '/bikeracingnnd') {
              req.url = '/bikeracingnnd/';
            }
            next();
          });
        },
      },
      {
        // Dev only: print signed-in rider identifiers into the npm run dev
        // terminal. Production builds have no server endpoint and never log.
        name: 'dta-dev-user-log',
        configureServer(server): void {
          const logPath = '/bikeracingnnd/__dta_user_log';
          server.middlewares.use(logPath, (req, res, next) => {
            if (req.method !== 'POST') {
              next();
              return;
            }
            let body = '';
            req.on('data', (chunk: string | Buffer) => {
              body += chunk.toString();
              if (body.length > 8192) req.destroy();
            });
            req.on('end', () => {
              try {
                const data = JSON.parse(body) as {
                  event?: string;
                  name?: string;
                  email?: string;
                  id?: string;
                  phone?: string | null;
                  picture?: string | null;
                };
                console.log(
                  `\n[Google login] ${data.event ?? 'sign-in'} @ ${new Date().toLocaleTimeString()}\n` +
                    `  Name  : ${data.name ?? '-'}\n` +
                    `  Email : ${data.email ?? '-'}\n` +
                    `  Phone : ${data.phone ?? '(none)'}\n` +
                    `  Google ID: ${data.id ?? '-'}\n` +
                    `  Avatar: ${data.picture ?? '(none)'}\n`
                );
              } catch {
                // Ignore malformed dev requests.
              }
              res.statusCode = 204;
              res.end();
            });
          });
        },
      },
      react(),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        '@': import.meta.dirname,
      },
    },
    build: {
      // The engine is intentionally fetched by App.tsx's dynamic import, not
      // preloaded in <head>. Otherwise its ~276 kB gzip would compete with the
      // menu's own JS/CSS/cover photo for bandwidth on first load.
      modulePreload: false,
      chunkSizeWarningLimit: 1300,
      rollupOptions: {
        output: {
          // Keep the entire 3D engine (Three.js + world/texture/model code) in
          // the chunk that App.tsx imports dynamically, so it is fetched and
          // evaluated only after the first paint. types.ts stays with the UI
          // because both the menu and the engine need it.
          manualChunks(id: string): string | undefined {
            if (!id.includes('node_modules')) {
              if (id.includes('/src/game/') && !id.includes('/src/game/types.ts')) return 'engine';
              return undefined;
            }
            if (id.includes('/three/')) return 'engine';
            return undefined;
          },
        },
      },
    },
    server: {
      port: 3005,
      host: true,
      // Forward /api/* to the standalone JSON API (npm run api, default :8787)
      // so the browser calls same-origin paths with no CORS setup.
      proxy: {
        '/api': {
          target: process.env.API_PROXY_TARGET || 'http://127.0.0.1:8787',
          changeOrigin: true,
        },
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
