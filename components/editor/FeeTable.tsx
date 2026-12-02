import { FEE_META, type FeeCode } from '@lib/catalog'
import type { Dict } from '@lib/i18n'
import type { FeeInput, Lang, QuoteDocument, QuoteInput } from '@lib/types'
import { money } from '@lib/utils'
import { cn } from '@lib/utils'
import { CoverageBadge, coverageIcon } from '@/components/ui'

export const FeeTable = ({
  doc,
  input,
  setFee,
  resetFee,
  t,
  lang,
  fxRate,
}: {
  doc: QuoteDocument
  input: QuoteInput
  setFee: (code: string, patch: Partial<FeeInput>) => void
  resetFee: (code: string) => void
  t: Dict
  lang: Lang
  fxRate: number
}) => {
  const unitLabel = (line: { basis: string }): string =>
    line.basis === 'percent_of_value' ? '%' : line.basis === 'per_container' ? '' : ''

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white shadow-card">
      <div className="hidden grid-cols-[minmax(0,2.6fr)_56px_132px_minmax(0,2.2fr)_86px] gap-3 border-b border-line bg-ink px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-cream/85 md:grid">
        <div>{t.doc.feeCols.item}</div>
        <div>{t.doc.feeCols.currency}</div>
        <div className="text-right">{t.doc.feeCols.amount}</div>
        <div>{t.doc.feeCols.basis}</div>
        <div className="text-right">{t.doc.feeCols.included}</div>
      </div>

      {doc.stages.map((stage) => (
        <div key={stage.code} className="border-b border-line last:border-b-0">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F1EADB] px-4 py-2">
            <div className="flex items-center gap-2">
              <span className="bg-ink px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-cream">
                {String(stage.order).padStart(2, '0')}
              </span>
              <span className="text-[12px] font-semibold text-ink">
                {lang === 'zh' ? stage.nameZh : stage.nameEn}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <CoverageBadge status={stage.status} dict={t} />
              <span className="text-[10.5px] text-ink-mute">
                {t.coverage.stageSubtotal} <b className="text-ink">{stage.currency} {money(stage.subtotal)}</b>
              </span>
            </div>
          </div>

          {stage.lines.map((line, lineIndex) => {
            const meta = FEE_META[line.code as FeeCode]
            const feeInput = input.fees[line.code]
            const isPercent = line.basis === 'percent_of_value'
            const storesCny = meta.currency === 'CNY' && !isPercent
            return (
              <div
                key={line.code}
                className={cn(
                  'grid gap-2 border-t border-line/70 px-4 py-2.5 md:grid-cols-[minmax(0,2.6fr)_56px_132px_minmax(0,2.2fr)_86px] md:items-center md:gap-3',
                  lineIndex % 2 === 1 && 'bg-[#FCFAF5]',
                  !line.included && 'bg-[#FCFAF7]',
                )}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={cn('text-[12px] font-medium', line.included ? 'text-ink' : 'text-ink-mute')}>
                      {lang === 'zh' ? line.nameZh : line.nameEn}
                    </span>
                    {line.overridden ? (
                      <span className="rounded border border-copper/40 bg-copper/5 px-1 py-0.5 text-[9px] text-copper">
                        {t.editor.feeOverridden}
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-0.5 text-[10px] leading-snug text-ink-mute">
                    {lang === 'zh' ? line.remarkZh : line.remarkEn}
                  </div>
                </div>

                <div className="text-[10px] text-ink-mute md:text-center">{line.currency}</div>

                <div className="flex items-center justify-between gap-2 md:h-[52px] md:flex-col md:items-end md:justify-center">
                  <div className="order-2 text-[12.5px] font-semibold tabular-nums md:order-1">
                    {line.included ? '' : '≈ '}
                    {line.currency} {money(line.amount)}
                  </div>
                  <div className="order-1 flex items-center gap-1 md:order-2">
                    <span className="text-[9.5px] text-ink-mute">{isPercent ? '' : '$'}</span>
                    <input
                      type="number"
                      min={0}
                      step={isPercent ? '0.0001' : '0.01'}
                      value={line.unitPrice}
                      onChange={(event) => {
                        const usd = event.target.value === '' ? 0 : Number(event.target.value)
                        const native = storesCny ? Math.round((Number.isFinite(usd) ? usd : 0) * fxRate * 100) / 100 : usd
                        setFee(line.code, { unitPrice: Number.isFinite(native) ? native : 0, overridden: true })
                      }}
                      className="h-6 w-[74px] rounded border border-line bg-white px-1.5 text-right text-[10.5px] tabular-nums text-ink outline-none focus:border-copper"
                      aria-label={`${lang === 'zh' ? line.nameZh : line.nameEn} ${t.editor.feeUnitPrice}`}
                    />
                    <span className="text-[9.5px] text-ink-mute">{isPercent ? '%' : ''}</span>
                    {feeInput?.overridden ? (
                      <button
                        type="button"
                        onClick={() => resetFee(line.code)}
                        title={t.editor.feeOverrideReset}
                        className="text-[9px] text-copper hover:underline"
                      >
                        ↺
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="hidden text-[10px] leading-snug text-ink-mute md:block">
                  {lang === 'zh' ? line.remarkZh : line.remarkEn}
                </div>

                <div className="flex items-center justify-between md:justify-end">
                  <span className="text-[10px] text-ink-mute md:hidden">{t.doc.feeCols.included}</span>
                  <CoverageBadge status={line.status} dict={t} />
                </div>
              </div>
            )
          })}

          <div className="flex items-center justify-between border-t border-line bg-[#FBF7EF] px-4 py-2 text-[11px]">
            <span className="text-ink-mute">
              {t.coverage.stageSubtotal} · {lang === 'zh' ? stage.nameZh : stage.nameEn}
            </span>
            <span className="font-semibold tabular-nums text-ink">
              {stage.currency} {money(stage.subtotal)}
            </span>
          </div>
        </div>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-2 bg-cream/50 px-4 py-2.5 text-[10.5px] text-ink-mute">
        <span>
          {coverageIcon('included')} {t.coverage.included} · {coverageIcon('partial')} {t.coverage.partial} ·{' '}
          {coverageIcon('excluded')} {t.coverage.excluded}
        </span>
        <span>{t.editor.sectionFeesHint}</span>
      </div>
    </div>
  )
}
