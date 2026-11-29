import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { useSessionDetail, useSetSessionMode } from './useLecturerSessions'
import { ModeSelector, type SelectableMode } from './ModeSelector'
import { BackLink, ConfirmationHistory, SessionInfoCard } from '../schedule/SessionDetailParts'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { CardSkeleton } from '../../components/ui/Skeleton'
import { copy } from '../../lib/copy'
import { mapErrorMessage } from '../../lib/errors'
import { useIsOnline } from '../../lib/useIsOnline'

export function SessionConfirmPage() {
  const { id } = useParams<{ id: string }>()
  const { data: session, isLoading, error } = useSessionDetail(id)
  const setModeMutation = useSetSessionMode()
  const isOnline = useIsOnline()

  const [selectedMode, setSelectedMode] = useState<SelectableMode | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [confirmTidakAda, setConfirmTidakAda] = useState(false)

  const header = (
    <div>
      <BackLink to="/dosen">Kembali ke Beranda</BackLink>
      <h1 className="mt-1 text-xl font-bold tracking-tight text-neutral-900 sm:text-2xl">{copy.konfirmasi.judul}</h1>
    </div>
  )

  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        {header}
        <CardSkeleton />
      </div>
    )
  }

  if (error || !session) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        {header}
        <Alert variant="error">Sesi tidak ditemukan.</Alert>
      </div>
    )
  }

  // Fallback ke mode dari database jika belum diubah
  const activeMode: SelectableMode | null = selectedMode ?? ((session.mode as SelectableMode | null) ?? null)

  const isLocked =
    session.status === 'dibatalkan' || session.status === 'selesai' || new Date() >= new Date(session.mulai_at)

  const unchanged = activeMode === session.mode

  function submitMode() {
    if (!id || !activeMode || isLocked) return
    setFeedback(null)
    // TODO(keputusan A12): Mode "Tidak Ada" membatalkan sesi dan membuat tagihan kelas pengganti (PRD A.1.14)
    setModeMutation.mutate(
      { sessionId: id, mode: activeMode },
      {
        onSuccess: () => {
          setConfirmTidakAda(false)
          setSelectedMode(null)
          setFeedback({ type: 'ok', text: copy.konfirmasi.berhasil })
        },
        onError: (err) => {
          setConfirmTidakAda(false)
          setFeedback({ type: 'err', text: mapErrorMessage(err) })
        },
      }
    )
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (activeMode === 'tidak_ada') {
      setConfirmTidakAda(true)
      return
    }
    submitMode()
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {header}

      {session.status === 'dibatalkan' && (
        <Alert variant="error">
          <strong>Sesi dibatalkan.</strong>
          {session.cancel_reason && <span> Keterangan: {session.cancel_reason}</span>}
        </Alert>
      )}

      <SessionInfoCard session={session} showDosen={false} />

      {session.mode === 'online' && !session.link_online && session.status !== 'dibatalkan' && (
        <Alert variant="warning">Link online belum diatur admin.</Alert>
      )}

      {isLocked ? (
        <Alert variant="warning">{copy.konfirmasi.terkunci} Mode perkuliahan tidak dapat diubah lagi.</Alert>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
          <div>
            <h2 className="text-sm font-semibold text-neutral-900">Pilih Mode</h2>
            <p className="mt-0.5 text-xs text-neutral-500">{copy.konfirmasi.keterangan}</p>
          </div>
          <ModeSelector
            value={activeMode}
            onChange={(m) => {
              setSelectedMode(m)
              setFeedback(null)
            }}
            disabled={setModeMutation.isPending}
          />

          {feedback && <Alert variant={feedback.type === 'ok' ? 'success' : 'error'}>{feedback.text}</Alert>}

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={!activeMode || unchanged || !isOnline}
            loading={setModeMutation.isPending}
          >
            {copy.konfirmasi.simpan}
          </Button>
          {!isOnline && <p className="text-center text-xs text-neutral-500">Tidak dapat menyimpan saat offline.</p>}
        </form>
      )}

      <ConfirmationHistory session={session} showActor />

      <ConfirmDialog
        isOpen={confirmTidakAda}
        title="Tetapkan mode Tidak Ada?"
        variant="danger"
        confirmLabel="Ya, Tidak Ada"
        loading={setModeMutation.isPending}
        onClose={() => setConfirmTidakAda(false)}
        onConfirm={submitMode}
        description="Sesi ini akan dibatalkan dan Anda akan mendapat tagihan kelas pengganti. Mahasiswa akan menerima notifikasi pembatalan."
      />
    </div>
  )
}
