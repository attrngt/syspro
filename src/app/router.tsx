import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { RequireAuth } from './guards/RequireAuth'
import { RequireRole } from './guards/RequireRole'
import { GuestOnly } from './guards/GuestOnly'
import { LoginPage } from '../features/auth/LoginPage'
import { ActivatePage } from '../features/auth/ActivatePage'
import { AdminLoginPage } from '../features/auth/AdminLoginPage'
import { AdminLayout } from '../layouts/AdminLayout'
import { AppShell } from '../layouts/AppShell'
const AdminHomePage = lazy(() => import('../features/admin/AdminHomePage').then((m) => ({ default: m.AdminHomePage })))
const SemestersPage = lazy(() => import('../features/admin/semesters/SemestersPage').then((m) => ({ default: m.SemestersPage })))
const CohortsPage = lazy(() => import('../features/admin/cohorts/CohortsPage').then((m) => ({ default: m.CohortsPage })))
const CoursesPage = lazy(() => import('../features/admin/courses/CoursesPage').then((m) => ({ default: m.CoursesPage })))
const ClassesPage = lazy(() => import('../features/admin/classes/ClassesPage').then((m) => ({ default: m.ClassesPage })))
const MembersPage = lazy(() => import('../features/admin/members/MembersPage').then((m) => ({ default: m.MembersPage })))
const HolidaysPage = lazy(() => import('../features/admin/holidays/HolidaysPage').then((m) => ({ default: m.HolidaysPage })))
const SessionsAdminPage = lazy(() => import('../features/admin/sessions/SessionsAdminPage').then((m) => ({ default: m.SessionsAdminPage })))
const AdminTagihanPage = lazy(() => import('../features/admin/tagihan/AdminTagihanPage').then((m) => ({ default: m.AdminTagihanPage })))
const AdminLogsPage = lazy(() => import('../features/admin/logs/AdminLogsPage').then((m) => ({ default: m.AdminLogsPage })))
const LecturerHomePage = lazy(() => import('../features/lecturer/LecturerHomePage').then((m) => ({ default: m.LecturerHomePage })))
const LecturerSchedulePage = lazy(() => import('../features/lecturer/LecturerSchedulePage').then((m) => ({ default: m.LecturerSchedulePage })))
const SessionConfirmPage = lazy(() => import('../features/lecturer/SessionConfirmPage').then((m) => ({ default: m.SessionConfirmPage })))
const LecturerTagihanPage = lazy(() => import('../features/lecturer/LecturerTagihanPage').then((m) => ({ default: m.LecturerTagihanPage })))
const StudentHomePage = lazy(() => import('../features/student/StudentHomePage').then((m) => ({ default: m.StudentHomePage })))
const StudentSchedulePage = lazy(() => import('../features/student/StudentSchedulePage').then((m) => ({ default: m.StudentSchedulePage })))
const StudentSessionPage = lazy(() => import('../features/student/StudentSessionPage').then((m) => ({ default: m.StudentSessionPage })))
const NotificationListPage = lazy(() => import('../features/notifications/NotificationListPage').then((m) => ({ default: m.NotificationListPage })))
const ProfilePage = lazy(() => import('../features/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })))
import { useSession, getHomeRouteByRole } from '../features/auth/useSession'
import { ReloadPrompt } from '../components/pwa/ReloadPrompt'

function PageFallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center text-sm text-neutral-500" role="status">
      Memuat...
    </div>
  )
}

function ProfileShell() {
  const { profile } = useSession()
  return profile?.role === 'admin' ? <AdminLayout /> : <AppShell />
}

function RootRedirect() {
  const { profile, loading } = useSession()
  if (loading) return null
  if (!profile) return <Navigate to="/login" replace />
  return <Navigate to={getHomeRouteByRole(profile.role)} replace />
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <ReloadPrompt />
      <Suspense fallback={<PageFallback />}>
      <Routes>
        {/* Rute Publik Terlindungi Tamu (GuestOnly) */}
        <Route
          path="/login"
          element={
            <GuestOnly>
              <LoginPage />
            </GuestOnly>
          }
        />
        <Route
          path="/aktivasi"
          element={
            <GuestOnly>
              <ActivatePage />
            </GuestOnly>
          }
        />
        <Route
          path="/admin/login"
          element={
            <GuestOnly>
              <AdminLoginPage />
            </GuestOnly>
          }
        />

        {/* Rute Terlindungi (Semua Pengguna Terotentikasi) */}
        <Route element={<RequireAuth />}>
          <Route path="/" element={<RootRedirect />} />

          {/* Rute Bersama Profil di dalam AppShell */}
          <Route element={<ProfileShell />}>
            <Route path="/profil" element={<ProfilePage />} />
          </Route>

          {/* Rute Dosen */}
          <Route element={<RequireRole role="dosen" />}>
            <Route path="/dosen" element={<AppShell />}>
              <Route index element={<LecturerHomePage />} />
              <Route path="jadwal" element={<LecturerSchedulePage />} />
              <Route path="sesi/:id" element={<SessionConfirmPage />} />
              <Route path="tagihan" element={<LecturerTagihanPage />} />
              <Route path="notifikasi" element={<NotificationListPage />} />
            </Route>
          </Route>

          {/* Rute Mahasiswa */}
          <Route element={<RequireRole role="mahasiswa" />}>
            <Route path="/mahasiswa" element={<AppShell />}>
              <Route index element={<StudentHomePage />} />
              <Route path="jadwal" element={<StudentSchedulePage />} />
              <Route path="sesi/:id" element={<StudentSessionPage />} />
              <Route path="notifikasi" element={<NotificationListPage />} />
            </Route>
          </Route>

          {/* Rute Admin */}
          <Route element={<RequireRole role="admin" />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminHomePage />} />
              <Route path="semester" element={<SemestersPage />} />
              <Route path="angkatan" element={<CohortsPage />} />
              <Route path="mata-kuliah" element={<CoursesPage />} />
              <Route path="kelas" element={<ClassesPage />} />
              <Route path="anggota" element={<MembersPage />} />
              <Route path="libur" element={<HolidaysPage />} />
              <Route path="sesi" element={<SessionsAdminPage />} />
              <Route path="tagihan" element={<AdminTagihanPage />} />
              <Route path="log" element={<AdminLogsPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  )
}