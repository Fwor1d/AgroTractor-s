import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const proxy = { '/api': { target: process.env.AGRO_API_TARGET || 'http://127.0.0.1:8001' } };

export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? './' : '/',
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
}));
