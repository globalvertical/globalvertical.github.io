import type { CompanyProfile, QuoteRecord, QuoteVersionRecord } from './types'
import type { FxRateTable } from './fx'

const DB_NAME = 'usfcl-quotation-harness'
const DB_VERSION = 1

const STORE_QUOTES = 'quotes'
const STORE_VERSIONS = 'versions'
const STORE_SETTINGS = 'settings'

export interface SettingRecord {
  key: string
  value: unknown
}

let dbPromise: Promise<IDBDatabase> | null = null

export const openDb = (): Promise<IDBDatabase> => {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB is not available in this browser'))
        return
      }
      const request = indexedDB.open(DB_NAME, DB_VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(STORE_QUOTES)) {
          db.createObjectStore(STORE_QUOTES, { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains(STORE_VERSIONS)) {
          const store = db.createObjectStore(STORE_VERSIONS, { keyPath: 'id' })
          store.createIndex('quoteId', 'quoteId', { unique: false })
        }
        if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
          db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' })
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'))
    })
  }
  return dbPromise
}

const requestToPromise = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
  })

const txDone = (tx: IDBTransaction): Promise<void> =>
  new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'))
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'))
  })

const dbGet = async <T>(store: string, key: IDBValidKey): Promise<T | undefined> => {
  const db = await openDb()
  const tx = db.transaction(store, 'readonly')
  const result = await requestToPromise<T | undefined>(tx.objectStore(store).get(key) as IDBRequest<T | undefined>)
  await txDone(tx)
  return result
}

const dbGetAll = async <T>(store: string): Promise<T[]> => {
  const db = await openDb()
  const tx = db.transaction(store, 'readonly')
  const result = await requestToPromise<T[]>(tx.objectStore(store).getAll() as IDBRequest<T[]>)
  await txDone(tx)
  return result
}

const dbPut = async <T>(store: string, value: T): Promise<void> => {
  const db = await openDb()
  const tx = db.transaction(store, 'readwrite')
  tx.objectStore(store).put(value as unknown as never)
  await txDone(tx)
}

const dbDelete = async (store: string, key: IDBValidKey): Promise<void> => {
  const db = await openDb()
  const tx = db.transaction(store, 'readwrite')
  tx.objectStore(store).delete(key)
  await txDone(tx)
}

const dbClear = async (store: string): Promise<void> => {
  const db = await openDb()
  const tx = db.transaction(store, 'readwrite')
  tx.objectStore(store).clear()
  await txDone(tx)
}

/* ------------------------------------------------------------------------- *
 * Quotations
 * ------------------------------------------------------------------------- */

export const listQuotes = async (): Promise<QuoteRecord[]> => {
  const quotes = await dbGetAll<QuoteRecord>(STORE_QUOTES)
  return quotes.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
}

export const getQuote = (id: string): Promise<QuoteRecord | undefined> => dbGet<QuoteRecord>(STORE_QUOTES, id)

export const putQuote = (quote: QuoteRecord): Promise<void> => dbPut(STORE_QUOTES, quote)

export const deleteQuoteById = async (id: string): Promise<void> => {
  const versions = await listVersionsByQuote(id)
  for (const version of versions) {
    await dbDelete(STORE_VERSIONS, version.id)
  }
  await dbDelete(STORE_QUOTES, id)
}

/* ------------------------------------------------------------------------- *
 * Version snapshots
 * ------------------------------------------------------------------------- */

export const listVersionsByQuote = async (quoteId: string): Promise<QuoteVersionRecord[]> => {
  const db = await openDb()
  const tx = db.transaction(STORE_VERSIONS, 'readonly')
  const index = tx.objectStore(STORE_VERSIONS).index('quoteId')
  const result = await requestToPromise<QuoteVersionRecord[]>(index.getAll(quoteId) as IDBRequest<QuoteVersionRecord[]>)
  await txDone(tx)
  return result.sort((a, b) => a.version - b.version)
}

export const getVersion = (quoteId: string, version: number): Promise<QuoteVersionRecord | undefined> =>
  dbGet<QuoteVersionRecord>(STORE_VERSIONS, `${quoteId}-v${version}`)

export const putVersion = (version: QuoteVersionRecord): Promise<void> => dbPut(STORE_VERSIONS, version)

export const listAllVersions = (): Promise<QuoteVersionRecord[]> => dbGetAll<QuoteVersionRecord>(STORE_VERSIONS)

/* ------------------------------------------------------------------------- *
 * Company profile & settings
 * ------------------------------------------------------------------------- */

export const getCompany = async (): Promise<CompanyProfile | null> => {
  const record = await dbGet<SettingRecord>(STORE_SETTINGS, 'company')
  return record ? (record.value as CompanyProfile) : null
}

export const saveCompany = (profile: CompanyProfile): Promise<void> =>
  dbPut<SettingRecord>(STORE_SETTINGS, { key: 'company', value: profile })

export const getSetting = async <T>(key: string): Promise<T | undefined> => {
  const record = await dbGet<SettingRecord>(STORE_SETTINGS, key)
  return record?.value as T | undefined
}

export const setSetting = (key: string, value: unknown): Promise<void> =>
  dbPut<SettingRecord>(STORE_SETTINGS, { key, value })

/* ------------------------------------------------------------------------- *
 * Monthly FX rates (admin maintained, 1 USD = X CNY)
 * ------------------------------------------------------------------------- */

export const getFxRates = async (): Promise<FxRateTable> =>
  (await getSetting<FxRateTable>('fxRates')) ?? {}

export const saveFxRates = (table: FxRateTable): Promise<void> => setSetting('fxRates', table)

/* ------------------------------------------------------------------------- *
 * Bulk / backup
 * ------------------------------------------------------------------------- */

export interface FullBackup {
  format: 'usfcl-full-backup'
  formatVersion: 1
  exportedAt: string
  company: CompanyProfile | null
  quotes: QuoteRecord[]
  versions: QuoteVersionRecord[]
}

export const exportFullBackup = async (): Promise<FullBackup> => ({
  format: 'usfcl-full-backup',
  formatVersion: 1,
  exportedAt: new Date().toISOString(),
  company: await getCompany(),
  quotes: await listQuotes(),
  versions: await listAllVersions(),
})

export const clearLocalData = async (): Promise<void> => {
  await dbClear(STORE_QUOTES)
  await dbClear(STORE_VERSIONS)
  await dbClear(STORE_SETTINGS)
}

export const importFullBackup = async (backup: FullBackup): Promise<void> => {
  await clearLocalData()
  if (backup.company) await saveCompany(backup.company)
  for (const quote of backup.quotes) await putQuote(quote)
  for (const version of backup.versions) await putVersion(version)
  await setSetting('seeded', true)
}

/* ------------------------------------------------------------------------- *
 * Quote number: USFCL-YYYYMMDD-XXX
 * ------------------------------------------------------------------------- */

export const generateQuoteNo = async (dateISO: string): Promise<string> => {
  const compact = dateISO.replace(/-/g, '')
  const prefix = `USFCL-${compact}-`
  const quotes = await listQuotes()
  const used = quotes
    .map((quote) => quote.quoteNo)
    .filter((quoteNo) => quoteNo.startsWith(prefix))
    .map((quoteNo) => Number.parseInt(quoteNo.slice(prefix.length), 10))
    .filter((value) => Number.isFinite(value))
  const next = (used.length ? Math.max(...used) : 0) + 1
  return `${prefix}${String(next).padStart(3, '0')}`
}

export const isQuoteNoTaken = async (quoteNo: string): Promise<boolean> => {
  const quotes = await listQuotes()
  return quotes.some((quote) => quote.quoteNo === quoteNo)
}
