import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  downloadFullBackup,
  downloadQuoteArchive,
  importFullBackupFile,
  importQuoteArchive,
} from '@lib/archive'
import { deleteQuoteById, listQuotes } from '@lib/db'
import type { QuoteRecord, ServiceTerm, TradeTerm } from '@lib/types'
import { fmtDate, fmtDateTime, money } from '@lib/utils'
import { useApp } from '@/state/AppContext'
import { IconArchive, IconDownload, IconEye, IconPlus, IconTrash, IconUpload } from '@/components/icons'
import { Button, Card, EmptyState, Input, Select, StatusBadge } from '@/components/ui'

const QuoteList = () => {
  const { t, lang, toast } = useApp()
  const [quotes, setQuotes] = useState<QuoteRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [tradeFilter, setTradeFilter] = useState<'all' | TradeTerm>('all')
  const [serviceFilter, setServiceFilter] = useState<'all' | ServiceTerm>('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  const archiveInput = useRef<HTMLInputElement | null>(null)
  const backupInput = useRef<HTMLInputElement | null>(null)

  const load = async () => {
    const records = await listQuotes()
    setQuotes(records)
    setLoading(false)
  }

  useEffect(() => {
    void load()
  }, [])

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return quotes.filter((quote) => {
      if (tradeFilter !== 'all' && quote.tradeTerm !== tradeFilter) return false
      if (serviceFilter !== 'all' && quote.serviceTerm !== serviceFilter) return false
      const created = quote.createdAt.slice(0, 10)
      if (fromDate && created < fromDate) return false
      if (toDate && created > toDate) return false
      if (!keyword) return true
      return [quote.quoteNo, quote.customerName, quote.consigneeCity]
        .join(' ')
        .toLowerCase()
        .includes(keyword)
    })
  }, [quotes, search, tradeFilter, serviceFilter, fromDate, toDate])

  const handleDelete = async (quote: QuoteRecord) => {
    if (!window.confirm(`${t.list.deleteConfirm}\n\n${quote.quoteNo}`)) return
    setBusy(quote.id)
    try {
      await deleteQuoteById(quote.id)
      await load()
      toast(t.toast.deleted)
    } finally {
      setBusy(null)
    }
  }

  const handleExport = async (quote: QuoteRecord) => {
    setBusy(quote.id)
    try {
      const archive = await downloadQuoteArchive(quote.id)
      if (archive) toast(`${t.company.archiveExported} · ${archive.versions.length} versions`)
      else toast(t.toast.noQuote, 'error')
    } catch (error) {
      console.error(error)
      toast(t.toast.failed, 'error')
    } finally {
      setBusy(null)
    }
  }

  const handleImportArchive = async (file: File | undefined) => {
    if (!file) return
    setBusy('import')
    try {
      const result = await importQuoteArchive(file)
      await load()
      toast(
        result.duplicated
          ? t.company.archiveDup.replace('{quoteNo}', result.quoteNo)
          : t.company.archiveImported
              .replace('{quoteNo}', result.quoteNo)
              .replace('{n}', String(result.versions)),
      )
    } catch (error) {
      console.error(error)
      toast(t.company.archiveInvalid, 'error')
    } finally {
      setBusy(null)
      if (archiveInput.current) archiveInput.current.value = ''
    }
  }

  const handleExportAll = async () => {
    setBusy('backup')
    try {
      const count = await downloadFullBackup()
      toast(`${t.company.backupDone} · ${count}`)
    } finally {
      setBusy(null)
    }
  }

  const handleImportBackup = async (file: File | undefined) => {
    if (!file) return
    if (!window.confirm(t.company.clearConfirm)) {
      if (backupInput.current) backupInput.current.value = ''
      return
    }
    setBusy('backup-import')
    try {
      const result = await importFullBackupFile(file)
      await load()
      toast(t.company.imported.replace('{n}', String(result.quotes)))
    } catch (error) {
      console.error(error)
      toast(t.company.archiveInvalid, 'error')
    } finally {
      setBusy(null)
      if (backupInput.current) backupInput.current.value = ''
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="eyebrow">QUOTATIONS</div>
          <h1 className="mt-1 font-serif text-[26px] font-semibold tracking-tight sm:text-[30px]">
            {t.list.title}
          </h1>
          <p className="mt-1 text-[13px] text-ink-mute">{t.list.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={archiveInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => void handleImportArchive(event.target.files?.[0])}
          />
          <input
            ref={backupInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => void handleImportBackup(event.target.files?.[0])}
          />
          <Button variant="secondary" size="sm" onClick={() => archiveInput.current?.click()}>
            <IconUpload size={14} />
            {t.list.importArchive}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void handleExportAll()}
            disabled={busy === 'backup' || quotes.length === 0}
          >
            <IconArchive size={14} />
            {t.list.exportAll}
          </Button>
          <Link to="/quotes/new">
            <Button>
              <IconPlus size={15} />
              {t.nav.newQuote}
            </Button>
          </Link>
        </div>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_0.9fr_0.9fr_auto]">
          <div>
            <span className="label">{t.common.search}</span>
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t.list.searchPlaceholder}
            />
          </div>
          <div>
            <span className="label">{t.list.filterTrade}</span>
            <Select value={tradeFilter} onChange={(event) => setTradeFilter(event.target.value as 'all' | TradeTerm)}>
              <option value="all">{t.common.all}</option>
              <option value="EXW">EXW</option>
              <option value="FOB">FOB</option>
              <option value="CIF">CIF</option>
            </Select>
          </div>
          <div>
            <span className="label">{t.list.filterService}</span>
            <Select
              value={serviceFilter}
              onChange={(event) => setServiceFilter(event.target.value as 'all' | ServiceTerm)}
            >
              <option value="all">{t.common.all}</option>
              {(Object.keys(t.terms.service) as ServiceTerm[]).map((code) => (
                <option key={code} value={code}>
                  {t.terms.service[code].name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <span className="label">{t.list.filterFrom}</span>
            <Input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
          </div>
          <div>
            <span className="label">{t.list.filterTo}</span>
            <Input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} />
          </div>
          <div className="flex items-end">
            <Button
              variant="ghost"
              size="sm"
              className="h-10"
              onClick={() => {
                setSearch('')
                setTradeFilter('all')
                setServiceFilter('all')
                setFromDate('')
                setToDate('')
              }}
            >
              {t.common.resetFilters}
            </Button>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between text-[11px] text-ink-mute">
          <span>{t.list.count.replace('{n}', String(quotes.length))}</span>
          <span>{t.list.filtered.replace('{n}', String(filtered.length))}</span>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-ink-mute">{t.common.loading}</div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title={t.list.empty}
            hint={t.list.emptyHint}
            action={
              <Link to="/quotes/new">
                <Button size="sm">
                  <IconPlus size={14} />
                  {t.nav.newQuote}
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px]">
              <thead>
                <tr className="border-b border-line bg-cream/50">
                  <th className="table-th">{t.list.colNo}</th>
                  <th className="table-th">{t.list.colCustomer}</th>
                  <th className="table-th">{t.list.colTerms}</th>
                  <th className="table-th">{t.list.colPod}</th>
                  <th className="table-th">{t.list.colContainers}</th>
                  <th className="table-th text-right">{t.list.colTotal}</th>
                  <th className="table-th">{t.list.colStatus}</th>
                  <th className="table-th">{t.list.colUpdated}</th>
                  <th className="table-th text-right">{t.list.colActions}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((quote) => (
                  <tr key={quote.id} className="border-b border-line/70 transition last:border-0 hover:bg-cream/30">
                    <td className="table-td">
                      <Link to={`/quotes/${quote.id}`} className="font-medium text-ink hover:text-copper">
                        {quote.quoteNo}
                      </Link>
                      <div className="text-[10.5px] text-ink-mute">{fmtDate(quote.createdAt)}</div>
                    </td>
                    <td className="table-td">
                      <div className="max-w-[220px] truncate font-medium">{quote.customerName}</div>
                      <div className="text-[10.5px] text-ink-mute">
                        {quote.consigneeCity || '—'} · {quote.pod}
                      </div>
                    </td>
                    <td className="table-td">
                      <div className="text-[12px] font-medium">{quote.tradeTerm}</div>
                      <div className="text-[10.5px] text-ink-mute">
                        {quote.serviceTerm ? t.terms.service[quote.serviceTerm].name : '—'}
                      </div>
                    </td>
                    <td className="table-td text-[12px]">{quote.pod}</td>
                    <td className="table-td text-[12px]">{quote.containersText}</td>
                    <td className="table-td text-right font-medium tabular-nums">${money(quote.total)}</td>
                    <td className="table-td">
                      <StatusBadge status={quote.status} dict={t} />
                    </td>
                    <td className="table-td text-[11px] text-ink-mute">{fmtDateTime(quote.updatedAt)}</td>
                    <td className="table-td">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/quotes/${quote.id}`}
                          title={t.list.open}
                          className="rounded p-1.5 text-ink-mute transition hover:bg-cream hover:text-ink"
                        >
                          <IconEye size={15} />
                        </Link>
                        <button
                          type="button"
                          title={t.list.exportArchive}
                          onClick={() => void handleExport(quote)}
                          disabled={busy === quote.id}
                          className="rounded p-1.5 text-ink-mute transition hover:bg-cream hover:text-copper disabled:opacity-40"
                        >
                          <IconDownload size={15} />
                        </button>
                        <button
                          type="button"
                          title={t.list.delete}
                          onClick={() => void handleDelete(quote)}
                          disabled={busy === quote.id}
                          className="rounded p-1.5 text-ink-mute transition hover:bg-bad/5 hover:text-bad disabled:opacity-40"
                        >
                          <IconTrash size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="px-1 text-[11px] text-ink-mute">
        {t.list.importArchive} · {t.archive.importHint}
      </p>
    </div>
  )
}

export default QuoteList
