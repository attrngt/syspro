import type { ReactNode } from 'react'
import { copy } from '../lib/copy'

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-neutral-50 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-neutral-900 text-lg font-bold text-white">
            S
          </span>
          <div className="mt-3 text-sm font-semibold tracking-tight text-neutral-900">{copy.app.nama}</div>
          <div className="text-xs text-neutral-500">{copy.app.subjudul}</div>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-7">
          <h1 className="text-xl font-bold tracking-tight text-neutral-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-neutral-500">{subtitle}</p>}
          {children}
          {footer && <div className="mt-6 border-t border-neutral-100 pt-4 text-sm">{footer}</div>}
        </div>
      </div>
    </main>
  )
}

export const authInputClass =
  'mt-1.5 w-full min-h-11 rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 placeholder:text-neutral-400 transition-colors focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-200'

export const authButtonClass =
  'w-full min-h-11 rounded-lg bg-neutral-900 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50'
