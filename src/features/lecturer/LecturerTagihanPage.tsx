import { useState, type FormEvent } from 'react'
import {
  useLecturerTagihan,
  useAjukanPengganti,
  type LecturerTagihanItem,
} from './useLecturerSessions'
import { TagihanBadge, type TagihanStatus } from '../../components/ui/Badge'
import {
  addDaysYmd,
  formatDateWib,
  formatTimeWib,
  fromDateTimeLocalWib,
  toDateStringWib,
  toDateTimeLocalWib,
} from '../../lib/time'
import { formatGroupLabel } from '../../lib/labels'
import { PageHeader } from '../../components/ui/PageHeader'
import { Alert } from '../../components/ui/Alert'
import { CardSkeleton } from '../../components/ui/Skeleton'
import { copy } from '../../lib/copy'
import { Modal } from '../../components/ui/Modal'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { mapErrorMessage } from '../../lib/errors'

// Default: besok pukul 09.00–11.30 WIB (input datetime-local selalu dibaca sebagai WIB).
function getDefaultReplacementTimes() {
  const besok = addDaysYmd(toDateStringWib(new Date()), 1)
  return {
    mulai: `${besok}T09:00`,
    selesai: `${besok}T11:30`,
  }
}

export function LecturerTagihanPage() {
  const { data: tagihanList, isLoading } = useLecturerTagihan()
  const ajukanMutation = useAjukanPengganti()

  const [selectedTagihan, setSelectedTagihan] = useState<LecturerTagihanItem | null>(null)
  const [mulaiAt, setMulaiAt] = useState('')
  const [selesaiAt, setSelesaiAt] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  function openAjukanModal(t: LecturerTagihanItem) {
    setSelectedTagihan(t)
    if (t.usulan_mulai_at && t.usulan_selesai_at) {
      setMulaiAt(toDateTimeLocalWib(t.usulan_mulai_at))
      setSelesaiAt(toDateTimeLocalWib(t.usulan_selesai_at))
    } else {
      const { mulai, selesai } = getDefaultReplacementTimes()
      setMulaiAt(mulai)
      setSelesaiAt(selesai)
    }
    setErrorMsg(null)
  }

  function handleAjukanSubmit(e: FormEvent) {
    e.preventDefault()
    if (!selectedTagihan || !mulaiAt || !selesaiAt) return
    setErrorMsg(null)
    if (selesaiAt <= mulaiAt) {
      setErrorMsg('Waktu selesai harus setelah waktu mulai.')
      return
    }

    ajukanMutation.mutate(
      {
        tagihanId: selectedTagihan.id,
        mulaiAt: fromDateTimeLocalWib(mulaiAt),
        selesaiAt: fromDateTimeLocalWib(selesaiAt),
      },
      {
        onSuccess: () => {
          setSelectedTagihan(null)
        },
        onError: (err) => {
          setErrorMsg(mapErrorMessage(err))
        },
      }
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={copy.tagihan.dosenTitle}
        description="Daftar sesi yang dibatalkan karena libur atau berhalangan dan wajib dijadwalkan ulang."
      />

      {isLoading ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : !tagihanList || tagihanList.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
          Tidak ada tagihan kelas pengganti. Semua pertemuan telah terpenuhi!
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {tagihanList.map((t) => {
            const cls = t.classes
            const courseName = cls?.courses?.nama ?? 'Mata Kuliah'
            const groupLabel = formatGroupLabel(cls?.student_groups)
            const nTotal = cls?.jumlah_pertemuan ?? t.pertemuan_ke

            return (
              <div
                key={t.id}
                className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-bold text-base text-neutral-900">{courseName}</h2>
                    <div className="text-xs text-neutral-600 mt-0.5">
                      Kelas <span className="font-semibold text-neutral-900">{groupLabel}</span> ·
                      Pertemuan ke-{t.pertemuan_ke} dari {nTotal}
                    </div>
                  </div>
                  <TagihanBadge status={t.status as TagihanStatus} />
                </div>

                <div className="space-y-2 rounded-lg border border-neutral-100 bg-neutral-50 p-3 text-xs text-neutral-600">
                  <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5">
                    <span>Tenggat Pengajuan:</span>
                    <span className="font-semibold text-neutral-900">
                      {formatDateWib(t.tenggat_at)} ({formatTimeWib(t.tenggat_at)} WIB)
                    </span>
                  </div>

                  {t.usulan_mulai_at && (
                    <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5 border-t border-neutral-200/60 pt-2">
                      <span>Jadwal yang Diajukan:</span>
                      <span className="font-semibold text-neutral-900">
                        {formatDateWib(t.usulan_mulai_at)} {formatTimeWib(t.usulan_mulai_at)} –{' '}
                        {formatTimeWib(t.usulan_selesai_at ?? t.usulan_mulai_at)} WIB
                      </span>
                    </div>
                  )}

                  {t.ditolak_alasan && (
                    <div className="rounded-md bg-rose-50 p-2 font-medium text-rose-700">
                      <span className="font-bold">Alasan Ditolak Admin:</span> {t.ditolak_alasan}
                    </div>
                  )}
                </div>

                {/* Aksi Ajukan atau Ajukan Ulang jika status menunggu atau diajukan */}
                {t.status === 'menunggu' && (
                  <Button
                    onClick={() => openAjukanModal(t)}
                    variant="primary"
                    size="sm"
                    className="mt-auto w-full"
                  >
                    Ajukan Jadwal Pengganti
                  </Button>
                )}

                {t.status === 'diajukan' && (
                  <Button
                    onClick={() => openAjukanModal(t)}
                    variant="outline"
                    size="sm"
                    className="mt-auto w-full"
                  >
                    Ubah Usulan Jadwal
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Modal Ajukan Pengganti */}
      {selectedTagihan && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedTagihan(null)}
          title={`Ajukan Jadwal Pengganti (Pertemuan ke-${selectedTagihan.pertemuan_ke})`}
        >
          <form onSubmit={handleAjukanSubmit} className="space-y-4">
            <p className="text-sm text-neutral-600">
              Pilih waktu kuliah pengganti (WIB). Jadwal tidak boleh bentrok dengan kelas Anda lainnya
              maupun jadwal kuliah mahasiswa kelas tersebut.
            </p>

            <Input
              type="datetime-local"
              label="Waktu Mulai"
              value={mulaiAt}
              onChange={(e) => setMulaiAt(e.target.value)}
              required
            />

            <Input
              type="datetime-local"
              label="Waktu Selesai"
              value={selesaiAt}
              onChange={(e) => setSelesaiAt(e.target.value)}
              required
            />

            <p className="text-xs text-neutral-500">
              Minimal 2 jam dari sekarang dan sebelum akhir semester. Pengajuan akan ditinjau admin.
            </p>

            {errorMsg && <Alert variant="error">{errorMsg}</Alert>}

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setSelectedTagihan(null)}>
                Batal
              </Button>
              <Button type="submit" loading={ajukanMutation.isPending}>
                Kirim Pengajuan
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
