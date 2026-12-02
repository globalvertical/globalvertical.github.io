import { getDict, otherLang } from '../i18n'
import { DOC_THEMES, getTheme, type DocTheme } from '../themes'
import type {
  CompanyProfile,
  CoverageStatus,
  Lang,
  QuoteDocument,
  ResolvedFeeLine,
  StageDoc,
} from '../types'
import { escapeHtml, fmtDate, money } from '../utils'

export type PdfLayout = 'desktop' | 'mobile'

const esc = escapeHtml

const num = (value: number, digits = 0): string =>
  value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })

const statusIcon = (status: CoverageStatus): string =>
  status === 'included' ? '✅' : status === 'partial' ? '⚠️' : '❌'

const statusLabel = (lang: Lang, status: CoverageStatus): string => {
  const coverage = getDict(lang).coverage
  return status === 'included' ? coverage.included : status === 'partial' ? coverage.partial : coverage.excluded
}

const statusShort = (lang: Lang, status: CoverageStatus): string => {
  const coverage = getDict(lang).coverage
  return status === 'included'
    ? coverage.includedShort
    : status === 'partial'
      ? coverage.partialShort
      : coverage.excludedShort
}

const feeItemCell = (lang: Lang, line: ResolvedFeeLine, compact = false): string => {
  const primary = lang === 'zh' ? line.nameZh : line.nameEn
  const alt = lang === 'zh' ? line.nameEn : line.nameZh
  if (compact) return `<div class="pd-fee-item" data-area="item"><b>${esc(primary)}</b> <span class="pd-alt">/ ${esc(alt)}</span></div>`
  return `<div class="pd-fee-item" data-area="item"><b>${esc(primary)}</b><div class="pd-alt">${esc(alt)}</div></div>`
}

const cardBlock = (
  title: string,
  sub: string,
  rows: Array<{ label: string; value: string }>,
  extraClass = '',
): string => `
  <div class="pd-card ${extraClass}">
    <div class="pd-card-h">${esc(title)}${sub ? `<span>${esc(sub)}</span>` : ''}</div>
    <div class="pd-card-body">
      ${rows
        .map(
          (row) =>
            `<div class="pd-kv"><span class="pd-k">${esc(row.label)}</span><span class="pd-v">${esc(
              row.value || '—',
            )}</span></div>`,
        )
        .join('')}
    </div>
  </div>`

const headerBlock = (doc: QuoteDocument, company: CompanyProfile, logo: string, lang: Lang): string => {
  const dict = getDict(lang)
  const alt = getDict(otherLang(lang))
  const logoHtml = logo ? `<img class="pd-logo" src="${logo}" alt="company logo" />` : ''
  const contact = [company.addressZh, company.addressEn, company.phone, company.email, company.website]
    .filter((item) => item && item.trim())
    .map(esc)
    .join(' · ')
  const serviceName = doc.meta.serviceTerm
    ? dict.terms.service[doc.meta.serviceTerm].name
    : dict.empty.quotes
  return `
  <div class="pd-header">
    ${logoHtml}
    <div class="pd-co">
      <div class="pd-co-name">${esc(company.nameEn)}</div>
      <div class="pd-co-name pd-co-cn">${esc(company.nameZh)}</div>
      <div class="pd-co-meta">${contact}</div>
    </div>
    <div class="pd-header-side">
      <div class="pd-header-k">${esc(dict.fields.quoteNo)}</div>
      <div class="pd-header-v">${esc(doc.meta.quoteNo)}</div>
      <div class="pd-header-k">${esc(dict.fields.serviceTerm)}</div>
      <div class="pd-header-v2">${esc(serviceName)}</div>
    </div>
  </div>
  <div class="pd-titlebar">
    <div>
      <div class="pd-title">${esc(dict.doc.title)} <span>/ ${esc(dict.doc.titleEn)}</span></div>
      <div class="pd-subtitle">${esc(dict.doc.subtitle)} · ${esc(alt.doc.subtitle)}</div>
    </div>
    <div class="pd-title-meta">
      <div>${esc(dict.fields.version)}: v${doc.meta.version || 1}</div>
      <div>${esc(dict.doc.validityTo.replace('{date}', fmtDate(doc.meta.validUntil)))}</div>
    </div>
  </div>`
}

const metaBlock = (doc: QuoteDocument, lang: Lang): string => {
  const dict = getDict(lang)
  const trade = dict.terms.trade[doc.meta.tradeTerm]
  const service = doc.meta.serviceTerm ? dict.terms.service[doc.meta.serviceTerm] : null
  const cells: Array<{ label: string; value: string }> = [
    { label: dict.fields.quoteNo, value: doc.meta.quoteNo },
    { label: dict.fields.quoteDate, value: fmtDate(doc.meta.quoteDate) },
    { label: dict.fields.validUntil, value: fmtDate(doc.meta.validUntil) },
    { label: dict.fields.tradeTerm, value: `${doc.meta.tradeTerm} · ${trade.full}` },
    {
      label: dict.fields.serviceTerm,
      value: service ? `${service.name} · ${service.full}` : '—',
    },
    { label: dict.fields.pol, value: doc.meta.pol },
    { label: dict.fields.pod, value: doc.meta.pod },
    { label: dict.fields.containers, value: doc.containerLabel },
  ]
  if (doc.meta.carrierRoute) {
    cells.push({ label: dict.fields.carrierRoute, value: doc.meta.carrierRoute })
  }
  if (doc.meta.exchangeNote) {
    cells.push({ label: dict.fields.exchangeNote, value: doc.meta.exchangeNote })
  }
  return `<div class="pd-meta">${cells
    .map(
      (cell) =>
        `<div class="pd-meta-cell"><div class="pd-meta-k">${esc(cell.label)}</div><div class="pd-meta-v">${esc(
          cell.value || '—',
        )}</div></div>`,
    )
    .join('')}</div>`
}

const customerCard = (doc: QuoteDocument, lang: Lang): string => {
  const dict = getDict(lang)
  const c = doc.customer
  const address = [c.street, `${c.city}, ${c.state} ${c.zip}`].filter(Boolean).join(', ')
  return cardBlock(
    dict.cards.customerTitle,
    '',
    [
      { label: dict.fields.customerCompany, value: c.company },
      { label: dict.fields.contact, value: c.contact },
      { label: dict.fields.phone, value: c.phone },
      { label: dict.fields.email, value: c.email },
      { label: dict.cards.deliveryTitle, value: address },
      { label: dict.fields.poNo, value: c.poNo },
    ],
    'pd-card-customer',
  )
}

const shipperRows = (doc: QuoteDocument, lang: Lang): string => {
  const dict = getDict(lang)
  return `<div class="pd-shipper"><span class="pd-k">${esc(dict.fields.shipperCompany)}</span><span class="pd-v">${esc(
    doc.shipper.company || '—',
  )}</span><br/><span class="pd-k">${esc(dict.fields.shipperAddress)}</span><span class="pd-v">${esc(
    doc.shipper.address || '—',
  )}</span></div>`
}

const cargoCard = (doc: QuoteDocument, lang: Lang): string => {
  const dict = getDict(lang)
  const c = doc.cargo
  return cardBlock(
    dict.cards.cargoTitle,
    '',
    [
      { label: dict.fields.commodityCn, value: c.commodityCn },
      { label: dict.fields.commodityEn, value: c.commodityEn },
      { label: dict.fields.hsCode, value: c.hsCode },
      { label: dict.fields.packages, value: num(c.packages) },
      { label: dict.fields.packageType, value: dict.packageType[c.packageType] },
      { label: dict.fields.grossWeight, value: num(c.grossWeight, 2) },
      { label: dict.fields.volume, value: num(c.volume, 3) },
      { label: dict.fields.cargoValue, value: `USD ${money(c.value)}` },
      { label: dict.fields.containers, value: doc.containerLabel },
    ],
    'pd-card-cargo',
  ) + shipperRows(doc, lang)
}

const stageHeader = (doc: QuoteDocument, stage: StageDoc, lang: Lang): string => {
  const dict = getDict(lang)
  const alt = dict.stages[stage.code]
  const stageLabel = lang === 'zh' ? `${alt.name} · ${alt.full}` : alt.name
  return `
  <div class="pd-stage">
    <div class="pd-stage-name">
      <span class="pd-stage-idx">${String(stage.order).padStart(2, '0')}</span>
      <span>${esc(stageLabel)}</span>
    </div>
    <div class="pd-stage-side">
      <span class="pd-chip pd-${stage.status}">${statusIcon(stage.status)} ${esc(statusLabel(lang, stage.status))}</span>
      <span class="pd-stage-total">${esc(dict.coverage.stageSubtotal)} · USD ${money(stage.subtotal)}</span>
    </div>
  </div>`
}

const feeRow = (line: ResolvedFeeLine, lang: Lang, index: number): string => {
  const dict = getDict(lang)
  const basis = lang === 'zh' ? line.remarkZh : line.remarkEn
  const excluded = !line.included
  return `
  <div class="pd-fee ${index % 2 === 1 ? 'pd-fee-odd' : ''} ${excluded ? 'pd-fee-out' : ''}">
    ${feeItemCell(lang, line)}
    <div class="pd-fee-ccy" data-area="ccy">${line.currency}</div>
    <div class="pd-fee-amt" data-area="amt">${line.amount === 0 ? '—' : `${excluded ? '≈ ' : ''}${line.currency} ${money(line.amount)}`}</div>
    <div class="pd-fee-basis" data-area="basis">${esc(basis)}</div>
    <div class="pd-fee-inc" data-area="inc">
      <span class="pd-dot pd-dot-${line.status}"></span>${esc(statusShort(lang, line.status))}
      ${excluded ? `<span class="pd-notcounted">${esc(dict.editor.feeNotIncluded)}</span>` : ''}
    </div>
  </div>`
}

const stageSubtotalRow = (stage: StageDoc, lang: Lang): string => {
  const dict = getDict(lang)
  return `
  <div class="pd-subtotal">
    <span>${esc(dict.coverage.stageSubtotal)} · ${esc(dict.stages[stage.code].name)}</span>
    <b>${stage.currency} ${money(stage.subtotal)}</b>
  </div>`
}

const totalsBlock = (doc: QuoteDocument, lang: Lang): string => {
  const dict = getDict(lang)
  const fx = doc.totals.fxRate || 7.2
  const usdNonTax = Math.max(0, doc.totals.subtotalUsd - doc.totals.subtotalCny / fx)
  const rows = [
    { label: dict.totals.subtotal, value: doc.totals.subtotal, cls: '' },
    { label: dict.totals.tax, value: doc.totals.taxSubtotal, cls: '' },
    {
      label: dict.totals.excluded,
      value: doc.totals.excludedReference,
      cls: 'pd-total-muted',
    },
  ]
  const currencyRows =
    doc.totals.subtotalCny > 0
      ? `<div class="pd-total-row"><span>${esc(dict.totals.cnySubtotal)}</span><b>CNY ${money(
          doc.totals.subtotalCny,
        )}</b></div>
         <div class="pd-total-row"><span>${esc(dict.totals.usdSubtotal)}</span><b>USD ${money(
           usdNonTax,
         )}</b></div>
         <div class="pd-fx">${esc(
           dict.totals.fxNote.replace('{rate}', String(fx)),
         )} · ${esc(dict.totals.converted)} USD ${money(doc.totals.subtotalUsd)}</div>`
      : ''
  return `
  <div class="pd-totals">
    <div class="pd-totals-title">${esc(dict.totals.title)}<span>${esc(dict.totals.currencyNote)}</span></div>
    ${currencyRows}
    ${rows
      .map(
        (row) =>
          `<div class="pd-total-row ${row.cls}"><span>${esc(row.label)}</span><b>USD ${money(row.value)}</b></div>`,
      )
      .join('')}
    <div class="pd-grand"><span>${esc(dict.totals.total)}</span><b>USD ${money(doc.totals.total)}</b></div>
    <div class="pd-validity">${esc(
      dict.totals.validityNote.replace('{n}', String(doc.meta.validDays)),
    )} · ${esc(dict.totals.validity.replace('{date}', fmtDate(doc.meta.validUntil)))}</div>
  </div>`
}

const tradeNoteBlock = (doc: QuoteDocument, lang: Lang): string => {
  const note = doc.visibility ? (lang === 'zh' ? doc.visibility.noteZh : doc.visibility.noteEn) : ''
  if (!note) return ''
  const dict = getDict(lang)
  return `<div class="pd-tradenote"><span class="pd-tradenote-label">${esc(
    dict.doc.customerView,
  )}</span>${esc(note)}</div>`
}

const supplierBlock = (doc: QuoteDocument, lang: Lang): string => {
  const supplierStages = doc.supplierStages ?? []
  if (supplierStages.length === 0) return ''
  const dict = getDict(lang)
  return `
  <div class="pd-supplier">
    <div class="pd-supplier-h">${esc(dict.doc.supplierTitle)}</div>
    <div class="pd-supplier-hint">${esc(dict.doc.supplierHint)}</div>
    <div class="pd-supplier-tags">${supplierStages
      .map((stage) => `<span>${esc(lang === 'zh' ? stage.nameZh : stage.nameEn)}</span>`)
      .join('')}</div>
  </div>`
}

const coverageSection = (doc: QuoteDocument, lang: Lang): string[] => {
  const dict = getDict(lang)
  const blocks: string[] = []
  blocks.push(`
    <div class="pd-section">
      <div class="pd-section-h">${esc(dict.doc.sections.coverage)}</div>
      <div class="pd-section-sub">${esc(dict.coverage.legendIncluded)} · ${esc(
        dict.coverage.legendPartial,
      )} · ${esc(dict.coverage.legendExcluded)}</div>
    </div>`)
  blocks.push(`
    <div class="pd-cov-head">
      <div>${esc(dict.doc.coverageCols.stage)}</div>
      <div>${esc(dict.doc.coverageCols.item)}</div>
      <div>${esc(dict.doc.coverageCols.status)}</div>
      <div>${esc(dict.doc.coverageCols.remark)}</div>
    </div>`)
  doc.stages.forEach((stage) => {
    blocks.push(`
      <div class="pd-cov-stage">
        <span class="pd-stage-idx">${String(stage.order).padStart(2, '0')}</span>
        ${esc(dict.stages[stage.code].name)} · ${esc(dict.stages[stage.code].full)}
        <span class="pd-chip pd-${stage.status}">${statusIcon(stage.status)} ${esc(statusLabel(lang, stage.status))}</span>
      </div>`)
    stage.lines.forEach((line, index) => {
      const remark = line.noteZh || line.noteEn ? (lang === 'zh' ? line.noteZh : line.noteEn) : line.included ? dict.coverage.inThisQuote : dict.coverage.buyerBears
      blocks.push(`
        <div class="pd-cov-row ${index % 2 === 1 ? 'pd-fee-odd' : ''}">
          <div>${esc(dict.stages[stage.code].short)}</div>
          <div><b>${esc(lang === 'zh' ? line.nameZh : line.nameEn)}</b> <span class="pd-alt">/ ${esc(
            lang === 'zh' ? line.nameEn : line.nameZh,
          )}</span></div>
          <div><span class="pd-chip pd-${line.status}">${statusIcon(line.status)} ${esc(statusLabel(lang, line.status))}</span></div>
          <div class="pd-cov-remark">${esc(remark)}</div>
        </div>`)
    })
  })
  return blocks
}

const notCoveredSection = (doc: QuoteDocument, lang: Lang): string[] => {
  const dict = getDict(lang)
  const blocks: string[] = []
  blocks.push(`
    <div class="pd-section pd-section-warn">
      <div class="pd-section-h">${esc(dict.notCovered.title)}</div>
      <div class="pd-section-sub">${esc(dict.notCovered.subtitle)}</div>
    </div>`)
  if (doc.notCovered.dapNotice) {
    blocks.push(`<div class="pd-dap">⚠️ ${esc(dict.notCovered.dapBanner)}</div>`)
  }
  blocks.push(
    `<div class="pd-nc-title">${esc(dict.notCovered.genericTitle)}</div>`,
  )
  doc.notCovered.generic.forEach((item, index) => {
    blocks.push(`
      <div class="pd-nc-row ${index % 2 === 1 ? 'pd-fee-odd' : ''}">
        <span class="pd-nc-icon">❌</span>
        <span class="pd-nc-name">${esc(lang === 'zh' ? item.nameZh : item.nameEn)}</span>
        <span class="pd-nc-buyer">${esc(dict.notCovered.buyerBears)}</span>
      </div>`)
  })
  if (doc.notCovered.termExcluded.length > 0) {
    blocks.push(`<div class="pd-nc-title">${esc(dict.notCovered.termTitle)}</div>`)
    doc.notCovered.termExcluded.forEach((item, index) => {
      blocks.push(`
        <div class="pd-nc-row ${index % 2 === 1 ? 'pd-fee-odd' : ''}">
          <span class="pd-nc-icon">❌</span>
          <span class="pd-nc-name">${esc(lang === 'zh' ? item.nameZh : item.nameEn)}</span>
          <span class="pd-nc-buyer">${esc(dict.notCovered.buyerBears)}</span>
        </div>`)
    })
  }
  return blocks
}

const termsSection = (doc: QuoteDocument, company: CompanyProfile, lang: Lang): string[] => {
  const dict = getDict(lang)
  const blocks: string[] = []
  blocks.push(`
    <div class="pd-section">
      <div class="pd-section-h">${esc(dict.doc.sections.terms)}</div>
    </div>`)
  dict.doc.terms.forEach((term, index) => {
    blocks.push(`<div class="pd-term"><span>${index + 1}.</span><span>${esc(term)}</span></div>`)
  })
  const serviceNote = doc.meta.serviceTerm ? dict.terms.service[doc.meta.serviceTerm].note : ''
  if (serviceNote) {
    blocks.push(`<div class="pd-term pd-term-note"><span>※</span><span>${esc(serviceNote)}</span></div>`)
  }
  blocks.push(`
    <div class="pd-sign">
      <div class="pd-sign-co">
        <div class="pd-sign-k">${esc(dict.doc.signature)}</div>
        <div class="pd-sign-name">${esc(company.nameEn)}</div>
        <div class="pd-sign-name pd-alt">${esc(company.nameZh)}</div>
      </div>
      <div class="pd-sign-note">${esc(dict.doc.stampNote)}</div>
    </div>`)
  return blocks
}

export const buildDocumentBlocks = (
  doc: QuoteDocument,
  company: CompanyProfile,
  logo: string,
  lang: Lang,
  layout: PdfLayout,
): string[] => {
  const dict = getDict(lang)
  const blocks: string[] = []

  blocks.push(headerBlock(doc, company, logo, lang))
  blocks.push(metaBlock(doc, lang))
  const tradeNote = tradeNoteBlock(doc, lang)
  if (tradeNote) blocks.push(tradeNote)

  if (layout === 'desktop') {
    blocks.push(`<div class="pd-cards">${customerCard(doc, lang)}${cargoCard(doc, lang)}</div>`)
  } else {
    blocks.push(customerCard(doc, lang))
    blocks.push(cargoCard(doc, lang))
  }

  blocks.push(`
    <div class="pd-section">
      <div class="pd-section-h">${esc(dict.doc.sections.fees)}</div>
      <div class="pd-section-sub">${esc(dict.editor.sectionFeesHint)}</div>
    </div>`)

  blocks.push(`
    <div class="pd-fee-head">
      <div>${esc(dict.doc.feeCols.item)}</div>
      <div>${esc(dict.doc.feeCols.currency)}</div>
      <div>${esc(dict.doc.feeCols.amount)}</div>
      <div>${esc(dict.doc.feeCols.basis)}</div>
      <div>${esc(dict.doc.feeCols.included)}</div>
    </div>`)

  doc.stages.forEach((stage) => {
    blocks.push(stageHeader(doc, stage, lang))
    stage.lines.forEach((line, index) => blocks.push(feeRow(line, lang, index)))
    blocks.push(stageSubtotalRow(stage, lang))
  })

  blocks.push(totalsBlock(doc, lang))
  const supplier = supplierBlock(doc, lang)
  if (supplier) blocks.push(supplier)
  blocks.push(...coverageSection(doc, lang))
  blocks.push(...notCoveredSection(doc, lang))
  blocks.push(...termsSection(doc, company, lang))
  return blocks
}

const BASE_CSS = `
  .pd-root, .pd-root * { box-sizing: border-box; }
  .pd-root { background:#ffffff; color:#122A44; font-family:"Times New Roman","Songti SC",SimSun,serif; font-size:12px; line-height:1.45; margin:0; }
  .pd-blk { width:100%; }
  .pd-header { display:flex; align-items:flex-start; gap:14px; padding:2mm 6mm 10px 6mm; border-bottom:2.5px solid #122A44; }
  .pd-logo { height:48px; width:auto; max-width:180px; object-fit:contain; flex:0 0 auto; }
  .pd-co { flex:1 1 auto; min-width:0; }
  .pd-co-name { font-size:14px; font-weight:700; letter-spacing:.2px; }
  .pd-co-cn { font-size:12px; font-weight:700; margin-top:1px; }
  .pd-co-meta { margin-top:4px; font-size:8.5px; color:#5A6B7E; line-height:1.45; }
  .pd-header-side { text-align:right; flex:0 0 auto; }
  .pd-header-k { font-size:8px; color:#7A8796; letter-spacing:.4px; text-transform:uppercase; }
  .pd-header-v { font-size:12px; font-weight:700; margin-bottom:4px; }
  .pd-header-v2 { font-size:10px; font-weight:700; color:#A46B2A; }
  .pd-titlebar { display:flex; justify-content:space-between; align-items:flex-end; background:#FBF7EF; padding:10px 6mm; border-bottom:1px solid #E3DBCB; }
  .pd-title { font-size:19px; font-weight:700; letter-spacing:.4px; }
  .pd-title span { font-weight:400; font-size:14px; color:#A46B2A; }
  .pd-subtitle { font-size:9px; color:#5A6B7E; margin-top:2px; }
  .pd-title-meta { font-size:9px; color:#5A6B7E; text-align:right; line-height:1.6; }
  .pd-meta { display:grid; grid-template-columns:1fr 1fr; padding:10px 6mm 12px 6mm; gap:0; }
  .pd-meta-cell { border-bottom:1px solid #EDE7DA; padding:5px 6px 5px 0; min-width:0; }
  .pd-meta-k { font-size:8px; color:#7A8796; letter-spacing:.2px; }
  .pd-meta-v { font-size:10.5px; font-weight:700; word-break:break-word; }
  .pd-cards { display:flex; gap:10px; padding:0 6mm 10px 6mm; align-items:stretch; }
  .pd-cards .pd-card { flex:1 1 0; }
  .pd-card { border:1px solid #E3DBCB; background:#fff; }
  .pd-card-h { background:#F6F1E6; padding:6px 10px; font-size:10.5px; font-weight:700; border-bottom:1px solid #E3DBCB; }
  .pd-card-h span { font-weight:400; font-size:8px; color:#7A8796; margin-left:6px; letter-spacing:.3px; }
  .pd-card-body { padding:7px 10px 8px 10px; }
  .pd-kv { display:flex; gap:8px; padding:2.5px 0; border-bottom:1px dotted #EFE9DC; font-size:9.5px; }
  .pd-kv:last-child { border-bottom:0; }
  .pd-k { color:#7A8796; flex:0 0 38%; }
  .pd-v { flex:1 1 auto; font-weight:700; word-break:break-word; }
  .pd-shipper { padding:6px 10px 8px 10px; font-size:8.5px; color:#5A6B7E; border-top:1px dashed #E3DBCB; }
  .pd-shipper .pd-k { flex:0 0 auto; margin-right:6px; }
  .pd-shipper .pd-v { font-weight:400; color:#33475F; }
  .pd-section { padding:12px 6mm 5px 6mm; }
  .pd-section-h { font-size:12px; font-weight:700; letter-spacing:.4px; border-left:3px solid #A46B2A; padding-left:7px; }
  .pd-section-sub { font-size:8px; color:#7A8796; margin:3px 0 0 10px; }
  .pd-section-warn .pd-section-h { border-left-color:#9B3B32; }
  .pd-fee-head { display:grid; grid-template-columns:3.1fr .8fr 1.4fr 3.2fr 1.1fr; background:#122A44; color:#F7F1E5; font-size:8.5px; font-weight:700; padding:7px 6mm; letter-spacing:.3px; }
  .pd-fee { display:grid; grid-template-columns:3.1fr .8fr 1.4fr 3.2fr 1.1fr; padding:6px 6mm; border-bottom:1px solid #EDE7DA; font-size:9.5px; align-items:center; }
  .pd-fee-odd { background:#FCFAF5; }
  .pd-fee-out { color:#7A8796; }
  .pd-fee-item b { font-weight:700; }
  .pd-alt { color:#8C9AA8; font-size:8px; }
  .pd-fee-ccy { color:#7A8796; font-size:8.5px; }
  .pd-fee-amt { text-align:right; font-weight:700; font-variant-numeric:tabular-nums; }
  .pd-fee-out .pd-fee-amt { color:#9B3B32; font-weight:400; }
  .pd-fee-basis { color:#5A6B7E; font-size:8px; line-height:1.35; padding-right:6px; }
  .pd-fee-inc { font-size:8.5px; color:#33475F; }
  .pd-notcounted { display:block; font-size:7px; color:#9B3B32; }
  .pd-dot { display:inline-block; width:5px; height:5px; border-radius:50%; margin-right:3px; vertical-align:middle; }
  .pd-dot-included { background:#2F6B4F; }
  .pd-dot-partial { background:#A46B2A; }
  .pd-dot-excluded { background:#9B3B32; }
  .pd-stage { display:flex; justify-content:space-between; align-items:center; background:#F1EADB; padding:6px 6mm; border-top:1px solid #E3DBCB; border-bottom:1px solid #E3DBCB; font-size:10px; font-weight:700; }
  .pd-stage-name { display:flex; align-items:center; gap:7px; }
  .pd-stage-idx { display:inline-block; background:#122A44; color:#FBF7EF; font-size:7.5px; padding:1px 5px; letter-spacing:.5px; }
  .pd-stage-alt { font-weight:400; color:#6B7C8F; font-size:8.5px; }
  .pd-stage-side { display:flex; align-items:center; gap:8px; font-weight:400; }
  .pd-stage-total { font-size:8.5px; color:#5A6B7E; }
  .pd-chip { font-size:7.5px; padding:1.5px 6px; border-radius:20px; font-weight:700; letter-spacing:.2px; }
  .pd-included { background:#E4EFE8; color:#2F6B4F; }
  .pd-partial { background:#F5EAD9; color:#8A571F; }
  .pd-excluded { background:#F7E5E2; color:#9B3B32; }
  .pd-subtotal { display:flex; justify-content:space-between; align-items:center; padding:5px 6mm; background:#FBF7EF; border-bottom:1px solid #E3DBCB; font-size:8.5px; color:#5A6B7E; }
  .pd-subtotal b { color:#122A44; font-size:9.5px; }
  .pd-totals { margin:8px 0 0 0; background:#FBF7EF; border-top:2px solid #122A44; border-bottom:1px solid #E3DBCB; padding:8px 6mm 10px 6mm; }
  .pd-totals-title { font-size:10px; font-weight:700; margin-bottom:4px; display:flex; justify-content:space-between; }
  .pd-totals-title span { font-weight:400; font-size:8px; color:#7A8796; }
  .pd-total-row { display:flex; justify-content:space-between; font-size:9.5px; padding:2px 0; }
  .pd-total-muted { color:#9B3B32; }
  .pd-grand { display:flex; justify-content:space-between; align-items:center; margin-top:5px; padding-top:5px; border-top:1px dashed #C9BFA9; font-size:11px; font-weight:700; }
  .pd-grand b { font-size:15px; }
  .pd-validity { margin-top:5px; font-size:8px; color:#5A6B7E; }
  .pd-fx { font-size:7.5px; color:#7A8796; margin:1px 0 3px 0; }
  .pd-cov-head { display:grid; grid-template-columns:1.2fr 3fr 1.6fr 3.2fr; background:#122A44; color:#F7F1E5; font-size:8px; font-weight:700; padding:6px 6mm; letter-spacing:.3px; }
  .pd-cov-stage { display:flex; align-items:center; gap:7px; background:#F1EADB; padding:5px 6mm; font-size:9.5px; font-weight:700; border-top:1px solid #E3DBCB; border-bottom:1px solid #E3DBCB; }
  .pd-cov-stage .pd-chip { margin-left:auto; }
  .pd-cov-row { display:grid; grid-template-columns:1.2fr 3fr 1.6fr 3.2fr; padding:5px 6mm; border-bottom:1px solid #EDE7DA; font-size:8.5px; align-items:center; gap:4px; }
  .pd-cov-remark { color:#5A6B7E; font-size:7.5px; line-height:1.35; }
  .pd-dap { margin:10px 6mm 0 6mm; background:#FBECE9; border:1px solid #E3B8B0; color:#8C2F26; padding:8px 10px; font-size:9.5px; font-weight:700; }
  .pd-nc-title { padding:9px 6mm 4px 6mm; font-size:9.5px; font-weight:700; color:#33475F; }
  .pd-nc-row { display:grid; grid-template-columns:16px 1fr 90px; gap:5px; padding:4px 6mm; font-size:8.5px; border-bottom:1px dotted #EFE9DC; }
  .pd-nc-icon { font-size:7.5px; }
  .pd-nc-buyer { text-align:right; color:#9B3B32; font-size:7.5px; }
  .pd-term { display:flex; gap:6px; padding:3px 6mm; font-size:8.5px; color:#5A6B7E; line-height:1.45; }
  .pd-term-note { color:#8A571F; }
  .pd-sign { display:flex; justify-content:space-between; align-items:flex-end; margin:12px 6mm 0 6mm; padding-top:10px; border-top:1px solid #E3DBCB; }
  .pd-sign-k { font-size:8px; color:#7A8796; }
  .pd-sign-name { font-size:10px; font-weight:700; }
  .pd-sign-note { font-size:7.5px; color:#7A8796; text-align:right; max-width:45%; }
  .pd-tradenote { margin:0 6mm 8px 6mm; border-left:3px solid #A46B2A; background:#FBF7EF; padding:7px 10px; font-size:8.5px; color:#5A6B7E; line-height:1.55; }
  .pd-tradenote-label { display:inline-block; font-weight:700; color:#A46B2A; margin-right:6px; letter-spacing:.3px; }
  .pd-supplier { margin:8px 6mm 0 6mm; border:1px dashed #D8D0C2; padding:8px 10px; background:#FCFAF5; }
  .pd-supplier-h { font-size:9.5px; font-weight:700; color:#122A44; }
  .pd-supplier-hint { font-size:7.5px; color:#7A8796; margin-top:2px; line-height:1.45; }
  .pd-supplier-tags { display:flex; flex-wrap:wrap; gap:5px; margin-top:5px; }
  .pd-supplier-tags span { border:1px solid #E3DBCB; background:#fff; padding:1px 6px; font-size:8px; color:#5A6B7E; }
  .pd-page { position:relative; background:#ffffff; overflow:hidden; }
  .pd-page-body { position:relative; }
  .pd-page-foot { position:absolute; left:0; right:0; bottom:0; background:#122A44; border-top:2px solid #A46B2A; color:#F5EFE3; display:flex; align-items:center; justify-content:space-between; padding:0 6mm; font-size:8px; letter-spacing:.3px; }
  .pd-page-foot b { color:#E9D9BE; font-weight:700; }
  .pd-m .pd-fee-head { grid-template-columns:1fr auto; }
  .pd-m .pd-fee-head div:nth-child(2), .pd-m .pd-fee-head div:nth-child(4) { display:none; }
  .pd-m .pd-fee { grid-template-columns:1fr auto; grid-template-areas:"item amt" "basis inc"; row-gap:2px; padding:7px 5mm; font-size:10.5px; }
  .pd-m .pd-fee-ccy { display:none; }
  .pd-m .pd-fee-item { grid-area:item; }
  .pd-m .pd-fee-amt { grid-area:amt; font-size:11px; }
  .pd-m .pd-fee-basis { grid-area:basis; font-size:8px; padding-right:10px; }
  .pd-m .pd-fee-inc { grid-area:inc; text-align:right; }
  .pd-m .pd-meta { grid-template-columns:1fr; padding:8px 5mm 10px 5mm; }
  .pd-m .pd-header { padding:2mm 5mm 9px 6mm; }
  .pd-m .pd-cards { display:block; padding:0 5mm 10px 5mm; }
  .pd-m .pd-cards .pd-card { margin-bottom:8px; }
  .pd-m .pd-section, .pd-m .pd-fee-head, .pd-m .pd-fee, .pd-m .pd-stage, .pd-m .pd-subtotal, .pd-m .pd-totals, .pd-m .pd-cov-head, .pd-m .pd-cov-stage, .pd-m .pd-cov-row, .pd-m .pd-nc-row, .pd-m .pd-term { padding-left:5mm; padding-right:5mm; }
  .pd-m .pd-cov-head { grid-template-columns:1fr auto; }
  .pd-m .pd-cov-head div:nth-child(1), .pd-m .pd-cov-head div:nth-child(4) { display:none; }
  .pd-m .pd-cov-row { grid-template-columns:1fr auto; grid-template-areas:"item status"; gap:3px; }
  .pd-m .pd-cov-row > div:nth-child(1) { display:none; }
  .pd-m .pd-cov-row > div:nth-child(2) { grid-area:item; font-size:9.5px; }
  .pd-m .pd-cov-row > div:nth-child(3) { grid-area:status; text-align:right; }
  .pd-m .pd-cov-row > div:nth-child(4) { display:none; }
  .pd-m .pd-titlebar { padding:8px 5mm; }
  .pd-m .pd-title { font-size:16px; }
  .pd-m .pd-title span { font-size:12px; }
  .pd-m .pd-header-side { display:none; }
  .pd-m .pd-nc-row { padding-left:5mm; padding-right:5mm; grid-template-columns:14px 1fr 70px; }
  .pd-m .pd-dap { margin:8px 5mm 0 5mm; }
  .pd-m .pd-tradenote { margin:0 5mm 8px 5mm; }
  .pd-m .pd-supplier { margin:8px 5mm 0 5mm; }
  .pd-m .pd-sign { margin:10px 5mm 0 5mm; }
  .pd-m .pd-cov-remark { display:none; }
`

/**
 * Theme tokens are injected by string substitution so every rule keeps using
 * the same layout; only the palette changes between export styles.
 */
export const pdfBaseCss = (theme: DocTheme = DOC_THEMES[0]): string =>
  BASE_CSS.replaceAll('#122A44', theme.primary)
    .replaceAll('#A46B2A', theme.accent)
    .replaceAll('#FBF7EF', theme.soft)
    .replaceAll('#F1EADB', theme.softStrong)
    .replaceAll('#F6F1E6', theme.softStrong)
    .replaceAll('#FCFAF5', theme.zebra)
    .replaceAll('#5A6B7E', theme.muted)
    .replaceAll('#7A8796', theme.mutedSoft)
    .replaceAll('#33475F', theme.inkSoft)
    .replaceAll('#E3DBCB', theme.line)
    .replaceAll('#EDE7DA', theme.lineSoft)
    .replaceAll('#EFE9DC', theme.lineSoft)
    .replaceAll('#F7F1E5', theme.onPrimary)
    .replaceAll('#F5EFE3', theme.onPrimary)
    .replaceAll('#E9D9BE', theme.onPrimary) +
  `
  .pd-root { background:${theme.paper}; }
  .pd-page { background:${theme.paper}; }
  .pd-root { color:${theme.ink}; }
`

export const pageCss = (width: number, pageHeight: number, topPad: number, footerHeight: number): string => `
  html, body { margin:0; padding:0; background:#ffffff; }
  .pd-page { width:${width}px; height:${pageHeight}px; }
  .pd-page-body { padding-top:${topPad}px; }
  .pd-page-foot { height:${footerHeight}px; }
`

export interface PdfPagePlan {
  pageIndex: number
  blocks: string[]
  totalPages: number
}

export const planPages = (heights: number[], usableHeight: number): number[][] => {
  const pages: number[][] = []
  let current: number[] = []
  let used = 0
  heights.forEach((height, index) => {
    if (current.length > 0 && used + height > usableHeight) {
      pages.push(current)
      current = []
      used = 0
    }
    current.push(index)
    used += height
  })
  if (current.length > 0) pages.push(current)
  return pages.length > 0 ? pages : [[]]
}

export const renderPreviewHtml = (
  doc: QuoteDocument,
  company: CompanyProfile,
  logo: string,
  lang: Lang,
  layout: PdfLayout,
): string => {
  const width = layout === 'desktop' ? 794 : 480
  const theme = getTheme(doc.meta.themeId)
  const blocks = buildDocumentBlocks(doc, company, logo, lang, layout)
  return `<!doctype html><html><head><meta charset="utf-8" />
  <style>${pdfBaseCss(theme)}
    html,body{margin:0;padding:0;background:${theme.paper};}
    .pd-root{width:${width}px;margin:0 auto;}
    .pd-blk{width:100%;}
  </style></head>
  <body class="${layout === 'mobile' ? 'pd-m' : ''}">
    <div class="pd-root">
      ${blocks.map((block) => `<div class="pd-blk">${block}</div>`).join('')}
    </div>
    <script>
      (function () {
        var root = document.querySelector('.pd-root');
        var body = document.body;
        function fit() {
          var avail = document.documentElement.clientWidth - 16;
          var scale = Math.min(1, avail / ${width});
          root.style.width = '${width}px';
          if (scale < 1) {
            root.style.transform = 'scale(' + scale + ')';
            root.style.transformOrigin = 'top left';
            root.style.marginLeft = '8px';
            body.style.height = (root.scrollHeight * scale + 16) + 'px';
          } else {
            root.style.transform = 'none';
            root.style.margin = '0 auto';
            body.style.height = 'auto';
          }
        }
        setTimeout(fit, 30);
        window.addEventListener('resize', fit);
      })();
    </script>
  </body></html>`
}
