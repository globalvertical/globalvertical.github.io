import { en } from '@locales/en'
import { zh } from '@locales/zh'
import {
  EXCLUSION_ORDER,
  FEE_CODES,
  FEE_META,
  SERVICE_TERMS,
  STAGES,
  TRADE_TERM_VISIBILITY,
  resolveCoveredCodes,
  stageStatusOf,
  type FeeCode,
} from './catalog'
import type {
  CoverageStatus,
  Currency,
  ExclusionDoc,
  FeeBasis,
  QuoteDocument,
  QuoteInput,
  ResolvedFeeLine,
  StageDoc,
  SupplierStageDoc,
  TermExcludedDoc,
} from './types'
import { DEFAULT_FX_RATE, monthOf } from './fx'
import { containerCount, containerLabel, daysBetween, money, round2 } from './utils'

const DICTS = { zh, en }

const feeText = (code: FeeCode): { zh: string; en: string } => ({
  zh: DICTS.zh.fees[code],
  en: DICTS.en.fees[code],
})

/**
 * Quotations are shown entirely in USD. Domestic CNY unit costs are converted
 * with the monthly company rate (admin maintained, default 6.5).
 */
export const toUsd = (amount: number, currency: Currency, fxRate: number): number => {
  if (currency === 'USD') return round2(amount)
  const rate = fxRate > 0 ? fxRate : DEFAULT_FX_RATE
  return round2(amount / rate)
}

export const unitToUsd = (unitPrice: number, currency: Currency, fxRate: number): number => {
  if (currency === 'USD') return round2(unitPrice)
  const rate = fxRate > 0 ? fxRate : DEFAULT_FX_RATE
  return round2(unitPrice / rate)
}

const buildRemark = (
  code: FeeCode,
  basis: FeeBasis,
  qty: number,
  unitPriceUsd: number,
  cargoValue: number,
): { remarkZh: string; remarkEn: string } => {
  const meta = FEE_META[code]
  const partsZh: string[] = []
  const partsEn: string[] = []

  if (basis === 'per_container') {
    partsZh.push(`按柜计 · ${qty} × USD ${money(unitPriceUsd)}`)
    partsEn.push(`Per container · ${qty} × USD ${money(unitPriceUsd)}`)
  } else if (basis === 'per_shipment') {
    partsZh.push(`按票计 · 1 × USD ${money(unitPriceUsd)}`)
    partsEn.push(`Per shipment · 1 × USD ${money(unitPriceUsd)}`)
  } else {
    partsZh.push(`按货值计 · ${unitPriceUsd}% × USD ${money(cargoValue)}`)
    partsEn.push(`Percent of value · ${unitPriceUsd}% × USD ${money(cargoValue)}`)
  }

  if (meta.noteZh) partsZh.push(meta.noteZh)
  if (meta.noteEn) partsEn.push(meta.noteEn)

  return { remarkZh: partsZh.join('；'), remarkEn: partsEn.join('; ') }
}

export const computeFeeAmount = (
  basis: FeeBasis,
  unitPrice: number,
  qty: number,
  cargoValue: number,
): number => {
  if (basis === 'percent_of_value') return round2((cargoValue * unitPrice) / 100)
  return round2(unitPrice * qty)
}

export const buildFeeLine = (
  input: QuoteInput,
  code: FeeCode,
  covered: Set<FeeCode>,
  fxRate: number,
): ResolvedFeeLine => {
  const meta = FEE_META[code]
  const override = input.fees[code]
  // Overrides are stored in the native currency of the fee master data.
  const nativeUnitPrice =
    override && Number.isFinite(override.unitPrice) ? override.unitPrice : meta.defaultUnitPrice
  const unitPriceUsd = unitToUsd(nativeUnitPrice, meta.currency, fxRate)
  const totalContainers = containerCount(input.containers)
  const qty = meta.basis === 'per_container' ? totalContainers : 1
  const amountUsd = round2(
    meta.basis === 'percent_of_value'
      ? (input.cargo.value * nativeUnitPrice) / 100
      : unitPriceUsd * qty,
  )
  const included = covered.has(code)
  const status: CoverageStatus = included
    ? meta.partialWhenIncluded
      ? 'partial'
      : 'included'
    : 'excluded'
  const names = feeText(code)
  const remark = buildRemark(code, meta.basis, qty, unitPriceUsd, input.cargo.value)

  return {
    code,
    nameZh: names.zh,
    nameEn: names.en,
    stage: meta.stage,
    basis: meta.basis,
    unitPrice: unitPriceUsd,
    qty,
    amount: amountUsd,
    amountUsd,
    currency: 'USD',
    status,
    included,
    overridden: Boolean(override?.overridden),
    remarkZh: remark.remarkZh,
    remarkEn: remark.remarkEn,
    noteZh:
      status === 'partial' && meta.partialNoteZh ? meta.partialNoteZh : (meta.noteZh ?? ''),
    noteEn:
      status === 'partial' && meta.partialNoteEn ? meta.partialNoteEn : (meta.noteEn ?? ''),
  }
}

export const buildDocument = (
  input: QuoteInput,
  version = 0,
  options: { fxRate?: number } = {},
): QuoteDocument => {
  const fxRate = options.fxRate && options.fxRate > 0 ? options.fxRate : input.fxRate || DEFAULT_FX_RATE
  const covered = resolveCoveredCodes(input.tradeTerm, input.serviceTerm)
  const lines = FEE_CODES.map((code) => buildFeeLine(input, code, covered, fxRate))

  const fullStages: StageDoc[] = STAGES.map((stage, index) => {
    const stageLines = lines.filter((line) => line.stage === stage.code)
    const included = stageLines.filter((line) => line.included)
    const excluded = stageLines.filter((line) => !line.included)
    return {
      code: stage.code,
      order: index + 1,
      nameZh: stage.nameZh,
      nameEn: stage.nameEn,
      shortZh: stage.shortZh,
      shortEn: stage.shortEn,
      currency: 'USD',
      status: stageStatusOf(stageLines.map((line) => line.status)),
      subtotal: round2(included.reduce((sum, line) => sum + line.amountUsd, 0)),
      subtotalUsd: round2(included.reduce((sum, line) => sum + line.amountUsd, 0)),
      excludedSubtotal: round2(excluded.reduce((sum, line) => sum + line.amountUsd, 0)),
      excludedSubtotalUsd: round2(excluded.reduce((sum, line) => sum + line.amountUsd, 0)),
      includedCount: included.length,
      totalCount: stageLines.length,
      lines: stageLines,
    }
  })

  /**
   * Direct-customer view: only the stages the buyer actually pays for are
   * rendered; the shipper/supplier-borne stages become a short note instead of
   * line items, so domestic costs are never exposed under FOB/CIF.
   */
  const visibilityRule = TRADE_TERM_VISIBILITY[input.tradeTerm]
  const stages = fullStages.filter((stage) => visibilityRule.visible.includes(stage.code))
  const supplierStages: SupplierStageDoc[] = fullStages
    .filter((stage) => visibilityRule.supplier.includes(stage.code))
    .map((stage) => ({
      code: stage.code,
      order: stage.order,
      nameZh: stage.nameZh,
      nameEn: stage.nameEn,
      currency: stage.currency,
      subtotal: stage.subtotal,
      subtotalUsd: stage.subtotalUsd,
      includedCount: stage.includedCount,
    }))

  const visibleLines = stages.flatMap((stage) => stage.lines)
  const includedLines = visibleLines.filter((line) => line.included)
  const includedNonTax = includedLines.filter((line) => line.stage !== 'tax')
  const taxLines = includedLines.filter((line) => line.stage === 'tax')

  const subtotalUsd = round2(includedNonTax.reduce((sum, line) => sum + line.amountUsd, 0))
  const taxSubtotalUsd = round2(taxLines.reduce((sum, line) => sum + line.amountUsd, 0))
  const totalUsd = round2(subtotalUsd + taxSubtotalUsd)
  const excludedReferenceUsd = round2(
    visibleLines.filter((line) => !line.included).reduce((sum, line) => sum + line.amountUsd, 0),
  )

  const taxStage = stages.find((stage) => stage.code === 'tax')
  const dutiesExcluded = !taxStage || taxStage.status === 'excluded'
  const insuranceIncluded = covered.has('insurance')

  const generic: ExclusionDoc[] = EXCLUSION_ORDER.filter((id) => {
    if (id === 'duties' && !dutiesExcluded) return false
    if (id === 'insurance' && insuranceIncluded) return false
    return true
  }).map((id) => ({
    id,
    nameZh: DICTS.zh.notCovered.items[id],
    nameEn: DICTS.en.notCovered.items[id],
    buyerBears: true,
  }))

  const visibleStageCodes = new Set(stages.map((stage) => stage.code))
  const termExcluded: TermExcludedDoc[] = FEE_CODES.filter(
    (code) =>
      !covered.has(code) &&
      FEE_META[code].stage !== 'tax' &&
      code !== 'demurrage_detention' &&
      code !== 'insurance' &&
      visibleStageCodes.has(FEE_META[code].stage),
  ).map((code) => {
    const line = lines.find((item) => item.code === code)
    const names = feeText(code)
    return {
      code,
      nameZh: names.zh,
      nameEn: names.en,
      stage: FEE_META[code].stage,
      currency: 'USD',
      amount: line ? line.amountUsd : 0,
      amountUsd: line ? line.amountUsd : 0,
    }
  })

  const validDays =
    input.quoteDate && input.validUntil
      ? Math.max(0, daysBetween(input.quoteDate, input.validUntil))
      : 14

  return {
    meta: {
      quoteNo: input.quoteNo,
      quoteDate: input.quoteDate,
      validUntil: input.validUntil,
      validDays,
      tradeTerm: input.tradeTerm,
      serviceTerm: input.serviceTerm,
      pol: input.pol,
      pod: input.pod,
      carrierRoute: input.carrierRoute,
      exchangeNote: input.exchangeNote,
      status: input.status,
      lang: input.lang,
      version,
      themeId: input.theme || 'navy-copper',
    },
    shipper: input.shipper,
    customer: input.customer,
    cargo: input.cargo,
    containers: input.containers,
    containerLabel: containerLabel(input.containers),
    containerCount: containerCount(input.containers),
    stages,
    supplierStages,
    visibility: {
      tradeTerm: input.tradeTerm,
      visibleStages: visibilityRule.visible,
      supplierStages: visibilityRule.supplier,
      noteZh: DICTS.zh.terms.trade[input.tradeTerm].customerNote,
      noteEn: DICTS.en.terms.trade[input.tradeTerm].customerNote,
    },
    totals: {
      currency: 'USD',
      fxRate,
      fxMonth: monthOf(input.quoteDate),
      subtotal: subtotalUsd,
      subtotalUsd,
      subtotalCny: 0,
      taxSubtotal: taxSubtotalUsd,
      taxSubtotalUsd,
      total: totalUsd,
      totalUsd,
      excludedReference: excludedReferenceUsd,
      excludedReferenceUsd,
    },
    notCovered: {
      dapNotice: input.serviceTerm === 'dap',
      buyerBears: true,
      generic,
      termExcluded,
    },
  }
}

export const serviceTermStages = (input: QuoteInput) => {
  if (!input.serviceTerm) return [] as string[]
  return SERVICE_TERMS[input.serviceTerm].stages
}
