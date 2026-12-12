export const CATS = [
  'อาหาร/เครื่องดื่ม',
  'ช้อปปิ้ง',
  'เดินทาง',
  'บิล/ค่าบริการ',
  'ที่พัก/ค่าเช่า',
  'สุขภาพ',
  'บันเทิง',
  'การศึกษา',
  'โอนให้บุคคล',
  'ลงทุน/ออม',
  'อื่นๆ',
] as const

export type Category = (typeof CATS)[number]

export const CAT_COLORS: Record<Category, string> = {
  'อาหาร/เครื่องดื่ม': '#ffc94d',
  'ช้อปปิ้ง': '#ffa96b',
  'เดินทาง': '#8fcfee',
  'บิล/ค่าบริการ': '#c6a6f0',
  'ที่พัก/ค่าเช่า': '#9ed68a',
  'สุขภาพ': '#ff9b8f',
  'บันเทิง': '#f2df6b',
  'การศึกษา': '#7fd6c9',
  'โอนให้บุคคล': '#cfc2a0',
  'ลงทุน/ออม': '#a9bdf5',
  'อื่นๆ': '#f2b2c9',
}

/** slip = นับได้, notslip = ไม่ใช่สลิป, dup = สลิปซ้ำ */
export type Kind = 'slip' | 'notslip' | 'dup'

export interface Slip {
  key: string
  src?: string
  file?: string
  thumb?: string
  added: number
  kind: Kind
  exclude: boolean
  amount: number
  fee: number
  date: string // YYYY-MM-DD (ค.ศ.)
  time: string // HH:MM
  fromName: string
  fromBank: string
  toName: string
  toBank: string
  ref: string
  memo: string
  category: Category
  rawText?: string
  demo?: boolean
}

export interface Settings {
  apiKey: string
  baseUrl: string
  ocrModel: string
  textModel: string
}

export const DEFAULT_SETTINGS: Settings = {
  apiKey: '',
  baseUrl: '/typhoon/v1',
  ocrModel: 'typhoon-ocr',
  textModel: 'typhoon-v2.5-30b-a3b-instruct',
}
