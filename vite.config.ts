import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://vitejs.dev/config/
export default defineConfig({
  root: __dirname,
  plugins: [react()],
  server: {
    port: 3000,
    open: false,
    proxy: {
      '/api': {
        target: process.env.TRUSTMESH_API_TARGET || 'http://127.0.0.1:8766',
        changeOrigin: true,
        configure(proxy) {
          proxy.on('proxyReq', (upstream, _request, response) => {
            // A complete GET can lose its downstream while waiting for headers or a body.
            const closeUpstream = () => {
              if (!response.writableFinished) upstream.destroy();
            };
            if (response.destroyed) closeUpstream();
            else response.once('close', closeUpstream);
          });
        },
      },
    },
    watch: {
      ignored: ['**/reserach/**', '**/node_modules/**', '**/.git/**', '**/dist/**'],
    },
  },
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
  },
});
