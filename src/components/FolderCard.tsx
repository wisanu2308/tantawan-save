import { FolderLock, FolderSync, RefreshCw, Unlock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { msgText } from '../i18n'
import type { FolderWatch } from '../lib/folderWatch'

export function FolderCard({ fw }: { fw: FolderWatch }) {
  const { t } = useTranslation()
  if (!fw.supported)
    return (
      <div className="card grid gap-1.5 p-[18px] text-sm">
        <b className="flex items-center gap-2 font-display text-base font-medium">
          <FolderLock size={20} className="text-sun-ink" /> {t('folder.title')}
        </b>
        <p className="m-0 text-mut">
          {t('folder.unsupported')}
        </p>
      </div>
    )

  if (!fw.name)
    return (
      <button
        onClick={fw.pick}
        className="grid min-h-[88px] grid-cols-[56px_minmax(0,1fr)] items-center gap-3.5 rounded-3xl bg-mint p-4 text-start shadow-[0_5px_0_var(--color-line)]"
      >
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-card">
          <FolderLock size={28} color="#2fae7c" />
        </span>
        <span>
          <b className="block font-display text-lg font-medium">{t('folder.title')}</b>
          <span className="text-sm text-mut">{t('folder.sub')}</span>
        </span>
        {fw.info && <span className="col-span-2 text-sm text-[#c4502a]">{msgText(fw.info)}</span>}
      </button>
    )

  const live = fw.status === 'watching'
  return (
    <div className="grid gap-3 rounded-3xl bg-mint p-[18px] shadow-[0_5px_0_var(--color-line)]">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-card">
          <FolderSync size={24} color="#2fae7c" />
        </span>
        <div>
          <b className="block truncate font-display text-lg font-medium">{fw.name}</b>
          <span className="text-sm text-mut">
            <span className={`mr-1.5 inline-block h-2.5 w-2.5 rounded-full ${live ? 'bg-[#43c98f]' : 'bg-mut'}`} />
            {live ? t('folder.watching') : fw.status === 'needs-permission' ? t('folder.needsPermission') : t('folder.stopped')}
          </span>
        </div>
      </div>
      {fw.status === 'needs-permission' && (
        <button onClick={fw.allow} className="min-h-[46px] rounded-full bg-sun px-5 font-medium text-[#3f2c05]">
          {t('folder.allow')}
        </button>
      )}
      <label className="grid gap-1.5">
        <span className="text-sm text-mut">{t('folder.since')}</span>
        <input type="date" value={fw.since} onChange={(e) => e.target.value && fw.setSince(e.target.value)} className="field" />
      </label>
      {fw.info && <p className="m-0 text-sm text-mut">{msgText(fw.info)}</p>}
      <div className="grid grid-cols-3 gap-2">
        <button onClick={fw.scanNow} disabled={!live} className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-card px-2 text-sm font-medium disabled:opacity-50">
          <RefreshCw size={16} /> {t('folder.scanNow')}
        </button>
        <button onClick={fw.pick} className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-card px-2 text-sm font-medium">
          <FolderLock size={16} /> {t('folder.change')}
        </button>
        <button onClick={fw.forget} className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-card px-2 text-sm font-medium">
          <Unlock size={16} /> {t('folder.forget')}
        </button>
      </div>
    </div>
  )
}
