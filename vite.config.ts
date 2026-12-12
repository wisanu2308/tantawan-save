import { defineConfig, loadEnv, type ProxyOptions } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// เรียก Typhoon ผ่าน /typhoon บนโดเมนเดียวกัน เพื่อไม่ติด CORS
const typhoon: ProxyOptions = {
  target: 'https://api.opentyphoon.ai',
  changeOrigin: true,
  rewrite: (p) => p.replace(/^\/typhoon/, ''),
}

export default defineConfig(({ command, mode, isPreview }) => {
  // ใช้ key จาก .env เฉพาะตอน npm run dev โดยเติมที่พร็อกซี key จึงไม่ไปถึงเบราว์เซอร์หรือไฟล์ build
  const envKey = command === 'serve' && !isPreview ? loadEnv(mode, '.', 'TYPHOON_').TYPHOON_API_KEY : ''
  return {
    plugins: [react(), tailwindcss()],
    define: { __ENV_KEY__: JSON.stringify(!!envKey) },
    server: {
      host: true,
      proxy: {
        '/typhoon': {
          ...typhoon,
          configure: (proxy) => {
            proxy.on('proxyReq', (out, req) => {
              // key ที่ผู้ใช้กรอกในหน้าตั้งค่ามาก่อนเสมอ
              if (envKey && !req.headers.authorization) out.setHeader('Authorization', `Bearer ${envKey}`)
            })
          },
        },
      },
    },
    preview: { host: true, proxy: { '/typhoon': typhoon } },
  }
})
