import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const proxy = { target: 'https://savenear-backend.onrender.com' }; // Host header is preserved so upload URLs work on your phone too

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, host: true, proxy: { '/api': proxy, '/uploads': proxy } },
  build: { chunkSizeWarningLimit: 700 },
});
