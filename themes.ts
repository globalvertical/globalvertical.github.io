/**
 * Document themes for Excel / PDF / preview exports.
 * Every theme is a bright, premium palette: light paper, deep ink, one accent.
 * All of them keep the required layout (row height 55 / col width 65, zero
 * page margins, logo at top-left) — only colour tokens change.
 */
export interface DocTheme {
  id: string
  nameZh: string
  nameEn: string
  descZh: string
  descEn: string
  /** deep brand colour: header band, totals, strong text */
  primary: string
  /** accent: section rules, chips, highlights */
  accent: string
  /** light tint used for section headers and total boxes */
  soft: string
  /** slightly stronger tint for stage header rows */
  softStrong: string
  /** zebra row tint */
  zebra: string
  /** very light page paper */
  paper: string
  /** body ink */
  ink: string
  /** secondary ink */
  inkSoft: string
  /** muted labels */
  muted: string
  /** lighter muted */
  mutedSoft: string
  /** hairline borders */
  line: string
  /** lighter hairline */
  lineSoft: string
  /** text on the primary band */
  onPrimary: string
}

export const DOC_THEMES: DocTheme[] = [
  {
    id: 'navy-copper',
    nameZh: '海军蓝 · 铜',
    nameEn: 'Navy & Copper',
    descZh: '经典航运配色，稳重、专业',
    descEn: 'Classic shipping palette, steady and professional',
    primary: '#122A44',
    accent: '#A46B2A',
    soft: '#FBF7EF',
    softStrong: '#F1EADB',
    zebra: '#FCFAF5',
    paper: '#FFFFFF',
    ink: '#122A44',
    inkSoft: '#33475F',
    muted: '#5A6B7E',
    mutedSoft: '#7A8796',
    line: '#E3DBCB',
    lineSoft: '#EDE7DA',
    onPrimary: '#F7F1E5',
  },
  {
    id: 'ivory-gold',
    nameZh: '象牙白 · 香槟金',
    nameEn: 'Ivory & Gold',
    descZh: '暖白纸感，香槟金点缀，精致高级',
    descEn: 'Warm ivory paper with champagne gold detailing',
    primary: '#3A3024',
    accent: '#B08A3E',
    soft: '#FAF4E7',
    softStrong: '#F3EAD6',
    zebra: '#FDFAF3',
    paper: '#FFFDF8',
    ink: '#3A3024',
    inkSoft: '#5B4C3A',
    muted: '#7D6B52',
    mutedSoft: '#9C8B72',
    line: '#E9DFC9',
    lineSoft: '#F2EADA',
    onPrimary: '#FFF9EC',
  },
  {
    id: 'azure-clear',
    nameZh: '澄澈蓝 · 银',
    nameEn: 'Clear Azure',
    descZh: '清爽海蓝，适合现代物流品牌',
    descEn: 'Fresh ocean blue for a modern logistics brand',
    primary: '#173A55',
    accent: '#2E7FA8',
    soft: '#F1F7FB',
    softStrong: '#E4F0F6',
    zebra: '#F8FCFE',
    paper: '#FFFFFF',
    ink: '#173A55',
    inkSoft: '#2F536D',
    muted: '#5B7487',
    mutedSoft: '#7E96A8',
    line: '#D6E4EE',
    lineSoft: '#E7F0F6',
    onPrimary: '#F2FAFF',
  },
  {
    id: 'forest-brass',
    nameZh: '松林绿 · 黄铜',
    nameEn: 'Forest & Brass',
    descZh: '沉稳墨绿配黄铜，低调而贵气',
    descEn: 'Deep forest green with brass, understated luxury',
    primary: '#1F3B2E',
    accent: '#A9853F',
    soft: '#F5F8F2',
    softStrong: '#E8F0E4',
    zebra: '#FAFCF8',
    paper: '#FFFFFF',
    ink: '#1F3B2E',
    inkSoft: '#3B5946',
    muted: '#5F7566',
    mutedSoft: '#829687',
    line: '#DCE7D8',
    lineSoft: '#EBF2E7',
    onPrimary: '#F6FAF2',
  },
  {
    id: 'burgundy-champagne',
    nameZh: '勃艮第红 · 香槟',
    nameEn: 'Burgundy & Champagne',
    descZh: '酒红与香槟的优雅搭配，适合高端客户',
    descEn: 'Elegant burgundy with champagne for premium clients',
    primary: '#4A1F28',
    accent: '#B58B4C',
    soft: '#FCF5F2',
    softStrong: '#F5E7E2',
    zebra: '#FEFAF8',
    paper: '#FFFEFC',
    ink: '#4A1F28',
    inkSoft: '#6B3843',
    muted: '#7C5A62',
    mutedSoft: '#9E7F86',
    line: '#EEDCD5',
    lineSoft: '#F7EAE5',
    onPrimary: '#FFF6F1',
  },
  {
    id: 'slate-mint',
    nameZh: '石板灰 · 薄荷',
    nameEn: 'Slate & Mint',
    descZh: '冷灰配薄荷绿，干净利落的现代感',
    descEn: 'Cool slate with mint, clean and modern',
    primary: '#22383C',
    accent: '#4C8C7A',
    soft: '#F3F8F6',
    softStrong: '#E6F0ED',
    zebra: '#F9FCFB',
    paper: '#FFFFFF',
    ink: '#22383C',
    inkSoft: '#3C5559',
    muted: '#5C7477',
    mutedSoft: '#809699',
    line: '#D9E6E3',
    lineSoft: '#E9F1EF',
    onPrimary: '#F5FAF8',
  },
]

export const DEFAULT_THEME_ID = DOC_THEMES[0].id

export const getTheme = (id?: string | null): DocTheme =>
  DOC_THEMES.find((theme) => theme.id === id) ?? DOC_THEMES[0]

export const hexToArgb = (hex: string): string =>
  `FF${hex.replace('#', '').toUpperCase().padStart(6, '0').slice(0, 6)}`
