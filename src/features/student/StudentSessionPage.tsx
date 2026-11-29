import { useParams } from 'react-router-dom'
import { useSessionDetail } from '../lecturer/useLecturerSessions'
import { BackLink, ConfirmationHistory, SessionInfoCard } from '../schedule/SessionDetailParts'
import { Alert } from '../../components/ui/Alert'
import { CardSkeleton } from '../../components/ui/Skeleton'
import { copy } from '../../lib/copy'

export function StudentSessionPage() {
  const { id } = useParams<{ id: string }>()
  const { data: session, isLoading, error } = useSessionDetail(id)

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <BackLink to="/mahasiswa/jadwal">Kembali ke Jadwal</BackLink>
        <h1 className="mt-1 text-xl font-bold tracking-tight text-neutral-900 sm:text-2xl">Detail Pertemuan</h1>
      </div>

      {isLoading ? (
        <CardSkeleton />
      ) : error || !session ? (
        <Alert variant="error">Sesi tidak ditemukan.</Alert>
      ) : (
        <>
          {session.status === 'dibatalkan' && (
            <Alert variant="error">{copy.mahasiswa.dibatalkanKeterangan(session.cancel_reason ?? undefined)}</Alert>
          )}
          <SessionInfoCard session={session} />
          <ConfirmationHistory session={session} />
        </>
      )}
    </div>
  )
}
