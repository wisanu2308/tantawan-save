/// <reference types="vite/client" />
/** true เมื่อรัน npm run dev และมี TYPHOON_API_KEY ใน .env (ตัว key เองไม่ถูกส่งมาที่เบราว์เซอร์) */
declare const __ENV_KEY__: boolean
interface ImportMetaEnv {
  readonly VITE_PREVIEW?: string
}
