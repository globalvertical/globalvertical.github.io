import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { downloadFullBackup, importFullBackupFile } from '@lib/archive'
import { clearLocalData, getCompany, saveCompany, setSetting } from '@lib/db'
import { prepareLogoForExport, readLogoFile } from '@lib/export/logo'
import { DEFAULT_COMPANY } from '@lib/seed'
import type { CompanyProfile } from '@lib/types'
import { fmtDateTime } from '@lib/utils'
import { useApp } from '@/state/AppContext'
import { IconArchive, IconBuilding, IconDownload, IconTrash, IconUpload } from '@/components/icons'
import { Button, Card, Field, Input, SectionHeading } from '@/components/ui'

const emptyProfile: CompanyProfile = {
  ...DEFAULT_COMPANY,
  logo: undefined,
  logoFileName: '',
  logoUploadedAt: '',
}

const CompanyProfilePage = () => {
  const { t, company, refreshCompany, toast } = useApp()
  const [profile, setProfile] = useState<CompanyProfile>(company ?? emptyProfile)
  const [saving, setSaving] = useState(false)
  const [busy, setBusy] = useState(false)
  const logoInput = useRef<HTMLInputElement | null>(null)
  const backupInput = useRef<HTMLInputElement | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (company) setProfile({ ...company })
  }, [company])

  const update = <K extends keyof CompanyProfile>(key: K, value: CompanyProfile[K]) =>
    setProfile((prev) => ({ ...prev, [key]: value }))

  const handleLogo = async (file: File | undefined) => {
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast(t.company.logoBadType, 'error')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      toast(t.company.logoTooLarge, 'error')
      return
    }
    try {
      const dataUrl = await readLogoFile(file)
      const prepared = await prepareLogoForExport(dataUrl, 600)
      setProfile((prev) => ({
        ...prev,
        logo: prepared.dataUrl,
        logoFileName: file.name,
        logoUploadedAt: new Date().toISOString(),
      }))
    } catch (error) {
      console.error(error)
      toast(t.toast.failed, 'error')
    } finally {
      if (logoInput.current) logoInput.current.value = ''
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await saveCompany({ ...profile, updatedAt: new Date().toISOString() })
      await refreshCompany()
      toast(t.company.saved)
    } catch (error) {
      console.error(error)
      toast(t.toast.failed, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleExportAll = async () => {
    setBusy(true)
    try {
      const count = await downloadFullBackup()
      toast(`${t.company.backupDone} · ${count}`)
    } finally {
      setBusy(false)
    }
  }

  const handleImportBackup = async (file: File | undefined) => {
    if (!file) return
    if (!window.confirm(t.company.clearConfirm)) {
      if (backupInput.current) backupInput.current.value = ''
      return
    }
    setBusy(true)
    try {
      const result = await importFullBackupFile(file)
      await refreshCompany()
      toast(t.company.imported.replace('{n}', String(result.quotes)))
      window.setTimeout(() => window.location.reload(), 600)
    } catch (error) {
      console.error(error)
      toast(t.company.archiveInvalid, 'error')
    } finally {
      setBusy(false)
      if (backupInput.current) backupInput.current.value = ''
    }
  }

  const handleClear = async () => {
    if (!window.confirm(t.company.clearConfirm)) return
    await clearLocalData()
    await setSetting('seeded', true)
    toast(t.company.cleared)
    window.setTimeout(() => {
      navigate('/')
      window.location.reload()
    }, 500)
  }

  const logo = profile.logo || `${import.meta.env.BASE_URL}logo-placeholder.png`

  return (
    <div className="space-y-5">
      <div>
        <div className="eyebrow">COMPANY PROFILE</div>
        <h1 className="mt-1 font-serif text-[26px] font-semibold tracking-tight sm:text-[30px]">
          {t.company.title}
        </h1>
        <p className="mt-1 max-w-2xl text-[13px] text-ink-mute">{t.company.subtitle}</p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        <Card className="p-5 sm:p-6">
          <SectionHeading eyebrow="IDENTITY" title={t.company.title} subtitle={t.company.seedNote} />
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label={t.company.fields.nameEn}>
              <Input value={profile.nameEn} onChange={(event) => update('nameEn', event.target.value)} />
            </Field>
            <Field label={t.company.fields.nameZh}>
              <Input value={profile.nameZh} onChange={(event) => update('nameZh', event.target.value)} />
            </Field>
            <Field label={t.company.fields.addressEn}>
              <Input value={profile.addressEn} onChange={(event) => update('addressEn', event.target.value)} />
            </Field>
            <Field label={t.company.fields.addressZh}>
              <Input value={profile.addressZh} onChange={(event) => update('addressZh', event.target.value)} />
            </Field>
            <Field label={t.company.fields.phone}>
              <Input value={profile.phone} onChange={(event) => update('phone', event.target.value)} />
            </Field>
            <Field label={t.company.fields.email}>
              <Input value={profile.email} onChange={(event) => update('email', event.target.value)} />
            </Field>
            <Field label={t.company.fields.website} className="sm:col-span-2">
              <Input value={profile.website} onChange={(event) => update('website', event.target.value)} />
            </Field>
          </div>
          <div className="mt-5 flex items-center gap-2">
            <Button onClick={() => void handleSave()} disabled={saving}>
              <IconBuilding size={15} />
              {saving ? t.common.saving : t.company.save}
            </Button>
            <span className="text-[11px] text-ink-mute">
              {profile.updatedAt ? fmtDateTime(profile.updatedAt) : ''}
            </span>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="font-serif text-lg font-semibold">{t.company.logoTitle}</h2>
          <div className="mt-4 flex h-[132px] items-center justify-center rounded-lg border border-dashed border-line bg-[#FBFAF6] p-4">
            <img src={logo} alt="company logo" className="max-h-[96px] w-auto max-w-full object-contain" />
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-ink-mute">{t.company.logoHint}</p>
          {profile.logoFileName ? (
            <p className="mt-2 text-[10.5px] text-ink-mute">
              {t.company.logoMeta
                .replace('{name}', profile.logoFileName)
                .replace('{time}', profile.logoUploadedAt ? fmtDateTime(profile.logoUploadedAt) : '—')}
            </p>
          ) : (
            <p className="mt-2 text-[10.5px] text-ink-mute">{t.company.logoPlaceholder}</p>
          )}
          <input
            ref={logoInput}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(event) => void handleLogo(event.target.files?.[0])}
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => logoInput.current?.click()}>
              <IconUpload size={14} />
              {profile.logo ? t.company.logoReplace : t.company.logoUpload}
            </Button>
            {profile.logo ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setProfile((prev) => ({
                    ...prev,
                    logo: undefined,
                    logoFileName: '',
                    logoUploadedAt: '',
                  }))
                }
              >
                {t.company.logoRemove}
              </Button>
            ) : null}
          </div>
          <p className="mt-4 border-t border-line pt-3 text-[10.5px] leading-relaxed text-ink-mute">
            {t.versions.snapshotHint}
          </p>
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <SectionHeading eyebrow="DATA" title={t.company.dataTitle} subtitle={t.company.dataHint} />
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <input
            ref={backupInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => void handleImportBackup(event.target.files?.[0])}
          />
          <Button variant="secondary" size="sm" onClick={() => void handleExportAll()} disabled={busy}>
            <IconArchive size={14} />
            {t.company.backupAll}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => backupInput.current?.click()} disabled={busy}>
            <IconDownload size={14} />
            {t.company.importBackup}
          </Button>
          <Button variant="danger" size="sm" onClick={() => void handleClear()} disabled={busy}>
            <IconTrash size={14} />
            {t.company.clearAll}
          </Button>
        </div>
        <div className="mt-4 grid gap-2 text-[11px] leading-relaxed text-ink-mute sm:grid-cols-2">
          <p>{t.archive.metaNote}</p>
          <p>{t.archive.importHint}</p>
        </div>
      </Card>
    </div>
  )
}

export default CompanyProfilePage
