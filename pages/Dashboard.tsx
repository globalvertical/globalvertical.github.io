import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { listAllVersions, listQuotes } from '@lib/db'
import { getServiceTermOptions, TRADE_TERM_MATRIX } from '@lib/catalog'
import type { QuoteRecord, ServiceTerm, TradeTerm } from '@lib/types'
import { money, fmtDate } from '@lib/utils'
import { useApp } from '@/state/AppContext'
import { IconArrowLeft, IconDoc, IconPlus, IconSpark } from '@/components/icons'
import { Button, Card, CoverageBadge, SectionHeading, StatusBadge } from '@/components/ui'
import { cn } from '@lib/utils'

const tradeTerms: TradeTerm[] = ['EXW', 'FOB', 'CIF']

const Dashboard = () => {
  const { t, lang, company } = useApp()
  const [quotes, setQuotes] = useState<QuoteRecord[]>([])
  const [versionCount, setVersionCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const [records, versions] = await Promise.all([listQuotes(), listAllVersions()])
      if (!cancelled) {
        setQuotes(records)
        setVersionCount(versions.length)
        setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const quotedTotal = useMemo(
    () => quotes.filter((quote) => quote.status === 'quoted').reduce((sum, quote) => sum + quote.total, 0),
    [quotes],
  )
  const activeCount = useMemo(() => quotes.filter((quote) => quote.status !== 'archived').length, [quotes])
  const recent = quotes.slice(0, 5)

  const stats = [
    { label: t.dashboard.statQuotes, value: loading ? '—' : String(quotes.length), hint: t.list.title },
    { label: t.dashboard.statVersions, value: loading ? '—' : String(versionCount), hint: t.versions.title },
    { label: t.dashboard.statQuoted, value: loading ? '—' : `$${money(quotedTotal)}`, hint: 'USD' },
    {
      label: t.dashboard.statActive,
      value: loading ? '—' : String(activeCount),
      hint: `${t.status.draft} / ${t.status.quoted}`,
    },
  ]

  const serviceLabel = (code: ServiceTerm) => t.terms.service[code].name

  return (
    <div className="space-y-7">
      {/* hero */}
      <section className="relative overflow-hidden rounded-2xl border border-line bg-white shadow-card">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_-20%,#F3E7D2_0%,rgba(243,231,210,0)_45%),radial-gradient(circle_at_5%_120%,#EAF0F3_0%,rgba(234,240,243,0)_40%)]" />
        <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.25fr_0.9fr] lg:p-10">
          <div>
            <div className="eyebrow flex items-center gap-2">
              <IconSpark size={13} />
              {t.app.tagline}
            </div>
            <h1 className="mt-3 max-w-2xl font-serif text-[30px] font-semibold leading-[1.15] tracking-tight text-ink sm:text-[38px]">
              {t.dashboard.title}
            </h1>
            <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-ink-soft">{t.dashboard.lead}</p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link to="/quotes/new">
                <Button>
                  <IconPlus size={15} />
                  {t.dashboard.ctaNew}
                </Button>
              </Link>
              <Link to="/company">
                <Button variant="secondary">{t.dashboard.ctaCompany}</Button>
              </Link>
            </div>
            <div className="mt-6 flex items-center gap-3 text-[11px] text-ink-mute">
              <span className="h-1.5 w-1.5 rounded-full bg-copper" />
              {t.dashboard.storageNote}
            </div>
          </div>
          <div className="relative">
            <div className="rounded-xl border border-line/80 bg-cream/70 p-4 backdrop-blur-sm">
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-mute">
                {t.matrix.title}
              </div>
              <div className="mt-3 space-y-2.5">
                {(['EXW', 'FOB', 'CIF'] as TradeTerm[]).map((trade) => {
                  const options = getServiceTermOptions(trade)
                  const available = options.filter((option) => option.available)
                  return (
                    <div key={trade} className="rounded-lg border border-line bg-white/80 p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-[13px] font-semibold text-ink">
                          {t.terms.trade[trade].name.split(' ')[0]}
                        </span>
                        <span className="text-[10px] text-ink-mute">
                          {available.length} / 6
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {available.length === 0 ? (
                          <span className="text-[10.5px] text-ink-mute">{t.matrix.blocked}</span>
                        ) : (
                          available.map((option) => (
                            <span
                              key={option.code}
                              className={cn(
                                'rounded border px-1.5 py-0.5 text-[10px]',
                                option.extended
                                  ? 'border-copper/30 bg-copper/5 text-copper'
                                  : 'border-line bg-paper text-ink-soft',
                              )}
                            >
                              {serviceLabel(option.code)}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* stats */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="p-4 sm:p-5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-ink-mute">{stat.label}</div>
            <div className="mt-2 font-serif text-[24px] font-semibold leading-none tracking-tight text-ink sm:text-[28px]">
              {stat.value}
            </div>
            <div className="mt-2 text-[10.5px] text-ink-mute">{stat.hint}</div>
          </Card>
        ))}
      </section>

      {/* recent + matrix */}
      <section className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
            <h2 className="font-serif text-lg font-semibold text-ink">{t.dashboard.recentTitle}</h2>
            <Link to="/quotes" className="text-[11.5px] font-medium text-copper hover:underline">
              {t.dashboard.viewAll}
            </Link>
          </div>
          {recent.length === 0 ? (
            <div className="px-5 pb-6 pt-2 text-[12.5px] text-ink-mute">{t.dashboard.recentEmpty}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-t border-line">
                <thead>
                  <tr className="bg-cream/50">
                    <th className="table-th">{t.list.colNo}</th>
                    <th className="table-th">{t.list.colCustomer}</th>
                    <th className="table-th">{t.list.colTerms}</th>
                    <th className="table-th text-right">{t.list.colTotal}</th>
                    <th className="table-th">{t.list.colStatus}</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((quote) => (
                    <tr key={quote.id} className="border-t border-line/70 transition hover:bg-cream/30">
                      <td className="table-td font-medium">
                        <Link to={`/quotes/${quote.id}`} className="hover:text-copper">
                          {quote.quoteNo}
                        </Link>
                        <div className="text-[10.5px] text-ink-mute">{fmtDate(quote.createdAt)}</div>
                      </td>
                      <td className="table-td">
                        <div className="max-w-[190px] truncate">{quote.customerName}</div>
                        <div className="text-[10.5px] text-ink-mute">{quote.consigneeCity}</div>
                      </td>
                      <td className="table-td text-[12px]">
                        <div>{quote.tradeTerm}</div>
                        <div className="text-[10.5px] text-ink-mute">
                          {quote.serviceTerm ? t.terms.service[quote.serviceTerm].name : '—'}
                        </div>
                      </td>
                      <td className="table-td text-right font-medium tabular-nums">${money(quote.total)}</td>
                      <td className="table-td">
                        <StatusBadge status={quote.status} dict={t} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <SectionHeading
            eyebrow="MATRIX"
            title={t.dashboard.matrixTitle}
            subtitle={t.dashboard.matrixHint}
          />
          <div className="mt-4 space-y-4">
            {tradeTerms.map((trade) => {
              const options = getServiceTermOptions(trade)
              const available = options.filter((option) => option.available)
              const blocked = options.filter((option) => !option.available)
              return (
                <div key={trade} className="rounded-lg border border-line bg-paper/40 p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-serif text-[14px] font-semibold">{t.terms.trade[trade].name}</span>
                    <span className="text-[10px] uppercase tracking-wider text-ink-mute">
                      {available.length} {t.matrix.available}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {available.map((option) => (
                      <span
                        key={option.code}
                        className={cn(
                          'rounded-full border px-2 py-0.5 text-[11px]',
                          option.extended
                            ? 'border-copper/30 bg-white text-copper'
                            : 'border-ok/25 bg-white text-ok',
                        )}
                      >
                        {serviceLabel(option.code)}
                        {option.extended ? ` · ${t.matrix.extended}` : ''}
                      </span>
                    ))}
                    {available.length === 0 ? (
                      <span className="rounded-full border border-bad/20 bg-white px-2 py-0.5 text-[11px] text-bad">
                        {t.matrix.blocked}
                      </span>
                    ) : null}
                  </div>
                  {blocked.length > 0 && available.length > 0 ? (
                    <p className="mt-2 text-[10.5px] leading-relaxed text-ink-mute">
                      {t.matrix.blocked}: {blocked.map((option) => serviceLabel(option.code)).join(' · ')}
                    </p>
                  ) : null}
                </div>
              )
            })}
          </div>
          <div className="mt-4 rounded-lg bg-cream/60 p-3 text-[11px] leading-relaxed text-ink-mute">
            {t.dashboard.stepsTitle}
            <ol className="mt-1.5 list-decimal space-y-1 pl-4">
              {t.dashboard.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        </Card>
      </section>

      <section className="rounded-xl border border-line bg-white/70 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[12px] text-ink-mute">
            <IconDoc size={15} className="text-copper" />
            {t.dashboard.matrixHint}
          </div>
          <Link to="/quotes" className="inline-flex items-center gap-1 text-[12px] font-medium text-copper hover:underline">
            {t.nav.quotes}
            <IconArrowLeft size={13} className="rotate-180" />
          </Link>
        </div>
      </section>
    </div>
  )
}

export default Dashboard
