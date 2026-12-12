import i18n, { locale } from '../i18n'
import type { Slip } from './types'

const money = new Intl.NumberFormat('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const baht = (v: number) => '฿' + money.format(v || 0)

const now = new Date()
export const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
export const today = now

export function monthLabel(m: string, long = false) {
  const [y, mo] = m.split('-').map(Number)
  return new Date(y, mo - 1, 1).toLocaleDateString(locale(), { month: long ? 'long' : 'short', year: 'numeric' })
}

export function dateLabel(s: Pick<Slip, 'date' | 'time'>) {
  if (!s.date) return ''
  const d = new Date(s.date + 'T00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'short' })
  return s.time ? `${d} · ${s.time}` : d
}

// ข้อมูลเก่าเก็บคำว่า "ไม่ทราบผู้รับ" ไว้ในชื่อ ข้อมูลใหม่เก็บเป็นค่าว่าง
export const payee = (s: Slip) =>
  !s.toName || s.toName === 'ไม่ทราบผู้รับ' ? i18n.t('app.unknownPayee') : s.toName

export const cost = (s: Slip) => s.amount + (s.fee || 0)

export function toNumber(v: unknown) {
  const n = Number(String(v ?? '').replace(/[^0-9.-]/g, ''))
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0
}

export function normDate(v: unknown) {
  const m = String(v ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return ''
  let y = +m[1]
  if (y > 2400) y -= 543
  // วันที่ที่ไม่มีจริง (เช่น 2026-00-00 หรือ 31 ก.พ.) ถือว่าไม่มีวันที่
  const d = new Date(Date.UTC(y, +m[2] - 1, +m[3]))
  if (y < 2000 || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return ''
  return `${y}-${m[2]}-${m[3]}`
}

/** เช็กว่าวันและปีมีอยู่ในข้อความบนสลิปจริง กันโมเดลแต่งวันที่ขึ้นมาเอง */
export function dateInText(date: string, text: string) {
  if (!date) return false
  const arabic = text.replace(/[๐-๙]/g, (c) => String(c.charCodeAt(0) - 0x0e50))
  const nums = new Set((arabic.match(/\d+/g) ?? []).map(Number))
  const [y, , d] = date.split('-').map(Number)
  return nums.has(d) && [y, y + 543, y % 100, (y + 543) % 100].some((n) => nums.has(n))
}
