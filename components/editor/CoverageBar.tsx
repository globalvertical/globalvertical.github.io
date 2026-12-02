import { useState } from 'react'
import type { Dict } from '@lib/i18n'
import type { Lang, QuoteDocument, StageCode } from '@lib/types'
import { money } from '@lib/utils'
import { cn } from '@lib/utils'
import { coverageIcon, coverageStyles } from '@/components/ui'
import { IconChevronDown } from '@/components/icons'

export const CoverageBar = ({
  doc,
  t,
  lang,
}: {
  doc: QuoteDocument
  t: Dict
  lang: Lang
}) => {
  const [expanded, setExpanded] = useState<StageCode | null>(null)

  return (
    <div className="rounded-xl border border-line bg-white shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-mute">
          {t.coverage.statusLabel}
        </span>
        <span className="text-[10.5px] text-ink-mute">✅ {t.coverage.included} · ⚠️ {t.coverage.partial} · ❌ {t.coverage.excluded}</span>
      </div>
      <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3 xl:grid-cols-6">
        {doc.stages.map((stage) => {
          const active = expanded === stage.code
          return (
            <button
              key={stage.code}
              type="button"
              data-testid={`stage-${stage.code}`}
              onClick={() => setExpanded(active ? null : stage.code)}
              className={cn('bg-white px-3 py-3 text-left transition hover:bg-cream/40', active && 'bg-cream/60')}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[9.5px] font-semibold tracking-wide text-ink-mute">
                  {String(stage.order).padStart(2, '0')}
                </span>
                <span className="text-[10px]">{coverageIcon(stage.status)}</span>
              </div>
              <div className="mt-1 text-[11.5px] font-medium leading-tight text-ink">
                {lang === 'zh' ? stage.nameZh : stage.nameEn}
              </div>
              <div className="mt-0.5 text-[10px] text-ink-mute">{t.coverage[stage.status]}</div>
              <div className="mt-1.5 flex items-center justify-between">
                <span className="text-[10.5px] font-medium tabular-nums text-ink-soft">
                  {stage.currency} {money(stage.subtotal)}
                </span>
                <IconChevronDown
                  size={12}
                  className={cn('text-ink-mute transition', active && 'rotate-180')}
                />
              </div>
            </button>
          )
        })}
      </div>

      {expanded ? (() => {
        const stage = doc.stages.find((item) => item.code === expanded)
        if (!stage) return null
        return (
          <div className="border-t border-line">
            <div className="bg-white px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[12px] font-semibold text-ink">
                  {lang === 'zh' ? `${stage.nameZh} · ${stage.nameEn}` : stage.nameEn}
                </div>
                <div className="text-[11px]">
                  {t.coverage.stageSubtotal}: <b>{stage.currency} {money(stage.subtotal)}</b>
                </div>
              </div>
              <div className="mt-2 divide-y divide-line/70">
                {stage.lines.map((line) => (
                  <div key={line.code} className="flex items-center justify-between gap-3 py-1.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11.5px] text-ink">
                        <span className="text-[9px]">{coverageIcon(line.status)}</span>
                        <span className="truncate">{lang === 'zh' ? line.nameZh : line.nameEn}</span>
                      </div>
                      {line.noteZh || line.noteEn ? (
                        <div className="mt-0.5 text-[10px] text-ink-mute">
                          {lang === 'zh' ? line.noteZh : line.noteEn}
                        </div>
                      ) : null}
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-[11.5px] font-medium tabular-nums">
                        {line.amount === 0 ? '—' : `$${money(line.amount)}`}
                      </div>
                      <div className="text-[9.5px] text-ink-mute">
                        {line.included ? t.coverage.includedShort : t.coverage.excludedShort}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      })() : null}
    </div>
  )
}
