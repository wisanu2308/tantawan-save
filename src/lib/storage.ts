import { createStore, del, entries, set } from 'idb-keyval'
import { DEFAULT_SETTINGS, type Settings, type Slip } from './types'

// สลิปเก็บใน IndexedDB ของเครื่อง (รองรับรูปย่อหลายร้อยใบได้สบาย)
const store = createStore('kraphuk-slip', 'slips')

export async function loadSlips(): Promise<Slip[]> {
  const all = await entries<string, Slip>(store)
  return all.map(([, v]) => v)
}
export const saveSlip = (s: Slip) => set(s.key, s, store)
export const deleteSlip = (key: string) => del(key, store)

// รูปของสลิปที่ผู้ใช้ลบแล้ว (เก็บทั้ง key และ src) โฟลเดอร์ที่ล็อกไว้จะได้ไม่อ่านกลับเข้ามาเอง
const DELETED_KEY = 'kraphuk-deleted'
export function loadDeleted(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(DELETED_KEY) || '[]'))
  } catch {
    return new Set()
  }
}
export function rememberDeleted(...ids: (string | undefined)[]) {
  try {
    const all = loadDeleted()
    for (const id of ids) if (id) all.add(id)
    localStorage.setItem(DELETED_KEY, JSON.stringify([...all]))
  } catch {
    /* โหมดส่วนตัวบางเบราว์เซอร์เขียนไม่ได้ */
  }
}

// การตั้งค่าและ API key เก็บใน localStorage ของเครื่องนี้เท่านั้น
const SETTINGS_KEY = 'kraphuk-settings'
export function loadSettings(): Settings {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') }
  } catch {
    return DEFAULT_SETTINGS
  }
}
export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
  } catch {
    /* โหมดส่วนตัวบางเบราว์เซอร์เขียนไม่ได้ */
  }
}
