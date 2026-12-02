export type Lang = 'zh' | 'en'

export type TradeTerm = 'EXW' | 'FOB' | 'CIF'

export type ServiceTerm = 'port_to_port' | 'door_to_port' | 'port_to_door' | 'door_to_door' | 'dap' | 'ddp'

export type StageCode = 'origin' | 'ocean' | 'destination' | 'customs' | 'inland' | 'tax'

export type CoverageStatus = 'included' | 'partial' | 'excluded'

export type FeeBasis = 'per_container' | 'per_shipment' | 'percent_of_value'

export type QuoteStatus = 'draft' | 'quoted' | 'archived'

export type PackageType = 'pallet' | 'carton' | 'crate' | 'bag' | 'drum'
export type ContainerType = '20GP' | '40GP' | '40HQ'

export type Currency = 'USD' | 'CNY'

export interface ContainerLine {
  id: string
  type: ContainerType
  qty: number
}

export interface CustomerInfo {
  company: string
  contact: string
  phone: string
  email: string
  state: string
  city: string
  zip: string
  street: string
  poNo: string
}

export interface CargoInfo {
  commodityCn: string
  commodityEn: string
  hsCode: string
  packages: number
  packageType: PackageType
  grossWeight: number
  volume: number
  value: number
}

export interface ShipperInfo {
  company: string
  address: string
}

export interface FeeInput {
  unitPrice: number
  overridden: boolean
}

export interface QuoteInput {
  quoteNo: string
  status: QuoteStatus
  lang: Lang
  theme: string
  quoteDate: string
  validUntil: string
  tradeTerm: TradeTerm
  serviceTerm: ServiceTerm | null
  pol: string
  pod: string
  carrierRoute: string
  exchangeNote: string
  fxRate: number
  shipper: ShipperInfo
  customer: CustomerInfo
  cargo: CargoInfo
  containers: ContainerLine[]
  fees: Record<string, FeeInput>
  remarks: string
}

export interface CompanyProfile {
  nameEn: string
  nameZh: string
  addressEn: string
  addressZh: string
  phone: string
  email: string
  website: string
  logo?: string
  logoFileName?: string
  logoUploadedAt?: string
  updatedAt?: string
}

export interface QuoteRecord {
  id: string
  quoteNo: string
  status: QuoteStatus
  lang: Lang
  tradeTerm: TradeTerm
  serviceTerm: ServiceTerm | null
  pol: string
  pod: string
  total: number
  customerName: string
  consigneeCity: string
  containersText: string
  createdAt: string
  updatedAt: string
  currentVersion: number
  current: QuoteInput
}

export interface QuoteVersionRecord {
  id: string
  quoteId: string
  version: number
  createdAt: string
  lang: Lang
  total: number
  snapshot: QuoteInput
  document: QuoteDocument
  logo: string
  logoFileName: string
  note: string
}

export interface QuoteMetaDoc {
  quoteNo: string
  quoteDate: string
  validUntil: string
  validDays: number
  tradeTerm: TradeTerm
  serviceTerm: ServiceTerm | null
  pol: string
  pod: string
  carrierRoute: string
  exchangeNote: string
  status: QuoteStatus
  lang: Lang
  version: number
  themeId: string
}

export interface ResolvedFeeLine {
  code: string
  nameZh: string
  nameEn: string
  stage: StageCode
  basis: FeeBasis
  unitPrice: number
  qty: number
  amount: number
  amountUsd: number
  currency: Currency
  status: CoverageStatus
  included: boolean
  overridden: boolean
  remarkZh: string
  remarkEn: string
  noteZh: string
  noteEn: string
}

export interface StageDoc {
  code: StageCode
  order: number
  nameZh: string
  nameEn: string
  shortZh: string
  shortEn: string
  currency: Currency
  status: CoverageStatus
  subtotal: number
  subtotalUsd: number
  excludedSubtotal: number
  excludedSubtotalUsd: number
  includedCount: number
  totalCount: number
  lines: ResolvedFeeLine[]
}

export interface SupplierStageDoc {
  code: StageCode
  order: number
  nameZh: string
  nameEn: string
  currency: Currency
  subtotal: number
  subtotalUsd: number
  includedCount: number
}

export interface QuoteVisibility {
  tradeTerm: TradeTerm
  visibleStages: StageCode[]
  supplierStages: StageCode[]
  noteZh: string
  noteEn: string
}

export interface ExclusionDoc {
  id: string
  nameZh: string
  nameEn: string
  buyerBears: boolean
}

export interface TermExcludedDoc {
  code: string
  nameZh: string
  nameEn: string
  stage: StageCode
  currency: Currency
  amount: number
  amountUsd: number
}

export interface QuoteDocument {
  meta: QuoteMetaDoc
  shipper: ShipperInfo
  customer: CustomerInfo
  cargo: CargoInfo
  containers: ContainerLine[]
  containerLabel: string
  containerCount: number
  stages: StageDoc[]
  supplierStages: SupplierStageDoc[]
  visibility: QuoteVisibility
  totals: {
    currency: Currency
    fxRate: number
    fxMonth: string
    subtotal: number
    subtotalUsd: number
    subtotalCny: number
    taxSubtotal: number
    taxSubtotalUsd: number
    total: number
    totalUsd: number
    excludedReference: number
    excludedReferenceUsd: number
  }
  notCovered: {
    dapNotice: boolean
    buyerBears: boolean
    generic: ExclusionDoc[]
    termExcluded: TermExcludedDoc[]
  }
}

export const emptyCustomer = (): CustomerInfo => ({
  company: '',
  contact: '',
  phone: '',
  email: '',
  state: '',
  city: '',
  zip: '',
  street: '',
  poNo: '',
})

export const emptyCargo = (): CargoInfo => ({
  commodityCn: '',
  commodityEn: '',
  hsCode: '',
  packages: 0,
  packageType: 'pallet',
  grossWeight: 0,
  volume: 0,
  value: 0,
})

export const emptyQuoteInput = (lang: Lang = 'zh'): QuoteInput => ({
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
  customer: emptyCustomer(),
  cargo: emptyCargo(),
  containers: [],
  fees: {},
  remarks: '',
})
