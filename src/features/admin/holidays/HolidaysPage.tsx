import { useState, type FormEvent } from 'react'
import {
  useHolidays,
  usePreviewHoliday,
  useUpsertHoliday,
  useDeleteHoliday,
} from './useHolidays'
import { copy } from '../../../lib/copy'
import { Button } from '../../../components/ui/Button'
import { Badge } from '../../../components/ui/Badge'
import { Card } from '../../../components/ui/Card'
import { Input } from '../../../components/ui/Input'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Alert } from '../../../components/ui/Alert'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { useToast } from '../../../app/providers/useToast'
import { mapErrorMessage } from '../../../lib/errors'
import { formatDateWib } from '../../../lib/time'

export function HolidaysPage() {
  const { data: holidays, isLoading } = useHolidays()
  const previewMutation = usePreviewHoliday()
  const upsertMutation = useUpsertHoliday()
  const deleteMutation = useDeleteHoliday()

  const [tanggal, setTanggal] = useState('')
  const [keterangan, setKeterangan] = useState('')
  const [isLiburKuliah, setIsLiburKuliah] = useState(false)
  const [previewData, setPreviewData] = useState<{
    akan_dibatalkan: number
    sudah_berlangsung: number
  } | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [confirmSave, setConfirmSave] = useState(false)
  const [deleting, setDeleting] = useState<{ tanggal: string; keterangan: string } | null>(null)
  const toast = useToast()

  function handleTanggalChange(val: string) {
    setTanggal(val)
    if (val && isLiburKuliah) {
      previewMutation.mutate(val, {
        onSuccess: (res) => setPreviewData(res),
        onError: () => setPreviewData(null),
      })
    } else {
      setPreviewData(null)
    }
  }

  function handleLiburKuliahToggle(checked: boolean) {
    setIsLiburKuliah(checked)
    if (checked && tanggal) {
      previewMutation.mutate(tanggal, {
        onSuccess: (res) => setPreviewData(res),
        onError: () => setPreviewData(null),
      })
    } else {
      setPreviewData(null)
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)
    if (!tanggal || !keterangan.trim()) {
      setErrorMsg('Tanggal dan keterangan wajib diisi.')
      return
    }
    // Libur perkuliahan membatalkan sesi: admin wajib melihat pratinjau dampak dulu (AGENTS 6.8).
    if (isLiburKuliah) {
      previewMutation.mutate(tanggal, {
        onSuccess: (res) => {
          setPreviewData(res)
          setConfirmSave(true)
        },
        onError: (err) => setErrorMsg(mapErrorMessage(err)),
      })
      return
    }
    saveHoliday()
  }

  function saveHoliday() {
    upsertMutation.mutate(
      {
        tanggal,
        keterangan: keterangan.trim(),
        isLiburKuliah,
      },
      {
        onSuccess: (nCancelled) => {
          let msg = 'Hari libur berhasil disimpan.'
          if (isLiburKuliah && nCancelled > 0) {
            msg += ` ${nCancelled} sesi perkuliahan berhasil dibatalkan dan tagihan kelas pengganti telah diterbitkan.`
          }
          setSuccessMsg(msg)
          setConfirmSave(false)
          setTanggal('')
          setKeterangan('')
          setIsLiburKuliah(false)
          setPreviewData(null)
        },
        onError: (err) => {
          setConfirmSave(false)
          setErrorMsg(mapErrorMessage(err))
        },
      }
    )
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader title={copy.admin.holidays.title} description={copy.admin.holidays.subtitle} />

      {successMsg && (
        <Alert variant="success" onClose={() => setSuccessMsg(null)}>
          {successMsg}
        </Alert>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] xl:items-start">
      <Card className="space-y-4 p-4 sm:p-5">
        <h2 className="font-bold text-base text-neutral-900">{copy.admin.holidays.newHoliday}</h2>
        <p className="text-xs text-neutral-500">
          Tanggal merah nasional biasa tidak membatalkan perkuliahan secara otomatis. Centang opsi <strong>Libur Perkuliahan</strong> jika seluruh kegiatan belajar mengajar ditiadakan.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              type="date"
              label="Tanggal"
              value={tanggal}
              onChange={(e) => handleTanggalChange(e.target.value)}
              required
            />
            <Input
              type="text"
              label="Keterangan"
              placeholder="Contoh: Hari Raya Idul Fitri"
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
            <label className="flex cursor-pointer select-none items-start gap-3">
              <input
                type="checkbox"
                checked={isLiburKuliah}
                onChange={(e) => handleLiburKuliahToggle(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 rounded accent-neutral-900"
              />
              <div>
                <span className="text-sm font-semibold text-neutral-900">
                  Libur Perkuliahan (Batalkan Sesi Kuliah)
                </span>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Jika dicentang, semua sesi kuliah yang belum mulai pada tanggal ini akan otomatis dibatalkan dan sistem akan menerbitkan tagihan kelas pengganti untuk dosen pengampu.
                </p>
              </div>
            </label>

            {/* Pratinjau Dampak */}
            {isLiburKuliah && previewMutation.isPending && (
              <p className="text-xs text-neutral-500 italic pt-1">Memeriksa dampak sesi pada tanggal ini...</p>
            )}

            {isLiburKuliah && previewData && (
              <div className="mt-2 space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <p className="font-bold">Pratinjau Dampak:</p>
                <ul className="list-disc list-inside space-y-0.5">
                  <li>
                    <strong className="text-red-700">{previewData.akan_dibatalkan} sesi</strong> akan otomatis dibatalkan & diterbitkan tagihan pengganti.
                  </li>
                  <li>
                    <span>{previewData.sudah_berlangsung} sesi</span> sudah berlangsung (tidak terpengaruh).
                  </li>
                </ul>
              </div>
            )}
          </div>

          {errorMsg && <Alert variant="error">{errorMsg}</Alert>}

          <Button
            type="submit"
            loading={upsertMutation.isPending || (previewMutation.isPending && !confirmSave)}
            className="w-full sm:w-auto"
          >
            Simpan Hari Libur
          </Button>
        </form>
      </Card>

      {/* Tabel Libur */}
      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xs">
        <table className="w-full text-left border-collapse text-sm rtable">
          <thead>
            <tr className="border-b border-neutral-200 bg-neutral-50 text-neutral-700 text-xs uppercase tracking-wider">
              <th className="p-3.5 font-bold">Tanggal</th>
              <th className="p-3.5 font-bold">Keterangan</th>
              <th className="p-3.5 font-bold">Status Kuliah</th>
              <th className="p-3.5 font-bold text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {isLoading ? (
              <tr>
                <td colSpan={4} className="p-6 text-center text-neutral-500">
                  Memuat data libur...
                </td>
              </tr>
            ) : !holidays || holidays.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-6 text-center text-neutral-500">
                  Belum ada data hari libur.
                </td>
              </tr>
            ) : (
              holidays.map((h) => (
                <tr key={h.id} className="hover:bg-neutral-50/60 transition-colors">
                  <td data-label="Tanggal" className="p-3.5 font-semibold text-neutral-900">
                    {formatDateWib(h.tanggal)} {h.tanggal.slice(0, 4)}
                  </td>
                  <td data-label="Keterangan" className="p-3.5 font-medium text-neutral-900">{h.keterangan}</td>
                  <td data-label="Status Kuliah" className="p-3.5">
                    {h.is_libur_kuliah ? (
                      <Badge variant="danger" size="sm">
                        Libur Kuliah (Dibatalkan)
                      </Badge>
                    ) : (
                      <Badge variant="outline" size="sm">
                        Tanggal Merah Saja
                      </Badge>
                    )}
                  </td>
                  <td data-label="" className="p-3.5 md:text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-rose-600 hover:bg-rose-50"
                      onClick={() => setDeleting({ tanggal: h.tanggal, keterangan: h.keterangan })}
                    >
                      Hapus
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      </div>

      <ConfirmDialog
        isOpen={confirmSave}
        title="Simpan sebagai libur perkuliahan?"
        variant="danger"
        confirmLabel="Ya, Simpan & Batalkan Sesi"
        loading={upsertMutation.isPending}
        onClose={() => setConfirmSave(false)}
        onConfirm={saveHoliday}
        description={
          <>
            <p>
              {tanggal && `${formatDateWib(tanggal)} ${tanggal.slice(0, 4)}`} — {keterangan}
            </p>
            {previewData && (
              <ul className="mt-3 list-inside list-disc space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <li>
                  <strong className="text-rose-700">{previewData.akan_dibatalkan} sesi</strong> akan dibatalkan & diterbitkan
                  tagihan pengganti.
                </li>
                <li>{previewData.sudah_berlangsung} sesi sudah berlangsung (tidak terpengaruh).</li>
              </ul>
            )}
          </>
        }
      />

      <ConfirmDialog
        isOpen={!!deleting}
        title="Hapus tanggal libur?"
        variant="danger"
        confirmLabel="Ya, Hapus"
        loading={deleteMutation.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() =>
          deleting &&
          deleteMutation.mutate(deleting.tanggal, {
            onSuccess: () => {
              toast.success('Tanggal libur dihapus.')
              setDeleting(null)
            },
            onError: (err) => {
              toast.error(mapErrorMessage(err), 'Gagal menghapus libur')
              setDeleting(null)
            },
          })
        }
        description={`Hapus ${deleting?.keterangan ?? ''}? Sesi yang sudah terlanjur dibatalkan tidak akan dipulihkan otomatis.`}
      />
    </div>
  )
}