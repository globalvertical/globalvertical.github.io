import { en } from '@locales/en'
import { zh, type Dict } from '@locales/zh'
import { STAGES, STAGE_MAP } from './catalog'
import type { Lang, ServiceTerm, StageCode, TradeTerm } from './types'

export const DICTS: Record<Lang, Dict> = { zh, en }

export const getDict = (lang: Lang): Dict => DICTS[lang] ?? zh

export const otherLang = (lang: Lang): Lang => (lang === 'zh' ? 'en' : 'zh')

export const feeName = (lang: Lang, code: string): string => {
  const names = getDict(lang).fees as Record<string, string>
  return names[code] ?? code
}

export const feeNamePair = (code: string): { zh: string; en: string } => ({
  zh: feeName('zh', code),
  en: feeName('en', code),
})

export const stageName = (lang: Lang, code: StageCode): string => {
  const stage = STAGE_MAP[code]
  return lang === 'zh' ? stage.nameZh : stage.nameEn
}

export const stageSubName = (lang: Lang, code: StageCode): string => {
  const stage = STAGE_MAP[code]
  return lang === 'zh' ? stage.nameEn : stage.nameZh
}

export const serviceTermInfo = (lang: Lang, code: ServiceTerm) => getDict(lang).terms.service[code]

export const tradeTermInfo = (lang: Lang, code: TradeTerm) => getDict(lang).terms.trade[code]

export const allStageCodes = (): StageCode[] => STAGES.map((stage) => stage.code)

export type { Dict }
