import { getDict, otherLang } from '../i18n'
import { getTheme, hexToArgb } from '../themes'
import type { CompanyProfile, CoverageStatus, Lang, QuoteDocument } from '../types'
import { downloadBlob, fmtDate, money, todayISO } from '../utils'
import { extensionOf, prepareLogoForExport, stripDataUrlPrefix } from './logo'

const SHEET_QUOTATION = 'Quotation · 报价单'
const SHEET_COVERAGE = 'Coverage · 费用边界说明'

const RED_SOFT = 'FFFBECE9'
const RED = 'FF8C2F26'
const WHITE = 'FFFFFFFF'

interface RowStyle {
  fill?: string
  bold?: boolean
  color?: string
  size?: number
  merges?: Array<[number, number]>
}

export interface ExcelResult {
  bytes: number
  rows: number
}

export const exportQuoteExcel = async (
  doc: QuoteDocument,
  company: CompanyProfile,
  logoDataUrl: string,
  lang: Lang,
): Promise<ExcelResult> => {
  const ExcelJS = (await import('exceljs/dist/exceljs.min.js')).default
  const dict = getDict(lang)
  const alt = getDict(otherLang(lang))
  const theme = getTheme(doc.meta.themeId)
  const NAVY = hexToArgb(theme.primary)
  const CREAM = hexToArgb(theme.softStrong)
  const SOFT = hexToArgb(theme.soft)
  const ZEBRA = hexToArgb(theme.zebra)
  const MUTED = hexToArgb(theme.muted)
  const LINE = hexToArgb(theme.line)
  const border = {
    top: { style: 'thin' as const, color: { argb: LINE } },
    left: { style: 'thin' as const, color: { argb: LINE } },
    bottom: { style: 'thin' as const, color: { argb: LINE } },
    right: { style: 'thin' as const, color: { argb: LINE } },
  }

  const statusText = (status: CoverageStatus): string =>
    `${status === 'included' ? '✅' : status === 'partial' ? '⚠️' : '❌'} ${dict.coverage[status]}`

  const formatAmount = (value: number, currency: 'USD' | 'CNY' = 'USD'): string =>
    `${currency} ${money(value)}`

  const wb = new ExcelJS.Workbook()
  wb.creator = company.nameEn || 'USFCL Quotation Harness'
  wb.created = new Date()
  wb.modified = new Date()

  const ws = wb.addWorksheet(SHEET_QUOTATION, {
    properties: { defaultRowHeight: 55, tabColor: { argb: NAVY } },
    pageSetup: {
      paperSize: 9,
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.2, right: 0.2, top: 0.3, bottom: 0.3, header: 0, footer: 0 },
    },
  })
  ws.columns = [{ width: 65 }, { width: 65 }, { width: 65 }, { width: 65 }]
  ws.views = [{ showGridLines: false }]

  let rowNo = 0
  const addRow = (values: Array<string | number>, style: RowStyle = {}): number => {
    rowNo += 1
    const row = ws.getRow(rowNo)
    row.height = 55
    for (let col = 1; col <= 4; col += 1) {
      const cell = row.getCell(col)
      const value = values[col - 1]
      cell.value = value === undefined || value === null ? '' : value
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
      cell.font = {
        name: 'Times New Roman',
        size: style.size ?? 10,
        bold: style.bold ?? false,
        color: { argb: style.color ?? NAVY },
      }
      cell.border = border
      if (style.fill) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: style.fill } }
      }
    }
    if (style.merges) {
      style.merges.forEach(([start, end]) => ws.mergeCells(rowNo, start, rowNo, end))
    }
    return rowNo
  }

  const trade = dict.terms.trade[doc.meta.tradeTerm]
  const service = doc.meta.serviceTerm ? dict.terms.service[doc.meta.serviceTerm] : null
  const serviceLabel = service ? `${service.name}\n${service.full}` : '—'

  /* Row 1 — logo anchor A1, company B1:C1, title D1 */
  addRow(['', '', '', `${dict.doc.title} / ${dict.doc.titleEn}`], {
    merges: [[2, 3]],
    size: 12,
    bold: true,
  })
  const companyCell = ws.getCell('B1')
  companyCell.value = {
    richText: [
      { font: { name: 'Times New Roman', size: 11, bold: true, color: { argb: NAVY } }, text: `${company.nameEn}\n` },
      { font: { name: 'Times New Roman', size: 10, bold: true, color: { argb: NAVY } }, text: `${company.nameZh}\n` },
      {
        font: { name: 'Times New Roman', size: 7.5, color: { argb: MUTED } },
        text: `${
          lang === 'zh' ? company.addressZh || company.addressEn : company.addressEn || company.addressZh
        }\n`,
      },
      {
        font: { name: 'Times New Roman', size: 7.5, color: { argb: MUTED } },
        text: [company.phone, company.email, company.website].filter(Boolean).join(' · '),
      },
    ],
  }

  /* Rows 2–3 — quote meta */
  addRow([
    `${dict.fields.quoteNo}\n${doc.meta.quoteNo}`,
    `${dict.fields.quoteDate}\n${fmtDate(doc.meta.quoteDate)}`,
    `${dict.fields.validUntil}\n${fmtDate(doc.meta.validUntil)}\n${dict.totals.validityNote.replace(
      '{n}',
      String(doc.meta.validDays),
    )}`,
    `${dict.fields.tradeTerm}\n${doc.meta.tradeTerm} · ${trade.full}`,
  ])
  addRow([
    `${dict.fields.serviceTerm}\n${serviceLabel}`,
    `${dict.fields.pol}\n${doc.meta.pol}`,
    `${dict.fields.pod}\n${doc.meta.pod}`,
    `${dict.fields.containers}\n${doc.containerLabel}${
      doc.meta.carrierRoute ? `\n${dict.fields.carrierRoute}: ${doc.meta.carrierRoute}` : ''
    }${doc.meta.exchangeNote ? `\n${dict.fields.exchangeNote}: ${doc.meta.exchangeNote}` : ''}`,
  ])

  /* Rows 4–6 — customer */
  const c = doc.customer
  addRow([
    `${dict.fields.customerCompany}\n${c.company}`,
    `${dict.fields.contact}\n${c.contact}`,
    `${dict.fields.phone}\n${c.phone}`,
    `${dict.fields.email}\n${c.email}`,
  ])
  addRow([
    `${dict.fields.state}\n${c.state}`,
    `${dict.fields.city}\n${c.city}`,
    `${dict.fields.zip}\n${c.zip}`,
    `${dict.fields.poNo}\n${c.poNo || '—'}`,
  ])
  addRow(
    [
      `${dict.cards.deliveryTitle}: ${c.street}, ${c.city}, ${c.state} ${c.zip}\n${
        dict.fields.shipperCompany
      }: ${doc.shipper.company} · ${doc.shipper.address}`,
      '',
      '',
      '',
    ],
    { merges: [[1, 4]], size: 9.5 },
  )

  /* Rows 7–9 — cargo */
  const cargo = doc.cargo
  addRow([
    `${dict.fields.commodityCn}\n${cargo.commodityCn}`,
    `${dict.fields.commodityEn}\n${cargo.commodityEn}`,
    `${dict.fields.hsCode}\n${cargo.hsCode || '—'}`,
    `${dict.fields.packages}\n${cargo.packages.toLocaleString('en-US')}`,
  ])
  addRow([
    `${dict.fields.packageType}\n${dict.packageType[cargo.packageType]}`,
    `${dict.fields.grossWeight}\n${cargo.grossWeight.toLocaleString('en-US', { maximumFractionDigits: 2 })}`,
    `${dict.fields.volume}\n${cargo.volume.toLocaleString('en-US', { maximumFractionDigits: 3 })}`,
    `${dict.fields.cargoValue}\nUSD ${money(cargo.value)}`,
  ])
  addRow([`${dict.fields.containers}: ${doc.containerLabel}`, '', '', ''], { merges: [[1, 4]] })

  /* Row 10 — cost breakdown header */
  addRow([`${dict.doc.sections.fees} / Cost Breakdown`, '', '', ''], {
    merges: [[1, 4]],
    fill: NAVY,
    color: WHITE,
    bold: true,
    size: 11,
  })

  /* Six stage groups */
  doc.stages.forEach((stage) => {
    addRow(
      [
        `${String(stage.order).padStart(2, '0')}  ${dict.stages[stage.code].name} · ${
          dict.stages[stage.code].full
        }   ${statusText(stage.status)}   ${dict.coverage.stageSubtotal}: ${formatAmount(
          stage.subtotal,
          stage.currency,
        )}`,
        '',
        '',
        '',
      ],
      { merges: [[1, 4]], fill: CREAM, bold: true, size: 10.5 },
    )
    stage.lines.forEach((line, lineIndex) => {
      const primary = lang === 'zh' ? line.nameZh : line.nameEn
      const secondary = lang === 'zh' ? line.nameEn : line.nameZh
      const remark = lang === 'zh' ? line.remarkZh : line.remarkEn
      addRow(
        [
          `${primary}\n${secondary}`,
          statusText(line.status),
          `${line.included ? '' : '≈ '}${formatAmount(line.amount, line.currency)}`,
          `${line.currency} · ${remark}`,
        ],
        {
          fill: lineIndex % 2 === 1 ? ZEBRA : undefined,
          size: 9.5,
          color: line.included ? NAVY : MUTED,
        },
      )
    })
    addRow(
      [
        `${dict.coverage.stageSubtotal} · ${dict.stages[stage.code].name}`,
        '',
        formatAmount(stage.subtotal, stage.currency),
        dict.coverage.inThisQuote,
      ],
      { merges: [[1, 2]], fill: SOFT, bold: true, size: 9.5 },
    )
  })

  /* Totals */
  const fxRate = doc.totals.fxRate || 7.2
  const usdNonTax = Math.max(0, doc.totals.subtotalUsd - doc.totals.subtotalCny / fxRate)
  if (doc.totals.subtotalCny > 0) {
    addRow([dict.totals.cnySubtotal, '', formatAmount(doc.totals.subtotalCny, 'CNY'), 'CNY'], {
      merges: [[1, 2]],
      size: 10,
    })
    addRow([dict.totals.usdSubtotal, '', formatAmount(usdNonTax, 'USD'), 'USD'], {
      merges: [[1, 2]],
      size: 10,
    })
    addRow(
      [
        `${dict.totals.fxNote.replace('{rate}', String(fxRate))} · ${dict.totals.converted}`,
        '',
        formatAmount(doc.totals.subtotalUsd, 'USD'),
        'USD',
      ],
      { merges: [[1, 2]], size: 9.5, color: MUTED },
    )
  }
  addRow([dict.totals.subtotal, '', formatAmount(doc.totals.subtotal), 'USD'], {
    merges: [[1, 2]],
    size: 10,
  })
  addRow([dict.totals.tax, '', formatAmount(doc.totals.taxSubtotal), 'USD'], {
    merges: [[1, 2]],
    size: 10,
  })
  if (doc.totals.excludedReference > 0) {
    addRow([dict.totals.excluded, '', formatAmount(doc.totals.excludedReference), ''], {
      merges: [[1, 2]],
      size: 9.5,
      color: MUTED,
    })
  }
  addRow([dict.totals.total, '', formatAmount(doc.totals.total), dict.totals.currencyNote], {
    merges: [[1, 2]],
    fill: CREAM,
    bold: true,
    size: 12,
  })

  /* Direct-customer view: explain which costs are borne by the supplier */
  addRow([`${dict.doc.customerView}: ${dict.terms.trade[doc.meta.tradeTerm].customerNote}`, '', '', ''], {
    merges: [[1, 4]],
    fill: SOFT,
    size: 9.5,
  })
  if (doc.supplierStages && doc.supplierStages.length > 0) {
    addRow([dict.doc.supplierTitle, '', '', ''], {
      merges: [[1, 4]],
      fill: CREAM,
      bold: true,
      size: 10,
    })
    addRow(
      [
        `${dict.doc.supplierHint}\n${doc.supplierStages
          .map((stage) => (lang === 'zh' ? stage.nameZh : stage.nameEn))
          .join(' · ')}`,
        '',
        '',
        '',
      ],
      { merges: [[1, 4]], size: 9.5, color: MUTED },
    )
  }

  /* Not covered */
  addRow([dict.notCovered.title, '', '', ''], {
    merges: [[1, 4]],
    fill: NAVY,
    color: WHITE,
    bold: true,
    size: 11,
  })
  if (doc.notCovered.dapNotice) {
    addRow([dict.notCovered.dapBanner, '', '', ''], {
      merges: [[1, 4]],
      fill: RED_SOFT,
      color: RED,
      bold: true,
      size: 10,
    })
  }
  addRow([dict.notCovered.genericTitle, '', '', ''], {
    merges: [[1, 4]],
    fill: CREAM,
    bold: true,
    size: 10,
  })
  doc.notCovered.generic.forEach((item) => {
    addRow([`❌ ${lang === 'zh' ? item.nameZh : item.nameEn}`, '', '', ''], {
      merges: [[1, 4]],
      size: 9.5,
      color: RED,
    })
  })
  if (doc.notCovered.termExcluded.length > 0) {
    addRow([dict.notCovered.termTitle, '', '', ''], {
      merges: [[1, 4]],
      fill: CREAM,
      bold: true,
      size: 10,
    })
    doc.notCovered.termExcluded.forEach((item) => {
      addRow([`❌ ${lang === 'zh' ? item.nameZh : item.nameEn}`, '', '', ''], {
        merges: [[1, 4]],
        size: 9.5,
        color: RED,
      })
    })
  }

  /* Terms */
  addRow([dict.doc.sections.terms, '', '', ''], {
    merges: [[1, 4]],
    fill: CREAM,
    bold: true,
    size: 10,
  })
  dict.doc.terms.forEach((term) => {
    addRow([`• ${term}`, '', '', ''], { merges: [[1, 4]], size: 9.5 })
  })
  addRow(
    [
      `${dict.totals.validityNote.replace('{n}', String(doc.meta.validDays))} · ${dict.totals.validity.replace(
        '{date}',
        fmtDate(doc.meta.validUntil),
      )}`,
      '',
      '',
      '',
    ],
    { merges: [[1, 4]], fill: SOFT, bold: true, size: 10 },
  )
  addRow(
    [`${dict.doc.signature}: ${company.nameEn} / ${company.nameZh}`, '', '', ''],
    { merges: [[1, 4]], size: 9.5 },
  )

  /* Logo at A1 */
  const prepared = await prepareLogoForExport(logoDataUrl, 400)
  if (prepared.dataUrl) {
    const imageId = wb.addImage({
      base64: stripDataUrlPrefix(prepared.dataUrl),
      extension: extensionOf(prepared.dataUrl),
    })
    const logoHeight = 42
    const logoWidth = prepared.height
      ? Math.min(160, Math.max(30, (prepared.width / prepared.height) * logoHeight))
      : 110
    ws.addImage(imageId, { tl: { col: 0.08, row: 0.08 }, ext: { width: logoWidth, height: logoHeight } })
  }

  /* Sheet 2 — coverage by the six stages */
  const ws2 = wb.addWorksheet(SHEET_COVERAGE, {
    properties: { defaultRowHeight: 55, tabColor: { argb: 'FFA46B2A' } },
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1 },
  })
  ws2.columns = [{ width: 65 }, { width: 65 }, { width: 65 }, { width: 65 }]
  ws2.views = [{ showGridLines: false }]

  let row2 = 0
  const addRow2 = (values: Array<string | number>, style: RowStyle = {}): number => {
    row2 += 1
    const row = ws2.getRow(row2)
    row.height = 55
    for (let col = 1; col <= 4; col += 1) {
      const cell = row.getCell(col)
      const value = values[col - 1]
      cell.value = value === undefined || value === null ? '' : value
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
      cell.font = {
        name: 'Times New Roman',
        size: style.size ?? 10,
        bold: style.bold ?? false,
        color: { argb: style.color ?? NAVY },
      }
      cell.border = border
      if (style.fill) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: style.fill } }
      }
    }
    if (style.merges) {
      style.merges.forEach(([start, end]) => ws2.mergeCells(row2, start, row2, end))
    }
    return row2
  }

  addRow2(
    [
      dict.doc.coverageCols.stage,
      `${dict.doc.coverageCols.item} / Items`,
      dict.doc.coverageCols.status,
      dict.doc.coverageCols.remark,
    ],
    { fill: NAVY, color: WHITE, bold: true, size: 11 },
  )

  doc.stages.forEach((stage) => {
    addRow2(
      [
        `${String(stage.order).padStart(2, '0')}  ${dict.stages[stage.code].name} · ${
          dict.stages[stage.code].full
        }   ${statusText(stage.status)}   ${dict.coverage.stageSubtotal}: ${formatAmount(
          stage.subtotal,
          stage.currency,
        )}`,
        '',
        '',
        '',
      ],
      { merges: [[1, 4]], fill: CREAM, bold: true, size: 10.5 },
    )
    stage.lines.forEach((line, lineIndex) => {
      const primary = lang === 'zh' ? line.nameZh : line.nameEn
      const secondary = lang === 'zh' ? line.nameEn : line.nameZh
      const remarkLocale = lang === 'zh' ? line.noteZh : line.noteEn
      const remark =
        remarkLocale ||
        (line.status === 'included'
          ? dict.coverage.inThisQuote
          : line.status === 'partial'
            ? dict.coverage.legendPartial
            : dict.coverage.buyerBears)
      addRow2(
        [
          `${dict.stages[stage.code].short}`,
          `${primary}\n${secondary}`,
          statusText(line.status),
          remark,
        ],
        {
          fill: lineIndex % 2 === 1 ? ZEBRA : undefined,
          size: 9.5,
          color: line.status === 'excluded' ? MUTED : NAVY,
        },
      )
    })
  })

  addRow2([dict.notCovered.title, '', '', ''], {
    merges: [[1, 4]],
    fill: NAVY,
    color: WHITE,
    bold: true,
    size: 11,
  })
  doc.notCovered.generic.forEach((item) => {
    addRow2(
      [
        `${dict.notCovered.genericTitle}`,
        lang === 'zh' ? item.nameZh : item.nameEn,
        `❌ ${dict.coverage.excluded}`,
        dict.notCovered.buyerBears,
      ],
      { size: 9.5, color: RED },
    )
  })

  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const compact = doc.meta.quoteNo.replace(/^USFCL-/, '')
  downloadBlob(`USFCL-${compact}-${todayISO().replace(/-/g, '')}.xlsx`, blob)
  return { bytes: blob.size, rows: rowNo }
}
