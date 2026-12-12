import { Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SlipItem } from '../components/SlipItem'
import { payee } from '../lib/format'
import type { Slip } from '../lib/types'

export function ListView({ inMonth, undated, onOpen }: { inMonth: Slip[]; undated: Slip[]; onOpen: (k: string) => void }) {
  const { t } = useTranslation()
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const rows = needle
    ? inMonth.filter((s) => [payee(s), s.memo, s.ref, s.toBank, t(`cat.${s.category}`)].join(' ').toLowerCase().includes(needle))
    : inMonth

  return (
    <section className="rise">
      {undated.length > 0 && (
        <div className="mb-6">
          <h2 className="mt-1.5 mb-1 font-display text-[19px] font-medium">{t('list.undated')}</h2>
          <p className="mt-0 mb-2.5 text-sm text-mut">{t('list.undatedHint')}</p>
          <div className="grid gap-2.5">
            {undated.map((s) => (
              <SlipItem key={s.key} s={s} onOpen={onOpen} />
            ))}
          </div>
        </div>
      )}
      <h2 className="mt-1.5 mb-2.5 font-display text-[19px] font-medium">{t('list.title')}</h2>
      <label className="relative block">
        <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-mut" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('list.searchPlaceholder')}
          aria-label={t('list.search')}
          className="field pl-10"
        />
      </label>
      <div className="mt-3 grid gap-2.5">
        {rows.map((s) => (
          <SlipItem key={s.key} s={s} onOpen={onOpen} />
        ))}
      </div>
      {!rows.length && <p className="text-sm text-mut">{needle ? t('list.notFound') : t('list.empty')}</p>}
    </section>
  )
}
