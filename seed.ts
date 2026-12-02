import { buildDocument } from './pricing'
import {
  generateQuoteNo,
  getCompany,
  getSetting,
  listQuotes,
  putQuote,
  putVersion,
  saveCompany,
  setSetting,
} from './db'
import { loadDefaultLogoDataUrl } from './export/logo'
import { DEFAULT_FX_RATE, currentMonth } from './fx'
import type {
  CargoInfo,
  CompanyProfile,
  ContainerLine,
  CustomerInfo,
  QuoteInput,
  QuoteStatus,
  QuoteRecord,
  QuoteVersionRecord,
  ServiceTerm,
  TradeTerm,
} from './types'
import { addDays, nowISO, todayISO, uid } from './utils'

export const DEFAULT_COMPANY: CompanyProfile = {
  nameEn: 'GlobalVertical',
  nameZh: '环球沃客',
  addressEn: 'Room 1208, No. 88 Tianshan Road, Changning District, Shanghai, China',
  addressZh: '中国上海市长宁区天山路 88 号 1208 室',
  phone: '+86 21 6234 8890',
  email: 'sales@globalvertical.com',
  website: 'https://globalvertical.github.io',
}

interface SampleVersion {
  daysAgo: number
  status: QuoteStatus
  note: string
  mutate?: (input: QuoteInput) => void
}

interface SampleDefinition {
  theme: string
  tradeTerm: TradeTerm
  serviceTerm: ServiceTerm | null
  pol: string
  pod: string
  containers: Array<{ type: ContainerLine['type']; qty: number }>
  customer: CustomerInfo
  shipper: { company: string; address: string }
  cargo: CargoInfo
  carrierRoute: string
  exchangeNote: string
  remarks: string
  versions: SampleVersion[]
}

const customerOf = (data: CustomerInfo): CustomerInfo => ({ ...data })

const sampleDefinitions: SampleDefinition[] = [
  {
    theme: 'navy-copper',
    tradeTerm: 'CIF',
    serviceTerm: 'ddp',
    pol: 'CNSHA',
    pod: 'USLAX',
    containers: [
      { type: '40HQ', qty: 2 },
      { type: '20GP', qty: 0 },
    ],
    carrierRoute: 'COSCO / AWE2',
    exchangeNote: 'USD/CNY 7.18，报价按 7.20 锁汇',
    shipper: {
      company: 'Ningbo Handyware Manufacturing Co., Ltd.',
      address: 'No. 188 Jiangnan Road, Yinzhou District, Ningbo, Zhejiang, China',
    },
    customer: customerOf({
      company: 'Pacific Home Supply LLC',
      contact: 'Daniel Reyes',
      phone: '+1 213 555 0142',
      email: 'daniel@pacifichomesupply.com',
      state: 'CA',
      city: 'Los Angeles',
      zip: '90058',
      street: '2450 E Vernon Ave',
      poNo: 'PO-2026-1187',
    }),
    cargo: {
      commodityCn: '家用小家电',
      commodityEn: 'Household small appliances',
      hsCode: '8509.40',
      packages: 860,
      packageType: 'carton',
      grossWeight: 18600,
      volume: 128.5,
      value: 128000,
    },
    remarks: '含美国进口关税、MPF 与 HMF，按申报货值估算；最终以美国海关核定为准。',
    versions: [
      { daysAgo: 10, status: 'draft', note: '初版报价 / Initial quotation' },
      {
        daysAgo: 9,
        status: 'quoted',
        note: '海运费让价后报价 / Ocean freight adjusted',
        mutate: (input) => {
          input.fees.ocean_freight = { unitPrice: 1790, overridden: true }
        },
      },
    ],
  },
  {
    theme: 'ivory-gold',
    tradeTerm: 'CIF',
    serviceTerm: 'dap',
    pol: 'CNNGB',
    pod: 'USSAV',
    containers: [
      { type: '40GP', qty: 1 },
      { type: '20GP', qty: 1 },
    ],
    carrierRoute: 'ONE / EC5',
    exchangeNote: '报价按 7.20 锁汇',
    shipper: {
      company: 'Foshan Outdoor Living Furniture Co., Ltd.',
      address: 'No. 6 Gongye Avenue, Shunde District, Foshan, Guangdong, China',
    },
    customer: customerOf({
      company: 'Blue Ridge Trading Co.',
      contact: 'Michael Turner',
      phone: '+1 912 555 0188',
      email: 'm.turner@blueridgetrading.com',
      state: 'GA',
      city: 'Savannah',
      zip: '31415',
      street: '1200 W Bay St',
      poNo: 'BR-77821',
    }),
    cargo: {
      commodityCn: '户外家具',
      commodityEn: 'Outdoor furniture',
      hsCode: '9403.60',
      packages: 420,
      packageType: 'pallet',
      grossWeight: 21500,
      volume: 98.4,
      value: 76500,
    },
    remarks: 'DAP：美国进口关税及进口税费由买方承担，未计入本报价。',
    versions: [{ daysAgo: 7, status: 'quoted', note: 'DAP 报价 / DAP quotation' }],
  },
  {
    theme: 'azure-clear',
    tradeTerm: 'FOB',
    serviceTerm: 'port_to_port',
    pol: 'CNSZX',
    pod: 'USNYC',
    containers: [{ type: '40HQ', qty: 1 }],
    carrierRoute: 'MSC / TIGER',
    exchangeNote: '',
    shipper: {
      company: 'Shenzhen Linkwell Electronics Co., Ltd.',
      address: "Building C, Bao'an Industrial Park, Shenzhen, Guangdong, China",
    },
    customer: customerOf({
      company: 'Hudson Line Imports',
      contact: 'Grace Kim',
      phone: '+1 201 555 0133',
      email: 'grace@hudsonlineimports.com',
      state: 'NJ',
      city: 'Newark',
      zip: '07105',
      street: '55 Harbor St',
      poNo: '',
    }),
    cargo: {
      commodityCn: '消费电子配件',
      commodityEn: 'Consumer electronics accessories',
      hsCode: '8517.70',
      packages: 1200,
      packageType: 'carton',
      grossWeight: 15800,
      volume: 65.2,
      value: 54000,
    },
    remarks: 'FOB 深圳，港到港报价；目的港费用与清关由买方承担。',
    versions: [{ daysAgo: 4, status: 'draft', note: 'FOB 港到港 / FOB port to port' }],
  },
  {
    theme: 'forest-brass',
    tradeTerm: 'CIF',
    serviceTerm: 'port_to_door',
    pol: 'CNTAO',
    pod: 'USOAK',
    containers: [{ type: '20GP', qty: 1 }],
    carrierRoute: 'CMA CGM / PEX3',
    exchangeNote: '',
    shipper: {
      company: 'Qingdao Evergreen Kitchenware Co., Ltd.',
      address: 'No. 27 Haier Road, Laoshan District, Qingdao, Shandong, China',
    },
    customer: customerOf({
      company: 'Golden Gate Housewares',
      contact: 'Emily Chen',
      phone: '+1 510 555 0166',
      email: 'emily@gghousewares.com',
      state: 'CA',
      city: 'Oakland',
      zip: '94607',
      street: '800 Embarcadero',
      poNo: 'GG-2026-01',
    }),
    cargo: {
      commodityCn: '厨房用具',
      commodityEn: 'Kitchenware',
      hsCode: '7323.93',
      packages: 300,
      packageType: 'carton',
      grossWeight: 9200,
      volume: 28.6,
      value: 32000,
    },
    remarks: '港到门：含目的港清关与派送，不含关税。',
    versions: [{ daysAgo: 1, status: 'archived', note: '港到门报价 / Port to door' }],
  },
]

const makeInput = (
  definition: SampleDefinition,
  quoteNo: string,
  quoteDate: string,
  status: QuoteStatus,
): QuoteInput => {
  const input: QuoteInput = {
    quoteNo,
    status,
    lang: 'zh',
    theme: definition.theme,
    quoteDate,
    validUntil: addDays(quoteDate, 14),
    tradeTerm: definition.tradeTerm,
    serviceTerm: definition.serviceTerm,
    pol: definition.pol,
    pod: definition.pod,
    carrierRoute: definition.carrierRoute,
    exchangeNote: definition.exchangeNote,
    fxRate: DEFAULT_FX_RATE,
    shipper: { ...definition.shipper },
    customer: customerOf(definition.customer),
    cargo: { ...definition.cargo },
    containers: definition.containers.map((line) => ({ id: uid(), type: line.type, qty: line.qty })),
    fees: {},
    remarks: definition.remarks,
  }
  return input
}

export const seedDataIfNeeded = async (): Promise<void> => {
  const seeded = await getSetting<boolean>('seeded')
  if (seeded) return

  const existingRates = await getSetting<Record<string, number>>('fxRates')
  if (!existingRates) {
    await setSetting('fxRates', { [currentMonth()]: DEFAULT_FX_RATE })
  }

  const existingCompany = await getCompany()
  if (!existingCompany) {
    const logo = await loadDefaultLogoDataUrl()
    await saveCompany({
      ...DEFAULT_COMPANY,
      logo: logo || undefined,
      logoFileName: logo ? 'company-logo.png' : '',
      logoUploadedAt: logo ? nowISO() : '',
      updatedAt: nowISO(),
    })
  }

  const existingQuotes = await listQuotes()
  if (existingQuotes.length === 0) {
    const company = (await getCompany()) ?? DEFAULT_COMPANY
    for (let index = 0; index < sampleDefinitions.length; index += 1) {
      const definition = sampleDefinitions[index]
      const quoteId = uid()
      const firstDate = addDays(todayISO(), -definition.versions[definition.versions.length - 1].daysAgo)
      const quoteNo = await generateQuoteNo(firstDate)
      let latestVersion: QuoteVersionRecord | null = null

      for (let versionIndex = 0; versionIndex < definition.versions.length; versionIndex += 1) {
        const versionDef = definition.versions[versionIndex]
        const quoteDate = addDays(todayISO(), -versionDef.daysAgo)
        const input = makeInput(definition, quoteNo, quoteDate, versionDef.status)
        versionDef.mutate?.(input)
        const document = buildDocument(input, versionIndex + 1)
        const record: QuoteVersionRecord = {
          id: `${quoteId}-v${versionIndex + 1}`,
          quoteId,
          version: versionIndex + 1,
          createdAt: `${quoteDate}T09:${String(10 + versionIndex * 7).padStart(2, '0')}:00.000Z`,
          lang: input.lang,
          total: document.totals.total,
          snapshot: input,
          document,
          logo: company.logo ?? '',
          logoFileName: company.logoFileName ?? '',
          note: versionDef.note,
        }
        await putVersion(record)
        latestVersion = record
      }

      if (latestVersion) {
        const earliestDaysAgo = definition.versions[definition.versions.length - 1].daysAgo
        const createdAt = `${addDays(todayISO(), -earliestDaysAgo)}T09:10:00.000Z`
        const quote: QuoteRecord = {
          id: quoteId,
          quoteNo,
          status: latestVersion.snapshot.status,
          lang: 'zh',
          tradeTerm: latestVersion.snapshot.tradeTerm,
          serviceTerm: latestVersion.snapshot.serviceTerm,
          pol: latestVersion.snapshot.pol,
          pod: latestVersion.snapshot.pod,
          total: latestVersion.document.totals.total,
          customerName: latestVersion.snapshot.customer.company,
          consigneeCity: `${latestVersion.snapshot.customer.city}, ${latestVersion.snapshot.customer.state}`,
          containersText: latestVersion.document.containerLabel,
          createdAt,
          updatedAt: latestVersion.createdAt,
          currentVersion: latestVersion.version,
          current: latestVersion.snapshot,
        }
        await putQuote(quote)
      }
    }
  }

  await setSetting('seeded', true)
}
