import {
  exportFullBackup,
  getQuote,
  importFullBackup,
  isQuoteNoTaken,
  listQuotes,
  listVersionsByQuote,
  putQuote,
  putVersion,
  type FullBackup,
} from './db'
import type { QuoteRecord, QuoteVersionRecord } from './types'
import { downloadBlob, readFileAsText, todayISO, uid } from './utils'

export interface QuoteArchive {
  format: 'usfcl-quotation-archive'
  formatVersion: 1
  app: 'USFCL Quotation Harness'
  exportedAt: string
  quote: QuoteRecord
  versions: QuoteVersionRecord[]
}

export const buildQuoteArchive = async (quoteId: string): Promise<QuoteArchive | null> => {
  const quote = await getQuote(quoteId)
  if (!quote) return null
  const versions = await listVersionsByQuote(quoteId)
  return {
    format: 'usfcl-quotation-archive',
    formatVersion: 1,
    app: 'USFCL Quotation Harness',
    exportedAt: new Date().toISOString(),
    quote,
    versions,
  }
}

export const downloadQuoteArchive = async (quoteId: string): Promise<QuoteArchive | null> => {
  const archive = await buildQuoteArchive(quoteId)
  if (!archive) return null
  const blob = new Blob([JSON.stringify(archive, null, 2)], { type: 'application/json' })
  downloadBlob(
    `USFCL-ARCHIVE-${archive.quote.quoteNo}-${todayISO().replace(/-/g, '')}.json`,
    blob,
  )
  return archive
}

const nextFreeQuoteNo = async (base: string): Promise<string> => {
  const match = /-R(\d+)$/.exec(base)
  const root = match ? base.slice(0, match.index) : base
  let index = match ? Number(match[1]) + 1 : 2
  while (await isQuoteNoTaken(`${root}-R${index}`)) {
    index += 1
  }
  return `${root}-R${index}`
}

const isArchive = (value: unknown): value is QuoteArchive => {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<QuoteArchive>
  return (
    candidate.format === 'usfcl-quotation-archive' &&
    Boolean(candidate.quote) &&
    Array.isArray(candidate.versions)
  )
}

export interface ArchiveImportResult {
  quoteNo: string
  versions: number
  duplicated: boolean
}

export const importQuoteArchive = async (file: File): Promise<ArchiveImportResult> => {
  const text = await readFileAsText(file)
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('INVALID_ARCHIVE')
  }
  if (!isArchive(parsed)) throw new Error('INVALID_ARCHIVE')

  const quote: QuoteRecord = { ...parsed.quote }
  const versions: QuoteVersionRecord[] = parsed.versions.map((version) => ({ ...version }))
  if (!quote.id || !quote.quoteNo || !quote.current) throw new Error('INVALID_ARCHIVE')

  let duplicated = false
  if (await getQuote(quote.id)) {
    quote.id = uid()
    duplicated = true
  }
  if (await isQuoteNoTaken(quote.quoteNo)) {
    quote.quoteNo = await nextFreeQuoteNo(quote.quoteNo)
    duplicated = true
  }
  quote.current = { ...quote.current, quoteNo: quote.quoteNo }

  const now = new Date().toISOString()
  quote.updatedAt = quote.updatedAt || now

  for (const version of versions) {
    version.quoteId = quote.id
    version.id = `${quote.id}-v${version.version}`
    version.snapshot = { ...version.snapshot, quoteNo: quote.quoteNo }
  }

  await putQuote(quote)
  for (const version of versions) await putVersion(version)

  return { quoteNo: quote.quoteNo, versions: versions.length, duplicated }
}

export const downloadFullBackup = async (): Promise<number> => {
  const backup = await exportFullBackup()
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  downloadBlob(`USFCL-BACKUP-${todayISO().replace(/-/g, '')}.json`, blob)
  return backup.quotes.length
}

export const isFullBackup = (value: unknown): value is FullBackup => {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<FullBackup>
  return (
    candidate.format === 'usfcl-full-backup' &&
    Array.isArray(candidate.quotes) &&
    Array.isArray(candidate.versions)
  )
}

export const importFullBackupFile = async (file: File): Promise<{ quotes: number }> => {
  const text = await readFileAsText(file)
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('INVALID_BACKUP')
  }
  if (!isFullBackup(parsed)) throw new Error('INVALID_BACKUP')
  await importFullBackup(parsed)
  return { quotes: parsed.quotes.length }
}

export const quoteCount = async (): Promise<number> => (await listQuotes()).length
