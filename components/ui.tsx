import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import type { Dict } from '@lib/i18n'
import type { CoverageStatus, QuoteStatus } from '@lib/types'
import { cn } from '@lib/utils'
import { IconX } from './icons'

/* ---------------------------------------------------------------- layout */

export const Card = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn('card', className)}>{children}</div>
)

export const SectionHeading = ({
  eyebrow,
  title,
  subtitle,
  action,
  className,
}: {
  eyebrow?: string
  title: string
  subtitle?: string
  action?: ReactNode
  className?: string
}) => (
  <div className={cn('flex flex-wrap items-end justify-between gap-3', className)}>
    <div>
      {eyebrow ? <div className="eyebrow mb-1">{eyebrow}</div> : null}
      <h2 className="font-serif text-xl font-semibold tracking-tight text-ink sm:text-[22px]">{title}</h2>
      {subtitle ? <p className="mt-1 max-w-3xl text-[12.5px] leading-relaxed text-ink-mute">{subtitle}</p> : null}
    </div>
    {action}
  </div>
)

/* --------------------------------------------------------------- buttons */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'copper' | 'danger'
type ButtonSize = 'sm' | 'md'

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-ink text-cream hover:bg-[#1a3a5c] active:bg-[#0f2338] shadow-sm',
  secondary: 'border border-line bg-white text-ink hover:border-ink/25 hover:bg-cream/60',
  ghost: 'text-ink-soft hover:bg-line-soft/70',
  copper: 'bg-copper text-white hover:bg-[#8f5a1f] shadow-sm',
  danger: 'border border-bad/25 bg-white text-bad hover:bg-bad/5',
}

const buttonSizes: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-2.5 text-[12px]',
  md: 'h-10 gap-2 px-4 text-[13px]',
}

export const Button = ({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) => (
  <button
    className={cn(
      'inline-flex items-center justify-center rounded-md font-medium transition disabled:cursor-not-allowed disabled:opacity-50',
      buttonVariants[variant],
      buttonSizes[size],
      className,
    )}
    {...rest}
  >
    {children}
  </button>
)

/* ----------------------------------------------------------------- forms */

export const Field = ({
  label,
  required,
  error,
  hint,
  className,
  children,
}: {
  label: string
  required?: boolean
  error?: string
  hint?: string
  className?: string
  children: ReactNode
}) => (
  <label className={cn('block min-w-0', className)}>
    <span className={cn('label', required && 'label-required')}>{label}</span>
    {children}
    {error ? (
      <span className="mt-1 block text-[11px] leading-snug text-bad">{error}</span>
    ) : hint ? (
      <span className="mt-1 block text-[11px] leading-snug text-ink-mute">{hint}</span>
    ) : null}
  </label>
)

export const Input = ({ className, invalid, ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) => (
  <input className={cn('input', invalid && 'input-error', className)} {...rest} />
)

export const Select = ({ className, invalid, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) => (
  <select className={cn('input cursor-pointer pr-7', invalid && 'input-error', className)} {...rest} />
)

export const Textarea = ({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea className={cn('input min-h-[76px] resize-y leading-relaxed', className)} {...rest} />
)

/* ---------------------------------------------------------------- badges */

const statusStyles: Record<QuoteStatus, string> = {
  draft: 'border-line bg-paper text-ink-soft',
  quoted: 'border-ok/25 bg-[#EFF6F1] text-ok',
  archived: 'border-ink/15 bg-line-soft text-ink-mute',
}

export const StatusBadge = ({ status, dict }: { status: QuoteStatus; dict: Dict }) => (
  <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium', statusStyles[status])}>
    {dict.status[status]}
  </span>
)

export const coverageStyles: Record<CoverageStatus, { chip: string; dot: string }> = {
  included: { chip: 'border-ok/25 bg-[#EFF6F1] text-ok', dot: 'bg-ok' },
  partial: { chip: 'border-warn/30 bg-[#FBF2E4] text-[#8A571F]', dot: 'bg-warn' },
  excluded: { chip: 'border-bad/25 bg-[#FBEFED] text-bad', dot: 'bg-bad' },
}

export const coverageIcon = (status: CoverageStatus): string =>
  status === 'included' ? '✅' : status === 'partial' ? '⚠️' : '❌'

export const CoverageBadge = ({
  status,
  dict,
  short,
}: {
  status: CoverageStatus
  dict: Dict
  short?: boolean
}) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium',
      coverageStyles[status].chip,
    )}
  >
    <span className="text-[9px]">{coverageIcon(status)}</span>
    {short ? dict.coverage[`${status}Short` as 'includedShort' | 'partialShort' | 'excludedShort'] : dict.coverage[status]}
  </span>
)

/* ---------------------------------------------------------------- modal */

export const Modal = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  wide,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) => {
  useEffect(() => {
    if (!open) return
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handler)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handler)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center px-3 py-6 sm:px-6">
      <div className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div
        className={cn(
          'relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-xl border border-line bg-white shadow-lift',
          wide ? 'max-w-5xl' : 'max-w-xl',
        )}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h3 className="font-serif text-lg font-semibold text-ink">{title}</h3>
            {subtitle ? <p className="mt-0.5 text-xs text-ink-mute">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-ink-mute transition hover:bg-line-soft hover:text-ink"
            aria-label="close"
          >
            <IconX size={16} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer ? <div className="border-t border-line bg-cream/40 px-5 py-3">{footer}</div> : null}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------- miscellany */

export const Spinner = ({ className }: { className?: string }) => (
  <span
    className={cn('inline-block h-3.5 w-3.5 animate-spin rounded-full border-[2px] border-current border-t-transparent', className)}
    aria-hidden
  />
)

export const EmptyState = ({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) => (
  <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
    <div className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-cream text-copper">◇</div>
    <div>
      <p className="text-sm font-medium text-ink">{title}</p>
      {hint ? <p className="mt-1 text-xs text-ink-mute">{hint}</p> : null}
    </div>
    {action}
  </div>
)

export const Divider = ({ className }: { className?: string }) => (
  <div className={cn('h-px w-full bg-line', className)} />
)

export const KeyValue = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-line/70 py-1.5 last:border-0">
    <span className="shrink-0 text-[11px] text-ink-mute">{label}</span>
    <span className="min-w-0 break-words text-right text-[12.5px] font-medium text-ink">{value}</span>
  </div>
)
