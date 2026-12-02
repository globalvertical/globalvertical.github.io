import { useMemo, useState } from 'react'
import { renderPreviewHtml, type PdfLayout } from '@lib/export/document-html'
import type { Dict } from '@lib/i18n'
import type { CompanyProfile, Lang, QuoteDocument } from '@lib/types'
import { cn } from '@lib/utils'
import { Button, Modal } from './ui'

export const DocumentPreview = ({
  open,
  onClose,
  doc,
  company,
  logo,
  lang,
  t,
}: {
  open: boolean
  onClose: () => void
  doc: QuoteDocument
  company: CompanyProfile
  logo: string
  lang: Lang
  t: Dict
}) => {
  const [layout, setLayout] = useState<PdfLayout>('desktop')
  const html = useMemo(
    () => (open ? renderPreviewHtml(doc, company, logo, lang, layout) : ''),
    [open, doc, company, logo, lang, layout],
  )

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t.company.previewTitle}
      subtitle={t.company.previewHint}
      wide
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-full border border-line bg-white p-0.5">
            {(['desktop', 'mobile'] as PdfLayout[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setLayout(item)}
                className={cn(
                  'rounded-full px-2.5 py-1 text-[11px] font-medium transition',
                  layout === item ? 'bg-ink text-cream' : 'text-ink-mute hover:text-ink',
                )}
              >
                {item === 'desktop' ? t.pdf.desktop : t.pdf.mobile}
              </button>
            ))}
          </div>
          <div className="text-[10.5px] text-ink-mute">{t.exports.pdfHint}</div>
          <Button variant="secondary" size="sm" onClick={onClose}>
            {t.common.close}
          </Button>
        </div>
      }
    >
      <div className="bg-paper p-3">
        <iframe
          title="quotation-preview"
          srcDoc={html}
          sandbox="allow-scripts"
          className="h-[70vh] w-full rounded-md border border-line bg-white"
        />
      </div>
    </Modal>
  )
}
