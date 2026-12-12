import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
// Цель прокси /api: по умолчанию локальный бэкенд (127.0.0.1:3001),
// в Docker задаётся через VITE_API_PROXY_TARGET (http://backend:3001).
const apiProxyTarget = process.env.VITE_API_PROXY_TARGET ?? 'http://127.0.0.1:3001';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
    proxy: {
      '/api': {
        // 127.0.0.1 вместо localhost: на Windows localhost может резолвиться
        // в ::1 и давать EACCES при проксировании.
        target: apiProxyTarget,
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
