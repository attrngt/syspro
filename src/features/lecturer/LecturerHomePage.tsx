import { Link } from 'react-router-dom'
import { useLecturerTodaySessions, useLecturerTagihan } from './useLecturerSessions'
import { ModeBadge } from '../../components/ui/Badge'
import { Icon } from '../../components/ui/Icon'
import { PageHeader } from '../../components/ui/PageHeader'
import { CardSkeleton } from '../../components/ui/Skeleton'
import { formatDateWib, formatTimeWib } from '../../lib/time'
import { copy } from '../../lib/copy'
import { formatGroupLabel, sessionTags } from '../../lib/labels'

export function LecturerHomePage() {
  const { data: sessions, isLoading: sessionsLoading } = useLecturerTodaySessions()
  const { data: tagihanList } = useLecturerTagihan()
  const now = new Date()

  const pendingTagihan = (tagihanList ?? []).filter((t) => t.status === 'menunggu' || t.status === 'diajukan')
  const waitingCount = (sessions ?? []).filter(
    (s) => s.mode === null && s.status === 'menunggu' && new Date(s.mulai_at) > now
  ).length

  return (
    <div className="space-y-5">
      <PageHeader
        title={copy.dosen.sesiHariIni}
        description={
          <>
            {formatDateWib(now)}
            {waitingCount > 0 && (
              <span className="ml-2 font-medium text-amber-700">· {waitingCount} menunggu konfirmasi</span>
            )}
          </>
        }
      />

      {/* Kartu Tagihan Kelas Pengganti di atas daftar jika ada (PRD A.1.11) */}
      {pendingTagihan.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <div className="text-sm font-semibold text-amber-900">{copy.dosen.tagihanPerhatian}</div>
              <p className="mt-0.5 text-xs text-amber-800">
                Terdapat {pendingTagihan.length} sesi perkuliahan yang perlu diajukan kelas penggantinya.
              </p>
            </div>
          </div>
          <Link
            to="/dosen/tagihan"
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-amber-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-amber-700"
          >
            {copy.dosen.ajukanJadwalBtn}
          </Link>
        </div>
      )}

      {sessionsLoading ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : !sessions || sessions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
          {copy.dosen.tidakAdaSesiHariIni}
          <div className="mt-3">
            <Link to="/dosen/jadwal" className="inline-flex min-h-11 items-center font-medium text-neutral-900 underline underline-offset-4">
              Lihat jadwal mengajar
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {sessions.map((s) => {
            const cls = s.classes
            const nTotal = cls?.jumlah_pertemuan ?? s.pertemuan_ke
            const started = new Date(s.mulai_at) <= now
            const locked = started || s.status === 'dibatalkan' || s.status === 'selesai'
            const needsConfirm = !locked && s.mode === null
            const tags = sessionTags(s)

            return (
              <div
                key={s.id}
                className={`flex flex-col gap-3 rounded-xl border bg-white p-4 ${
                  needsConfirm ? 'border-amber-300' : 'border-neutral-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="font-mono text-sm font-semibold text-neutral-900">
                    {formatTimeWib(s.mulai_at)} – {formatTimeWib(s.selesai_at)} WIB
                  </div>
                  <ModeBadge mode={s.mode} status={s.status} />
                </div>

                <div>
                  <div className={`font-semibold leading-snug text-neutral-900 ${s.status === 'dibatalkan' ? 'line-through text-neutral-500' : ''}`}>
                    {cls?.courses?.nama ?? 'Mata Kuliah'}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-600">
                    <span className="font-medium text-neutral-800">
                      {copy.dosen.kelasLabel(formatGroupLabel(cls?.student_groups))}
                    </span>
                    <span className="text-neutral-300">•</span>
                    <span>{copy.dosen.pertemuanLabel(s.pertemuan_ke, nTotal)}</span>
                    {tags.map((t) => (
                      <span key={t} className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-800">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {(s.ruangan || s.link_online) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-neutral-50 px-3 py-2 text-xs">
                    <span className="flex items-center gap-1.5 text-neutral-700">
                      <Icon name="pin" className="h-3.5 w-3.5 text-neutral-400" />
                      {s.ruangan || 'Online'}
                    </span>
                    {s.link_online && (
                      <a
                        href={s.link_online}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 items-center gap-1 font-semibold text-status-online hover:underline"
                      >
                        {copy.lokasi.bukaLink}
                        <Icon name="external" className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                )}

                <Link
                  to={`/dosen/sesi/${s.id}`}
                  className={`mt-auto inline-flex min-h-11 w-full items-center justify-center rounded-lg text-sm font-semibold transition-colors ${
                    locked
                      ? 'border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50'
                      : 'bg-neutral-900 text-white hover:bg-neutral-800'
                  }`}
                >
                  {locked ? 'Lihat Detail' : s.mode === null ? 'Konfirmasi Mode' : 'Ubah Mode / Detail'}
                </Link>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
