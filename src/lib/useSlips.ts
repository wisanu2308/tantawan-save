import { useCallback, useEffect, useRef, useState } from 'react'
import { deleteSlip, loadSlips, rememberDeleted, saveSlip } from './storage'
import type { Slip } from './types'

export function useSlips() {
  const [slips, setSlips] = useState<Map<string, Slip>>(new Map())
  const [loaded, setLoaded] = useState(false)
  // ref ให้ตัวประมวลผลเช็กซ้ำกับข้อมูลล่าสุดได้ทันที ไม่ต้องรอ re-render
  const ref = useRef(slips)

  useEffect(() => {
    loadSlips()
      .then((all) => {
        const m = new Map(all.map((s) => [s.key, s]))
        ref.current = m
        setSlips(m)
      })
      .finally(() => setLoaded(true))
  }, [])

  const commit = (m: Map<string, Slip>) => {
    ref.current = m
    setSlips(m)
  }

  const put = useCallback(async (s: Slip) => {
    commit(new Map(ref.current).set(s.key, s))
    await saveSlip(s)
  }, [])

  const patch = useCallback(async (key: string, p: Partial<Slip>) => {
    const cur = ref.current.get(key)
    if (!cur) return
    const next = { ...cur, ...p }
    commit(new Map(ref.current).set(key, next))
    await saveSlip(next)
  }, [])

  const remove = useCallback(async (key: string) => {
    rememberDeleted(key, ref.current.get(key)?.src)
    const m = new Map(ref.current)
    m.delete(key)
    commit(m)
    await deleteSlip(key)
  }, [])

  return { slips, slipsRef: ref, loaded, put, patch, remove }
}
