import { useMemo } from 'react'
import { useStudentSchedule } from './useStudentSessions'
import { ScheduleCalendar, type ScheduleItem } from '../schedule/ScheduleCalendar'
import { PageHeader } from '../../components/ui/PageHeader'
import { Alert } from '../../components/ui/Alert'
import { CardSkeleton } from '../../components/ui/Skeleton'
import type { SessionMode, SessionStatus } from '../../components/ui/Badge'
import { copy } from '../../lib/copy'
import { formatGroupLabel, sessionTags } from '../../lib/labels'

export function StudentSchedulePage() {
  const { data: sessions, isLoading, isOnline, lastUpdated } = useStudentSchedule()

  const items = useMemo<ScheduleItem[]>(
    () =>
      (sessions ?? []).map((s) => ({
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
        meta: s.ruangan ? `${copy.lokasi.ruangan}: ${s.ruangan}` : undefined,
        tags: sessionTags(s),
        href: `/mahasiswa/sesi/${s.id}`,
      })),
    [sessions]
  )

  return (
    <div className="space-y-5">
      {!isOnline && lastUpdated && <Alert variant="warning">{copy.offline.banner(lastUpdated)}</Alert>}

      <PageHeader title={copy.mahasiswa.seluruhJadwal} description="Jadwal kuliah kelompok Anda selama satu semester." />

      {isLoading && !sessions ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <ScheduleCalendar items={items} emptyText="Belum ada jadwal kuliah untuk kelompok Anda." />
      )}
    </div>
  )
}
