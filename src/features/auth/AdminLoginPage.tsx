import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { z } from 'zod'
import { copy } from '../../lib/copy'
import { useSession, useAdminLogin, getHomeRouteByRole } from './useSession'
import { AuthLayout, authInputClass, authButtonClass } from '../../layouts/AuthLayout'

const AdminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

export function AdminLoginPage() {
  const { profile, loading } = useSession()
  const adminLoginMutation = useAdminLogin()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  if (!loading && profile) {
    return <Navigate to={getHomeRouteByRole(profile.role)} replace />
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setFormError(null)

    const parsed = AdminLoginSchema.safeParse({ email, password })
    if (!parsed.success) {
      setFormError(copy.auth.gagalLoginAdmin)
      return
    }

    adminLoginMutation.mutate(parsed.data, {
      onError: () => setFormError(copy.auth.gagalLoginAdmin),
    })
  }

  return (
    <AuthLayout title={copy.auth.adminLoginJudul} subtitle="Khusus admin program studi.">
      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-neutral-800">
            {copy.auth.emailLabel}
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={authInputClass}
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

        <button type="submit" disabled={adminLoginMutation.isPending} className={authButtonClass}>
          {adminLoginMutation.isPending ? 'Memproses...' : copy.auth.masukBtn}
        </button>
      </form>
    </AuthLayout>
  )
}
