import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { getCompany, openDb } from '@lib/db'
import { getDict, type Dict } from '@lib/i18n'
import { seedDataIfNeeded } from '@lib/seed'
import type { CompanyProfile, Lang } from '@lib/types'
import { uid } from '@lib/utils'

const LANG_KEY = 'usfcl.lang'

const readStoredLang = (): Lang => {
  try {
    const stored = localStorage.getItem(LANG_KEY)
    if (stored === 'en' || stored === 'zh') return stored
  } catch {
    /* ignore */
  }
  return 'zh'
}

export interface ToastItem {
  id: string
  message: string
  tone: 'ok' | 'error'
}

interface AppContextValue {
  ready: boolean
  bootError: string | null
  lang: Lang
  setLang: (lang: Lang) => void
  t: Dict
  company: CompanyProfile | null
  refreshCompany: () => Promise<void>
  toast: (message: string, tone?: 'ok' | 'error') => void
}

const AppContext = createContext<AppContextValue | null>(null)

export const useApp = (): AppContextValue => {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider')
  return context
}

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLangState] = useState<Lang>(readStoredLang)
  const [company, setCompany] = useState<CompanyProfile | null>(null)
  const [ready, setReady] = useState(false)
  const [bootError, setBootError] = useState<string | null>(null)
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const t = useMemo(() => getDict(lang), [lang])

  const setLang = useCallback((next: Lang) => {
    setLangState(next)
    try {
      localStorage.setItem(LANG_KEY, next)
    } catch {
      /* ignore */
    }
    document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en'
  }, [])

  const refreshCompany = useCallback(async () => {
    const profile = await getCompany()
    setCompany(profile)
  }, [])

  const toast = useCallback((message: string, tone: 'ok' | 'error' = 'ok') => {
    const id = uid()
    setToasts((prev) => [...prev, { id, message, tone }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 3800)
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
  }, [lang])

  useEffect(() => {
    let cancelled = false
    const boot = async () => {
      try {
        await openDb()
        await seedDataIfNeeded()
        const profile = await getCompany()
        if (!cancelled) {
          setCompany(profile)
          setReady(true)
        }
      } catch (error) {
        console.error('Bootstrap failed', error)
        if (!cancelled) {
          setBootError(error instanceof Error ? error.message : String(error))
          setReady(true)
        }
      }
    }
    void boot()
    return () => {
      cancelled = true
    }
  }, [])

  const value = useMemo<AppContextValue>(
    () => ({ ready, bootError, lang, setLang, t, company, refreshCompany, toast }),
    [ready, bootError, lang, setLang, t, company, refreshCompany, toast],
  )

  return (
    <AppContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[80] flex w-[min(92vw,380px)] flex-col gap-2">
        {toasts.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto flex items-start gap-2 rounded-lg border px-3.5 py-3 text-sm shadow-lift ${
              item.tone === 'error'
                ? 'border-bad/30 bg-[#FBF0EE] text-bad'
                : 'border-ok/25 bg-[#F1F6F2] text-ok'
            }`}
          >
            <span className="mt-px text-xs">{item.tone === 'error' ? '✕' : '✓'}</span>
            <span className="leading-snug">{item.message}</span>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  )
}
