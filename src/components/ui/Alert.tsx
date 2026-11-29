import type { ReactNode } from 'react'

const STYLES = {
  success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  error: 'bg-rose-50 border-rose-200 text-rose-800',
  warning: 'bg-amber-50 border-amber-200 text-amber-900',
  info: 'bg-neutral-50 border-neutral-200 text-neutral-800',
} as const

export function Alert({
  variant = 'info',
  children,
  onClose,
  className = '',
}: {
  variant?: keyof typeof STYLES
  children: ReactNode
  onClose?: () => void
  className?: string
}) {
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${STYLES[variant]} ${className}`}
    >
      <div className="min-w-0 flex-1 break-words">{children}</div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="-my-1 -mr-2 grid h-8 w-8 shrink-0 place-items-center rounded-md opacity-60 hover:opacity-100"
          aria-label="Tutup pesan"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  )
}
