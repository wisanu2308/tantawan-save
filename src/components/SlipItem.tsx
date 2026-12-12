import { FileQuestion } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { baht, dateLabel, payee } from '../lib/format'
import { CAT_COLORS, type Slip } from '../lib/types'

export function SlipItem({ s, onOpen }: { s: Slip; onOpen: (key: string) => void }) {
  const { t } = useTranslation()
  const isSlip = s.kind === 'slip'
  return (
    <button
      onClick={() => onOpen(s.key)}
      className={`card grid min-h-[72px] w-full grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3 py-2.5 pr-3.5 pl-2.5 text-start ${s.exclude ? 'opacity-50' : ''}`}
    >
      {s.thumb ? (
        <img src={s.thumb} alt="" className="h-[52px] w-12 rounded-2xl bg-cream object-cover" />
      ) : (
        <span className="num grid h-[52px] w-12 place-items-center rounded-2xl bg-cream text-mut">
          {isSlip ? '฿' : <FileQuestion size={20} />}
        </span>
      )}
      <span>
        <b className="block truncate font-medium">{isSlip ? payee(s) : s.file || t('app.image')}</b>
        <small className="text-[13px] text-mut">
          {isSlip ? (
            <>
              <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full align-[-1px]" style={{ background: CAT_COLORS[s.category] }} />
              {t(`cat.${s.category}`)} · {dateLabel(s) || t('slip.noDate')}
            </>
          ) : s.kind === 'dup' ? (
            t('slip.dup')
          ) : (
            t('slip.notSlip')
          )}
        </small>
      </span>
      {isSlip ? (
        <span className={`num text-end text-[17px] ${s.exclude ? 'line-through' : ''}`}>{baht(s.amount)}</span>
      ) : (
        <span className="text-sm text-mut">{t('slip.manage')}</span>
      )}
    </button>
  )
}
