import { useTranslation } from 'react-i18next'
import { baht, cost, payee } from '../lib/format'
import type { Slip } from '../lib/types'

export function StatsView({ month, inMonth }: { month: string; inMonth: Slip[] }) {
  const { t } = useTranslation()
  const counted = inMonth.filter((s) => !s.exclude)
  const [y, m] = month.split('-').map(Number)
  const dim = new Date(y, m, 0).getDate()
  const perDay = Array.from({ length: dim }, (_, i) =>
    counted.filter((s) => Number(s.date.slice(8, 10)) === i + 1).reduce((a, s) => a + cost(s), 0),
  )
  const max = Math.max(...perDay, 1)
  const peak = perDay.indexOf(Math.max(...perDay))

  const by = new Map<string, { n: number; v: number }>()
  for (const s of counted) {
    const k = payee(s)
    const cur = by.get(k) ?? { n: 0, v: 0 }
    by.set(k, { n: cur.n + 1, v: cur.v + s.amount })
  }
  const top = [...by.entries()].sort((a, b) => b[1].v - a[1].v).slice(0, 7)

  return (
    <section className="rise">
      <h2 className="mt-1.5 mb-2.5 font-display text-[19px] font-medium">{t('stats.daily')}</h2>
      <div className="card p-[18px]">
        <div className="flex h-36 items-end gap-0.5 border-b-2 border-line">
          {perDay.map((v, i) => (
            <div
              key={i}
              title={`${i + 1}: ${baht(v)}`}
              className={`min-h-[3px] flex-1 rounded-t-md ${i === peak && v ? 'bg-sun' : 'bg-leaf'}`}
              style={{ height: `${(v / max) * 100}%` }}
            />
          ))}
        </div>
        <div className="flex gap-0.5 text-xs text-mut">
          {perDay.map((_, i) => (
            <span key={i} className="flex-1 text-center">
              {i === 0 || (i + 1) % 5 === 0 ? i + 1 : ''}
            </span>
          ))}
        </div>
        <p className="mt-2.5 text-sm text-mut">
          {perDay[peak] ? t('stats.peak', { day: peak + 1, amount: baht(perDay[peak]) }) : t('app.noData')}
        </p>
      </div>

      <h2 className="mt-6 mb-2.5 font-display text-[19px] font-medium">{t('stats.topPayees')}</h2>
      <div className="card px-[18px] py-1.5">
        {top.length ? (
          top.map(([name, x], i) => (
            <div key={name} className="grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-2.5 border-b-2 border-dotted border-line py-2.5 last:border-0">
              <i className="num grid h-7 w-7 place-items-center rounded-full bg-petal text-sm not-italic">{i + 1}</i>
              <b className="truncate font-medium">{name}</b>
              <span className="num">
                {baht(x.v)} <span className="text-sm text-mut">{t('stats.times', { count: x.n })}</span>
              </span>
            </div>
          ))
        ) : (
          <p className="py-2 text-sm text-mut">{t('app.noData')}</p>
        )}
      </div>
    </section>
  )
}
