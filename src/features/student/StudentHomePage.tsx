import { Link } from 'react-router-dom'
import { useStudentSchedule } from './useStudentSessions'
import { ScheduleCard } from '../schedule/ScheduleCalendar'
import type { SessionMode, SessionStatus } from '../../components/ui/Badge'
import { PageHeader } from '../../components/ui/PageHeader'
import { Alert } from '../../components/ui/Alert'
import { CardSkeleton } from '../../components/ui/Skeleton'
import { formatDateWib, toDateStringWib } from '../../lib/time'
import { copy } from '../../lib/copy'
import { formatGroupLabel, sessionTags } from '../../lib/labels'
import type { StudentSessionItem } from './useStudentSessions'

function toItem(s: StudentSessionItem) {
  return {
    id: s.id,
    tanggal: s.tanggal,
    mulai_at: s.mulai_at,
    selesai_at: s.selesai_at,
    mode: s.mode as SessionMode,
    status: s.status as SessionStatus,
    title: s.classes?.courses?.nama ?? 'Mata Kuliah',
    subtitle: `Kelas ${formatGroupLabel(s.classes?.student_groups)} · ${copy.dosen.pertemuanLabel(
      s.pertemuan_ke,
      s.classes?.jumlah_pertemuan ?? s.pertemuan_ke
    )}`,
    meta: [
      s.ruangan ? `${copy.lokasi.ruangan}: ${s.ruangan}` : null,
      s.classes?.profiles?.nama ? `Dosen: ${s.classes.profiles.nama}` : null,
    ]
      .filter(Boolean)
      .join(' · ') || undefined,
    tags: sessionTags(s),
    href: `/mahasiswa/sesi/${s.id}`,
  }
}

export function StudentHomePage() {
  const { data: sessions, isLoading, isOnline, lastUpdated } = useStudentSchedule()
  const todayWib = toDateStringWib(new Date())
  const todaySessions = sessions?.filter((s) => s.tanggal === todayWib) ?? []
  // Sesi berikutnya setelah hari ini (maks. 3) agar beranda tetap informatif.
  const upcoming = (sessions ?? []).filter((s) => s.tanggal > todayWib && s.status !== 'dibatalkan').slice(0, 3)

  return (
    <div className="space-y-5">
      {!isOnline && lastUpdated && <Alert variant="warning">{copy.offline.banner(lastUpdated)}</Alert>}

      <PageHeader
        title={copy.mahasiswa.jadwalHariIni}
        description={formatDateWib(new Date())}
      />

      {isLoading && !sessions ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : todaySessions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
          {copy.mahasiswa.tidakAdaKuliahHariIni}
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {todaySessions.map((s) => (
            <ScheduleCard key={s.id} item={toItem(s)} />
          ))}
        </div>
      )}

      {upcoming.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-neutral-900">Kuliah Berikutnya</h2>
            <Link
              to="/mahasiswa/jadwal"
              className="inline-flex min-h-11 items-center text-sm font-medium text-neutral-700 underline underline-offset-4 hover:text-neutral-900"
            >
              Lihat jadwal
            </Link>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {upcoming.map((s) => (
              <ScheduleCard key={s.id} item={toItem(s)} showDate />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
