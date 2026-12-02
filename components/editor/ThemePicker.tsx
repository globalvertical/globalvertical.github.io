import { DOC_THEMES } from '@lib/themes'
import type { Lang } from '@lib/types'
import { cn } from '@lib/utils'
import type { Dict } from '@lib/i18n'

export const ThemePicker = ({
  value,
  onChange,
  t,
  lang,
}: {
  value: string
  onChange: (themeId: string) => void
  t: Dict
  lang: Lang
}) => (
  <div className="rounded-xl border border-line bg-white shadow-card">
    <div className="flex items-center justify-between border-b border-line px-4 py-3">
      <h3 className="font-serif text-[15px] font-semibold text-ink">{t.themes.title}</h3>
      <span className="text-[10px] text-ink-mute">{DOC_THEMES.length}</span>
    </div>
    <p className="px-4 pt-2 text-[10px] leading-relaxed text-ink-mute">{t.themes.hint}</p>
    <div className="grid grid-cols-2 gap-2 p-3">
      {DOC_THEMES.map((theme) => {
        const active = value === theme.id
        return (
          <button
            key={theme.id}
            type="button"
            data-testid={`theme-${theme.id}`}
            onClick={() => onChange(theme.id)}
            title={lang === 'zh' ? theme.descZh : theme.descEn}
            className={cn(
              'overflow-hidden rounded-lg border p-1.5 text-left transition',
              active ? 'border-copper ring-1 ring-copper/35' : 'border-line hover:border-ink/25',
            )}
          >
            <div className="flex h-9 overflow-hidden rounded border border-black/5">
              <span className="flex-1" style={{ background: theme.paper }} />
              <span className="w-1/3" style={{ background: theme.primary }} />
              <span className="w-1/5" style={{ background: theme.accent }} />
              <span className="w-1/4" style={{ background: theme.softStrong }} />
            </div>
            <div className="mt-1 flex items-center justify-between gap-1">
              <span className="truncate text-[10px] font-medium text-ink">
                {lang === 'zh' ? theme.nameZh : theme.nameEn}
              </span>
              {active ? <span className="text-[9px] text-copper">●</span> : null}
            </div>
          </button>
        )
      })}
    </div>
    <div className="border-t border-line px-4 py-2 text-[9.5px] text-ink-mute">
      {t.themes.chosen}: {lang === 'zh' ? DOC_THEMES.find((item) => item.id === value)?.nameZh : DOC_THEMES.find((item) => item.id === value)?.nameEn}
    </div>
  </div>
)
