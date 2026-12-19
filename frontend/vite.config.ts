import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En desarrollo, /api se envía al backend local (puerto 3001).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, host: true, proxy: { '/api': 'http://localhost:3001' } },
});
