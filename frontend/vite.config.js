import fs from 'fs';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function demoNoIndexPlugin(isDemoBuild) {
  let outDir = path.resolve(process.cwd(), 'dist');

  return {
    name: 'paola-demo-noindex',
    configResolved(resolvedConfig) {
      outDir = path.resolve(resolvedConfig.root, resolvedConfig.build.outDir || 'dist');
    },
    transformIndexHtml(html) {
      if (!isDemoBuild) return html;
      const noIndexMeta = '<meta name="robots" content="noindex, nofollow" />';
      if (/<meta\s+name=["']robots["'][^>]*>/i.test(html)) {
        return html.replace(/<meta\s+name=["']robots["'][^>]*>/i, noIndexMeta);
      }
      return html.replace('</head>', `    ${noIndexMeta}\n  </head>`);
    },
    configureServer(server) {
      if (!isDemoBuild) return;
      server.middlewares.use((req, res, next) => {
        const cleanUrl = (req.url || '').split('?')[0];
        if (cleanUrl === '/robots.txt') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('User-agent: *\nDisallow: /\n');
          return;
        }
        if (cleanUrl === '/sitemap.xml') {
          res.statusCode = 404;
          res.end('Not found in demo mode');
          return;
        }
        next();
      });
    },
    closeBundle() {
      if (!isDemoBuild) return;
      try {
        if (fs.existsSync(outDir)) {
          fs.writeFileSync(path.join(outDir, 'robots.txt'), 'User-agent: *\nDisallow: /\n', 'utf-8');
          fs.rmSync(path.join(outDir, 'sitemap.xml'), { force: true });
        }
      } catch (err) {
        console.warn('[paola-demo-noindex] Error actualizando artefactos de demo:', err.message);
      }
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const rawDemoFlag =
    process.env.VITE_DEMO_MODE !== undefined ? process.env.VITE_DEMO_MODE : env.VITE_DEMO_MODE;
  const isDemoBuild = String(rawDemoFlag || '').toLowerCase() === 'true';

  return {
    plugins: [react(), demoNoIndexPlugin(isDemoBuild)],
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom', 'react-router-dom', 'axios'],
            icons: ['react-icons/fi'],
          },
        },
      },
    },
    server: {
      proxy: {
        '/api': {
          target: 'http://localhost:3001',
          changeOrigin: true,
        },
        '/uploads': {
          target: 'http://localhost:3001',
          changeOrigin: true,
        },
      },
    },
  };
});
