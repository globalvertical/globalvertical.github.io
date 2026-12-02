import type {
  ContainerType,
  CoverageStatus,
  FeeBasis,
  Lang,
  PackageType,
  ServiceTerm,
  StageCode,
  TradeTerm,
} from './types'

/* ------------------------------------------------------------------------- *
 * Ports & containers
 * ------------------------------------------------------------------------- */

export interface PortInfo {
  code: string
  zh: string
  en: string
}

export const PORTS_CN: PortInfo[] = [
  { code: 'CNSHA', zh: '上海', en: 'Shanghai' },
  { code: 'CNSZX', zh: '深圳', en: 'Shenzhen' },
  { code: 'CNNGB', zh: '宁波', en: 'Ningbo' },
  { code: 'CNTAO', zh: '青岛', en: 'Qingdao' },
  { code: 'CNXMN', zh: '厦门', en: 'Xiamen' },
  { code: 'CNNSA', zh: '广州（南沙）', en: 'Guangzhou (Nansha)' },
  { code: 'CNTSN', zh: '天津', en: 'Tianjin' },
]

export const PORTS_US: PortInfo[] = [
  { code: 'USLAX', zh: '洛杉矶', en: 'Los Angeles' },
  { code: 'USLGB', zh: '长滩', en: 'Long Beach' },
  { code: 'USNYC', zh: '纽约 / 新泽西', en: 'New York / NJ' },
  { code: 'USSAV', zh: '萨凡纳', en: 'Savannah' },
  { code: 'USHOU', zh: '休斯敦', en: 'Houston' },
  { code: 'USSEA', zh: '西雅图', en: 'Seattle' },
  { code: 'USOAK', zh: '奥克兰', en: 'Oakland' },
  { code: 'USORF', zh: '诺福克', en: 'Norfolk' },
]

export const CONTAINER_TYPES: ContainerType[] = ['20GP', '40GP', '40HQ']

export const PACKAGE_TYPES: PackageType[] = ['pallet', 'carton', 'crate', 'bag', 'drum']

export const containerTypeName = (type: string): string => type

export const portName = (code: string, lang: Lang): string => {
  const port = [...PORTS_CN, ...PORTS_US].find((p) => p.code === code)
  if (!port) return code
  return lang === 'zh' ? `${port.zh}（${port.code}）` : `${port.en} (${port.code})`
}

export const portShort = (code: string, lang: Lang): string => {
  const port = [...PORTS_CN, ...PORTS_US].find((p) => p.code === code)
  if (!port) return code
  return lang === 'zh' ? port.zh : port.en
}

/* ------------------------------------------------------------------------- *
 * Six-stage coverage model
 * ------------------------------------------------------------------------- */

export interface StageMeta {
  code: StageCode
  nameZh: string
  nameEn: string
  shortZh: string
  shortEn: string
  noteZh: string
  noteEn: string
}

export const STAGES: StageMeta[] = [
  {
    code: 'origin',
    nameZh: '起运港及国内段',
    nameEn: 'Origin & Inland (CN)',
    shortZh: '起运',
    shortEn: 'Origin',
    noteZh: '订舱、出口报关、起运港码头、国内拖车',
    noteEn: 'Booking, export declaration, origin port, China trucking',
  },
  {
    code: 'ocean',
    nameZh: '海运段',
    nameEn: 'Ocean Freight',
    shortZh: '海运',
    shortEn: 'Ocean',
    noteZh: '海运费、船司附加费、保险',
    noteEn: 'Ocean freight, carrier surcharges, insurance',
  },
  {
    code: 'destination',
    nameZh: '目的港码头',
    nameEn: 'Destination Port',
    shortZh: '目的港',
    shortEn: 'Dest. port',
    noteZh: '目的港 THC、换单、车架、滞港滞箱',
    noteEn: 'Destination THC, D/O, chassis, demurrage',
  },
  {
    code: 'customs',
    nameZh: '美国清关',
    nameEn: 'US Customs Clearance',
    shortZh: '清关',
    shortEn: 'Customs',
    noteZh: 'AMS、ISF、清关代理',
    noteEn: 'AMS, ISF, customs brokerage',
  },
  {
    code: 'inland',
    nameZh: '美国末端派送',
    nameEn: 'US Inland Delivery',
    shortZh: '派送',
    shortEn: 'Delivery',
    noteZh: '美国拖车与末端派送',
    noteEn: 'US trucking and final delivery',
  },
  {
    code: 'tax',
    nameZh: '税费',
    nameEn: 'Duties & Taxes',
    shortZh: '税费',
    shortEn: 'Tax',
    noteZh: '关税、MPF、HMF',
    noteEn: 'Duties, MPF, HMF',
  },
]

export const STAGE_MAP: Record<StageCode, StageMeta> = STAGES.reduce(
  (acc, stage) => ({ ...acc, [stage.code]: stage }),
  {} as Record<StageCode, StageMeta>,
)

/* ------------------------------------------------------------------------- *
 * Fee master data / 费用项目库
 * Bilingual names live in locales/*.ts (single source of truth for text),
 * the catalogue below holds the pricing metadata.
 * ------------------------------------------------------------------------- */

export interface FeeMetaShape {
  stage: StageCode
  basis: FeeBasis
  currency: 'USD' | 'CNY'
  defaultUnitPrice: number
  editable: boolean
  noteZh?: string
  noteEn?: string
  partialWhenIncluded?: boolean
  partialNoteZh?: string
  partialNoteEn?: string
}

/**
 * Fixed-cost master data, aligned with the DAP fixed-cost breakdown:
 * domestic China charges in CNY, ocean + US charges in USD. Duties/MPF/HMF
 * stay in the tax stage and are only charged under DDP.
 */
export const FEE_DEFINITION = {
  origin_trucking: {
    stage: 'origin',
    basis: 'per_container',
    currency: 'CNY',
    defaultUnitPrice: 1850,
    editable: true,
    noteZh: '工厂 / 发货仓至起运港码头，按柜型计；订舱确认后锁定',
    noteEn: 'Factory/warehouse to origin port, per container, locked on booking',
  },
  origin_thc: {
    stage: 'origin',
    basis: 'per_container',
    currency: 'CNY',
    defaultUnitPrice: 1150,
    editable: true,
    noteZh: '起运港码头吊装、堆存、闸口操作',
    noteEn: 'Origin terminal lift, storage and gate operations',
  },
  documentation: {
    stage: 'origin',
    basis: 'per_shipment',
    currency: 'CNY',
    defaultUnitPrice: 350,
    editable: true,
    noteZh: '提单制作、舱单数据录入，按票收取',
    noteEn: 'B/L preparation and manifest data entry, per shipment',
  },
  booking_fee: {
    stage: 'origin',
    basis: 'per_shipment',
    currency: 'CNY',
    defaultUnitPrice: 300,
    editable: true,
    noteZh: '订舱操作服务费，按票收取',
    noteEn: 'Booking handling fee, per shipment',
  },
  export_declaration: {
    stage: 'origin',
    basis: 'per_shipment',
    currency: 'CNY',
    defaultUnitPrice: 450,
    editable: true,
    noteZh: '普货常规报关；商检、产地证等特殊单证另计',
    noteEn: 'Standard export declaration; inspection and COO charged separately',
  },
  eir_seal: {
    stage: 'origin',
    basis: 'per_container',
    currency: 'CNY',
    defaultUnitPrice: 120,
    editable: true,
    noteZh: '设备交接单与集装箱封条固定杂费',
    noteEn: 'Equipment interchange receipt and container seal fee',
  },
  vgm: {
    stage: 'origin',
    basis: 'per_shipment',
    currency: 'CNY',
    defaultUnitPrice: 100,
    editable: true,
    noteZh: '集装箱总重验证申报，装船前强制合规成本',
    noteEn: 'Verified gross mass declaration, mandatory before loading',
  },
  ocean_freight: {
    stage: 'ocean',
    basis: 'per_container',
    currency: 'USD',
    defaultUnitPrice: 2650,
    editable: true,
    noteZh: '中国基本港至美国基本港，锁价；BAF / LSS 已打包，PSS 等条件附加费不含',
    noteEn: 'China base port to US base port, locked; BAF/LSS included, PSS and conditional surcharges excluded',
  },
  ams: {
    stage: 'ocean',
    basis: 'per_shipment',
    currency: 'USD',
    defaultUnitPrice: 35,
    editable: true,
    noteZh: '反恐舱单申报，装船前由船司 / NVOCC 提交，按票收取',
    noteEn: 'Anti-terrorism manifest filing by carrier/NVOCC before loading, per shipment',
  },
  insurance: {
    stage: 'ocean',
    basis: 'percent_of_value',
    currency: 'USD',
    defaultUnitPrice: 0.3,
    editable: true,
    noteZh: 'CIF 下通常计入；按申报货值 110% 投保，非 CIF 由买方自行投保',
    noteEn: 'Normally included under CIF; insured at 110% of declared value, otherwise buyer’s own cover',
  },
  do_fee: {
    stage: 'destination',
    basis: 'per_shipment',
    currency: 'USD',
    defaultUnitPrice: 85,
    editable: true,
    noteZh: '凭提单换取提货单，提柜前必付',
    noteEn: 'Original B/L release to delivery order, payable before pickup',
  },
  ddc: {
    stage: 'destination',
    basis: 'per_container',
    currency: 'USD',
    defaultUnitPrice: 320,
    editable: true,
    noteZh: '目的港交货费，覆盖卸船至交柜的码头操作；不再另列 DTHC',
    noteEn: 'Destination delivery charge covering terminal handling; no separate DTHC',
  },
  tmf: {
    stage: 'destination',
    basis: 'per_container',
    currency: 'USD',
    defaultUnitPrice: 35,
    editable: true,
    noteZh: '美西 LA/LB 港口交通缓解费，官方费率，无议价空间',
    noteEn: 'LA/LB traffic mitigation fee, official rate, non-negotiable',
  },
  ctf: {
    stage: 'destination',
    basis: 'per_container',
    currency: 'USD',
    defaultUnitPrice: 40,
    editable: true,
    noteZh: '美西 LA/LB 清洁卡车环保合规费',
    noteEn: 'LA/LB clean truck environmental compliance fee',
  },
  demurrage_detention: {
    stage: 'destination',
    basis: 'per_shipment',
    currency: 'USD',
    defaultUnitPrice: 0,
    editable: true,
    noteZh: '异常费用，按实结算，默认不预收',
    noteEn: 'Exceptional cost, settled as incurred, not prepaid',
  },
  isf: {
    stage: 'customs',
    basis: 'per_shipment',
    currency: 'USD',
    defaultUnitPrice: 40,
    editable: true,
    noteZh: '进口商安全申报（10+2），装船前 24 小时完成，按票收取',
    noteEn: 'Importer Security Filing (10+2) before loading, per shipment',
  },
  customs_clearance: {
    stage: 'customs',
    basis: 'per_shipment',
    currency: 'USD',
    defaultUnitPrice: 150,
    editable: true,
    noteZh: '美国持证报关行标准正式报关代理费，按票收取',
    noteEn: 'Licensed US customs broker fee for a standard formal entry, per shipment',
  },
  destination_trucking: {
    stage: 'inland',
    basis: 'per_container',
    currency: 'USD',
    defaultUnitPrice: 780,
    editable: true,
    partialWhenIncluded: true,
    partialNoteZh: '港口至收货人商业地址的纯运输段；住宅、偏远地区、等待与二次派送另计',
    partialNoteEn: 'Port to commercial consignee; residential, remote, waiting and re-delivery charged separately',
  },
  chassis: {
    stage: 'inland',
    basis: 'per_container',
    currency: 'USD',
    defaultUnitPrice: 150,
    editable: true,
    noteZh: '按“提柜—送货—还空”标准周转天数锁定；超期按天另计',
    noteEn: 'Locked for standard pickup-delivery-empty return days; extra days billed separately',
  },
  fsc: {
    stage: 'inland',
    basis: 'per_container',
    currency: 'USD',
    defaultUnitPrice: 140,
    editable: true,
    noteZh: '按基础拖车费锁价比例（约 18%）计收，避免事后周度追补',
    noteEn: 'Locked percentage (~18%) of line haul, no weekly retro-charge',
  },
  duties: {
    stage: 'tax',
    basis: 'percent_of_value',
    currency: 'USD',
    defaultUnitPrice: 5,
    editable: true,
    noteZh: '按申报货值估算，最终以美国海关核定为准（DDP 计入）',
    noteEn: 'Estimated on declared value, subject to CBP assessment (DDP only)',
  },
  mpf: {
    stage: 'tax',
    basis: 'percent_of_value',
    currency: 'USD',
    defaultUnitPrice: 0.3464,
    editable: true,
    noteZh: '商品处理费 0.3464%，最低 / 最高以海关规定为准（DDP 计入）',
    noteEn: 'Merchandise processing fee 0.3464%, CBP min/max applies (DDP only)',
  },
  hmf: {
    stage: 'tax',
    basis: 'percent_of_value',
    currency: 'USD',
    defaultUnitPrice: 0.125,
    editable: true,
    noteZh: '港口维护费 0.125%（DDP 计入）',
    noteEn: 'Harbor maintenance fee 0.125% (DDP only)',
  },
} satisfies Record<string, FeeMetaShape>

export type FeeCode = keyof typeof FEE_DEFINITION

/**
 * Typed as a map so that optional metadata (notes, partial-coverage flags) is
 * available for every code, while `FeeCode` still comes from the literal keys.
 */
export const FEE_META: Record<FeeCode, FeeMetaShape> = FEE_DEFINITION

export const FEE_CODES = Object.keys(FEE_META) as FeeCode[]

/* ------------------------------------------------------------------------- *
 * Trade term -> service term matrix (rule table, not UI hard-coding)
 * ------------------------------------------------------------------------- */

export interface TradeTermRule {
  code: TradeTerm
  quotable: ServiceTerm[]
  extended: ServiceTerm[]
  recommended: ServiceTerm | null
}

export const TRADE_TERM_MATRIX: Record<TradeTerm, TradeTermRule> = {
  // Every trade term can be quoted on all six service terms. The trade term
  // only decides which stages the overseas customer pays for (see
  // TRADE_TERM_VISIBILITY) and states who bears the hidden part.
  EXW: {
    code: 'EXW',
    quotable: [
      'port_to_port',
      'door_to_port',
      'port_to_door',
      'door_to_door',
      'dap',
      'ddp',
    ],
    extended: [],
    recommended: 'ddp',
  },
  FOB: {
    code: 'FOB',
    quotable: [
      'port_to_port',
      'door_to_port',
      'port_to_door',
      'door_to_door',
      'dap',
      'ddp',
    ],
    extended: [],
    recommended: 'port_to_door',
  },
  CIF: {
    code: 'CIF',
    quotable: [
      'port_to_port',
      'door_to_port',
      'port_to_door',
      'door_to_door',
      'dap',
      'ddp',
    ],
    extended: [],
    recommended: 'port_to_door',
  },
}

/**
 * Customer-facing visibility: which chain stages the overseas direct customer
 * pays for and therefore sees in the quotation.
 * - EXW: customer pays from the factory, full chain is itemised.
 * - FOB: origin leg is on the shipper, only ocean and US-side charges are shown.
 * - CIF: origin + ocean are on the supplier, only destination-port charges are shown.
 */
export const TRADE_TERM_VISIBILITY: Record<
  TradeTerm,
  { visible: StageCode[]; supplier: StageCode[] }
> = {
  EXW: {
    visible: ['origin', 'ocean', 'destination', 'customs', 'inland', 'tax'],
    supplier: [],
  },
  FOB: {
    visible: ['ocean', 'destination', 'customs', 'inland', 'tax'],
    supplier: ['origin'],
  },
  CIF: {
    visible: ['destination', 'customs', 'inland', 'tax'],
    supplier: ['origin', 'ocean'],
  },
}

export const SERVICE_TERM_ORDER: ServiceTerm[] = [
  'port_to_port',
  'door_to_port',
  'port_to_door',
  'door_to_door',
  'dap',
  'ddp',
]

export interface ServiceTermRule {
  code: ServiceTerm
  /** stages that the service term spans, in chain order */
  stages: StageCode[]
  /** fee codes included in the quotation for this service term */
  coveredCodes: FeeCode[]
}

const codesOfStages = (stages: StageCode[], exclude: FeeCode[] = []): FeeCode[] =>
  FEE_CODES.filter(
    (code) =>
      stages.includes(FEE_META[code].stage) &&
      code !== 'demurrage_detention' &&
      !exclude.includes(code),
  )

const PORT_ORIGIN_ONLY: FeeCode[] = ['export_declaration', 'origin_trucking']

export const SERVICE_TERMS: Record<ServiceTerm, ServiceTermRule> = {
  port_to_port: {
    code: 'port_to_port',
    stages: ['origin', 'ocean', 'destination'],
    coveredCodes: [...codesOfStages(['origin'], PORT_ORIGIN_ONLY), ...codesOfStages(['ocean'])],
  },
  door_to_port: {
    code: 'door_to_port',
    stages: ['origin', 'ocean', 'destination'],
    coveredCodes: codesOfStages(['origin', 'ocean']),
  },
  port_to_door: {
    code: 'port_to_door',
    stages: ['origin', 'ocean', 'destination', 'customs', 'inland'],
    coveredCodes: [
      ...codesOfStages(['origin'], PORT_ORIGIN_ONLY),
      ...codesOfStages(['ocean', 'destination', 'customs', 'inland']),
    ],
  },
  door_to_door: {
    code: 'door_to_door',
    stages: ['origin', 'ocean', 'destination', 'customs', 'inland'],
    coveredCodes: codesOfStages(['origin', 'ocean', 'destination', 'customs', 'inland']),
  },
  dap: {
    code: 'dap',
    stages: ['origin', 'ocean', 'destination', 'inland'],
    coveredCodes: codesOfStages(['origin', 'ocean', 'destination', 'inland']),
  },
  ddp: {
    code: 'ddp',
    stages: ['origin', 'ocean', 'destination', 'customs', 'inland', 'tax'],
    coveredCodes: codesOfStages(['origin', 'ocean', 'destination', 'customs', 'inland', 'tax']),
  },
}

export interface ServiceTermOption {
  code: ServiceTerm
  available: boolean
  extended: boolean
  recommended: boolean
  reasonKey: string
}

/**
 * The single derivation entry point used by the editor, list filters and
 * exports. Never render the six service terms from a hard-coded list.
 */
export const getServiceTermOptions = (tradeTerm: TradeTerm): ServiceTermOption[] => {
  const rule = TRADE_TERM_MATRIX[tradeTerm]
  return SERVICE_TERM_ORDER.map((code) => {
    const extended = rule.extended.includes(code)
    return {
      code,
      available: rule.quotable.includes(code) || extended,
      extended,
      recommended: rule.recommended === code,
      reasonKey: `matrix.reasons.${tradeTerm}.${code}`,
    }
  })
}

export const getTradeTermAvailability = (tradeTerm: TradeTerm) => TRADE_TERM_MATRIX[tradeTerm]

export const isServiceTermAvailable = (tradeTerm: TradeTerm, serviceTerm: ServiceTerm | null): boolean => {
  if (!serviceTerm) return false
  return getServiceTermOptions(tradeTerm).some((option) => option.code === serviceTerm && option.available)
}

/* ------------------------------------------------------------------------- *
 * Coverage helper: which fees are included for trade term + service term
 * ------------------------------------------------------------------------- */

export const resolveCoveredCodes = (
  tradeTerm: TradeTerm,
  serviceTerm: ServiceTerm | null,
): Set<FeeCode> => {
  const covered = new Set<FeeCode>()
  if (!serviceTerm) return covered
  SERVICE_TERMS[serviceTerm].coveredCodes.forEach((code) => covered.add(code))
  // Trade-term boundary: insurance is a CIF obligation.
  if (tradeTerm !== 'CIF') {
    covered.delete('insurance')
  }
  // Demurrage & detention are never prepaid.
  covered.delete('demurrage_detention')
  return covered
}

export const stageStatusOf = (statuses: CoverageStatus[]): CoverageStatus => {
  if (statuses.length === 0) return 'excluded'
  const included = statuses.filter((status) => status !== 'excluded')
  if (included.length === 0) return 'excluded'
  if (included.length === statuses.length && included.every((status) => status === 'included')) {
    return 'included'
  }
  return 'partial'
}

/* ------------------------------------------------------------------------- *
 * Exclusion list (generic "not covered" items)
 * ------------------------------------------------------------------------- */

export const EXCLUSION_ORDER = [
  'inspection',
  'demurrage',
  'detention',
  'storage',
  'waiting',
  'drop_fee',
  'redelivery',
  'empty_return',
  'certification',
  'oversize',
  'single_bond',
  'duties',
  'insurance',
  'fx',
] as const

export type ExclusionId = (typeof EXCLUSION_ORDER)[number]
