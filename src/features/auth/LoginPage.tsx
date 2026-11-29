import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { z } from 'zod'
import { copy } from '../../lib/copy'
import { useSession, useMemberLogin, getHomeRouteByRole } from './useSession'
import { AuthLayout, authInputClass, authButtonClass } from '../../layouts/AuthLayout'

const LoginSchema = z.object({
  kode: z.string().regex(/^[0-9]{10}$/),
  password: z.string().min(8),
})

export function LoginPage() {
  const { profile, loading } = useSession()
  const loginMutation = useMemberLogin()
  const [kode, setKode] = useState('')
  const [password, setPassword] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  if (!loading && profile) {
    return <Navigate to={getHomeRouteByRole(profile.role)} replace />
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setFormError(null)

    const parsed = LoginSchema.safeParse({ kode, password })
    if (!parsed.success) {
      setFormError(copy.auth.gagalGenerik)
      return
    }

    loginMutation.mutate(parsed.data, {
      onError: () => setFormError(copy.auth.gagalGenerik),
    })
  }

  return (
    <AuthLayout
      title={copy.auth.loginJudul}
      subtitle="Masuk dengan kode anggota dan password Anda."
      footer={
        <Link to="/aktivasi" className="inline-flex min-h-11 items-center font-medium text-neutral-900 underline underline-offset-4">
          {copy.auth.aktivasiLink}
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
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

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-neutral-800">
            {copy.auth.passwordLabel}
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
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

        <button type="submit" disabled={loginMutation.isPending} className={authButtonClass}>
          {loginMutation.isPending ? 'Memproses...' : copy.auth.masukBtn}
        </button>
      </form>
    </AuthLayout>
  )
}
