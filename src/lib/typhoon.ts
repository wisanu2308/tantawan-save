import { AppError, type Msg } from '../i18n'
import { CATS, type Settings } from './types'

export class TyphoonError extends AppError {
  status?: number
  retryAfter?: number
  constructor(msg: Msg, status?: number, retryAfter?: number) {
    super(msg)
    this.status = status
    this.retryAfter = retryAfter
  }
}

async function call(s: Settings, path: string, body?: unknown): Promise<any> {
  let r: Response
  try {
    r = await fetch(`${s.baseUrl.replace(/\/$/, '')}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        ...(s.apiKey ? { Authorization: `Bearer ${s.apiKey}` } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new TyphoonError({ key: 'error.network' })
  }
  if (!r.ok) {
    let msg = ''
    try {
      const j = await r.json()
      msg = j?.error?.message || j?.message || ''
    } catch {
      /* ไม่มี body */
    }
    const ra = Number(r.headers.get('retry-after')) || undefined
    const m: Msg =
      r.status === 401 ? { key: 'error.badKey' } : msg ? { text: msg } : { key: 'error.status', params: { status: r.status } }
    throw new TyphoonError(m, r.status, ra)
  }
  return r.json()
}

const content = (j: any): string => j?.choices?.[0]?.message?.content ?? ''

export const ENV_KEY = __ENV_KEY__

// โหมดตัวอย่าง (build ด้วย VITE_PREVIEW=1): จำลองการอ่าน ไม่เรียก Typhoon จริง
export const PREVIEW = import.meta.env.VITE_PREVIEW === '1'
const FAKE: [string, string, number][] = [
  ['ร้านกาแฟสุขใจ', 'อาหาร/เครื่องดื่ม', 85], ['7-ELEVEN', 'อาหาร/เครื่องดื่ม', 64], ['GRAB', 'เดินทาง', 152],
  ['การประปานครหลวง', 'บิล/ค่าบริการ', 214.5], ['SHOPEE PAY', 'ช้อปปิ้ง', 399], ['ร้านส้มตำป้าหน่อย', 'อาหาร/เครื่องดื่ม', 120],
]
const fakeDelay = () => new Promise((r) => setTimeout(r, 900))

export async function listModels(s: Settings): Promise<string[]> {
  if (PREVIEW) return [s.ocrModel, s.textModel]
  const j = await call(s, '/models')
  // /models ตอบได้แม้ key ผิด จึงต้องเรียกแชตสั้นๆ เพื่อตรวจ key จริง
  try {
    await call(s, '/chat/completions', { model: s.textModel, messages: [{ role: 'user', content: 'hi' }], max_tokens: 1 })
  } catch (e) {
    // error อื่น เช่น ชื่อโมเดลผิด ให้ไปแสดงในรายการโมเดลแทน
    const status = (e as TyphoonError).status
    if (!status || status === 401 || status === 403) throw e
  }
  // Typhoon ตอบเป็น array ตรงๆ ส่วน API แบบ OpenAI ห่อไว้ใน data
  return (Array.isArray(j) ? j : (j?.data ?? [])).map((m: any) => String(m.id)).sort()
}

const OCR_PROMPT =
  'Extract all text from this image (a Thai bank transfer slip or receipt). ' +
  'Return only the text as clean plain text / Markdown, line by line, keeping numbers, dates and names exactly as shown.'

/** ขั้นที่ 1: Typhoon OCR อ่านตัวอักษรทั้งหมดบนรูป */
export async function ocrImage(s: Settings, dataUrl: string): Promise<string> {
  if (PREVIEW) {
    await fakeDelay()
    const [name, , amt] = FAKE[(dataUrl.length * 7) % FAKE.length]
    return `(ข้อความจำลอง)\nโอนเงินสำเร็จ\nไปยัง ${name}\nจำนวน ${amt} บาท\nเลขที่รายการ ${dataUrl.length}`
  }
  const j = await call(s, '/chat/completions', {
    model: s.ocrModel,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: OCR_PROMPT },
          { type: 'image_url', image_url: { url: dataUrl } },
        ],
      },
    ],
    max_tokens: 4096,
    temperature: 0.1,
    top_p: 0.6,
    repetition_penalty: 1.2,
  })
  const text = content(j).trim()
  // บางเวอร์ชันตอบเป็น {"natural_text": "..."}
  try {
    const p = JSON.parse(text)
    if (typeof p?.natural_text === 'string') return p.natural_text
  } catch {
    /* เป็นข้อความธรรมดา */
  }
  return text
}

export interface Extracted {
  is_slip: boolean
  amount?: number | string
  fee?: number | string
  date?: string
  time?: string
  from_name?: string
  from_bank?: string
  to_name?: string
  to_bank?: string
  ref?: string
  memo?: string
  category?: string
}

const EXTRACT_PROMPT = (text: string) => `ข้อความด้านล่างได้จากการ OCR รูปที่น่าจะเป็นสลิปโอนเงินหรือใบเสร็จจ่ายเงินของธนาคารไทย
ตอบเป็น JSON อย่างเดียว ไม่ต้องมีคำอธิบาย รูปแบบ:
{"is_slip":true,"amount":0,"fee":0,"date":"YYYY-MM-DD","time":"HH:MM","from_name":"","from_bank":"","to_name":"","to_bank":"","ref":"","memo":"","category":""}
กติกา:
- amount = ยอดเงินที่โอนหรือจ่าย (บาท) ไม่ใช่ยอดคงเหลือ, fee = ค่าธรรมเนียม ถ้าไม่มีให้เป็น 0
- วันที่บนสลิปมักเป็น พ.ศ. (เช่น 2569 หรือ 69) ให้แปลงเป็น ค.ศ. (2569 -> 2026) เดือนย่อ ม.ค.=01 ก.พ.=02 มี.ค.=03 เม.ย.=04 พ.ค.=05 มิ.ย.=06 ก.ค.=07 ส.ค.=08 ก.ย.=09 ต.ค.=10 พ.ย.=11 ธ.ค.=12
- ถ้าในข้อความไม่มีวันที่หรือเวลา ให้ date หรือ time เป็น "" ห้ามเดาเอง
- ชื่อให้คงตามที่เขียน, ref = เลขที่รายการ/เลขอ้างอิง, memo = บันทึกช่วยจำ ถ้าไม่มีให้เป็น ""
- category เลือกหนึ่งค่าจาก ${JSON.stringify(CATS)} ตามชื่อผู้รับและบันทึก (ร้านอาหาร 7-Eleven กาแฟ -> อาหาร/เครื่องดื่ม; การไฟฟ้า การประปา AIS True dtac อินเทอร์เน็ต -> บิล/ค่าบริการ; Grab Bolt BTS MRT น้ำมัน -> เดินทาง; Shopee Lazada -> ช้อปปิ้ง; บุคคลทั่วไปที่ดูไม่ออก -> โอนให้บุคคล; ไม่แน่ใจ -> อื่นๆ)
- ถ้าไม่ใช่สลิปโอนเงินหรือใบเสร็จ ให้ตอบ {"is_slip":false}

ข้อความ OCR:
"""
${text.slice(0, 6000)}
"""`

/** ขั้นที่ 2: โมเดลข้อความของ Typhoon แยกข้อมูลเป็น JSON */
export async function extractSlip(s: Settings, text: string): Promise<Extracted | null> {
  if (PREVIEW) {
    await fakeDelay()
    const f = FAKE.find(([n]) => text.includes(n)) ?? FAKE[0]
    const d = new Date()
    const day = String(1 + (text.length % d.getDate())).padStart(2, '0')
    return {
      is_slip: true, amount: f[2], fee: 0, date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${day}`,
      time: '12:30', to_name: f[0], to_bank: '', ref: text.match(/รายการ (\d+)/)?.[1] ?? '', memo: 'ตัวอย่างจำลอง', category: f[1],
    }
  }
  const j = await call(s, '/chat/completions', {
    model: s.textModel,
    messages: [{ role: 'user', content: EXTRACT_PROMPT(text) }],
    max_tokens: 800,
    temperature: 0,
  })
  const m = content(j).match(/\{[\s\S]*\}/)
  if (!m) return null
  try {
    return JSON.parse(m[0]) as Extracted
  } catch {
    return null
  }
}
