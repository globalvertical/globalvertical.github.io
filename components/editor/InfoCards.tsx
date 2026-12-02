import { Link } from 'react-router-dom'
import type { Dict } from '@lib/i18n'
import { CONTAINER_TYPES, PACKAGE_TYPES, PORTS_CN, PORTS_US, portName } from '@lib/catalog'
import type {
  CargoInfo,
  CompanyProfile,
  ContainerLine,
  ContainerType,
  CustomerInfo,
  Lang,
  PackageType,
  QuoteInput,
  ShipperInfo,
} from '@lib/types'
import { addDays, containerCount, daysBetween, uid } from '@lib/utils'
import { IconBuilding, IconPlus, IconTrash } from '@/components/icons'
import { Button, Card, Field, Input, Select } from '@/components/ui'

const toNumber = (value: string): number => (value === '' ? 0 : Number(value))

/* -------------------------------------------------------------- company */

export const CompanyCard = ({
  company,
  t,
  lang,
}: {
  company: CompanyProfile | null
  t: Dict
  lang: Lang
}) => {
  const logo = company?.logo || `${import.meta.env.BASE_URL}logo-placeholder.png`
  return (
    <Card className="flex min-w-0 flex-col overflow-hidden p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-mute">
          {t.cards.companyTitle}
        </div>
        <Link to="/company" className="inline-flex items-center gap-1 text-[11px] text-copper hover:underline">
          <IconBuilding size={12} />
          {t.company.title}
        </Link>
      </div>
      <div className="mt-3 flex items-start gap-3">
        <img src={logo} alt="logo" className="mt-0.5 h-10 w-auto max-w-[110px] object-contain" />
        <div className="min-w-0">
          <div className="truncate font-serif text-[13.5px] font-semibold leading-snug text-ink">
            {company?.nameEn || '—'}
          </div>
          <div className="truncate text-[12px] font-medium text-ink-soft">{company?.nameZh || '—'}</div>
        </div>
      </div>
      <div className="mt-3 space-y-1 text-[11px] leading-relaxed text-ink-mute">
        <div>{lang === 'zh' ? company?.addressZh : company?.addressEn}</div>
        <div>{[company?.phone, company?.email].filter(Boolean).join(' · ')}</div>
        <div className="truncate">{company?.website}</div>
      </div>
    </Card>
  )
}

/* -------------------------------------------------------------- customer */

export const CustomerCard = ({
  input,
  updateCustomer,
  updateShipper,
  errors,
  t,
}: {
  input: QuoteInput
  updateCustomer: (patch: Partial<CustomerInfo>) => void
  updateShipper: (patch: Partial<ShipperInfo>) => void
  errors: Record<string, string>
  t: Dict
}) => {
  const c = input.customer
  return (
    <Card className="min-w-0 p-4">
      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-mute">
        {t.cards.customerTitle}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label={t.fields.customerCompany} required error={errors['customer.company']} className="sm:col-span-2">
          <Input
            value={c.company}
            invalid={Boolean(errors['customer.company'])}
            onChange={(event) => updateCustomer({ company: event.target.value })}
          />
        </Field>
        <Field label={t.fields.contact} required error={errors['customer.contact']}>
          <Input
            value={c.contact}
            invalid={Boolean(errors['customer.contact'])}
            onChange={(event) => updateCustomer({ contact: event.target.value })}
          />
        </Field>
        <Field label={t.fields.phone} required error={errors['customer.phone']}>
          <Input
            value={c.phone}
            invalid={Boolean(errors['customer.phone'])}
            onChange={(event) => updateCustomer({ phone: event.target.value })}
          />
        </Field>
        <Field label={t.fields.email} required error={errors['customer.email']} className="sm:col-span-2">
          <Input
            value={c.email}
            invalid={Boolean(errors['customer.email'])}
            onChange={(event) => updateCustomer({ email: event.target.value })}
          />
        </Field>
        <Field label={t.fields.street} required error={errors['customer.street']} className="sm:col-span-2">
          <Input
            value={c.street}
            invalid={Boolean(errors['customer.street'])}
            onChange={(event) => updateCustomer({ street: event.target.value })}
          />
        </Field>
        <Field label={t.fields.city} required error={errors['customer.city']}>
          <Input
            value={c.city}
            invalid={Boolean(errors['customer.city'])}
            onChange={(event) => updateCustomer({ city: event.target.value })}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.fields.state} required error={errors['customer.state']}>
            <Input
              value={c.state}
              invalid={Boolean(errors['customer.state'])}
              onChange={(event) => updateCustomer({ state: event.target.value.toUpperCase() })}
              maxLength={2}
            />
          </Field>
          <Field label={t.fields.zip} required error={errors['customer.zip']}>
            <Input
              value={c.zip}
              invalid={Boolean(errors['customer.zip'])}
              onChange={(event) => updateCustomer({ zip: event.target.value })}
            />
          </Field>
        </div>
        <Field label={t.fields.poNo} className="sm:col-span-2">
          <Input value={c.poNo} onChange={(event) => updateCustomer({ poNo: event.target.value })} />
        </Field>
      </div>
      <div className="mt-3 rounded-lg border border-dashed border-line bg-paper/40 p-3">
        <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-mute">
          {t.cards.shipperTitle}
        </div>
        <div className="mt-2 grid gap-2">
          <Input
            value={input.shipper.company}
            placeholder={t.fields.shipperCompany}
            onChange={(event) => updateShipper({ company: event.target.value })}
          />
          <Input
            value={input.shipper.address}
            placeholder={t.fields.shipperAddress}
            onChange={(event) => updateShipper({ address: event.target.value })}
          />
        </div>
      </div>
    </Card>
  )
}

/* ----------------------------------------------------------------- cargo */

export const CargoCard = ({
  input,
  updateCargo,
  setContainers,
  errors,
  t,
  lang,
}: {
  input: QuoteInput
  updateCargo: (patch: Partial<CargoInfo>) => void
  setContainers: (containers: ContainerLine[]) => void
  errors: Record<string, string>
  t: Dict
  lang: Lang
}) => {
  const cargo = input.cargo
  const containers = input.containers

  const updateContainer = (id: string, patch: Partial<ContainerLine>) => {
    setContainers(containers.map((line) => (line.id === id ? { ...line, ...patch } : line)))
  }

  return (
    <Card className="min-w-0 p-4">
      <div className="flex items-center justify-between">
        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-mute">
          {t.cards.cargoTitle}
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label={t.fields.commodityCn} required error={errors['cargo.commodityCn']}>
          <Input
            value={cargo.commodityCn}
            invalid={Boolean(errors['cargo.commodityCn'])}
            onChange={(event) => updateCargo({ commodityCn: event.target.value })}
          />
        </Field>
        <Field label={t.fields.commodityEn} required error={errors['cargo.commodityEn']}>
          <Input
            value={cargo.commodityEn}
            invalid={Boolean(errors['cargo.commodityEn'])}
            onChange={(event) => updateCargo({ commodityEn: event.target.value })}
          />
        </Field>
        <Field label={t.fields.hsCode}>
          <Input value={cargo.hsCode} onChange={(event) => updateCargo({ hsCode: event.target.value })} />
        </Field>
        <Field label={t.fields.packageType}>
          <Select
            value={cargo.packageType}
            onChange={(event) => updateCargo({ packageType: event.target.value as PackageType })}
          >
            {PACKAGE_TYPES.map((type) => (
              <option key={type} value={type}>
                {t.packageType[type]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t.fields.packages} required error={errors['cargo.packages']}>
          <Input
            type="number"
            min={0}
            value={cargo.packages || ''}
            invalid={Boolean(errors['cargo.packages'])}
            onChange={(event) => updateCargo({ packages: toNumber(event.target.value) })}
          />
        </Field>
        <Field label={t.fields.grossWeight} required error={errors['cargo.grossWeight']}>
          <Input
            type="number"
            min={0}
            step="0.01"
            value={cargo.grossWeight || ''}
            invalid={Boolean(errors['cargo.grossWeight'])}
            onChange={(event) => updateCargo({ grossWeight: toNumber(event.target.value) })}
          />
        </Field>
        <Field label={t.fields.volume} required error={errors['cargo.volume']}>
          <Input
            type="number"
            min={0}
            step="0.001"
            value={cargo.volume || ''}
            invalid={Boolean(errors['cargo.volume'])}
            onChange={(event) => updateCargo({ volume: toNumber(event.target.value) })}
          />
        </Field>
        <Field label={t.fields.cargoValue} required error={errors['cargo.value']}>
          <Input
            type="number"
            min={0}
            step="0.01"
            value={cargo.value || ''}
            invalid={Boolean(errors['cargo.value'])}
            onChange={(event) => updateCargo({ value: toNumber(event.target.value) })}
          />
        </Field>
      </div>

      <div className="mt-3 rounded-lg border border-dashed border-line bg-paper/40 p-3">
        <div className="flex items-center justify-between">
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-mute">
            {t.fields.containers}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setContainers([...containers, { id: uid(), type: '40HQ', qty: 1 }])}
          >
            <IconPlus size={13} />
            {t.editor.containerAdd}
          </Button>
        </div>
        <div className="mt-2 space-y-2">
          {containers.length === 0 ? (
            <p className="text-[11px] text-ink-mute">—</p>
          ) : (
            containers.map((line) => (
              <div key={line.id} className="flex items-center gap-2">
                <Select
                  className="max-w-[112px]"
                  value={line.type}
                  onChange={(event) => updateContainer(line.id, { type: event.target.value as ContainerType })}
                >
                  {CONTAINER_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </Select>
                <Input
                  type="number"
                  min={0}
                  className="max-w-[84px]"
                  value={line.qty || ''}
                  onChange={(event) => updateContainer(line.id, { qty: toNumber(event.target.value) })}
                />
                <span className="text-[11px] text-ink-mute">×</span>
                <button
                  type="button"
                  aria-label={t.editor.containerRemove}
                  onClick={() => setContainers(containers.filter((item) => item.id !== line.id))}
                  className="ml-auto rounded p-1.5 text-ink-mute transition hover:bg-bad/5 hover:text-bad"
                >
                  <IconTrash size={14} />
                </button>
              </div>
            ))
          )}
        </div>
        {errors['containers'] ? <p className="mt-2 text-[11px] text-bad">{errors['containers']}</p> : null}
      </div>
      <p className="mt-2 text-[10.5px] text-ink-mute">{portName(input.pod, lang)} · {t.editor.feeBasisPerContainer.replace('{n}', String(containerCount(containers)))}</p>
    </Card>
  )
}

/* ------------------------------------------------------------------ meta */

export const MetaCard = ({
  input,
  update,
  errors,
  t,
  lang,
}: {
  input: QuoteInput
  update: (patch: Partial<QuoteInput>) => void
  errors: Record<string, string>
  t: Dict
  lang: Lang
}) => {
  const validDays = input.quoteDate && input.validUntil ? daysBetween(input.quoteDate, input.validUntil) : 14
  return (
    <Card className="min-w-0 p-4">
      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-mute">
        {t.cards.metaTitle}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label={t.fields.quoteNo}>
          <Input value={input.quoteNo || t.editor.quoteNoPending} disabled />
        </Field>
        <Field label={t.fields.status} hint={t.editor.statusHint}>
          <Select
            value={input.status}
            onChange={(event) => update({ status: event.target.value as QuoteInput['status'] })}
          >
            <option value="draft">{t.status.draft}</option>
            <option value="quoted">{t.status.quoted}</option>
            <option value="archived">{t.status.archived}</option>
          </Select>
        </Field>
        <Field label={t.fields.quoteDate}>
          <Input
            type="date"
            value={input.quoteDate}
            onChange={(event) => {
              const nextDate = event.target.value
              const autoValid = !input.validUntil || input.validUntil === addDays(input.quoteDate, 14)
              update({
                quoteDate: nextDate,
                validUntil: autoValid ? addDays(nextDate, 14) : input.validUntil,
              })
            }}
          />
        </Field>
        <Field label={t.fields.validUntil} hint={t.fields.validDays.replace('{n}', String(Math.max(0, validDays)))}>
          <Input
            type="date"
            value={input.validUntil}
            onChange={(event) => update({ validUntil: event.target.value })}
          />
        </Field>
        <Field label={t.fields.pol}>
          <Select value={input.pol} onChange={(event) => update({ pol: event.target.value })}>
            {PORTS_CN.map((port) => (
              <option key={port.code} value={port.code}>
                {portName(port.code, lang)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t.fields.pod}>
          <Select value={input.pod} onChange={(event) => update({ pod: event.target.value })}>
            {PORTS_US.map((port) => (
              <option key={port.code} value={port.code}>
                {portName(port.code, lang)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t.fields.carrierRoute}>
          <Input
            value={input.carrierRoute}
            onChange={(event) => update({ carrierRoute: event.target.value })}
            placeholder={t.common.optional}
          />
        </Field>
        <Field label={t.fields.exchangeNote}>
          <Input
            value={input.exchangeNote}
            onChange={(event) => update({ exchangeNote: event.target.value })}
            placeholder={t.common.optional}
          />
        </Field>
        <Field label={t.fields.fxRate} hint={t.totals.fxNote.replace('{rate}', String(input.fxRate || 7.2))}>
          <Input
            type="number"
            min={0}
            step="0.01"
            value={input.fxRate || 7.2}
            onChange={(event) => update({ fxRate: toNumber(event.target.value) })}
          />
        </Field>
      </div>
      <div className="mt-3 flex items-center justify-between rounded-md bg-cream/60 px-2.5 py-1.5 text-[10.5px] text-ink-mute">
        <span>{t.fields.validDays.replace('{n}', String(Math.max(0, validDays)))}</span>
        <span>{t.totals.currencyNote}</span>
      </div>
    </Card>
  )
}
