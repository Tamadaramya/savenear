import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const proxy = { target: 'http://localhost:5000' };

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, host: true, proxy: { '/api': proxy, '/uploads': proxy } },
  build: { chunkSizeWarningLimit: 700 },
});
