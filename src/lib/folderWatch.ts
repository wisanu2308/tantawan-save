import { del, get, set } from 'idb-keyval'
import { useCallback, useEffect, useRef, useState } from 'react'
import { locale, type Msg } from '../i18n'
import { IMG_RE } from './image'
import type { Job } from './useProcessor'

// File System Access API (Chrome / Edge บนคอม) — TypeScript ยังไม่มี type ครบ จึงประกาศเอง
type Perm = 'granted' | 'prompt' | 'denied'
interface FileH { kind: 'file'; name: string; getFile(): Promise<File> }
interface DirH {
  kind: 'directory'
  name: string
  values(): AsyncIterable<FileH | DirH>
  queryPermission(o: { mode: 'read' }): Promise<Perm>
  requestPermission(o: { mode: 'read' }): Promise<Perm>
}

export const folderSupported = typeof window !== 'undefined' && 'showDirectoryPicker' in window

const HANDLE_KEY = 'slip-folder-handle'
const SINCE_KEY = 'slip-folder-since'
const SCAN_EVERY = 60_000

const firstOfMonth = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

/** อ่านรายชื่อรูปในโฟลเดอร์ (ลงไปในโฟลเดอร์ย่อยได้ 3 ชั้น) เฉพาะไฟล์ที่แก้ไขตั้งแต่วันที่ since */
async function scan(h: DirH, since: string): Promise<Job[]> {
  const min = new Date(since + 'T00:00').getTime() || 0
  const out: Job[] = []
  const walk = async (d: DirH, path: string, depth: number) => {
    for await (const e of d.values()) {
      if (e.kind === 'directory') {
        if (depth < 3) await walk(e, `${path}${e.name}/`, depth + 1)
        continue
      }
      if (!IMG_RE.test(e.name)) continue
      const f = await e.getFile()
      if (f.lastModified < min) continue
      out.push({ auto: true, name: e.name, type: f.type, src: `d:${path}${e.name}|${f.size}|${f.lastModified}`, read: () => f.arrayBuffer() })
    }
  }
  await walk(h, `${h.name}/`, 0)
  return out
}

export type FolderStatus = 'none' | 'needs-permission' | 'watching' | 'error'

export function useFolderWatch(enqueue: (jobs: Job[], retryFailed?: boolean) => number, ready: boolean) {
  const [handle, setHandle] = useState<DirH | null>(null)
  const [status, setStatus] = useState<FolderStatus>('none')
  const [since, setSinceState] = useState(() => localStorage.getItem(SINCE_KEY) || firstOfMonth())
  const [info, setInfo] = useState<Msg | null>(null)
  const enqueueRef = useRef(enqueue)
  enqueueRef.current = enqueue

  const runScan = useCallback(async (h: DirH, from: string, retryFailed = false) => {
    try {
      const jobs = await scan(h, from)
      const n = enqueueRef.current(jobs, retryFailed)
      const time = new Date().toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })
      setInfo({ key: n ? 'folder.scannedNew' : 'folder.scanned', params: { time, files: jobs.length, fresh: n } })
      setStatus('watching')
    } catch (e) {
      setStatus('error')
      setInfo({ key: 'folder.readError', params: { error: (e as Error).message } })
    }
  }, [])

  // เปิดแอปแล้วโหลดโฟลเดอร์ที่ล็อกไว้
  useEffect(() => {
    if (!folderSupported || !ready) return
    get<DirH>(HANDLE_KEY).then(async (h) => {
      if (!h) return
      setHandle(h)
      const p = await h.queryPermission({ mode: 'read' })
      if (p === 'granted') runScan(h, since)
      else setStatus('needs-permission')
    })
  }, [ready])

  // ตรวจซ้ำทุก 1 นาทีขณะแอปเปิดอยู่ และทันทีที่กลับมาที่แอป
  useEffect(() => {
    if (status !== 'watching' || !handle) return
    const tick = () => document.visibilityState === 'visible' && runScan(handle, since)
    const id = setInterval(tick, SCAN_EVERY)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [status, handle, since, runScan])

  /** ต้องเรียกจากการกดปุ่ม */
  const pick = useCallback(async () => {
    try {
      const h = (await (window as unknown as { showDirectoryPicker(o: object): Promise<DirH> }).showDirectoryPicker({ id: 'slips', mode: 'read' }))
      // เก็บไว้ให้ครั้งหน้าเปิดแอปแล้วจำได้ (ถ้าเก็บไม่ได้ ยังเฝ้าได้ในรอบนี้)
      await set(HANDLE_KEY, h).catch(() => {})
      setHandle(h)
      runScan(h, since)
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setInfo({ key: 'folder.pickError', params: { error: (e as Error).message } })
    }
  }, [since, runScan])

  /** ต้องเรียกจากการกดปุ่ม (เบราว์เซอร์ขออนุญาตใหม่หลังปิดแท็บ) */
  const allow = useCallback(async () => {
    if (!handle) return
    const p = await handle.requestPermission({ mode: 'read' })
    if (p === 'granted') runScan(handle, since)
    else setInfo({ key: 'folder.denied' })
  }, [handle, since, runScan])

  const forget = useCallback(async () => {
    await del(HANDLE_KEY)
    setHandle(null)
    setStatus('none')
    setInfo(null)
  }, [])

  const setSince = useCallback((v: string) => {
    setSinceState(v)
    try { localStorage.setItem(SINCE_KEY, v) } catch { /* ไม่เป็นไร */ }
  }, [])

  return {
    supported: folderSupported,
    name: handle?.name ?? '',
    status,
    info,
    since,
    setSince,
    pick,
    allow,
    forget,
    scanNow: () => handle && runScan(handle, since, true),
  }
}

export type FolderWatch = ReturnType<typeof useFolderWatch>
