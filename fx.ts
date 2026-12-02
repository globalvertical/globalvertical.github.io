/**
 * FX policy: quotations are always presented in USD. Domestic China costs are
 * captured in CNY and converted with the monthly company rate (default
 * 1 USD = 6.5 CNY), which an administrator maintains.
 */
export const DEFAULT_FX_RATE = 6.5

export type FxRateTable = Record<string, number>

export const currentMonth = (): string => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export const monthOf = (dateISO: string | undefined): string => {
  if (dateISO && /^\d{4}-\d{2}/.test(dateISO)) return dateISO.slice(0, 7)
  return currentMonth()
}

/**
 * Exact month wins; otherwise the most recent earlier month; otherwise the
 * company default (6.5).
 */
export const resolveFxRate = (
  table: FxRateTable | null | undefined,
  dateISO: string | undefined,
  fallback = DEFAULT_FX_RATE,
): number => {
  if (!table) return fallback
  const month = monthOf(dateISO)
  if (Number.isFinite(table[month]) && table[month] > 0) return table[month]
  const candidates = Object.keys(table)
    .filter((key) => /^\d{4}-\d{2}$/.test(key) && key < month && table[key] > 0)
    .sort()
  if (candidates.length > 0) return table[candidates[candidates.length - 1]]
  return fallback
}

export const normalizeFxTable = (table: FxRateTable | null | undefined): FxRateTable => {
  if (!table) return {}
  const next: FxRateTable = {}
  Object.entries(table).forEach(([key, value]) => {
    if (/^\d{4}-\d{2}$/.test(key) && Number.isFinite(value) && value > 0) {
      next[key] = Math.round(value * 100) / 100
    }
  })
  return next
}

export const ADMIN_USER = 'RAYMOND'
export const ADMIN_PASS = 'RAYMOND'
export const ADMIN_SESSION_KEY = 'usfcl.admin'
