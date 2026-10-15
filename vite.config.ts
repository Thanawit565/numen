import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * นโยบายความปลอดภัยของหน้าเว็บ (ใช้เฉพาะตอน build/production — dev ต้องใช้ websocket ของ HMR)
 * connect-src 'none' = JavaScript ของหน้านี้ส่งคำขอเครือข่ายไม่ได้เลย (fetch/XHR/beacon/WebSocket)
 * จึงรับประกันโดยเบราว์เซอร์ว่าเบอร์ไม่ออกจากเครื่อง ถ้าจะเพิ่ม analytics ต้องมาแก้ที่นี่อย่างตั้งใจ
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

function cspPlugin(): Plugin {
  return {
    name: 'numen-csp',
    apply: 'build',
    transformIndexHtml() {
      return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }];
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), cspPlugin()],
  build: { target: 'es2022' },
});
