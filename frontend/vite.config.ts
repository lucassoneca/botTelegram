import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// No desenvolvimento, tudo que começa com /api vai para o backend.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5186,
    proxy: { '/api': process.env.API_URL || 'http://localhost:8086' },
  },
});
