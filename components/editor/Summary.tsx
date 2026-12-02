import type { Dict } from '@lib/i18n'
import type { Lang, QuoteDocument } from '@lib/types'
import { money } from '@lib/utils'
import { coverageIcon } from '@/components/ui'
import { IconArchive, IconDoc, IconDownload, IconGrid } from '@/components/icons'

export type ExportKind = 'excel' | 'pdf-desktop' | 'pdf-mobile' | 'archive'

export const TotalsPanel = ({
  doc,
  t,
  lang,
  onExport,
  exporting,
  showExport = true,
}: {
  doc: QuoteDocument
  t: Dict
  lang: Lang
  onExport?: (kind: ExportKind) => void
  exporting?: ExportKind | null
  showExport?: boolean
}) => {
  const disabled = !doc.meta.serviceTerm || exporting !== null
  const usdNonTax = Math.max(0, doc.totals.subtotalUsd - doc.totals.subtotalCny / (doc.totals.fxRate || 7.2))

  return (
    <div className="rounded-xl border border-line bg-white shadow-card">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h3 className="font-serif text-[15px] font-semibold text-ink">{t.totals.title}</h3>
        <span className="text-[10px] uppercase tracking-wider text-ink-mute">{t.totals.currencyNote}</span>
      </div>
      <div className="space-y-1.5 px-4 py-3">
        {doc.totals.subtotalCny > 0 ? (
          <>
            <div className="flex items-baseline justify-between text-[11.5px]">
              <span className="text-ink-mute">{t.totals.cnySubtotal}</span>
              <span className="tabular-nums">¥{money(doc.totals.subtotalCny)}</span>
            </div>
            <div className="flex items-baseline justify-between text-[11.5px]">
              <span className="text-ink-mute">{t.totals.usdSubtotal}</span>
              <span className="tabular-nums">${money(usdNonTax)}</span>
            </div>
            <div className="text-[9.5px] text-ink-mute">
              {t.totals.fxNote.replace('{rate}', String(doc.totals.fxRate))} · {t.totals.converted}
            </div>
          </>
        ) : null}
        <div className="flex items-baseline justify-between text-[12px]">
          <span className="text-ink-mute">{t.totals.subtotal}</span>
          <span className="font-medium tabular-nums">${money(doc.totals.subtotal)}</span>
        </div>
        <div className="flex items-baseline justify-between text-[12px]">
          <span className="text-ink-mute">{t.totals.tax}</span>
          <span className="font-medium tabular-nums">${money(doc.totals.taxSubtotal)}</span>
        </div>
        {doc.totals.excludedReference > 0 ? (
          <div className="flex items-baseline justify-between text-[11px] text-bad">
            <span>{t.totals.excluded}</span>
            <span className="tabular-nums">≈ ${money(doc.totals.excludedReference)}</span>
          </div>
        ) : null}
        <div className="mt-2 flex items-baseline justify-between border-t border-dashed border-line pt-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-mute">{t.totals.total}</span>
          <span
            data-testid="grand-total"
            className="font-serif text-[26px] font-semibold leading-none tracking-tight text-ink tabular-nums"
          >
            ${money(doc.totals.total)}
          </span>
        </div>
        <div className="text-[10.5px] leading-relaxed text-ink-mute">
          {t.totals.validity.replace('{date}', doc.meta.validUntil)} ·{' '}
          {t.totals.validityNote.replace('{n}', String(doc.meta.validDays))}
        </div>
      </div>

      <div className="mx-4 mb-3 rounded-md border border-line bg-cream/50 px-2.5 py-2 text-[10.5px] leading-relaxed text-ink-soft">
        <div className="mb-0.5 font-semibold uppercase tracking-wider text-copper">{t.doc.customerView}</div>
        {doc.visibility ? (lang === 'zh' ? doc.visibility.noteZh : doc.visibility.noteEn) : ''}
      </div>

      {doc.totals.total === 0 && doc.meta.serviceTerm ? (
        <div className="mx-4 mb-3 rounded-md border border-warn/25 bg-[#FBF2E4] px-2.5 py-2 text-[10.5px] leading-relaxed text-[#8A571F]">
          ⚠️ {t.totals.emptyWarning}
        </div>
      ) : null}

      {doc.meta.serviceTerm === 'dap' ? (
        <div className="mx-4 mb-3 rounded-md border border-bad/20 bg-[#FBEFED] px-2.5 py-2 text-[10.5px] leading-relaxed text-bad">
          ⚠️ {t.totals.dapNotice}
        </div>
      ) : null}
      {doc.meta.serviceTerm === 'ddp' ? (
        <div className="mx-4 mb-3 rounded-md border border-ok/20 bg-[#EFF6F1] px-2.5 py-2 text-[10.5px] leading-relaxed text-ok">
          ✅ {t.totals.ddpNotice}
        </div>
      ) : null}

      {showExport ? (
        <div className="grid grid-cols-2 gap-2 border-t border-line px-4 py-3">
          <button
            type="button"
            data-testid="export-excel"
            disabled={disabled}
            onClick={() => onExport?.('excel')}
            className="flex items-center gap-2 rounded-md border border-line bg-white px-2.5 py-2 text-left text-[11px] transition hover:border-ok/40 hover:bg-[#F3F8F4] disabled:opacity-50"
          >
            <IconGrid size={15} className="text-ok" />
            <span>
              <span className="block font-medium text-ink">{t.exports.excel}</span>
              <span className="block text-[9px] text-ink-mute">XLSX</span>
            </span>
          </button>
          <button
            type="button"
            data-testid="export-pdf-desktop"
            disabled={disabled}
            onClick={() => onExport?.('pdf-desktop')}
            className="flex items-center gap-2 rounded-md border border-line bg-white px-2.5 py-2 text-left text-[11px] transition hover:border-copper/40 hover:bg-cream/40 disabled:opacity-50"
          >
            <IconDoc size={15} className="text-copper" />
            <span>
              <span className="block font-medium text-ink">{t.exports.pdfDesktop}</span>
              <span className="block text-[9px] text-ink-mute">{t.pdf.desktopHint}</span>
            </span>
          </button>
          <button
            type="button"
            data-testid="export-pdf-mobile"
            disabled={disabled}
            onClick={() => onExport?.('pdf-mobile')}
            className="flex items-center gap-2 rounded-md border border-line bg-white px-2.5 py-2 text-left text-[11px] transition hover:border-copper/40 hover:bg-cream/40 disabled:opacity-50"
          >
            <IconDoc size={15} className="text-copper-soft" />
            <span>
              <span className="block font-medium text-ink">{t.exports.pdfMobile}</span>
              <span className="block text-[9px] text-ink-mute">{t.pdf.mobileHint}</span>
            </span>
          </button>
          <button
            type="button"
            data-testid="export-archive"
            disabled={disabled}
            onClick={() => onExport?.('archive')}
            className="flex items-center gap-2 rounded-md border border-line bg-white px-2.5 py-2 text-left text-[11px] transition hover:border-ink/30 hover:bg-paper disabled:opacity-50"
          >
            <IconArchive size={15} className="text-ink-mute" />
            <span>
              <span className="block font-medium text-ink">{t.exports.archive}</span>
              <span className="block text-[9px] text-ink-mute">JSON</span>
            </span>
          </button>
        </div>
      ) : null}

      {exporting ? (
        <div className="flex items-center gap-2 border-t border-line px-4 py-2 text-[10.5px] text-copper">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-copper" />
          {t.exports.generating}
        </div>
      ) : null}
    </div>
  )
}

export const SupplierBornePanel = ({
  doc,
  t,
  lang,
}: {
  doc: QuoteDocument
  t: Dict
  lang: Lang
}) => {
  if (!doc.supplierStages || doc.supplierStages.length === 0) return null
  return (
    <div className="rounded-xl border border-dashed border-line bg-white/75 p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-serif text-[14px] font-semibold text-ink">{t.doc.supplierTitle}</h3>
        <span className="rounded-full border border-line bg-paper px-2 py-0.5 text-[9.5px] text-ink-mute">
          {t.doc.customerView}
        </span>
      </div>
      <p className="mt-1.5 text-[10.5px] leading-relaxed text-ink-mute">{t.doc.supplierHint}</p>
      <div className="mt-2 space-y-1">
        {doc.supplierStages.map((stage) => (
          <div key={stage.code} className="flex items-center justify-between text-[11px]">
            <span className="text-ink-soft">{lang === 'zh' ? stage.nameZh : stage.nameEn}</span>
            <span className="tabular-nums text-ink-mute">
              {stage.currency} {money(stage.subtotal)}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-2 border-t border-line pt-1.5 text-[9.5px] leading-relaxed text-ink-mute">
        {lang === 'zh'
          ? '仅内部参考，客户视图与导出文件不展示该金额。'
          : 'Internal reference only — amounts are not shown to the customer or in exports.'}
      </p>
    </div>
  )
}

export const NotCoveredPanel = ({
  doc,
  t,
  lang,
  compact,
}: {
  doc: QuoteDocument
  t: Dict
  lang: Lang
  compact?: boolean
}) => (
  <div className="rounded-xl border border-line bg-white shadow-card">
    <div className="flex items-center justify-between border-b border-line px-4 py-3">
      <h3 className="font-serif text-[15px] font-semibold text-ink">{t.notCovered.title}</h3>
      <span className="text-[10px] text-ink-mute">{t.notCovered.subtitle}</span>
    </div>
    {doc.notCovered.dapNotice ? (
      <div className="m-3 rounded-md border border-bad/25 bg-[#FBEFED] px-3 py-2.5 text-[11.5px] font-medium leading-relaxed text-bad">
        ⚠️ {t.notCovered.dapBanner}
      </div>
    ) : null}
    <div className={compact ? 'px-3 pb-3' : 'grid gap-4 px-4 py-3 md:grid-cols-2'}>
      <div>
        <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-mute">
          {t.notCovered.genericTitle}
        </div>
        <ul className="space-y-1">
          {doc.notCovered.generic.map((item) => (
            <li key={item.id} className="flex items-start gap-1.5 text-[11px] leading-snug text-ink-soft">
              <span className="mt-[1px] text-[8px] text-bad">{coverageIcon('excluded')}</span>
              <span className="flex-1">{lang === 'zh' ? item.nameZh : item.nameEn}</span>
              <span className="shrink-0 text-[9.5px] text-ink-mute">{t.notCovered.buyerBears}</span>
            </li>
          ))}
        </ul>
      </div>
      {doc.notCovered.termExcluded.length > 0 ? (
        <div>
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-mute">
            {t.notCovered.termTitle}
          </div>
          <ul className="space-y-1">
            {doc.notCovered.termExcluded.map((item) => (
              <li key={item.code} className="flex items-start gap-1.5 text-[11px] leading-snug text-ink-soft">
                <span className="mt-[1px] text-[8px] text-bad">{coverageIcon('excluded')}</span>
                <span className="flex-1">{lang === 'zh' ? item.nameZh : item.nameEn}</span>
                <span className="shrink-0 text-[9.5px] text-ink-mute">
                  {item.amountUsd > 0 ? `≈ $${money(item.amountUsd)}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
    <div className="flex items-center gap-1.5 border-t border-line px-4 py-2 text-[10px] text-ink-mute">
      <IconDownload size={11} />
      {t.notCovered.subtitle}
    </div>
  </div>
)
