import { getDict } from '../i18n'
import type { CompanyProfile, Lang, QuoteDocument } from '../types'
import { downloadBlob, escapeHtml, todayISO } from '../utils'
import { getTheme } from '../themes'
import { buildDocumentBlocks, pageCss, pdfBaseCss, planPages, type PdfLayout } from './document-html'
import { prepareLogoForExport } from './logo'

const esc = escapeHtml

const layoutConfig = (layout: PdfLayout) => {
  const width = layout === 'desktop' ? 794 : 480
  const pageHeight = Math.round((width * 297) / 210)
  const topPad = Math.round((8 * width) / 210)
  const footerHeight = Math.round((9 * width) / 210)
  const usable = pageHeight - topPad - footerHeight - 2
  const scale = layout === 'desktop' ? 2 : 3
  return { width, pageHeight, topPad, footerHeight, usable, scale }
}

const compactQuoteNo = (quoteNo: string): string => quoteNo.replace(/^USFCL-/, '')

export interface PdfResult {
  pages: number
  bytes: number
  layout: PdfLayout
}

/**
 * Client-side PDF export: the document is rendered as paginated HTML pages,
 * rasterised with html2canvas at 2x (desktop) / 3x (mobile), then placed on A4
 * at 210x297mm with zero page margins (8mm safety area lives inside the page).
 */
export const exportQuotePdf = async (
  doc: QuoteDocument,
  company: CompanyProfile,
  logoDataUrl: string,
  lang: Lang,
  layout: PdfLayout,
): Promise<PdfResult> => {
  const cfg = layoutConfig(layout)
  const dict = getDict(lang)
  const theme = getTheme(doc.meta.themeId)
  const prepared = await prepareLogoForExport(logoDataUrl, 400)
  const blocks = buildDocumentBlocks(doc, company, prepared.dataUrl, lang, layout)
  const rootClass = layout === 'mobile' ? 'pd-root pd-m' : 'pd-root'

  const measureHost = document.createElement('div')
  measureHost.setAttribute('aria-hidden', 'true')
  measureHost.style.cssText = 'position:fixed;left:-20000px;top:0;width:1px;height:1px;overflow:hidden;'
  measureHost.innerHTML = `<style>${pdfBaseCss(theme)}</style><div class="${rootClass}" style="width:${cfg.width}px">${blocks
    .map((block) => `<div class="pd-blk">${block}</div>`)
    .join('')}</div>`
  document.body.appendChild(measureHost)

  let heights: number[] = []
  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready
    }
    const els = Array.from(measureHost.querySelectorAll('.pd-blk')) as HTMLElement[]
    heights = els.map((el) => el.getBoundingClientRect().height)
  } finally {
    measureHost.remove()
  }

  const pages = planPages(heights, cfg.usable)
  const totalPages = pages.length

  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  host.style.cssText = 'position:fixed;left:-20000px;top:0;width:1px;height:1px;overflow:visible;'
  document.body.appendChild(host)

  try {
    const { jsPDF } = await import('jspdf')
    const html2canvas = (await import('html2canvas')).default
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true })
    pdf.setProperties({
      title: `${doc.meta.quoteNo} · ${company.nameEn}`,
      subject: dict.doc.subtitle,
      author: company.nameEn,
      creator: 'USFCL Quotation Harness',
      keywords: [doc.meta.quoteNo, doc.meta.tradeTerm, doc.meta.serviceTerm ?? '', layout].join(','),
    })

    for (let index = 0; index < pages.length; index += 1) {
      const page = document.createElement('div')
      page.className = 'pd-page'
      const footerLeft = `${dict.pdf.footerQuote.replace('{no}', doc.meta.quoteNo)} · ${
        lang === 'zh' ? company.nameZh : company.nameEn
      }`
      const footerRight = dict.pdf.page
        .replace('{page}', String(index + 1))
        .replace('{total}', String(totalPages))
      page.innerHTML = `<style>${pdfBaseCss(theme)}${pageCss(
        cfg.width,
        cfg.pageHeight,
        cfg.topPad,
        cfg.footerHeight,
      )}</style><div class="pd-page-body">${pages[index]
        .map((blockIndex) => `<div class="pd-blk">${blocks[blockIndex]}</div>`)
        .join('')}</div><div class="pd-page-foot"><span>${esc(
        footerLeft,
      )}</span><span><b>${esc(footerRight)}</b></span></div>`
      host.appendChild(page)

      const canvas = await html2canvas(page, {
        scale: cfg.scale,
        backgroundColor: theme.paper,
        useCORS: true,
        logging: false,
        width: cfg.width,
        height: cfg.pageHeight,
      })
      const image = canvas.toDataURL('image/jpeg', 0.92)
      if (index > 0) pdf.addPage()
      pdf.addImage(image, 'JPEG', 0, 0, 210, 297, undefined, 'FAST')
      page.remove()
    }

    const blob = pdf.output('blob')
    downloadBlob(
      `USFCL-${compactQuoteNo(doc.meta.quoteNo)}-${todayISO().replace(/-/g, '')}-${layout}.pdf`,
      blob,
    )
    return { pages: totalPages, bytes: blob.size, layout }
  } finally {
    host.remove()
  }
}
