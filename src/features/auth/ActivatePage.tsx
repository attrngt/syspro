import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { z } from 'zod'
import { copy } from '../../lib/copy'
import { useSession, useActivateMember, getHomeRouteByRole } from './useSession'
import { AuthLayout, authInputClass, authButtonClass } from '../../layouts/AuthLayout'

const KodeSchema = z.string().regex(/^[0-9]{10}$/)
const PasswordSchema = z.string().min(8)

export function ActivatePage() {
  const { profile, loading } = useSession()
  const activateMutation = useActivateMember()
  const [step, setStep] = useState<1 | 2>(1)
  const [kode, setKode] = useState('')
  const [password, setPassword] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  if (!loading && profile) {
    return <Navigate to={getHomeRouteByRole(profile.role)} replace />
  }

  function handleNextStep(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    if (!KodeSchema.safeParse(kode).success) {
      setFormError(copy.aktivasi.gagal)
      return
    }
    setStep(2)
  }

  function handleActivate(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    if (!PasswordSchema.safeParse(password).success) {
      setFormError(copy.aktivasi.gagal)
      return
    }

    activateMutation.mutate(
      { kode, password },
      {
        onError: () => setFormError(copy.aktivasi.gagal),
      }
    )
  }

  return (
    <AuthLayout
      title={copy.aktivasi.judul}
      subtitle={step === 1 ? copy.aktivasi.langkah1 : copy.aktivasi.langkah2}
      footer={
        <Link to="/login" className="inline-flex min-h-11 items-center font-medium text-neutral-900 underline underline-offset-4">
          {copy.auth.kembaliLogin}
        </Link>
      }
    >
      <div className="mt-4 flex gap-1.5" aria-hidden="true">
        <span className="h-1 flex-1 rounded-full bg-neutral-900" />
        <span className={`h-1 flex-1 rounded-full ${step === 2 ? 'bg-neutral-900' : 'bg-neutral-200'}`} />
      </div>

      {step === 1 ? (
        <form onSubmit={handleNextStep} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="kode" className="block text-sm font-medium text-neutral-800">
              {copy.auth.kodeLabel}
            </label>
            <input
              id="kode"
              type="text"
              inputMode="numeric"
              autoComplete="username"
              maxLength={10}
              placeholder="10 digit angka"
              value={kode}
              onChange={(e) => setKode(e.target.value.replace(/\D/g, ''))}
              className={`${authInputClass} font-mono tracking-wider`}
              required
            />
          </div>

          {formError && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800">
              {formError}
            </p>
          )}

          <button type="submit" className={authButtonClass}>
            {copy.aktivasi.cekKodeBtn}
          </button>
        </form>
      ) : (
        <form onSubmit={handleActivate} className="mt-6 space-y-4" noValidate>
          <div className="flex items-center justify-between rounded-lg bg-neutral-50 px-3 py-2 text-sm text-neutral-600">
            <span>
              Kode: <span className="font-mono font-semibold text-neutral-900">{kode}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setStep(1)
                setFormError(null)
              }}
              className="min-h-9 px-2 text-xs font-medium text-neutral-700 underline underline-offset-4"
            >
              Ubah
            </button>
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-neutral-800">
              Buat Password (minimal 8 karakter)
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={authInputClass}
              required
            />
          </div>

          {formError && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800">
              {formError}
            </p>
          )}

          <button type="submit" disabled={activateMutation.isPending} className={authButtonClass}>
            {activateMutation.isPending ? 'Memproses...' : copy.aktivasi.aktivasiBtn}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
