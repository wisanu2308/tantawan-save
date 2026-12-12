import { useCallback, useRef, useState, type RefObject } from 'react'
import { AppError, errorMsg, type Msg } from '../i18n'
import { dateInText, normDate, toNumber } from './format'
import { hashBuffer, prepareImage } from './image'
import { loadDeleted } from './storage'
import { CATS, type Category, type Settings, type Slip } from './types'
import { extractSlip, ocrImage, TyphoonError } from './typhoon'

export interface Job {
  name: string
  type: string
  src: string
  read: () => Promise<ArrayBuffer>
  /** มาจากโฟลเดอร์ที่ล็อกไว้ ไม่ใช่ผู้ใช้เลือกรูปเอง */
  auto?: boolean
}

export interface RunState {
  running: boolean
  done: number
  total: number
  note: Msg | null
}

export interface RunResult {
  total: number
  newSlips: number
  newSum: number
  failed: { name: string; msg: Msg }[]
  newestMonth?: string
  error?: Msg
}

// ฟรีเทียร์ Typhoon OCR ได้ 20 ครั้ง/นาที จึงเว้นระยะครั้งละ ~3.1 วินาที
const OCR_GAP = 3100
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function useProcessor(opts: {
  settings: Settings
  slipsRef: RefObject<Map<string, Slip>>
  put: (s: Slip) => Promise<void>
  patch: (k: string, p: Partial<Slip>) => Promise<void>
}) {
  const optsRef = useRef(opts)
  optsRef.current = opts

  const queue = useRef<Job[]>([])
  const inflight = useRef(new Set<string>())
  const failedSrc = useRef(new Set<string>())
  // รูปจากโฟลเดอร์ที่ตรวจไปแล้วในรอบเปิดแอปนี้ ไม่ต้องเข้าคิวซ้ำทุกนาที
  const autoSeen = useRef(new Set<string>())
  const looping = useRef(false)
  const lastOcr = useRef(0)
  const tally = useRef<RunResult>({ total: 0, newSlips: 0, newSum: 0, failed: [] })

  const [state, setState] = useState<RunState>({ running: false, done: 0, total: 0, note: null })
  const [result, setResult] = useState<RunResult | null>(null)

  const withRetry = useCallback(async <T,>(fn: () => Promise<T>, note: (m: Msg) => void): Promise<T> => {
    for (let tries = 0; ; tries++) {
      try {
        return await fn()
      } catch (e) {
        const te = e instanceof TyphoonError ? e : null
        if (te && (te.status === 429 || (te.status ?? 0) >= 500) && tries < 4) {
          const wait = (te.retryAfter ?? 20) * 1000 * (tries + 1)
          note({ key: 'error.waiting', params: { seconds: Math.round(wait / 1000) } })
          await sleep(wait)
          continue
        }
        throw e
      }
    }
  }, [])

  const handle = useCallback(
    async (job: Job, note: (m: Msg) => void) => {
      const { settings, slipsRef, put, patch } = optsRef.current
      const buf = await job.read()
      const key = await hashBuffer(buf)
      const existing = slipsRef.current?.get(key)
      if (existing) {
        if (!existing.src) await patch(key, { src: job.src })
        return
      }
      if (job.auto && loadDeleted().has(key)) return
      let img: { full: string; thumb: string }
      try {
        img = await prepareImage(buf, job.type)
      } catch {
        throw new AppError({ key: 'error.openImage' })
      }

      const wait = lastOcr.current + OCR_GAP - Date.now()
      if (wait > 0) await sleep(wait)
      lastOcr.current = Date.now()
      const text = await withRetry(() => ocrImage(settings, img.full), note)

      const base: Slip = {
        key, src: job.src, file: job.name, thumb: img.thumb, added: Date.now(), kind: 'notslip', exclude: false,
        amount: 0, fee: 0, date: '', time: '', fromName: '', fromBank: '', toName: '', toBank: '', ref: '', memo: '',
        category: 'อื่นๆ', rawText: text.slice(0, 4000),
      }
      if (!/\d/.test(text)) return put(base)

      const x = await withRetry(() => extractSlip(settings, text), note)
      const amount = toNumber(x?.amount)
      if (!x || !x.is_slip || !amount) return put(base)

      const date = normDate(x.date)
      const slip: Slip = {
        ...base,
        kind: 'slip',
        amount,
        fee: toNumber(x.fee),
        date: dateInText(date, text) ? date : '',
        time: dateInText(date, text) ? String(x.time ?? '').slice(0, 5) : '',
        fromName: String(x.from_name ?? ''),
        fromBank: String(x.from_bank ?? ''),
        toName: String(x.to_name ?? ''),
        toBank: String(x.to_bank ?? ''),
        ref: String(x.ref ?? '').trim(),
        memo: String(x.memo ?? ''),
        category: (CATS as readonly string[]).includes(x.category ?? '') ? (x.category as Category) : 'อื่นๆ',
      }
      // สลิปใบเดียวกันแต่คนละรูป (เลขอ้างอิง + ยอดตรงกัน) ไม่นับซ้ำ
      const rk = slip.ref && `${slip.ref}|${slip.amount}`
      const dup =
        rk &&
        [...(slipsRef.current?.values() ?? [])].some((s) => s.kind === 'slip' && s.ref && `${s.ref}|${s.amount}` === rk)
      if (dup) slip.kind = 'dup'
      else {
        tally.current.newSlips++
        tally.current.newSum += slip.amount
        if (slip.date) tally.current.newestMonth = slip.date.slice(0, 7)
      }
      await put(slip)
    },
    [withRetry],
  )

  const loop = useCallback(async () => {
    if (looping.current) return
    looping.current = true
    let done = 0
    const total = () => done + queue.current.length
    const note = (n: Msg | null) => setState({ running: true, done, total: total(), note: n })
    try {
      while (queue.current.length) {
        const job = queue.current.shift()!
        note(null)
        try {
          await handle(job, note)
          if (job.auto) autoSeen.current.add(job.src)
        } catch (e) {
          const te = e instanceof TyphoonError ? e : null
          if (te?.status === 401 || te?.status === 403 || (te && !te.status)) {
            // ใช้งานต่อไม่ได้ทั้งชุด หยุดเลย
            tally.current.error = te.msg
            for (const j of queue.current) inflight.current.delete(j.src)
            queue.current = []
          } else {
            failedSrc.current.add(job.src)
            tally.current.failed.push({ name: job.name, msg: errorMsg(e) })
          }
        } finally {
          inflight.current.delete(job.src)
          done++
        }
      }
    } finally {
      looping.current = false
      tally.current.total = done
      setResult({ ...tally.current })
      tally.current = { total: 0, newSlips: 0, newSum: 0, failed: [] }
      setState({ running: false, done: 0, total: 0, note: null })
    }
  }, [handle])

  /** คืนจำนวนรูปใหม่ที่เข้าคิว รูปที่เคยอ่านไม่สำเร็จจะลองใหม่เมื่อผู้ใช้เลือกเอง หรือกด "ตรวจเลย" (retryFailed) */
  const enqueue = useCallback(
    (jobs: Job[], retryFailed = false) => {
      const deleted = loadDeleted()
      const seen = new Set<string>()
      for (const s of optsRef.current.slipsRef.current?.values() ?? []) if (s.src) seen.add(s.src)
      const fresh: Job[] = []
      for (const j of jobs) {
        if (seen.has(j.src) || inflight.current.has(j.src)) continue
        if (j.auto) {
          if (deleted.has(j.src) || autoSeen.current.has(j.src)) continue
          if (failedSrc.current.has(j.src) && !retryFailed) continue
        }
        failedSrc.current.delete(j.src)
        inflight.current.add(j.src)
        queue.current.push(j)
        fresh.push(j)
      }
      if (fresh.length) {
        setResult(null)
        loop()
      }
      return fresh.length
    },
    [loop],
  )

  return { state, result, enqueue, clearResult: () => setResult(null) }
}
