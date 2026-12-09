import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Geliştirmede /api isteklerini Express sunucusuna yönlendir (aynı origin → çerez çalışır)
    proxy: { '/api': { target: 'http://localhost:3001', changeOrigin: false } },
  },
});
