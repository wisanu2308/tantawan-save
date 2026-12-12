import { currentMonth } from './format'
import type { Category, Slip } from './types'

// ข้อมูลตัวอย่าง แสดงเฉพาะตอนยังไม่มีสลิปเลย ไม่ถูกบันทึก
const rows: [number, string, Category, number, string?][] = [
  [1, 'นาย สมชาย ใจดี', 'ที่พัก/ค่าเช่า', 6500, 'ค่าห้อง'],
  [2, '7-ELEVEN', 'อาหาร/เครื่องดื่ม', 129],
  [3, 'การไฟฟ้านครหลวง', 'บิล/ค่าบริการ', 1284.5],
  [4, 'GRAB', 'เดินทาง', 186],
  [5, 'ร้านข้าวมันไก่ป้าแดง', 'อาหาร/เครื่องดื่ม', 60],
  [6, 'AIS', 'บิล/ค่าบริการ', 599],
  [8, 'SHOPEE PAY', 'ช้อปปิ้ง', 842],
  [9, 'น.ส. มณี ศรีสุข', 'โอนให้บุคคล', 500, 'คืนค่าข้าว'],
  [11, 'BTS', 'เดินทาง', 300],
  [12, 'ร้านกาแฟ Ari', 'อาหาร/เครื่องดื่ม', 95],
  [12, 'โรงพยาบาลกรุงเทพ', 'สุขภาพ', 1450],
]

export const DEMO: Slip[] = rows.map(([d, toName, category, amount, memo], i) => ({
  key: 'demo' + i,
  kind: 'slip',
  demo: true,
  exclude: false,
  added: 0,
  amount,
  fee: 0,
  date: `${currentMonth}-${String(d).padStart(2, '0')}`,
  time: '12:00',
  fromName: '',
  fromBank: '',
  toName,
  toBank: '',
  ref: '',
  memo: memo ?? '',
  category,
}))
