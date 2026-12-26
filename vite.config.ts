import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  // Relative paths, so the build works on any host: at a domain root or in a subfolder (GitHub Pages)
  base: './',
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/ws': { target: 'ws://localhost:3001', ws: true },
      '/health': { target: 'http://localhost:3001' },
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
