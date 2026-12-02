import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { DEFAULT_FX_RATE, currentMonth, resolveFxRate } from '@lib/fx'
import { useApp } from '@/state/AppContext'
import { IconArrowLeft, IconCheck, IconClock, IconX } from '@/components/icons'
import { Button, Card, Field, Input } from '@/components/ui'

const AdminPage = () => {
  const { t, admin, loginAdmin, logoutAdmin, fxRates, saveFxRates, toast } = useApp()
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [loginError, setLoginError] = useState('')
  const [rows, setRows] = useState<Array<{ month: string; rate: string }>>(() => {
    const entries = Object.entries(fxRates)
    if (entries.length === 0) return [{ month: currentMonth(), rate: String(DEFAULT_FX_RATE) }]
    return entries
      .sort(([a], [b]) => (a < b ? 1 : -1))
      .map(([month, rate]) => ({ month, rate: String(rate) }))
  })
  const [newMonth, setNewMonth] = useState(currentMonth())
  const [newRate, setNewRate] = useState(String(DEFAULT_FX_RATE))
  const [saving, setSaving] = useState(false)

  const effective = useMemo(() => resolveFxRate(fxRates, currentMonth(), DEFAULT_FX_RATE), [fxRates])

  const submitLogin = (event: FormEvent) => {
    event.preventDefault()
    if (!loginAdmin(user, pass)) {
      setLoginError(t.admin.loginError)
      return
    }
    setLoginError('')
    setUser('')
    setPass('')
  }

  const updateRow = (index: number, patch: Partial<{ month: string; rate: string }>) => {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }

  const addRow = () => {
    if (!/^\d{4}-\d{2}$/.test(newMonth)) {
      toast(t.admin.invalidMonth, 'error')
      return
    }
    setRows((prev) => [...prev.filter((row) => row.month !== newMonth), { month: newMonth, rate: newRate }])
  }

  const save = async () => {
    const table: Record<string, number> = {}
    for (const row of rows) {
      const rate = Number(row.rate)
      if (/^\d{4}-\d{2}$/.test(row.month) && Number.isFinite(rate) && rate > 0) {
        table[row.month] = Math.round(rate * 100) / 100
      }
    }
    if (Object.keys(table).length === 0) {
      toast(t.admin.invalidMonth, 'error')
      return
    }
    setSaving(true)
    try {
      await saveFxRates(table)
      toast(t.admin.saved)
    } finally {
      setSaving(false)
    }
  }

  if (!admin) {
    return (
      <div className="mx-auto max-w-md py-8">
        <Link to="/" className="inline-flex items-center gap-1 text-[11px] text-ink-mute hover:text-ink">
          <IconArrowLeft size={12} />
          {t.common.back}
        </Link>
        <Card className="mt-4 p-6">
          <div className="eyebrow">ADMIN</div>
          <h1 className="mt-1 font-serif text-2xl font-semibold">{t.admin.loginTitle}</h1>
          <p className="mt-1 text-[12px] leading-relaxed text-ink-mute">{t.admin.loginHint}</p>
          <form className="mt-5 space-y-3" onSubmit={submitLogin}>
            <Field label={t.admin.user}>
              <Input value={user} onChange={(event) => setUser(event.target.value)} autoComplete="username" />
            </Field>
            <Field label={t.admin.password}>
              <Input
                type="password"
                value={pass}
                onChange={(event) => setPass(event.target.value)}
                autoComplete="current-password"
              />
            </Field>
            {loginError ? <div className="text-[11.5px] text-bad">{loginError}</div> : null}
            <Button type="submit" className="w-full justify-center">
              <IconCheck size={15} />
              {t.admin.login}
            </Button>
          </form>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="eyebrow">ADMIN · FX RATES</div>
          <h1 className="mt-1 font-serif text-[26px] font-semibold tracking-tight sm:text-[30px]">
            {t.admin.title}
          </h1>
          <p className="mt-1 max-w-2xl text-[13px] text-ink-mute">{t.admin.subtitle}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/quotes">
            <Button variant="secondary">{t.nav.quotes}</Button>
          </Link>
          <Button variant="ghost" onClick={logoutAdmin}>
            <IconX size={14} />
            {t.admin.logout}
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <Card className="p-5">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-mute">
            <IconClock size={13} className="text-copper" />
            {t.admin.effective}
          </div>
          <div className="mt-3 font-serif text-[34px] font-semibold leading-none text-ink">
            1 USD = {effective.toFixed(2)} CNY
          </div>
          <div className="mt-2 text-[11.5px] text-ink-mute">
            {t.admin.monthLabel}: {currentMonth()}
          </div>
          <div className="mt-4 rounded-lg border border-line bg-cream/50 p-3 text-[11px] leading-relaxed text-ink-soft">
            {t.admin.convertHint.replace('{rate}', effective.toFixed(2))}
          </div>
          <div className="mt-3 space-y-1 text-[11px] text-ink-mute">
            <div>CNY 1,850 → USD {(1850 / effective).toFixed(2)}</div>
            <div>CNY 450 → USD {(450 / effective).toFixed(2)}</div>
          </div>
          <p className="mt-4 border-t border-line pt-3 text-[10.5px] leading-relaxed text-ink-mute">
            {t.admin.securityNote}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold">{t.admin.ratesTitle}</h2>
            <span className="text-[10.5px] text-ink-mute">{rows.length}</span>
          </div>
          <div className="mt-3 space-y-2">
            {rows.map((row, index) => (
              <div key={`${row.month}-${index}`} className="flex items-center gap-2">
                <Input
                  type="month"
                  value={row.month}
                  onChange={(event) => updateRow(index, { month: event.target.value })}
                  className="max-w-[170px]"
                />
                <span className="text-[11px] text-ink-mute">1 USD =</span>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={row.rate}
                  onChange={(event) => updateRow(index, { rate: event.target.value })}
                  className="max-w-[110px]"
                />
                <span className="text-[11px] text-ink-mute">CNY</span>
                <button
                  type="button"
                  onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                  className="ml-auto rounded p-1.5 text-ink-mute transition hover:bg-bad/5 hover:text-bad"
                  aria-label={t.common.delete}
                >
                  <IconX size={14} />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-dashed border-line bg-paper/40 p-3">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-mute">
              {t.admin.addMonth}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Input
                type="month"
                value={newMonth}
                onChange={(event) => setNewMonth(event.target.value)}
                className="max-w-[170px]"
              />
              <Input
                type="number"
                min={0}
                step="0.01"
                value={newRate}
                onChange={(event) => setNewRate(event.target.value)}
                className="max-w-[110px]"
              />
              <Button variant="secondary" size="sm" onClick={addRow}>
                {t.common.add}
              </Button>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <span className="text-[10.5px] text-ink-mute">{t.admin.saveHint}</span>
            <Button onClick={() => void save()} disabled={saving}>
              <IconCheck size={15} />
              {saving ? t.common.saving : t.common.save}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}

export default AdminPage
