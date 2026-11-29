import { useMemo } from 'react'
import { useLecturerScheduleSessions } from './useLecturerSessions'
import { ScheduleCalendar, type ScheduleItem } from '../schedule/ScheduleCalendar'
import { PageHeader } from '../../components/ui/PageHeader'
import { CardSkeleton } from '../../components/ui/Skeleton'
import { copy } from '../../lib/copy'
import { formatGroupLabel, sessionTags } from '../../lib/labels'

export function LecturerSchedulePage() {
  const { data: sessions, isLoading } = useLecturerScheduleSessions()

  const items = useMemo<ScheduleItem[]>(
    () =>
      (sessions ?? []).map((s) => ({
        id: s.id,
        tanggal: s.tanggal,
        mulai_at: s.mulai_at,
        selesai_at: s.selesai_at,
        mode: s.mode,
        status: s.status,
        title: s.classes?.courses?.nama ?? 'Mata Kuliah',
        subtitle: `${copy.dosen.kelasLabel(formatGroupLabel(s.classes?.student_groups))} · ${copy.dosen.pertemuanLabel(
          s.pertemuan_ke,
          s.classes?.jumlah_pertemuan ?? s.pertemuan_ke
        )}`,
        meta: s.ruangan ? `${copy.lokasi.ruangan}: ${s.ruangan}` : undefined,
        tags: sessionTags(s),
        href: `/dosen/sesi/${s.id}`,
      })),
    [sessions]
  )

  return (
    <div className="space-y-5">
      <PageHeader title="Jadwal Mengajar" description="Seluruh pertemuan kelas yang Anda ampu, untuk semua kelompok." />
      {isLoading ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <ScheduleCalendar items={items} emptyText="Belum ada sesi mengajar." />
      )}
    </div>
  )
}
