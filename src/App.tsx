import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { EditSheet } from './components/EditSheet'
import { TabBar, VIEWS, type View } from './components/TabBar'
import { DEMO } from './lib/demo'
import { currentMonth, monthLabel } from './lib/format'
import { setLang } from './i18n'
import { loadSettings, saveSettings } from './lib/storage'
import type { Settings } from './lib/types'
import { useProcessor } from './lib/useProcessor'
import { useFolderWatch } from './lib/folderWatch'
import { ENV_KEY, PREVIEW } from './lib/typhoon'
import { useSlips } from './lib/useSlips'
import { AddView } from './views/AddView'
import { ListView } from './views/ListView'
import { MoreView } from './views/MoreView'
import { StatsView } from './views/StatsView'
import { SummaryView } from './views/SummaryView'

const viewFromHash = (): View => {
  const h = location.hash.slice(1) as View
  return VIEWS.includes(h) ? h : 'summary'
}

export default function App() {
  const { t, i18n } = useTranslation()
  const [view, setView] = useState<View>(viewFromHash)
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [month, setMonth] = useState<string | null>(null)
  const [openKey, setOpenKey] = useState<string | null>(null)
  const { slips, slipsRef, loaded, put, patch, remove } = useSlips()
  const hasKey = !!settings.apiKey || ENV_KEY
  const proc = useProcessor({ settings, slipsRef, put, patch })
  const folder = useFolderWatch(proc.enqueue, loaded && (hasKey || PREVIEW))

  useEffect(() => {
    const on = () => setView(viewFromHash())
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  const go = useCallback((v: View) => {
    location.hash = v
    scrollTo(0, 0)
  }, [])

  const all = [...slips.values()]
  const real = all.filter((s) => s.kind === 'slip')
  const demo = loaded && all.length === 0
  const shown = demo ? DEMO : real

  const months = useMemo(
    () => [...new Set([...shown.map((s) => s.date.slice(0, 7)).filter(Boolean), currentMonth])].sort().reverse(),
    [shown],
  )
  const latest = shown.map((s) => s.date).filter(Boolean).sort().pop()?.slice(0, 7) ?? currentMonth
  const m = month && months.includes(month) ? month : latest
  const inMonth = shown
    .filter((s) => s.date.startsWith(m))
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
  const undated = real.filter((s) => !s.date)
  const others = all.filter((s) => s.kind !== 'slip')
  const open = openKey ? slips.get(openKey) ?? DEMO.find((s) => s.key === openKey) : undefined

  return (
    <>
      <header
        className="sticky top-0 z-[5] flex items-center justify-between gap-3 bg-bg pad-x pb-2.5"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 14px)' }}
      >
        <h1 className="font-display text-xl font-medium">{t('app.name')}</h1>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={() => setLang(i18n.language === 'en' ? 'th' : 'en')}
            aria-label={t('app.switchLang')}
            title={t('app.switchLang')}
            className="min-h-10 min-w-11 rounded-full bg-cream px-3 font-display text-sm"
          >
            {i18n.language === 'en' ? 'ไทย' : 'EN'}
          </button>
          <select
            aria-label={t('app.selectMonth')}
            value={m}
            onChange={(e) => setMonth(e.target.value)}
            className="min-h-10 rounded-full border-0 bg-petal px-3 font-display"
          >
            {months.map((x) => (
              <option key={x} value={x}>{monthLabel(x)}</option>
            ))}
          </select>
        </div>
      </header>

      <main className="mx-auto max-w-[560px] pad-x pt-1" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 116px)' }}>
        {view === 'summary' && <SummaryView month={m} inMonth={inMonth} demo={demo} undated={undated.length} onOpen={setOpenKey} onAdd={() => go('add')} onUndated={() => go('list')} />}
        {view === 'list' && <ListView inMonth={inMonth} undated={undated} onOpen={setOpenKey} />}
        {view === 'add' && (
          <AddView
            enqueue={proc.enqueue}
            state={proc.state}
            result={proc.result}
            hasKey={hasKey}
            folder={folder}
            onSettings={() => go('more')}
            onDone={(nm) => {
              if (nm) setMonth(nm)
              proc.clearResult()
              go('summary')
            }}
          />
        )}
        {view === 'stats' && <StatsView month={m} inMonth={inMonth} />}
        {view === 'more' && (
          <MoreView
            month={m}
            inMonth={inMonth}
            others={others}
            settings={settings}
            onSettings={(s) => {
              setSettings(s)
              saveSettings(s)
            }}
            onOpen={setOpenKey}
          />
        )}
      </main>

      <TabBar view={view} onChange={go} busy={proc.state.running} />

      {open && (
        <EditSheet
          key={open.key}
          slip={open}
          onClose={() => setOpenKey(null)}
          onPatch={(p) => patch(open.key, p)}
          onDelete={() => {
            setOpenKey(null)
            remove(open.key)
          }}
        />
      )}
    </>
  )
}
