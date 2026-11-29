import { useState, type FormEvent } from 'react'
import { z } from 'zod'
import {
  useSemesters,
  useCreateSemester,
  useSetActiveSemester,
  useDeleteSemester,
  useCopySemester,
  useGenerateSessions,
} from './useSemesters'
import { copy } from '../../../lib/copy'
import { Button } from '../../../components/ui/Button'
import { Modal } from '../../../components/ui/Modal'
import { Input } from '../../../components/ui/Input'
import { Select } from '../../../components/ui/Select'
import { mapErrorMessage } from '../../../lib/errors'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Alert } from '../../../components/ui/Alert'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { useToast } from '../../../app/providers/useToast'
import { formatDateWib } from '../../../lib/time'

const SemesterSchema = z
  .object({
    nama: z.string().min(3, 'Nama semester minimal 3 karakter'),
    tanggal_mulai: z.string().min(1, 'Tanggal mulai wajib diisi'),
    tanggal_selesai: z.string().min(1, 'Tanggal selesai wajib diisi'),
    aktif: z.boolean(),
  })
  .refine((d) => d.tanggal_selesai >= d.tanggal_mulai, {
    message: 'Tanggal selesai harus setelah atau sama dengan tanggal mulai',
  })

export function SemestersPage() {
  const { data: semesters, isLoading } = useSemesters()
  const createMutation = useCreateSemester()
  const activateMutation = useSetActiveSemester()
  const deleteMutation = useDeleteSemester()
  const copyMutation = useCopySemester()
  const generateMutation = useGenerateSessions()

  const [nama, setNama] = useState('')
  const [tanggalMulai, setTanggalMulai] = useState('')
  const [tanggalSelesai, setTanggalSelesai] = useState('')
  const [aktif, setAktif] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  // Modal Salin Semester
  const [isCopyModalOpen, setIsCopyModalOpen] = useState(false)
  const [fromSemId, setFromSemId] = useState('')
  const [toSemId, setToSemId] = useState('')

  // Modal Generate Sesi
  const [isGenModalOpen, setIsGenModalOpen] = useState(false)
  const [genSemId, setGenSemId] = useState('')
  const [modalError, setModalError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<{ id: string; nama: string } | null>(null)
  const toast = useToast()

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)
    const parsed = SemesterSchema.safeParse({
      nama,
      tanggal_mulai: tanggalMulai,
      tanggal_selesai: tanggalSelesai,
      aktif,
    })
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Input tidak valid')
      return
    }
    createMutation.mutate(parsed.data, {
      onSuccess: () => {
        setNama('')
        setTanggalMulai('')
        setTanggalSelesai('')
        setAktif(false)
        setSuccessMsg('Semester baru berhasil disimpan.')
      },
      onError: (err) => setErrorMsg(mapErrorMessage(err)),
    })
  }

  function handleCopySubmit(e: FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)
    setModalError(null)
    if (!fromSemId || !toSemId) return
    if (fromSemId === toSemId) {
      setModalError('Semester sumber dan tujuan harus berbeda.')
      return
    }

    copyMutation.mutate(
      { fromSemesterId: fromSemId, toSemesterId: toSemId },
      {
        onSuccess: (count) => {
          setIsCopyModalOpen(false)
          setSuccessMsg(`Berhasil menyalin ${count} kelas dari semester sebelumnya.`)
        },
        onError: (err) => setModalError(mapErrorMessage(err)),
      }
    )
  }

  function handleGenerateSubmit(e: FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)
    setModalError(null)
    if (!genSemId) return

    generateMutation.mutate(genSemId, {
      onSuccess: (count) => {
        setIsGenModalOpen(false)
        setSuccessMsg(copy.admin.semester.generateSukses(count))
      },
      onError: (err) => setModalError(mapErrorMessage(err)),
    })
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        title={copy.admin.semester.judul}
        description="Kelola periode semester aktif, salin konfigurasi kelas, dan generate sesi perkuliahan."
        actions={
          <>
            <Button
              onClick={() => {
                setModalError(null)
                setIsCopyModalOpen(true)
              }}
              variant="outline"
              size="sm"
              className="flex-1 sm:flex-none"
            >
              {copy.admin.semester.salin}
            </Button>
            <Button
              onClick={() => {
                setModalError(null)
                setIsGenModalOpen(true)
              }}
              size="sm"
              className="flex-1 sm:flex-none"
            >
              {copy.admin.semester.generate}
            </Button>
          </>
        }
      />

      {successMsg && (
        <Alert variant="success" onClose={() => setSuccessMsg(null)}>
          {successMsg}
        </Alert>
      )}

      {/* Form Tambah Semester */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 shadow-xs sm:p-6 lg:max-w-2xl"
      >
        <h2 className="font-bold text-base text-neutral-900">{copy.admin.semester.tambah}</h2>
        <Input
          label="Nama Semester"
          type="text"
          placeholder="Contoh: Genap 2026/2027"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          required
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Tanggal Mulai"
            type="date"
            value={tanggalMulai}
            onChange={(e) => setTanggalMulai(e.target.value)}
            required
          />
          <Input
            label="Tanggal Selesai"
            type="date"
            value={tanggalSelesai}
            onChange={(e) => setTanggalSelesai(e.target.value)}
            required
          />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-neutral-700">
          <input
            type="checkbox"
            checked={aktif}
            onChange={(e) => setAktif(e.target.checked)}
            className="h-5 w-5 rounded accent-neutral-900"
          />
          Jadikan sebagai semester aktif saat ini
        </label>

        {errorMsg && <Alert variant="error">{errorMsg}</Alert>}

        <Button type="submit" isLoading={createMutation.isPending} className="w-full sm:w-auto">
          Simpan Semester Baru
        </Button>
      </form>

      {/* Tabel Semester */}
      <div className="rounded-xl border border-neutral-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm rtable">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-bold text-neutral-500 uppercase">
                <th className="p-3.5">Nama</th>
                <th className="p-3.5">Mulai</th>
                <th className="p-3.5">Selesai</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-neutral-500">
                    Memuat data...
                  </td>
                </tr>
              ) : semesters?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-neutral-500">
                    Belum ada data semester.
                  </td>
                </tr>
              ) : (
                semesters?.map((s) => (
                  <tr key={s.id} className="hover:bg-neutral-50/60">
                    <td data-label="Nama" className="p-3.5 font-bold text-neutral-900">{s.nama}</td>
                    <td data-label="Mulai" className="p-3.5 text-sm">{formatDateWib(s.tanggal_mulai)} {s.tanggal_mulai.slice(0, 4)}</td>
                    <td data-label="Selesai" className="p-3.5 text-sm">{formatDateWib(s.tanggal_selesai)} {s.tanggal_selesai.slice(0, 4)}</td>
                    <td data-label="Status" className="p-3.5">
                      {s.aktif ? (
                        <span className="inline-block px-2.5 py-1 text-xs font-bold bg-emerald-600 text-white rounded">
                          Aktif
                        </span>
                      ) : (
                        <span className="inline-block px-2.5 py-1 text-xs bg-neutral-200 text-neutral-700 rounded">
                          Nonaktif
                        </span>
                      )}
                    </td>
                    <td data-label="" className="p-3.5">
                      <div className="flex flex-wrap gap-2 pt-1 md:justify-end md:pt-0">
                      {!s.aktif && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          loading={activateMutation.isPending && activateMutation.variables === s.id}
                          onClick={() =>
                            activateMutation.mutate(s.id, {
                              onSuccess: () => toast.success(`${s.nama} dijadikan semester aktif.`),
                              onError: (err) => toast.error(mapErrorMessage(err)),
                            })
                          }
                        >
                          Set Aktif
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleting({ id: s.id, nama: s.nama })}
                        className="text-rose-600 hover:bg-rose-50"
                      >
                        Hapus
                      </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Salin Semester */}
      <Modal
        isOpen={isCopyModalOpen}
        onClose={() => setIsCopyModalOpen(false)}
        title={copy.admin.semester.salin}
        description="Salin mata kuliah, kelas, dan jadwal dari semester sebelumnya ke semester tujuan."
      >
        <form onSubmit={handleCopySubmit} className="space-y-4">
          <Select
            label="Dari Semester (Sumber)"
            value={fromSemId}
            onChange={(e) => setFromSemId(e.target.value)}
            required
          >
            <option value="">-- Pilih Semester Sumber --</option>
            {semesters?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nama}
              </option>
            ))}
          </Select>

          <Select
            label="Ke Semester (Tujuan)"
            value={toSemId}
            onChange={(e) => setToSemId(e.target.value)}
            required
          >
            <option value="">-- Pilih Semester Tujuan --</option>
            {semesters?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nama}
              </option>
            ))}
          </Select>

          {modalError && <Alert variant="error">{modalError}</Alert>}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setIsCopyModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" isLoading={copyMutation.isPending}>
              Salin Kelas
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Generate Sesi */}
      <Modal
        isOpen={isGenModalOpen}
        onClose={() => setIsGenModalOpen(false)}
        title={copy.admin.semester.generate}
        description="Bentuk sesi tepat N pertemuan per kelas. Hanya bisa dilakukan sebelum semester dimulai dan sekali per semester."
      >
        <form onSubmit={handleGenerateSubmit} className="space-y-4">
          <Select
            label="Pilih Semester untuk Dibuat Jadwalnya"
            value={genSemId}
            onChange={(e) => setGenSemId(e.target.value)}
            required
          >
            <option value="">-- Pilih Semester --</option>
            {semesters?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nama} ({s.tanggal_mulai} s/d {s.tanggal_selesai})
              </option>
            ))}
          </Select>

          <div className="text-xs text-amber-800 bg-amber-50 p-3 rounded-lg border border-amber-200">
            <strong>Catatan:</strong> UTS akan dijadwalkan pada pertemuan ke-⌊N/2⌋ dan UAS pada pertemuan ke-N. Sesi pada tanggal libur perkuliahan akan otomatis dibatalkan dan dibuatkan tagihan pengganti.
          </div>

          {modalError && <Alert variant="error">{modalError}</Alert>}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setIsGenModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" isLoading={generateMutation.isPending}>
              Mulai Generate Sesi
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleting}
        title="Hapus semester?"
        variant="danger"
        confirmLabel="Ya, Hapus"
        loading={deleteMutation.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() =>
          deleting &&
          deleteMutation.mutate(deleting.id, {
            onSuccess: () => {
              toast.success(`Semester ${deleting.nama} dihapus.`)
              setDeleting(null)
            },
            onError: (err) => {
              toast.error(mapErrorMessage(err), 'Gagal menghapus semester')
              setDeleting(null)
            },
          })
        }
        description={`Semester "${deleting?.nama ?? ''}" akan dihapus permanen.`}
      />
    </div>
  )
}