import { Suspense } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useSession } from '../features/auth/useSession'
import { useNotifications } from '../features/notifications/usePushSubscription'
import { copy } from '../lib/copy'
import { CardSkeleton } from '../components/ui/Skeleton'
import { Icon, type IconName } from '../components/ui/Icon'
import { OfflineBanner } from './OfflineBanner'

interface NavItem {
  label: string
  path: string
  icon: IconName
  badge?: number
}

function isActive(pathname: string, path: string, basePath: string) {
  if (path === basePath) return pathname === basePath
  // Detail sesi dianggap bagian dari menu Jadwal.
  if (path === `${basePath}/jadwal` && pathname.startsWith(`${basePath}/sesi/`)) return true
  return pathname === path || pathname.startsWith(path + '/')
}

export function AppShell() {
  const { profile, signOut } = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const { data: notifications } = useNotifications()
  const unread = (notifications ?? []).filter((n) => !n.read_at).length

  const isDosen = profile?.role === 'dosen'
  const basePath = isDosen ? '/dosen' : '/mahasiswa'
  const roleLabel = isDosen ? 'Dosen' : 'Mahasiswa'

  const navItems: NavItem[] = [
    { label: 'Hari Ini', path: basePath, icon: 'home' },
    { label: 'Jadwal', path: `${basePath}/jadwal`, icon: 'calendar' },
    ...(isDosen ? [{ label: 'Tagihan', path: `${basePath}/tagihan`, icon: 'clipboard' as const }] : []),
    { label: 'Notifikasi', path: `${basePath}/notifikasi`, icon: 'bell', badge: unread },
    { label: 'Profil', path: '/profil', icon: 'user' },
  ]

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="min-h-dvh bg-neutral-50 text-neutral-900">
      <OfflineBanner />

      <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6 md:h-16">
          <Link to={basePath} className="flex min-w-0 items-center gap-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-neutral-900 text-sm font-bold text-white">
              S
            </span>
            <span className="text-base font-bold tracking-tight">{copy.app.nama}</span>
            <span className="hidden rounded-md bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold text-neutral-600 sm:inline">
              {roleLabel}
            </span>
          </Link>

          {/* Navigasi desktop */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigasi utama">
            {navItems.map((item) => {
              const active = isActive(location.pathname, item.path, basePath)
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={`relative inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors ${
                    active ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                  }`}
                >
                  <Icon name={item.icon} className="h-4 w-4" />
                  {item.label}
                  {!!item.badge && (
                    <span className="ml-0.5 min-w-5 rounded-full bg-rose-600 px-1.5 text-center text-[11px] font-bold leading-5 text-white">
                      {item.badge > 9 ? '9+' : item.badge}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>

          <div className="flex min-w-0 items-center gap-2">
            <span className="hidden max-w-[180px] truncate text-sm font-medium text-neutral-700 lg:inline">
              {profile?.nama}
            </span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-neutral-300 px-3 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100"
              aria-label={copy.nav.keluar}
            >
              <Icon name="logout" className="h-4 w-4" />
              <span className="hidden sm:inline">{copy.nav.keluar}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 lg:pb-10 md:pt-6">
        <Suspense fallback={<CardSkeleton />}>
            <Outlet />
          </Suspense>
      </main>

      {/* Navigasi bawah (mobile) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Navigasi utama"
      >
        <div className="mx-auto flex max-w-md">
          {navItems.map((item) => {
            const active = isActive(location.pathname, item.path, basePath)
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  active ? 'text-neutral-950' : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                {active && <span className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-neutral-900" />}
                <span className="relative">
                  <Icon name={item.icon} className="h-[22px] w-[22px]" strokeWidth={active ? 2.2 : 1.8} />
                  {!!item.badge && (
                    <span className="absolute -right-2 -top-1 min-w-4 rounded-full bg-rose-600 px-1 text-center text-[10px] font-bold leading-4 text-white">
                      {item.badge > 9 ? '9+' : item.badge}
                    </span>
                  )}
                </span>
                <span className={active ? 'font-semibold' : ''}>{item.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
