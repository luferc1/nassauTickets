import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// O frontend consome a API do backend (porta 3001) por meio do proxy /api.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
});
