import { Check, ClipboardCopy, Download, Eye, EyeOff, PlugZap } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import i18n, { errorMsg, msgText, type Msg } from '../i18n'
import { SlipItem } from '../components/SlipItem'
import { baht, cost, monthLabel, payee } from '../lib/format'
import type { Settings, Slip } from '../lib/types'
import { ENV_KEY, listModels } from '../lib/typhoon'

function exportCsv(month: string, rows: Slip[]) {
  const { t } = i18n
  const c = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const head = (['date', 'time', 'payee', 'payeeBank', 'category', 'amount', 'fee', 'memo', 'ref', 'counted', 'file'] as const).map((k) => t(`csv.${k}`))
  const body = rows.map((s) => [s.date, s.time, payee(s), s.toBank, t(`cat.${s.category}`), s.amount, s.fee, s.memo, s.ref, s.exclude ? t('csv.no') : t('csv.yes'), s.file].map(c).join(','))
  const blob = new Blob(['﻿' + [head.map(c).join(','), ...body].join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `slips-${month}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export function MoreView({ month, inMonth, others, settings, onSettings, onOpen }: {
  month: string
  inMonth: Slip[]
  others: Slip[]
  settings: Settings
  onSettings: (s: Settings) => void
  onOpen: (k: string) => void
}) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState(settings)
  const [show, setShow] = useState(false)
  const [test, setTest] = useState<{ ok: boolean; msg: Msg; models?: string[] } | null>(null)
  const [testing, setTesting] = useState(false)
  const [note, setNote] = useState<Msg | null>(null)
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings)
  const real = inMonth.filter((s) => !s.demo)

  const runTest = async () => {
    setTesting(true)
    setTest(null)
    try {
      const models = await listModels(draft)
      setTest({ ok: true, msg: { key: 'more.connected', params: { count: models.length } }, models })
    } catch (e) {
      setTest({ ok: false, msg: errorMsg(e) })
    } finally {
      setTesting(false)
    }
  }

  const copySummary = async () => {
    const rs = real.filter((s) => !s.exclude)
    const sum = rs.reduce((a, s) => a + cost(s), 0)
    const by = new Map<Slip['category'], number>()
    for (const s of rs) by.set(s.category, (by.get(s.category) ?? 0) + cost(s))
    const text = `${t('more.copyTitle', { month: monthLabel(month, true) })}\n${t('more.copyTotal', { amount: baht(sum), count: rs.length })}\n` +
      [...by].sort((a, b) => b[1] - a[1]).map(([c, v]) => `- ${t(`cat.${c}`)}: ${baht(v)}`).join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setNote({ key: 'more.copied' })
    } catch {
      setNote({ key: 'more.copyFailed' })
    }
  }

  const set = (k: keyof Settings) => (e: { target: { value: string } }) => setDraft({ ...draft, [k]: e.target.value })
  const H = 'mt-6 mb-2.5 font-display text-[19px] font-medium'
  const btn = 'card flex min-h-14 w-full items-center gap-3 px-[18px] text-start font-medium'

  return (
    <section className="rise">
      <h2 className={H.replace('mt-6', 'mt-1.5')}>{t('more.settings')}</h2>
      <div className="card grid gap-3 p-[18px]">
        <label className="grid gap-1.5">
          <span className="text-sm text-mut">API key</span>
          <span className="relative">
            <input
              type={show ? 'text' : 'password'}
              value={draft.apiKey}
              onChange={set('apiKey')}
              placeholder={t('more.keyPlaceholder')}
              autoComplete="off"
              spellCheck={false}
              className="field pr-12"
            />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? t('more.hideKey') : t('more.showKey')} className="absolute top-0 right-0 grid h-[46px] w-12 place-items-center text-mut">
              {show ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </span>
          <span className="text-[13px] text-mut">{ENV_KEY && !draft.apiKey ? t('more.envKey') : t('more.keyLocal')}</span>
        </label>
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center text-sm text-mut">{t('more.advanced')}</summary>
          <div className="grid gap-3 pt-1">
            {(['baseUrl', 'ocrModel', 'textModel'] as const).map((k) => (
              <label key={k} className="grid gap-1.5">
                <span className="text-sm text-mut">{t(`more.${k}`)}</span>
                <input value={draft[k]} onChange={set(k)} list={k === 'baseUrl' ? undefined : 'models'} spellCheck={false} className="field" />
              </label>
            ))}
            <datalist id="models">{test?.models?.map((m) => <option key={m} value={m} />)}</datalist>
          </div>
        </details>
        <div className="grid grid-cols-2 gap-2.5">
          <button onClick={runTest} disabled={(!draft.apiKey && !ENV_KEY) || testing} className="flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-cream px-4 font-medium disabled:opacity-50">
            <PlugZap size={18} /> {testing ? t('more.testing') : t('more.test')}
          </button>
          <button onClick={() => onSettings(draft)} disabled={!dirty} className="flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-sun px-4 font-medium text-[#3f2c05] disabled:opacity-50">
            <Check size={18} /> {t('more.save')}
          </button>
        </div>
        {test && (
          <div className={`text-sm ${test.ok ? 'text-[#4f8a2f]' : 'text-[#c4502a]'}`}>
            {msgText(test.msg)}
            {test.models && (
              <div className="mt-1 text-mut">
                {[draft.ocrModel, draft.textModel].map((m) => (
                  <div key={m}>{test.models!.includes(m) ? '✓' : `✗ ${t('more.modelMissing')}`} {m}</div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <h2 className={H}>{t('more.export', { month: monthLabel(month) })}</h2>
      <div className="grid gap-2.5">
        <button onClick={copySummary} className={btn}><ClipboardCopy size={20} className="text-sun-ink" /> {t('more.copy')}</button>
        <button onClick={() => (real.length ? exportCsv(month, real) : setNote({ key: 'more.nothingToExport' }))} className={btn}>
          <Download size={20} className="text-sun-ink" /> {t('more.csv')}
        </button>
        {note && <p className="m-0 text-sm text-mut">{msgText(note)}</p>}
      </div>

      <h2 className={H}>{t('more.uncounted')}</h2>
      <div className="grid gap-2.5">
        {others.map((s) => <SlipItem key={s.key} s={s} onOpen={onOpen} />)}
      </div>
      {!others.length && <p className="text-sm text-mut">{t('more.none')}</p>}
      <p className="mt-6 text-sm text-mut">{t('more.privacy')}</p>
    </section>
  )
}
