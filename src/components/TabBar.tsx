import { BarChart3, Ellipsis, House, List, Plus, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export type View = 'summary' | 'list' | 'add' | 'stats' | 'more'
export const VIEWS: View[] = ['summary', 'list', 'add', 'stats', 'more']

const TABS: { v: View; Icon: LucideIcon }[] = [
  { v: 'summary', Icon: House },
  { v: 'list', Icon: List },
  { v: 'add', Icon: Plus },
  { v: 'stats', Icon: BarChart3 },
  { v: 'more', Icon: Ellipsis },
]

export function TabBar({ view, onChange, busy }: { view: View; onChange: (v: View) => void; busy: boolean }) {
  const { t } = useTranslation()
  return (
    <nav
      aria-label={t('nav.menu')}
      className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 items-end rounded-t-3xl border-t-2 border-line bg-card px-2 pt-1.5"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 6px)' }}
    >
      {TABS.map(({ v, Icon }) => {
        const label = t(`nav.${v}`)
        const on = v === view
        if (v === 'add')
          return (
            <button key={v} onClick={() => onChange(v)} aria-label={label} aria-current={on ? 'page' : undefined} className="relative -top-3.5 grid justify-items-center">
              <span className="relative grid h-[62px] w-[62px] place-items-center rounded-full border-4 border-card bg-sun shadow-[0_6px_0_var(--color-sun-dark)]">
                <Plus size={30} strokeWidth={3} className="text-[#3f2c05]" />
                {busy && <span className="absolute -top-0.5 -right-0.5 h-4 w-4 animate-pulse rounded-full border-2 border-card bg-[#7fb55a]" />}
              </span>
            </button>
          )
        return (
          <button
            key={v}
            onClick={() => onChange(v)}
            aria-current={on ? 'page' : undefined}
            className={`grid min-h-[54px] justify-items-center gap-0.5 pt-1 text-xs ${on ? 'font-semibold text-sun-ink' : 'text-mut'}`}
          >
            <span className={`grid h-8 w-10 place-items-center rounded-xl ${on ? 'bg-petal' : ''}`}>
              <Icon size={24} />
            </span>
            {label}
          </button>
        )
      })}
    </nav>
  )
}
