import { Suspense, useEffect, useState } from 'react'
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useSession } from '../features/auth/useSession'
import { copy } from '../lib/copy'
import { CardSkeleton } from '../components/ui/Skeleton'
import { Icon, type IconName } from '../components/ui/Icon'
import { OfflineBanner } from './OfflineBanner'

const navItems: Array<{ label: string; path: string; icon: IconName }> = [
  { label: 'Ringkasan', path: '/admin', icon: 'chart' },
  { label: 'Semester', path: '/admin/semester', icon: 'calendar' },
  { label: 'Angkatan & Kelompok', path: '/admin/angkatan', icon: 'users' },
  { label: 'Mata Kuliah', path: '/admin/mata-kuliah', icon: 'book' },
  { label: 'Kelas & Jadwal', path: '/admin/kelas', icon: 'grid' },
  { label: 'Anggota', path: '/admin/anggota', icon: 'idcard' },
  { label: 'Hari Libur', path: '/admin/libur', icon: 'sun' },
  { label: 'Pantau Sesi', path: '/admin/sesi', icon: 'monitor' },
  { label: 'Tagihan Pengganti', path: '/admin/tagihan', icon: 'refresh' },
  { label: 'Log Admin', path: '/admin/log', icon: 'list' },
  { label: 'Profil', path: '/profil', icon: 'user' },
]

function isActive(pathname: string, path: string) {
  if (path === '/admin') return pathname === '/admin'
  return pathname === path || pathname.startsWith(path + '/')
}

export function AdminLayout() {
  const { profile, signOut } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  // Drawer terbuka hanya untuk rute saat dibuka, sehingga otomatis tertutup saat berpindah halaman.
  const [drawerPath, setDrawerPath] = useState<string | null>(null)
  const drawerOpen = drawerPath === location.pathname
  const setDrawerOpen = (open: boolean) => setDrawerPath(open ? location.pathname : null)

  // Kunci scroll body saat drawer terbuka & dukung tombol Escape.
  useEffect(() => {
    if (!drawerOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerPath(null)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [drawerOpen])

  async function handleSignOut() {
    await signOut()
    navigate('/admin/login')
  }

  const current = navItems.find((i) => isActive(location.pathname, i.path))

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-neutral-200 px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-neutral-900 text-sm font-bold text-white">
              S
            </span>
            <span className="text-base font-bold tracking-tight text-neutral-900">
              {copy.app.nama} <span className="font-medium text-neutral-500">Admin</span>
            </span>
          </div>
          <p className="mt-2 truncate text-xs text-neutral-500">
            Masuk sebagai <span className="font-medium text-neutral-700">{profile?.nama}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="grid h-11 w-11 place-items-center rounded-lg text-neutral-500 hover:bg-neutral-100 lg:hidden"
          aria-label="Tutup menu"
        >
          <Icon name="x" />
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto p-3" aria-label="Navigasi admin">
        {navItems.map((item) => {
          const active = isActive(location.pathname, item.path)
          return (
            <Link
              key={item.path}
              to={item.path}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                active
                  ? 'bg-neutral-900 text-white'
                  : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900'
              }`}
            >
              <Icon name={item.icon} className="h-[18px] w-[18px] shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="border-t border-neutral-200 p-3">
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-neutral-700 transition-colors hover:bg-rose-50 hover:text-rose-700"
        >
          <Icon name="logout" className="h-[18px] w-[18px]" />
          {copy.nav.keluar}
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh bg-neutral-50 text-neutral-900">
      <OfflineBanner />

      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-neutral-200 bg-white lg:block">
        {sidebar}
      </aside>

      {/* Drawer mobile/tablet */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu admin">
          <div
            className="absolute inset-0 bg-neutral-900/50"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-white shadow-xl">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        {/* Top bar mobile/tablet */}
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-neutral-200 bg-white/95 px-2 py-2 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="grid h-11 w-11 place-items-center rounded-lg text-neutral-700 hover:bg-neutral-100"
            aria-label="Buka menu"
            aria-expanded={drawerOpen}
          >
            <Icon name="menu" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
              {copy.app.nama} Admin
            </div>
            <div className="truncate text-sm font-semibold text-neutral-900">{current?.label ?? ''}</div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          <Suspense fallback={<CardSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
