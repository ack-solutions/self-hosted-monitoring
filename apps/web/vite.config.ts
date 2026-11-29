import react from '@vitejs/plugin-react';
import { defaultClientConditions, defineConfig } from 'vite';

const apiTarget = process.env['VITE_API_PROXY_TARGET'] ?? 'http://127.0.0.1:4001';

export default defineConfig({
  plugins: [react()],
  resolve: {
    conditions: ['@shm/source', ...defaultClientConditions],
  },
  server: {
    port: 4000,
    strictPort: true,
    proxy: { '/api': { target: apiTarget, changeOrigin: false } },
  },
  preview: {
    port: 4173,
    strictPort: true,
    proxy: { '/api': { target: apiTarget, changeOrigin: false } },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    assetsInlineLimit: (file) => (/\.(woff2?|ttf|otf)$/.test(file) ? false : undefined),
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('@mui/x-charts') || id.includes('d3-')) return 'charts';
          if (id.includes('@mui/') || id.includes('@emotion/')) return 'mui';
          if (id.includes('node_modules')) return 'vendor';
          return undefined;
        },
      },
    },
  },
});
