import { getServiceTermOptions } from '@lib/catalog'
import type { Dict } from '@lib/i18n'
import type { Lang, QuoteInput, ServiceTerm, TradeTerm } from '@lib/types'
import { cn } from '@lib/utils'
import { IconAlert, IconCheck } from '@/components/icons'
import { Card, SectionHeading } from '@/components/ui'

const TRADE_TERMS: TradeTerm[] = ['EXW', 'FOB', 'CIF']

export const MatrixSection = ({
  input,
  update,
  t,
  lang,
}: {
  input: QuoteInput
  update: (patch: Partial<QuoteInput>) => void
  t: Dict
  lang: Lang
}) => {
  const options = getServiceTermOptions(input.tradeTerm)

  const selectTradeTerm = (tradeTerm: TradeTerm) => {
    const nextOptions = getServiceTermOptions(tradeTerm)
    const current = nextOptions.find((option) => option.available && option.code === input.serviceTerm)
    const nextService =
      current?.code ??
      nextOptions.find((option) => option.available && option.recommended)?.code ??
      nextOptions.find((option) => option.available)?.code ??
      null
    update({ tradeTerm, serviceTerm: nextService })
  }

  const serviceName = (code: ServiceTerm): string =>
    lang === 'zh' ? `${t.terms.service[code].name} · ${t.terms.service[code].full}` : t.terms.service[code].name

  return (
    <Card className="p-4 sm:p-5">
      <SectionHeading
        eyebrow="TRADE TERM / SERVICE TERM"
        title={t.editor.sectionTerms}
        subtitle={t.editor.sectionTermsHint}
      />

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {TRADE_TERMS.map((term) => {
          const active = input.tradeTerm === term
          return (
            <button
              key={term}
              type="button"
              data-testid={`trade-${term}`}
              onClick={() => selectTradeTerm(term)}
              className={cn(
                'rounded-lg border p-3 text-left transition',
                active
                  ? 'border-ink bg-ink text-cream shadow-sm'
                  : 'border-line bg-white hover:border-ink/30 hover:bg-cream/40',
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-serif text-[15px] font-semibold">{term}</span>
                {active ? <IconCheck size={15} className="text-copper-soft" /> : null}
              </div>
              <div className={cn('mt-0.5 text-[11px]', active ? 'text-cream/70' : 'text-ink-mute')}>
                {t.terms.trade[term].full}
              </div>
              <div className={cn('mt-1.5 text-[11px] leading-snug', active ? 'text-cream/85' : 'text-ink-soft')}>
                {t.terms.trade[term].desc}
              </div>
            </button>
          )
        })}
      </div>

      <div className="mt-3 flex gap-2 rounded-lg border border-copper/25 bg-copper/5 px-3 py-2.5 text-[11.5px] leading-relaxed text-[#7A4E1A]">
        <span className="mt-0.5 shrink-0">
          <IconAlert size={14} />
        </span>
        <span>{t.matrix.banner[input.tradeTerm]}</span>
      </div>

      <div className="mt-4 grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
        {options.map((option) => {
          const info = t.terms.service[option.code]
          const selected = input.serviceTerm === option.code
          const reason = t.matrix.reasons[input.tradeTerm][option.code]
          return (
            <button
              key={option.code}
              type="button"
              data-testid={`service-${option.code}`}
              disabled={!option.available}
              onClick={() => update({ serviceTerm: option.code })}
              title={!option.available ? reason : undefined}
              className={cn(
                'flex h-full flex-col rounded-lg border p-3 text-left transition',
                option.available
                  ? selected
                    ? 'border-copper bg-cream/70 ring-1 ring-copper/40'
                    : 'border-line bg-white hover:border-copper/40 hover:bg-cream/30'
                  : 'cursor-not-allowed border-dashed border-line/80 bg-paper/50 opacity-70',
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className={cn('font-serif text-[13.5px] font-semibold', selected ? 'text-ink' : 'text-ink-soft')}>
                    {serviceName(option.code)}
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-ink-mute">{info.interval}</div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {option.recommended ? (
                    <span className="rounded-full bg-ink px-1.5 py-0.5 text-[9px] text-cream">{t.matrix.recommended}</span>
                  ) : null}
                  {option.extended ? (
                    <span className="rounded-full border border-copper/40 px-1.5 py-0.5 text-[9px] text-copper">
                      {t.matrix.extended}
                    </span>
                  ) : null}
                  {selected ? <IconCheck size={14} className="text-copper" /> : null}
                </div>
              </div>

              {option.available ? (
                <>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {info.includes.slice(0, 3).map((item) => (
                      <span key={item} className="rounded bg-[#EFF6F1] px-1.5 py-0.5 text-[9.5px] text-ok">
                        + {item}
                      </span>
                    ))}
                    {info.excludes.slice(0, 2).map((item) => (
                      <span key={item} className="rounded bg-[#FBEFED] px-1.5 py-0.5 text-[9.5px] text-bad">
                        − {item}
                      </span>
                    ))}
                  </div>
                  {info.note ? (
                    <p className="mt-1.5 text-[10px] leading-snug text-copper">{info.note}</p>
                  ) : null}
                </>
              ) : (
                <p className="mt-2 text-[10px] leading-snug text-ink-mute">{reason}</p>
              )}
            </button>
          )
        })}
      </div>
    </Card>
  )
}
