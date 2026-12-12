import { FileText, FolderOpen, Images, KeyRound, type LucideIcon } from 'lucide-react'
import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { msgText, type Msg } from '../i18n'
import { baht } from '../lib/format'
import { IMG_RE } from '../lib/image'
import { PREVIEW } from '../lib/typhoon'
import { FolderCard } from '../components/FolderCard'
import type { FolderWatch } from '../lib/folderWatch'
import type { Job, RunResult, RunState } from '../lib/useProcessor'

const fromFile = (f: File): Job => ({
  name: f.name,
  type: f.type,
  src: `b:${f.webkitRelativePath || f.name}|${f.size}|${f.lastModified}`,
  read: () => f.arrayBuffer(),
})

const isTouch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches
const canPickDir = typeof document !== 'undefined' && 'webkitdirectory' in document.createElement('input') && !isTouch

async function filesFromDrop(e: DragEvent): Promise<File[]> {
  const entries = [...e.dataTransfer.items].map((i) => i.webkitGetAsEntry?.()).filter(Boolean) as FileSystemEntry[]
  if (!entries.some((x) => x.isDirectory)) return [...e.dataTransfer.files]
  const out: File[] = []
  const walk = async (en: FileSystemEntry): Promise<void> => {
    if (en.isFile) out.push(await new Promise<File>((r, j) => (en as FileSystemFileEntry).file(r, j)))
    else {
      const rd = (en as FileSystemDirectoryEntry).createReader()
      let batch: FileSystemEntry[]
      do {
        batch = await new Promise((r, j) => rd.readEntries(r, j))
        for (const b of batch) await walk(b)
      } while (batch.length)
    }
  }
  for (const en of entries) await walk(en)
  return out
}

function BigButton({ Icon, title, sub, tone, iconColor, onClick }: {
  Icon: LucideIcon; title: string; sub: string; tone: string; iconColor: string; onClick: () => void
}) {
  return (
    <button onClick={onClick} className={`grid min-h-[88px] grid-cols-[56px_minmax(0,1fr)] items-center gap-3.5 rounded-3xl p-4 text-start shadow-[0_5px_0_var(--color-line)] ${tone}`}>
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-card">
        <Icon size={28} color={iconColor} />
      </span>
      <span>
        <b className="block font-display text-lg font-medium">{title}</b>
        <span className="text-sm text-mut">{sub}</span>
      </span>
    </button>
  )
}

export function AddView({ enqueue, state, result, hasKey, folder, onSettings, onDone }: {
  enqueue: (jobs: Job[]) => number
  state: RunState
  result: RunResult | null
  hasKey: boolean
  folder: FolderWatch
  onSettings: () => void
  onDone: (month?: string) => void
}) {
  const { t } = useTranslation()
  const gal = useRef<HTMLInputElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const dir = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<Msg | null>(null)
  const [over, setOver] = useState(false)

  const take = (files: Iterable<File>) => {
    const imgs = [...files].filter((f) => IMG_RE.test(f.name) || f.type.startsWith('image/'))
    if (!imgs.length) return setMsg({ key: 'add.noImages' })
    const n = enqueue(imgs.map(fromFile))
    setMsg(n ? null : { key: 'add.noNew' })
  }
  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) take(e.target.files)
    e.target.value = ''
  }

  if (!hasKey && !PREVIEW)
    return (
      <section className="rise">
        <h2 className="mt-1.5 mb-2.5 font-display text-[19px] font-medium">{t('add.title')}</h2>
        <div className="card grid gap-3 p-5">
          <KeyRound className="text-sun-ink" size={32} />
          <p className="m-0">{t('add.needKey')}</p>
          <button onClick={onSettings} className="min-h-[46px] rounded-full bg-sun px-5 font-medium text-[#3f2c05]">
            {t('add.goSettings')}
          </button>
        </div>
      </section>
    )

  const pct = state.total ? (state.done / state.total) * 100 : 0
  return (
    <section className="rise">
      <h2 className="mt-1.5 mb-1 font-display text-[19px] font-medium">{t('add.title')}</h2>
      <p className="mt-0 mb-3 text-sm text-mut">{t('add.hint')}</p>
      {PREVIEW && (
        <p className="mb-3 rounded-2xl bg-sun px-4 py-2.5 text-sm text-[#3f2c05]">
          {t('add.preview')}
        </p>
      )}
      <div className="grid gap-3">
        <FolderCard fw={folder} />
        <BigButton Icon={Images} title={t('add.gallery')} sub={t('add.gallerySub')} tone="bg-petal" iconColor="#d99a00" onClick={() => gal.current?.click()} />
        <BigButton Icon={FileText} title={t('add.files')} sub={t('add.filesSub')} tone="bg-sky" iconColor="#4a9be0" onClick={() => file.current?.click()} />
        {canPickDir && (
          <BigButton Icon={FolderOpen} title={t('add.folder')} sub={t('add.folderSub')} tone="bg-mint" iconColor="#2fae7c" onClick={() => dir.current?.click()} />
        )}
        {!isTouch && (
          <div
            onDragOver={(e) => { e.preventDefault(); setOver(true) }}
            onDragLeave={() => setOver(false)}
            onDrop={async (e) => { e.preventDefault(); setOver(false); take(await filesFromDrop(e)) }}
            className={`rounded-3xl border-[3px] border-dashed border-sun p-[18px] text-center text-mut ${over ? 'bg-petal' : ''}`}
          >
            {t('add.drop')}
          </div>
        )}
        <input ref={gal} type="file" accept="image/*" multiple hidden onChange={onPick} />
        <input ref={file} type="file" accept=".jpg,.jpeg,.png,.webp,.heic,.heif,image/jpeg,image/png,image/webp" multiple hidden onChange={onPick} />
        <input ref={dir} type="file" multiple hidden onChange={onPick} {...{ webkitdirectory: '' }} />

        {state.running && (
          <div className="card p-[18px]" role="status">
            <div className="h-3 overflow-hidden rounded-full bg-line">
              <i className="block h-full rounded-full bg-sun transition-[width] duration-300" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-2">
              {t('add.reading', { done: state.done, total: state.total })}
            </div>
            <div className="text-sm text-mut">{state.note ? msgText(state.note) : t('add.quota')}</div>
          </div>
        )}

        {!state.running && (msg || result) && (
          <div className="card grid gap-2 p-[18px]" role="status">
            {msg && <div>{msgText(msg)}</div>}
            {result && !result.error && (
              <div>
                {t('add.finished', { total: result.total, slips: result.newSlips, amount: baht(result.newSum) })}
              </div>
            )}
            {result?.error && <div className="text-[#c4502a]">{msgText(result.error)}</div>}
            {result && result.failed.length > 0 && (
              <details className="text-sm text-mut">
                <summary className="cursor-pointer">{t('add.failed', { count: result.failed.length })}</summary>
                <ul className="mt-1 pl-5">{result.failed.map((f, i) => <li key={i}>{f.name}: {msgText(f.msg)}</li>)}</ul>
              </details>
            )}
            {result?.newSlips ? (
              <button onClick={() => onDone(result.newestMonth)} className="mt-1 min-h-[46px] rounded-full bg-sun px-5 font-medium text-[#3f2c05]">
                {t('add.viewSummary')}
              </button>
            ) : null}
          </div>
        )}
      </div>
    </section>
  )
}
