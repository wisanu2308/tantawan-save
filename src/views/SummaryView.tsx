import { useTranslation } from 'react-i18next'
import { Sunflower } from '../components/Sunflower'
import { SlipItem } from '../components/SlipItem'
import { baht, cost, currentMonth, today } from '../lib/format'
import { CAT_COLORS, CATS, type Slip } from '../lib/types'

export function SummaryView({ month, inMonth, demo, undated, onOpen, onAdd, onUndated }: {
  month: string
  inMonth: Slip[]
  demo: boolean
  undated: number
  onOpen: (k: string) => void
  onAdd: () => void
  onUndated: () => void
}) {
  const { t } = useTranslation()
  const counted = inMonth.filter((s) => !s.exclude)
  const sum = counted.reduce((a, s) => a + cost(s), 0)
  const [y, m] = month.split('-').map(Number)
  const days = month === currentMonth ? today.getDate() : new Date(y, m, 0).getDate()
  const byCat = CATS.map((c) => ({ c, v: counted.filter((s) => s.category === c).reduce((a, s) => a + cost(s), 0) }))
    .filter((x) => x.v)
    .sort((a, b) => b.v - a.v)
  const max = byCat[0]?.v || 1

  return (
    <section className="rise">
      <div className="mt-1 grid grid-cols-[minmax(0,1fr)_96px] items-center gap-2 rounded-[28px] bg-petal p-5">
        <div>
          <div className="opacity-80">{t('summary.spent')}</div>
          <div className="num my-1 text-[clamp(28px,8.4vw,44px)] leading-tight font-medium whitespace-nowrap">{baht(sum)}</div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[13px]">
            <span className="rounded-full bg-card px-3 py-0.5">{t('summary.items', { count: counted.length })}</span>
            <span className="rounded-full bg-card px-3 py-0.5">{t('summary.perDay', { amount: baht(sum / days) })}</span>
            {demo && <span className="rounded-full bg-sun px-3 py-0.5 text-[#3f2c05]">{t('summary.demo')}</span>}
          </div>
        </div>
        <Sunflower className="-mb-3 w-24" />
      </div>

      {undated > 0 && (
        <button onClick={onUndated} className="mt-4 min-h-11 w-full rounded-2xl bg-sun px-4 py-2.5 text-start text-sm text-[#3f2c05]">
          {t('summary.undated', { count: undated })}
        </button>
      )}

      <h2 className="mt-6 mb-2.5 font-display text-[19px] font-medium">{t('summary.byCategory')}</h2>
      <div className="card grid gap-3 p-[18px]">
        {byCat.length ? (
          byCat.map((x) => (
            <div key={x.c} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2.5 gap-y-1 text-[15px]">
              <span>{t(`cat.${x.c}`)}</span>
              <span className="num">
                {baht(x.v)} <span className="text-sm text-mut">{Math.round((x.v / sum) * 100)}%</span>
              </span>
              <span className="col-span-2 h-3.5 overflow-hidden rounded-full bg-line">
                <i className="block h-full rounded-full" style={{ width: `${(x.v / max) * 100}%`, background: CAT_COLORS[x.c] }} />
              </span>
            </div>
          ))
        ) : (
          <button onClick={onAdd} className="text-start text-mut">
            {t('summary.empty')}
          </button>
        )}
      </div>

      {inMonth.length > 0 && (
        <>
          <h2 className="mt-6 mb-2.5 font-display text-[19px] font-medium">{t('summary.latest')}</h2>
          <div className="grid gap-2.5">
            {inMonth.slice(0, 4).map((s) => (
              <SlipItem key={s.key} s={s} onOpen={onOpen} />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
