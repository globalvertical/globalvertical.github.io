import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { downloadQuoteArchive } from '@lib/archive'
import { getQuote, getVersion, listVersionsByQuote } from '@lib/db'
import { renderPreviewHtml } from '@lib/export/document-html'
import { exportQuoteExcel } from '@lib/export/excel'
import { exportQuotePdf } from '@lib/export/pdf'
import { DEFAULT_COMPANY } from '@lib/seed'
import type { QuoteRecord, QuoteVersionRecord } from '@lib/types'
import { fmtDateTime, money } from '@lib/utils'
import { useApp } from '@/state/AppContext'
import { VersionCompactList } from '@/components/VersionTimeline'
import { NotCoveredPanel, TotalsPanel, type ExportKind } from '@/components/editor/Summary'
import { IconArrowLeft, IconClock, IconEye, IconRefresh } from '@/components/icons'
import { Button, Card, Spinner } from '@/components/ui'

const QuoteVersionPage = () => {
  const { id, version } = useParams<{ id: string; version: string }>()
  const navigate = useNavigate()
  const { t, lang, company, toast } = useApp()
  const [record, setRecord] = useState<QuoteVersionRecord | null>(null)
  const [quote, setQuote] = useState<QuoteRecord | null>(null)
  const [versions, setVersions] = useState<QuoteVersionRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState<ExportKind | null>(null)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      if (!id || !version) return
      const quoteRecord = await getQuote(id)
      const versionRecord = await getVersion(id, Number(version))
      if (!quoteRecord || !versionRecord) {
        toast(t.toast.noQuote, 'error')
        navigate('/quotes', { replace: true })
        return
      }
      const list = await listVersionsByQuote(id)
      if (!cancelled) {
        setQuote(quoteRecord)
        setRecord(versionRecord)
        setVersions(list)
        setLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, version])

  const html = useMemo(() => {
    if (!record) return ''
    const profile = company ?? DEFAULT_COMPANY
    return renderPreviewHtml(record.document, profile, record.logo, lang, 'desktop')
  }, [record, company, lang])

  const handleExport = async (kind: ExportKind) => {
    if (!record || !quote) return
    setExporting(kind)
    try {
      const profile = company ?? DEFAULT_COMPANY
      if (kind === 'excel') {
        await exportQuoteExcel(record.document, profile, record.logo, lang)
      } else if (kind === 'archive') {
        await downloadQuoteArchive(quote.id)
      } else {
        await exportQuotePdf(
          record.document,
          profile,
          record.logo,
          lang,
          kind === 'pdf-desktop' ? 'desktop' : 'mobile',
        )
      }
      toast(t.toast.exported)
    } catch (error) {
      console.error(error)
      toast(t.exports.failed, 'error')
    } finally {
      setExporting(null)
    }
  }

  if (loading || !record || !quote) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-ink-mute">
        <Spinner />
        {t.common.loading}
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to={`/quotes/${quote.id}`}
            className="inline-flex items-center gap-1 text-[11px] text-ink-mute hover:text-ink"
          >
            <IconArrowLeft size={12} />
            {t.versions.backToQuote}
          </Link>
          <h1 className="mt-1 flex flex-wrap items-center gap-2 font-serif text-[26px] font-semibold tracking-tight sm:text-[30px]">
            {t.versions.versionTitle.replace('{n}', String(record.version))}
            <span className="rounded-full border border-ink/15 bg-line-soft px-2 py-0.5 text-[10px] font-medium text-ink-mute">
              🔒 {t.versions.locked}
            </span>
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-mute">
            <span className="font-medium text-ink-soft">{quote.quoteNo}</span>
            <span>{record.snapshot.tradeTerm} / {record.snapshot.serviceTerm ? t.terms.service[record.snapshot.serviceTerm].name : '—'}</span>
            <span>{t.versions.createdAt.replace('{time}', fmtDateTime(record.createdAt))}</span>
            <span className="text-copper">{t.versions.total}: ${money(record.total)}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => navigate(`/quotes/${quote.id}`)}>
            <IconEye size={14} />
            {t.versions.view}
          </Button>
          <Button variant="copper" onClick={() => navigate(`/quotes/${quote.id}?from=${record.version}`)}>
            <IconRefresh size={14} />
            {t.versions.restore}
          </Button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_368px]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider text-ink-mute">
              <IconClock size={12} className="text-copper" />
              {t.versions.snapshotHint}
            </div>
          </div>
          <iframe title="snapshot-preview" srcDoc={html} sandbox="allow-scripts" className="h-[88vh] w-full bg-white" />
        </Card>

        <aside className="min-w-0 space-y-4 self-start xl:sticky xl:top-6">
          <TotalsPanel doc={record.document} t={t} lang={lang} onExport={handleExport} exporting={exporting} />
          <Card className="p-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-mute">
              {t.versions.title}
            </div>
            <div className="mt-2">
              <VersionCompactList
                versions={versions}
                t={t}
                onView={(versionRecord) => navigate(`/quotes/${quote.id}/versions/${versionRecord.version}`)}
              />
            </div>
            <p className="mt-3 border-t border-line pt-2 text-[10.5px] leading-relaxed text-ink-mute">
              {t.versions.compareNote}
            </p>
          </Card>
          <NotCoveredPanel doc={record.document} t={t} lang={lang} compact />
        </aside>
      </div>
    </div>
  )
}

export default QuoteVersionPage
