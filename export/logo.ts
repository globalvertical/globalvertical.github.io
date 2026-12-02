import defaultLogoUrl from '@/assets/logo-default.png'
import type { CompanyProfile } from '../types'

const cache = new Map<string, string>()

export const fetchAsDataUrl = async (url: string): Promise<string> => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to load image: ${url}`)
  const blob = await response.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read image'))
    reader.readAsDataURL(blob)
  })
}

export const loadDefaultLogoDataUrl = async (): Promise<string> => {
  const key = 'default-logo'
  const hit = cache.get(key)
  if (hit) return hit
  try {
    const data = await fetchAsDataUrl(defaultLogoUrl)
    cache.set(key, data)
    return data
  } catch {
    return ''
  }
}

export const loadPlaceholderDataUrl = async (): Promise<string> => {
  const key = 'placeholder'
  const hit = cache.get(key)
  if (hit) return hit
  try {
    const data = await fetchAsDataUrl(`${import.meta.env.BASE_URL}logo-placeholder.png`)
    cache.set(key, data)
    return data
  } catch {
    return ''
  }
}

export const resolveCompanyLogo = async (company: CompanyProfile | null): Promise<string> => {
  if (company?.logo) return company.logo
  return loadPlaceholderDataUrl()
}

export const imageSize = (dataUrl: string): Promise<{ width: number; height: number }> =>
  new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight })
    image.onerror = () => resolve({ width: 0, height: 0 })
    image.src = dataUrl
  })

/**
 * Export-side logo compression: never wider than 400px, transparency kept as
 * PNG (the spec allows "WebP or low-DPI PNG"). Aspect ratio is preserved by the
 * callers, which size the logo from the returned width/height.
 */
export const prepareLogoForExport = async (
  dataUrl: string,
  maxWidth = 400,
): Promise<{ dataUrl: string; width: number; height: number; mime: string }> => {
  const fallback = await loadPlaceholderDataUrl()
  const source = dataUrl || fallback
  if (!source) return { dataUrl: '', width: 0, height: 0, mime: 'image/png' }

  const size = await imageSize(source)
  if (!size.width || size.width <= maxWidth) {
    return { dataUrl: source, width: size.width, height: size.height, mime: mimeOf(source) }
  }

  const scale = maxWidth / size.width
  const canvas = document.createElement('canvas')
  canvas.width = maxWidth
  canvas.height = Math.round(size.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) return { dataUrl: source, width: size.width, height: size.height, mime: mimeOf(source) }
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  const image = await loadImage(source)
  if (!image) return { dataUrl: source, width: size.width, height: size.height, mime: mimeOf(source) }
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  const compressed = canvas.toDataURL('image/png')
  return { dataUrl: compressed, width: canvas.width, height: canvas.height, mime: 'image/png' }
}

const loadImage = (src: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = src
  })

export const mimeOf = (dataUrl: string): string => {
  const match = /^data:([^;]+);base64,/.exec(dataUrl)
  return match ? match[1] : 'image/png'
}

export const stripDataUrlPrefix = (dataUrl: string): string => dataUrl.replace(/^data:[^;]+;base64,/, '')

export const extensionOf = (dataUrl: string): 'png' | 'jpeg' => (mimeOf(dataUrl) === 'image/jpeg' ? 'jpeg' : 'png')

export const readLogoFile = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read logo'))
    reader.readAsDataURL(file)
  })
