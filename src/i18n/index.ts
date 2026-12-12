import i18n, { type ParseKeys } from 'i18next'
import { initReactI18next } from 'react-i18next'
import { en } from './en'
import { th } from './th'

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: { translation: typeof th }
  }
}

export type Lang = 'th' | 'en'
const LANG_KEY = 'kraphuk-lang'

function savedLang(): Lang {
  try {
    return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'th'
  } catch {
    return 'th'
  }
}

i18n.on('languageChanged', (l) => {
  document.documentElement.lang = l
  document.title = i18n.t('app.name')
})

i18n.use(initReactI18next).init({
  resources: { th: { translation: th }, en: { translation: en } },
  lng: savedLang(),
  fallbackLng: 'th',
  initAsync: false,
  interpolation: { escapeValue: false }, // React escape ให้อยู่แล้ว
})

export function setLang(l: Lang) {
  i18n.changeLanguage(l)
  try {
    localStorage.setItem(LANG_KEY, l)
  } catch {
    /* โหมดส่วนตัวบางเบราว์เซอร์เขียนไม่ได้ */
  }
}

/** ใช้กับ Intl: ไทยได้ปี พ.ศ. อังกฤษได้ปี ค.ศ. */
export const locale = () => (i18n.language === 'en' ? 'en-GB' : 'th-TH')

/** ข้อความที่เก็บใน state: เก็บเป็น key แล้วแปลตอนแสดง สลับภาษาแล้วข้อความจึงเปลี่ยนตาม */
export type Msg = { key: ParseKeys; params?: Record<string, string | number> } | { text: string }

export const msgText = (m: Msg): string =>
  'text' in m ? m.text : (i18n.t as unknown as (k: string, p?: object) => string)(m.key, m.params)

export class AppError extends Error {
  msg: Msg
  constructor(msg: Msg) {
    super('text' in msg ? msg.text : msg.key)
    this.msg = msg
  }
}

export const errorMsg = (e: unknown): Msg => (e instanceof AppError ? e.msg : { text: (e as Error).message })

export default i18n
