import { useEffect } from 'react'
import { X, ChevronDown } from 'lucide-react'

const cx = (...c) => c.filter(Boolean).join(' ')

const BUTTON_VARIANTS = {
  default: 'bg-slate-900 text-white hover:bg-slate-800',
  outline: 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-900',
  ghost: 'hover:bg-slate-100 text-slate-700',
}
const BUTTON_SIZES = {
  default: 'h-10 px-4 py-2 text-sm',
  sm: 'h-9 px-3 text-sm',
  lg: 'h-11 px-8 text-base',
  icon: 'h-10 w-10',
}

export function Button({ variant = 'default', size = 'default', className, ...props }) {
  return (
    <button
      className={cx(
        'inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap',
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className,
      )}
      {...props}
    />
  )
}

export function Badge({ variant, className, ...props }) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold capitalize',
        variant === 'outline' ? 'border' : 'border border-transparent',
        className,
      )}
      {...props}
    />
  )
}

export function Card({ className, ...props }) {
  return <div className={cx('rounded-xl border border-slate-200 bg-white shadow-sm', className)} {...props} />
}
export function CardHeader({ className, ...props }) {
  return <div className={cx('flex flex-col space-y-1.5 p-6', className)} {...props} />
}
export function CardTitle({ className, ...props }) {
  return <h3 className={cx('font-semibold leading-none tracking-tight', className)} {...props} />
}
export function CardContent({ className, ...props }) {
  return <div className={cx('p-6 pt-0', className)} {...props} />
}

const FIELD =
  'w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-400/30 focus:border-teal-400'

export function Input({ className, ...props }) {
  return <input className={cx(FIELD, 'h-10', className)} {...props} />
}
export function Textarea({ className, ...props }) {
  return <textarea className={cx(FIELD, 'min-h-[80px]', className)} {...props} />
}
export function Label({ className, ...props }) {
  return <label className={cx('text-sm font-medium leading-none text-slate-900 block', className)} {...props} />
}

export function Select({ value, onChange, options, className }) {
  return (
    <div className={cx('relative', className)}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cx(FIELD, 'h-10 appearance-none pr-9 cursor-pointer h-full')}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
    </div>
  )
}

export function Dialog({ open, onClose, title, className, children }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={cx('relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-lg bg-white p-6 shadow-lg', className)}
      >
        <button onClick={onClose} className="absolute right-4 top-4 text-slate-500 hover:text-slate-900" aria-label="Close">
          <X className="w-4 h-4" />
        </button>
        {title && <h2 className="text-lg font-semibold mb-4 pr-6">{title}</h2>}
        {children}
      </div>
    </div>
  )
}

export function ConfirmDialog({ open, onClose, onConfirm, title, description, confirmLabel = 'Delete' }) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <p className="text-sm text-slate-500 mb-6">{description}</p>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          className="bg-red-600 hover:bg-red-700"
          onClick={() => {
            onConfirm()
            onClose()
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  )
}

export function Tabs({ value, onChange, tabs, className }) {
  return (
    <div className={cx('inline-flex h-10 items-center rounded-md bg-slate-100 p-1 text-slate-500 flex-wrap h-auto', className)}>
      {tabs.map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={cx(
            'inline-flex items-center justify-center rounded-sm px-3 py-1.5 text-sm font-medium transition-all',
            value === t.value ? 'bg-white text-slate-900 shadow-sm' : 'hover:text-slate-700',
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}

export function Spinner({ className }) {
  return (
    <svg className={cx('animate-spin text-teal-500', className || 'w-8 h-8')} viewBox="0 0 24 24" fill="none">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Spinner />
    </div>
  )
}
