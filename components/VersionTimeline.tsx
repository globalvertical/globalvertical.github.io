import type { Dict } from '@lib/i18n'
import type { QuoteVersionRecord } from '@lib/types'
import { fmtDateTime, money } from '@lib/utils'
import { IconClock, IconEye, IconRefresh } from '@/components/icons'
import { Button } from '@/components/ui'

export const VersionTimeline = ({
  versions,
  currentVersion,
  t,
  onView,
  onRestore,
}: {
  versions: QuoteVersionRecord[]
  currentVersion: number
  t: Dict
  onView: (version: QuoteVersionRecord) => void
  onRestore: (version: QuoteVersionRecord) => void
}) => (
  <div className="rounded-xl border border-line bg-white shadow-card">
    <div className="flex items-center justify-between border-b border-line px-4 py-3">
      <h3 className="flex items-center gap-1.5 font-serif text-[15px] font-semibold text-ink">
        <IconClock size={14} className="text-copper" />
        {t.versions.title}
      </h3>
      <span className="text-[10px] text-ink-mute">{t.versions.count.replace('{n}', String(versions.length))}</span>
    </div>
    {versions.length === 0 ? (
      <p className="px-4 py-4 text-[11.5px] text-ink-mute">{t.versions.empty}</p>
    ) : (
      <ol className="max-h-[360px] space-y-0 overflow-y-auto px-3 py-2">
        {[...versions]
          .sort((a, b) => b.version - a.version)
          .map((version) => {
            const latest = version.version === currentVersion
            return (
              <li key={version.id} className="relative border-l border-line pb-3 pl-4 pt-1.5 last:pb-0">
                <span
                  className={`absolute -left-[5px] top-[9px] h-2.5 w-2.5 rounded-full border-2 border-white ${
                    latest ? 'bg-copper' : 'bg-line'
                  }`}
                />
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-serif text-[13px] font-semibold text-ink">
                        {t.versions.badge.replace('{n}', String(version.version))}
                      </span>
                      {latest ? (
                        <span className="rounded-full bg-copper/10 px-1.5 py-0.5 text-[9px] text-copper">
                          {t.versions.latest}
                        </span>
                      ) : null}
                      <span className="text-[9.5px] text-ink-mute">🔒</span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-ink-mute">{fmtDateTime(version.createdAt)}</div>
                    <div className="mt-0.5 text-[11px] font-medium tabular-nums text-ink-soft">
                      ${money(version.total)}
                    </div>
                    {version.note ? (
                      <div className="mt-0.5 line-clamp-2 text-[10px] text-ink-mute">{version.note}</div>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 flex-col gap-1">
                    <Button variant="secondary" size="sm" onClick={() => onView(version)}>
                      <IconEye size={12} />
                      {t.versions.view}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => onRestore(version)}>
                      <IconRefresh size={12} />
                      {t.versions.restore}
                    </Button>
                  </div>
                </div>
              </li>
            )
          })}
      </ol>
    )}
    <p className="border-t border-line px-4 py-2 text-[10px] leading-relaxed text-ink-mute">
      {t.versions.snapshotHint}
    </p>
  </div>
)

export const VersionCompactList = ({
  versions,
  t,
  onView,
}: {
  versions: QuoteVersionRecord[]
  t: Dict
  onView: (version: QuoteVersionRecord) => void
}) => (
  <div className="flex flex-wrap gap-1.5">
    {versions.map((version) => (
      <button
        key={version.id}
        type="button"
        onClick={() => onView(version)}
        className="rounded border border-line bg-white px-2 py-1 text-[10.5px] text-ink-soft transition hover:border-copper/40 hover:text-copper"
      >
        v{version.version} · ${money(version.total)}
      </button>
    ))}
  </div>
)
