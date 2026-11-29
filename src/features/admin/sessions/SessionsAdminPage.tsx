import { useMemo, useState } from 'react'
import { useSemesters } from '../semesters/useSemesters'
import {
  useSessionsAdmin,
  useGenerateSessions,
  useCancelSessionAdmin,
  useRestoreSessionAdmin,
  useSetLokasiSesiAdmin,
  type AdminSessionItem,
} from './useSessionsAdmin'
import { useSetSessionMode } from '../../lecturer/useLecturerSessions'
import { ModeBadge, Badge } from '../../../components/ui/Badge'
import { Button } from '../../../components/ui/Button'
import { Modal } from '../../../components/ui/Modal'
import { Input } from '../../../components/ui/Input'
import { formatTimeWib, formatDateWib } from '../../../lib/time'
import { copy } from '../../../lib/copy'
import { mapErrorMessage } from '../../../lib/errors'
import { toDateStringWib } from '../../../lib/time'
import { paginate } from '../../../lib/paginate'
import { useToast } from '../../../app/providers/useToast'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Alert } from '../../../components/ui/Alert'
import { Pagination } from '../../../components/ui/Pagination'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'

const PAGE_SIZE = 25
type DateFilter = 'semua' | 'hari_ini' | 'mendatang' | 'lewat'

const filterClass =
  'min-h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-200 sm:w-auto'

export function SessionsAdminPage() {
  const { data: semesters } = useSemesters()
  const activeSemester = semesters?.find((s) => s.aktif)
  const [selectedSemesterId, setSelectedSemesterId] = useState<string>(activeSemester?.id ?? '')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dateFilter, setDateFilter] = useState<DateFilter>('semua')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const toast = useToast()

  const targetSemesterId = selectedSemesterId || activeSemester?.id

  const { data: sessions, isLoading } = useSessionsAdmin(targetSemesterId)
  const generateMutation = useGenerateSessions()
  const setModeMutation = useSetSessionMode()
  const cancelMutation = useCancelSessionAdmin()
  const restoreMutation = useRestoreSessionAdmin()
  const setLokasiMutation = useSetLokasiSesiAdmin()

  const [message, setMessage] = useState<{ text: string; isError?: boolean } | null>(null)
  const [confirmTidakAda, setConfirmTidakAda] = useState<AdminSessionItem | null>(null)
  const [restoringId, setRestoringId] = useState<string | null>(null)
  const [cancelError, setCancelError] = useState<string | null>(null)

  // Modal Batalkan Sesi
  const [cancellingSession, setCancellingSession] = useState<AdminSessionItem | null>(null)
  const [cancelReason, setCancelReason] = useState('')

  // Modal Atur Lokasi
  const [locatingSession, setLocatingSession] = useState<AdminSessionItem | null>(null)
  const [inputRuangan, setInputRuangan] = useState('')
  const [inputLinkOnline, setInputLinkOnline] = useState('')
  const [lokasiError, setLokasiError] = useState<string | null>(null)

  function handleGenerate() {
    if (!targetSemesterId) return
    setMessage(null)
    generateMutation.mutate(targetSemesterId, {
      onSuccess: (count) => {
        setMessage({ text: `Berhasil men-generate ${count} sesi baru untuk semester ini.` })
      },
      onError: (err) => {
        setMessage({ text: `Gagal: ${mapErrorMessage(err)}`, isError: true })
      },
    })
  }

  function handleAdminChangeMode(sessionId: string, mode: 'online' | 'offline' | 'tidak_ada') {
    setMessage(null)
    setModeMutation.mutate(
      { sessionId, mode },
      {
        onSuccess: () => {
          setConfirmTidakAda(null)
          toast.success('Mode sesi berhasil diperbarui oleh Admin.')
        },
        onError: (err) => {
          setConfirmTidakAda(null)
          toast.error(mapErrorMessage(err), 'Gagal mengubah mode')
        },
      }
    )
  }

  function handleCancelSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!cancellingSession) return
    setCancelError(null)

    cancelMutation.mutate(
      { sessionId: cancellingSession.id, alasan: cancelReason.trim() },
      {
        onSuccess: () => {
          toast.success('Sesi berhasil dibatalkan.')
          setCancellingSession(null)
          setCancelReason('')
        },
        onError: (err) => {
          setCancelError(mapErrorMessage(err))
        },
      }
    )
  }

  function handleRestore(sessionId: string) {
    setRestoringId(sessionId)
    restoreMutation.mutate(sessionId, {
      onSuccess: () => toast.success('Sesi berhasil dipulihkan.'),
      onError: (err) => toast.error(mapErrorMessage(err), 'Gagal memulihkan sesi'),
      onSettled: () => setRestoringId(null),
    })
  }

  function handleLokasiSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLokasiError(null)
    if (!locatingSession) return
    if (!inputRuangan.trim() && !inputLinkOnline.trim()) {
      setLokasiError('Minimal isi salah satu antara Ruangan atau Link Online.')
      return
    }

    setLokasiMutation.mutate(
      {
        sessionId: locatingSession.id,
        ruangan: inputRuangan.trim(),
        linkOnline: inputLinkOnline.trim(),
      },
      {
        onSuccess: () => {
          toast.success('Lokasi sesi berhasil diperbarui.')
          setLocatingSession(null)
          setInputRuangan('')
          setInputLinkOnline('')
        },
        onError: (err) => setLokasiError(mapErrorMessage(err)),
      }
    )
  }

  const filteredSessions = useMemo(() => {
    const today = toDateStringWib(new Date())
    const q = search.trim().toLowerCase()
    return (sessions ?? []).filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false
      if (dateFilter === 'hari_ini' && s.tanggal !== today) return false
      if (dateFilter === 'mendatang' && s.tanggal < today) return false
      if (dateFilter === 'lewat' && s.tanggal >= today) return false
      if (q) {
        const hay = [
          s.classes?.courses?.kode,
          s.classes?.courses?.nama,
          s.classes?.profiles?.nama,
          s.classes?.student_groups?.nama,
          s.classes?.student_groups?.cohorts?.tahun,
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [sessions, statusFilter, dateFilter, search])

  const paged = paginate(filteredSessions, page, PAGE_SIZE)

  function resetPage<T>(setter: (v: T) => void) {
    return (v: T) => {
      setter(v)
      setPage(1)
    }
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        title={copy.admin.sessions.title}
        description={copy.admin.sessions.subtitle}
        actions={
          <Button
            onClick={handleGenerate}
            disabled={!targetSemesterId}
            loading={generateMutation.isPending}
            className="w-full sm:w-auto"
          >
            Generate Sesi Semester
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
        <input
          type="search"
          value={search}
          onChange={(e) => resetPage(setSearch)(e.target.value)}
          placeholder="Cari mata kuliah, dosen, kelas..."
          aria-label="Cari sesi"
          className={`${filterClass} sm:col-span-2 lg:w-72`}
        />
        <select
          value={targetSemesterId}
          onChange={(e) => resetPage(setSelectedSemesterId)(e.target.value)}
          className={filterClass}
          aria-label="Filter semester"
        >
          <option value="">-- Pilih Semester --</option>
          {semesters?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nama} {s.aktif ? '(Aktif)' : ''}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => resetPage(setStatusFilter)(e.target.value)}
          className={filterClass}
          aria-label="Filter status"
        >
          <option value="all">Semua Status</option>
          <option value="menunggu">Menunggu</option>
          <option value="terkonfirmasi">Terkonfirmasi</option>
          <option value="default_offline">Default Offline</option>
          <option value="dibatalkan">Dibatalkan</option>
          <option value="selesai">Selesai</option>
        </select>
        <select
          value={dateFilter}
          onChange={(e) => resetPage(setDateFilter)(e.target.value as DateFilter)}
          className={`${filterClass} sm:col-span-2 lg:col-span-1`}
          aria-label="Filter tanggal"
        >
          <option value="semua">Semua Tanggal</option>
          <option value="hari_ini">Hari Ini</option>
          <option value="mendatang">Hari Ini & Mendatang</option>
          <option value="lewat">Sudah Lewat</option>
        </select>
      </div>

      {message && (
        <Alert variant={message.isError ? 'error' : 'success'} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}

      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xs">
        <table className="w-full text-left border-collapse text-sm rtable">
          <thead>
            <tr className="border-b border-neutral-200 bg-neutral-50 text-neutral-600 text-xs uppercase tracking-wider">
              <th className="p-3.5 font-bold">Waktu (WIB)</th>
              <th className="p-3.5 font-bold">Mata Kuliah & Kelas</th>
              <th className="p-3.5 font-bold">Dosen</th>
              <th className="p-3.5 font-bold">Mode & Status</th>
              <th className="p-3.5 font-bold">Lokasi</th>
              <th className="p-3.5 font-bold text-right">Aksi Admin</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-neutral-500">
                  Memuat data sesi...
                </td>
              </tr>
            ) : paged.items.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-neutral-500">
                  Tidak ada sesi yang sesuai filter.
                </td>
              </tr>
            ) : (
              paged.items.map((s) => {
                const group = s.classes?.student_groups
                const groupLabel = group ? `${group.cohorts?.tahun ?? ''} ${group.nama}` : ''
                const isPassed = new Date() >= new Date(s.mulai_at)
                const isCancelled = s.status === 'dibatalkan'
                const isFinished = s.status === 'selesai'
                const isLocked = isCancelled || isFinished || isPassed

                const missingOnlineLink = s.mode === 'online' && !s.link_online

                return (
                  <tr key={s.id} className="hover:bg-neutral-50/60 transition-colors">
                    <td data-label="Waktu (WIB)" className="p-3.5">
                      <div className="font-semibold text-neutral-900">{formatDateWib(s.tanggal)}</div>
                      <div className="text-xs font-mono text-neutral-600">
                        {formatTimeWib(s.mulai_at)} – {formatTimeWib(s.selesai_at)}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-[11px] text-neutral-500">
                          P{s.pertemuan_ke} dari {s.classes?.jumlah_pertemuan ?? s.pertemuan_ke}
                        </span>
                        {s.jenis === 'uts' && <Badge variant="secondary" size="sm">UTS</Badge>}
                        {s.jenis === 'uas' && <Badge variant="secondary" size="sm">UAS</Badge>}
                        {s.pengganti_dari_id && <Badge variant="warning" size="sm">Pengganti</Badge>}
                      </div>
                    </td>

                    <td data-label="Mata Kuliah & Kelas" className="p-3.5">
                      <div className="font-semibold text-neutral-900">
                        {s.classes?.courses?.kode} - {s.classes?.courses?.nama}
                      </div>
                      <div className="text-xs text-neutral-600 mt-0.5">
                        Kelas <span className="font-medium text-neutral-800">{groupLabel}</span>
                      </div>
                      {isCancelled && s.cancel_reason && (
                        <p className="text-xs text-red-600 italic mt-1">
                          Alasan: {s.cancel_reason}
                        </p>
                      )}
                    </td>

                    <td data-label="Dosen" className="p-3.5 text-neutral-800 font-medium">
                      {s.classes?.profiles?.nama ?? '-'}
                    </td>

                    <td data-label="Mode & Status" className="p-3.5 space-y-1">
                      <ModeBadge mode={s.mode} status={s.status} />
                      {s.mode_source && (
                        <div className="text-[11px] text-neutral-500">Sumber: {s.mode_source}</div>
                      )}
                    </td>

                    <td data-label="Lokasi" className="p-3.5 text-xs">
                      {s.ruangan && <div>Ruang: <span className="font-semibold">{s.ruangan}</span></div>}
                      {s.link_online && (
                        <a
                          href={s.link_online}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 underline truncate max-w-[150px] block"
                        >
                          Link Online
                        </a>
                      )}
                      {!s.ruangan && !s.link_online && (
                        <span className="text-neutral-400">Belum diatur</span>
                      )}
                      {missingOnlineLink && (
                        <div className="mt-1">
                          <Badge variant="warning" size="sm">
                            Link belum diisi
                          </Badge>
                        </div>
                      )}
                    </td>

                    <td data-label="" className="p-3.5 align-top">
                      <div className="flex flex-wrap gap-2 pt-1 md:justify-end md:pt-0">
                      {!isLocked && (
                        <div className="inline-flex divide-x divide-neutral-300 overflow-hidden rounded-lg border border-neutral-300" role="group" aria-label="Ubah mode">
                          {(['online', 'offline', 'tidak_ada'] as const).map((m) => (
                            <button
                              key={m}
                              type="button"
                              disabled={setModeMutation.isPending || s.mode === m}
                              onClick={() =>
                                m === 'tidak_ada' ? setConfirmTidakAda(s) : handleAdminChangeMode(s.id, m)
                              }
                              aria-pressed={s.mode === m}
                              className={`min-h-11 px-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed ${
                                s.mode === m
                                  ? 'bg-neutral-900 text-white'
                                  : 'bg-white text-neutral-700 hover:bg-neutral-100 disabled:opacity-50'
                              }`}
                            >
                              {m === 'tidak_ada' ? 'Tidak Ada' : m === 'online' ? 'Online' : 'Offline'}
                            </button>
                          ))}
                        </div>
                      )}

                      {!isFinished && !isPassed && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setLocatingSession(s)
                            setInputRuangan(s.ruangan ?? '')
                            setInputLinkOnline(s.link_online ?? '')
                            setLokasiError(null)
                          }}
                        >
                          Atur Lokasi
                        </Button>
                      )}

                      {isCancelled && !isPassed && (
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleRestore(s.id)}
                          loading={restoringId === s.id}
                          disabled={restoreMutation.isPending}
                        >
                          Pulihkan
                        </Button>
                      )}

                      {!isCancelled && !isFinished && !isPassed && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setCancellingSession(s)
                            setCancelReason('')
                            setCancelError(null)
                          }}
                        >
                          Batalkan
                        </Button>
                      )}
                      {isLocked && !(isCancelled && !isPassed) && (
                        <span className="text-xs text-neutral-400">Terkunci</span>
                      )}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        page={paged.page}
        pageCount={paged.pageCount}
        total={filteredSessions.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      {/* Konfirmasi mode Tidak Ada (membatalkan sesi, A12) */}
      <ConfirmDialog
        isOpen={!!confirmTidakAda}
        title="Tetapkan mode Tidak Ada?"
        variant="danger"
        confirmLabel="Ya, Tidak Ada"
        loading={setModeMutation.isPending}
        onClose={() => setConfirmTidakAda(null)}
        onConfirm={() => confirmTidakAda && handleAdminChangeMode(confirmTidakAda.id, 'tidak_ada')}
        description={
          <>
            Sesi{' '}
            <strong className="text-neutral-900">
              {confirmTidakAda?.classes?.courses?.nama} (pertemuan ke-{confirmTidakAda?.pertemuan_ke})
            </strong>{' '}
            akan dibatalkan dan tagihan kelas pengganti dibuat untuk dosen. Mahasiswa akan menerima notifikasi.
          </>
        }
      />

      {/* Modal Batalkan Sesi */}
      {cancellingSession && (
        <Modal
          isOpen={true}
          onClose={() => setCancellingSession(null)}
          title={`Batalkan Sesi Pertemuan ke-${cancellingSession.pertemuan_ke}`}
        >
          <form onSubmit={handleCancelSubmit} className="space-y-4">
            <p className="text-xs text-neutral-600">
              Sesi yang dibatalkan oleh Admin tidak dapat dikonfirmasi lagi dan mahasiswa akan menerima notifikasi pembatalan.
            </p>

            <div>
              <label htmlFor="cancel-reason" className="block text-sm font-medium text-neutral-700 mb-1.5">
                Keterangan Pembatalan (Opsional)
              </label>
              <textarea
                id="cancel-reason"
                rows={3}
                placeholder="Contoh: Dosen berhalangan hadir karena tugas institusi."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 p-3 text-sm focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-200"
              />
            </div>

            {cancelError && <Alert variant="error">{cancelError}</Alert>}

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setCancellingSession(null)}>
                Batal
              </Button>
              <Button type="submit" variant="danger" loading={cancelMutation.isPending}>
                Konfirmasi Batalkan Sesi
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Atur Lokasi */}
      {locatingSession && (
        <Modal
          isOpen={true}
          onClose={() => setLocatingSession(null)}
          title={`Atur Lokasi Pertemuan ke-${locatingSession.pertemuan_ke}`}
        >
          <form onSubmit={handleLokasiSubmit} className="space-y-4">
            <p className="text-xs text-neutral-600">
              Isi ruangan fisik atau tautan kuliah online (Google Meet, Zoom, dsb). Mahasiswa dan dosen akan menerima notifikasi perubahan lokasi.
            </p>

            <Input
              label="Ruangan (Kuliah Offline)"
              placeholder="Contoh: Lab Media 301"
              value={inputRuangan}
              onChange={(e) => setInputRuangan(e.target.value)}
            />

            <Input
              label="Link Online (Google Meet, Zoom)"
              placeholder="https://meet.google.com/xyz-abc-def"
              value={inputLinkOnline}
              onChange={(e) => setInputLinkOnline(e.target.value)}
            />

            {lokasiError && <Alert variant="error">{lokasiError}</Alert>}

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setLocatingSession(null)}>
                Batal
              </Button>
              <Button type="submit" loading={setLokasiMutation.isPending}>
                Simpan Lokasi
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}