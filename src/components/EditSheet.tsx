import { Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { dateLabel, normDate, payee, toNumber } from '../lib/format'
import { CATS, type Category, type Slip } from '../lib/types'

export function EditSheet({ slip, onClose, onPatch, onDelete }: {
  slip: Slip
  onClose: () => void
  onPatch: (p: Partial<Slip>) => void
  onDelete: () => void
}) {
  const { t } = useTranslation()
  const [amount, setAmount] = useState(String(slip.amount))
  const [date, setDate] = useState(slip.date)
  const [sure, setSure] = useState(false)
  const done = useRef<HTMLButtonElement>(null)
  const ro = !!slip.demo
  const isSlip = slip.kind === 'slip'

  // โฟกัสครั้งเดียวตอนเปิด ไม่งั้นโฟกัสจะหลุดจากช่องยอดเงินทุกครั้งที่แอป re-render ระหว่างอ่านสลิป
  useEffect(() => done.current?.focus(), [])
  const commit = () => {
    const p: Partial<Slip> = {}
    const d = normDate(date)
    if (toNumber(amount) !== slip.amount) p.amount = toNumber(amount)
    if (d && d !== slip.date) p.date = d
    if (Object.keys(p).length) onPatch(p)
  }
  // บันทึกตอนปิดด้วย เพราะปิดด้วย Escape หรือแตะปุ่มบนมือถืออาจไม่เกิด blur
  const close = () => {
    commit()
    onClose()
  }
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close()
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  })

  const info = isSlip
    ? [dateLabel(slip), slip.toBank, slip.memo, slip.ref && t('slip.ref', { ref: slip.ref })].filter(Boolean).join(' · ')
    : slip.kind === 'dup' ? t('slip.dupInfo') : t('slip.notSlipInfo')

  return (
    <div className="fixed inset-0 z-20" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div className="absolute inset-0 bg-[#2a231266]" onClick={close} />
      <div
        className="rise absolute inset-x-0 bottom-0 mx-auto max-h-[88vh] max-w-[560px] overflow-auto rounded-t-[28px] bg-bg pad-x pt-2.5"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)' }}
      >
        <div className="mx-auto mb-3.5 h-[5px] w-11 rounded bg-line" />
        <div className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-3.5">
          {slip.thumb ? <img src={slip.thumb} alt="" className="h-24 w-[72px] rounded-2xl bg-cream object-cover" /> : <span className="h-24 w-[72px] rounded-2xl bg-cream" />}
          <div>
            <h3 id="sheet-title" className="font-display text-[19px] font-medium">{isSlip ? payee(slip) : slip.file || t('app.image')}</h3>
            <div className="text-sm text-mut">{info}</div>
          </div>
        </div>

        {slip.kind !== 'notslip' && (
          <>
            <label className="mt-3.5 grid gap-1.5">
              <span className="text-sm text-mut">{t('slip.amount')}</span>
              <input
                type="number" step="0.01" inputMode="decimal" disabled={ro} value={amount}
                onChange={(e) => setAmount(e.target.value)}
                onBlur={commit}
                className="field num"
              />
            </label>
            <label className="mt-3.5 grid gap-1.5">
              <span className="text-sm text-mut">{t('slip.date')}</span>
              <input type="date" disabled={ro} value={date} onChange={(e) => setDate(e.target.value)} onBlur={commit} className="field" />
            </label>
            <label className="mt-3.5 grid gap-1.5">
              <span className="text-sm text-mut">{t('slip.category')}</span>
              <select disabled={ro} value={slip.category} onChange={(e) => onPatch({ category: e.target.value as Category })} className="field">
                {CATS.map((c) => <option key={c} value={c}>{t(`cat.${c}`)}</option>)}
              </select>
            </label>
          </>
        )}
        <label className="mt-4 flex min-h-11 items-center gap-2.5">
          <input
            type="checkbox" disabled={ro} className="h-6 w-6 accent-[#f7bd12]"
            checked={isSlip && !slip.exclude}
            onChange={(e) => (isSlip ? onPatch({ exclude: !e.target.checked }) : e.target.checked && onPatch({ kind: 'slip', exclude: false }))}
          />
          {isSlip ? t('slip.include') : t('slip.countAsSlip')}
        </label>
        {slip.rawText && (
          <details className="mt-2 text-sm text-mut">
            <summary className="flex min-h-11 cursor-pointer items-center">{t('slip.rawText')}</summary>
            <pre className="max-h-48 overflow-auto rounded-2xl bg-card p-3 font-sans text-[13px] whitespace-pre-wrap">{slip.rawText}</pre>
          </details>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            disabled={ro}
            onClick={() => (sure ? onDelete() : setSure(true))}
            className={`flex min-h-[46px] items-center justify-center gap-2 rounded-full font-medium disabled:opacity-50 ${sure ? 'bg-[#e8703a] text-white' : 'bg-cream'}`}
          >
            <Trash2 size={18} /> {sure ? t('slip.deleteConfirm') : t('slip.delete')}
          </button>
          <button ref={done} onClick={close} className="min-h-[46px] rounded-full bg-sun font-medium text-[#3f2c05]">
            {t('slip.done')}
          </button>
        </div>
      </div>
    </div>
  )
}
