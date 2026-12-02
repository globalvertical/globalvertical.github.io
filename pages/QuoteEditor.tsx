import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { downloadQuoteArchive } from '@lib/archive'
import { FEE_META, type FeeCode } from '@lib/catalog'
import { generateQuoteNo, getQuote, listVersionsByQuote, putQuote, putVersion } from '@lib/db'
import { exportQuoteExcel } from '@lib/export/excel'
import { resolveCompanyLogo } from '@lib/export/logo'
import { exportQuotePdf } from '@lib/export/pdf'
import { buildDocument } from '@lib/pricing'
import { DEFAULT_COMPANY } from '@lib/seed'
import type {
  CargoInfo,
  ContainerLine,
  CustomerInfo,
  FeeInput,
  QuoteInput,
  QuoteRecord,
  QuoteVersionRecord,
  ShipperInfo,
} from '@lib/types'
import { addDays, fmtDateTime, nowISO, todayISO, uid } from '@lib/utils'
import { validateQuote } from '@lib/validation'
import { useApp } from '@/state/AppContext'
import { DocumentPreview } from '@/components/DocumentPreview'
import { VersionTimeline } from '@/components/VersionTimeline'
import { CoverageBar } from '@/components/editor/CoverageBar'
import { FeeTable } from '@/components/editor/FeeTable'
import { CargoCard, CompanyCard, CustomerCard, MetaCard } from '@/components/editor/InfoCards'
import { MatrixSection } from '@/components/editor/Matrix'
import { NotCoveredPanel, SupplierBornePanel, TotalsPanel, type ExportKind } from '@/components/editor/Summary'
import { ThemePicker } from '@/components/editor/ThemePicker'
import { IconArrowLeft, IconCheck, IconEye, IconSpark } from '@/components/icons'
import { Button, Card, SectionHeading, Spinner, StatusBadge, Textarea } from '@/components/ui'

const QuoteEditor = () => {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const fromParam = searchParams.get('from')
  const navigate = useNavigate()
  const { t, lang, company, toast, fxRateFor } = useApp()

  const [input, setInput] = useState<QuoteInput | null>(null)
  const [quote, setQuote] = useState<QuoteRecord | null>(null)
  const [versions, setVersions] = useState<QuoteVersionRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [exporting, setExporting] = useState<ExportKind | null>(null)
  const [showErrors, setShowErrors] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [fromVersion, setFromVersion] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    const run = async () => {
      if (!id) {
        const date = todayISO()
        const draft: QuoteInput = {
          ...emptyQuote(lang),
          quoteDate: date,
          validUntil: addDays(date, 14),
          containers: [{ id: uid(), type: '40HQ', qty: 1 }],
        }
        if (!cancelled) {
          setInput(draft)
          setQuote(null)
          setVersions([])
          setFromVersion(null)
          setLoading(false)
        }
        return
      }
      const record = await getQuote(id)
      if (!record) {
        toast(t.toast.noQuote, 'error')
        navigate('/quotes', { replace: true })
        return
      }
      const list = await listVersionsByQuote(id)
      let base = record.current
      let restored: number | null = null
      if (fromParam) {
        const versionNo = Number(fromParam)
        const version = list.find((item) => item.version === versionNo)
        if (version) {
          base = { ...version.snapshot, quoteNo: record.quoteNo, status: 'draft', lang }
          restored = versionNo
        }
      }
      base = { ...base, theme: base.theme || 'navy-copper' }
      if (!cancelled) {
        setQuote(record)
        setVersions(list)
        setInput(base)
        setFromVersion(restored)
        setLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, fromParam])

  useEffect(() => {
    setInput((prev) => (prev && prev.lang !== lang ? { ...prev, lang } : prev))
  }, [lang])

  const update = (patch: Partial<QuoteInput>) =>
    setInput((prev) => (prev ? { ...prev, ...patch } : prev))

  const updateCustomer = (patch: Partial<CustomerInfo>) =>
    setInput((prev) => (prev ? { ...prev, customer: { ...prev.customer, ...patch } } : prev))

  const updateShipper = (patch: Partial<ShipperInfo>) =>
    setInput((prev) => (prev ? { ...prev, shipper: { ...prev.shipper, ...patch } } : prev))

  const updateCargo = (patch: Partial<CargoInfo>) =>
    setInput((prev) => (prev ? { ...prev, cargo: { ...prev.cargo, ...patch } } : prev))

  const setContainers = (containers: ContainerLine[]) => update({ containers })

  const setFee = (code: string, patch: Partial<FeeInput>) =>
    setInput((prev) => {
      if (!prev) return prev
      const current = prev.fees[code] ?? {
        unitPrice: FEE_META[code as FeeCode].defaultUnitPrice,
        overridden: false,
      }
      return { ...prev, fees: { ...prev.fees, [code]: { ...current, ...patch } } }
    })

  const resetFee = (code: string) =>
    setInput((prev) => {
      if (!prev) return prev
      const fees = { ...prev.fees }
      delete fees[code]
      return { ...prev, fees }
    })

  const liveErrors = useMemo(() => (input ? validateQuote(input, t) : {}), [input, t])
  const errors = showErrors ? liveErrors : {}
  const effectiveRate = fxRateFor(input?.quoteDate || todayISO())
  const doc = useMemo(
    () => (input ? buildDocument(input, quote?.currentVersion ?? 0, { fxRate: effectiveRate }) : null),
    [input, quote, effectiveRate],
  )
  const dirty = useMemo(() => {
    if (!input) return false
    if (!quote) return true
    return JSON.stringify(input) !== JSON.stringify(quote.current)
  }, [input, quote])

  const handleSave = async () => {
    if (!input || !doc) return
    setShowErrors(true)
    const nextErrors = validateQuote(input, t)
    if (Object.keys(nextErrors).length > 0) {
      toast(t.validation.summary.replace('{n}', String(Object.keys(nextErrors).length)), 'error')
      return
    }
    setSaving(true)
    try {
      const quoteId = quote?.id ?? uid()
      const quoteDate = input.quoteDate || todayISO()
      const quoteNo = quote?.quoteNo || (await generateQuoteNo(quoteDate))
      const version = (quote?.currentVersion ?? 0) + 1
      const savedInput: QuoteInput = {
        ...input,
        quoteNo,
        quoteDate,
        lang,
        fxRate: effectiveRate,
        validUntil: input.validUntil || addDays(quoteDate, 14),
      }
      const document = buildDocument(savedInput, version, { fxRate: effectiveRate })
      const profile = company ?? DEFAULT_COMPANY
      const logo = await resolveCompanyLogo(profile)
      const versionRecord: QuoteVersionRecord = {
        id: `${quoteId}-v${version}`,
        quoteId,
        version,
        createdAt: nowISO(),
        lang,
        total: document.totals.total,
        snapshot: savedInput,
        document,
        logo,
        logoFileName: profile.logoFileName ?? '',
        note: `${t.status[savedInput.status]} · ${savedInput.tradeTerm}`,
      }
      const now = nowISO()
      const record: QuoteRecord = {
        id: quoteId,
        quoteNo,
        status: savedInput.status,
        lang,
        tradeTerm: savedInput.tradeTerm,
        serviceTerm: savedInput.serviceTerm,
        pol: savedInput.pol,
        pod: savedInput.pod,
        total: document.totals.total,
        customerName: savedInput.customer.company,
        consigneeCity: `${savedInput.customer.city}, ${savedInput.customer.state}`,
        containersText: document.containerLabel,
        createdAt: quote?.createdAt ?? now,
        updatedAt: now,
        currentVersion: version,
        current: savedInput,
      }
      await putVersion(versionRecord)
      await putQuote(record)
      setQuote(record)
      setInput(savedInput)
      setVersions((prev) => [...prev.filter((item) => item.version !== version), versionRecord])
      setFromVersion(null)
      setShowErrors(false)
      toast(t.editor.saved.replace('{n}', String(version)))
      if (!id) navigate(`/quotes/${quoteId}`, { replace: true })
    } catch (error) {
      console.error(error)
      toast(t.toast.failed, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleExport = async (kind: ExportKind) => {
    if (!doc || !input) return
    if (!doc.meta.serviceTerm) {
      toast(t.validation.serviceTerm, 'error')
      return
    }
    setExporting(kind)
    try {
      const profile = company ?? DEFAULT_COMPANY
      const logo = await resolveCompanyLogo(profile)
      if (kind === 'excel') {
        await exportQuoteExcel(doc, profile, logo, lang)
      } else if (kind === 'archive') {
        if (!quote) {
          toast(t.editor.saveFirst, 'error')
          return
        }
        await downloadQuoteArchive(quote.id)
      } else {
        await exportQuotePdf(doc, profile, logo, lang, kind === 'pdf-desktop' ? 'desktop' : 'mobile')
      }
      toast(t.toast.exported)
    } catch (error) {
      console.error(error)
      toast(t.exports.failed, 'error')
    } finally {
      setExporting(null)
    }
  }

  const handleRestore = (version: QuoteVersionRecord) => {
    if (!quote) return
    setInput({
      ...version.snapshot,
      quoteNo: quote.quoteNo,
      status: 'draft',
      lang,
      theme: version.snapshot.theme || 'navy-copper',
    })
    setFromVersion(version.version)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    toast(t.versions.restoreSuccess.replace('{n}', String(version.version)))
  }

  if (loading || !input || !doc) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-ink-mute">
        <Spinner />
        {t.common.loading}
      </div>
    )
  }

  const errorCount = Object.keys(liveErrors).length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] text-ink-mute">
            <Link to="/quotes" className="inline-flex items-center gap-1 hover:text-ink">
              <IconArrowLeft size={12} />
              {t.editor.backToList}
            </Link>
            <span>/</span>
            <span className="font-medium text-ink-soft">{input.quoteNo || t.editor.quoteNoPending}</span>
          </div>
          <h1 className="mt-1 flex items-center gap-2 font-serif text-[26px] font-semibold tracking-tight sm:text-[30px]">
            {quote ? t.editor.editTitle : t.editor.newTitle}
            <StatusBadge status={input.status} dict={t} />
            {dirty ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-normal text-copper">
                <span className="h-1.5 w-1.5 rounded-full bg-copper" />
                {t.editor.unsaved}
              </span>
            ) : null}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-mute">
            {quote ? (
              <>
                <span>{t.editor.createdAtLabel.replace('{time}', fmtDateTime(quote.createdAt))}</span>
                <span>{t.editor.updatedAtLabel.replace('{time}', fmtDateTime(quote.updatedAt))}</span>
                <span>
                  {t.common.version} v{quote.currentVersion}
                </span>
              </>
            ) : (
              <span>{t.editor.newHint}</span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => setPreviewOpen(true)}>
            <IconEye size={15} />
            {t.editor.preview}
          </Button>
          <Button onClick={() => void handleSave()} disabled={saving} data-testid="save-quote">
            {saving ? <Spinner /> : <IconCheck size={15} />}
            {saving ? t.common.saving : quote ? t.editor.save : t.editor.saveNew}
          </Button>
        </div>
      </div>

      {fromVersion ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-copper/30 bg-copper/5 px-3.5 py-2.5 text-[11.5px] text-[#7A4E1A]">
          <span>↺ {t.editor.restored.replace('{n}', String(fromVersion))}</span>
          <Link to={quote ? `/quotes/${quote.id}` : '/quotes'} className="font-medium hover:underline">
            {t.versions.backToQuote}
          </Link>
        </div>
      ) : null}

      {showErrors && errorCount > 0 ? (
        <div className="rounded-lg border border-bad/25 bg-[#FBEFED] px-4 py-3 text-[11.5px] leading-relaxed text-bad">
          <div className="font-semibold">{t.editor.validationTitle.replace('{n}', String(errorCount))}</div>
          <ul className="mt-1 grid gap-0.5 sm:grid-cols-2">
            {Object.values(liveErrors)
              .slice(0, 8)
              .map((message) => (
                <li key={message}>· {message}</li>
              ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_368px]">
        <div className="min-w-0 space-y-5">
          <div className="grid items-start gap-4 md:grid-cols-2">
            <CompanyCard company={company} t={t} lang={lang} />
            <MetaCard input={input} update={update} errors={errors} t={t} lang={lang} fxRate={effectiveRate} />
            <CustomerCard
              input={input}
              updateCustomer={updateCustomer}
              updateShipper={updateShipper}
              errors={errors}
              t={t}
            />
            <CargoCard
              input={input}
              updateCargo={updateCargo}
              setContainers={setContainers}
              errors={errors}
              t={t}
              lang={lang}
            />
          </div>

          <MatrixSection input={input} update={update} t={t} lang={lang} />

          <section className="space-y-3">
            <SectionHeading
              eyebrow="COST BREAKDOWN"
              title={t.editor.sectionFees}
              subtitle={t.editor.sectionFeesHint}
              action={
                <span className="inline-flex items-center gap-1 rounded-full border border-copper/30 bg-copper/5 px-2 py-1 text-[10.5px] text-copper">
                  <IconSpark size={11} />
                  {input.tradeTerm} · {input.serviceTerm ? t.terms.service[input.serviceTerm].name : '—'}
                </span>
              }
            />
            <CoverageBar doc={doc} t={t} lang={lang} />
            <FeeTable
              doc={doc}
              input={input}
              setFee={setFee}
              resetFee={resetFee}
              t={t}
              lang={lang}
              fxRate={effectiveRate}
            />
            <SupplierBornePanel doc={doc} t={t} lang={lang} />
          </section>

          <NotCoveredPanel doc={doc} t={t} lang={lang} />

          <Card className="p-4">
            <SectionHeading title={t.editor.remarksTitle} />
            <Textarea
              className="mt-3"
              value={input.remarks}
              onChange={(event) => update({ remarks: event.target.value })}
              placeholder={t.doc.terms[0]}
            />
          </Card>
        </div>

        <aside className="min-w-0 space-y-4 self-start xl:sticky xl:top-6">
          <TotalsPanel doc={doc} t={t} lang={lang} onExport={handleExport} exporting={exporting} />
          <ThemePicker
            value={input.theme || 'navy-copper'}
            onChange={(themeId) => update({ theme: themeId })}
            t={t}
            lang={lang}
          />
          <VersionTimeline
            versions={versions}
            currentVersion={quote?.currentVersion ?? 0}
            t={t}
            onView={(version) => {
              if (!quote) return
              navigate(`/quotes/${quote.id}/versions/${version.version}`)
            }}
            onRestore={handleRestore}
          />
          <Card className="p-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-mute">
              {t.dashboard.stepsTitle}
            </div>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-[11px] leading-relaxed text-ink-mute">
              {t.dashboard.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </Card>
        </aside>
      </div>

      <DocumentPreview
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        doc={doc}
        company={company ?? DEFAULT_COMPANY}
        logo={company?.logo || `${import.meta.env.BASE_URL}logo-placeholder.png`}
        lang={lang}
        t={t}
      />
    </div>
  )
}

const emptyQuote = (lang: QuoteInput['lang']): QuoteInput => ({
  quoteNo: '',
  status: 'draft',
  lang,
  theme: 'navy-copper',
  quoteDate: '',
  validUntil: '',
  tradeTerm: 'CIF',
  serviceTerm: 'ddp',
  pol: 'CNSHA',
  pod: 'USLAX',
  carrierRoute: '',
  exchangeNote: '',
  fxRate: 7.2,
  shipper: { company: '', address: '' },
  customer: {
    company: '',
    contact: '',
    phone: '',
    email: '',
    state: '',
    city: '',
    zip: '',
    street: '',
    poNo: '',
  },
  cargo: {
    commodityCn: '',
    commodityEn: '',
    hsCode: '',
    packages: 0,
    packageType: 'pallet',
    grossWeight: 0,
    volume: 0,
    value: 0,
  },
  containers: [],
  fees: {},
  remarks: '',
})

export default QuoteEditor
