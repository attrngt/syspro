import { useState, type FormEvent } from 'react'
import { z } from 'zod'
import { useCourses, useCreateCourse, useDeleteCourse } from './useCourses'
import { copy } from '../../../lib/copy'
import { mapErrorMessage } from '../../../lib/errors'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Alert } from '../../../components/ui/Alert'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { useToast } from '../../../app/providers/useToast'

const CourseSchema = z.object({
  kode: z.string().min(2, 'Kode wajib diisi'),
  nama: z.string().min(3, 'Nama mata kuliah wajib diisi'),
  sks: z.number().int().min(1).max(6),
})

export function CoursesPage() {
  const { data: courses, isLoading } = useCourses()
  const createMutation = useCreateCourse()
  const deleteMutation = useDeleteCourse()

  const [kode, setKode] = useState('')
  const [nama, setNama] = useState('')
  const [sks, setSks] = useState('3')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<{ id: string; nama: string } | null>(null)
  const toast = useToast()

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    const parsed = CourseSchema.safeParse({
      kode: kode.trim().toUpperCase(),
      nama: nama.trim(),
      sks: Number(sks),
    })
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Input tidak valid')
      return
    }
    createMutation.mutate(parsed.data, {
      onSuccess: () => {
        setKode('')
        setNama('')
        setSks('3')
        toast.success('Mata kuliah berhasil disimpan.')
      },
      onError: (err) => setErrorMsg(mapErrorMessage(err)),
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={copy.admin.mataKuliah.judul}
        description="Kelola daftar mata kuliah Program Studi Produksi Media."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:items-start">
        <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 shadow-xs sm:p-5">
          <h2 className="font-semibold text-neutral-900">{copy.admin.mataKuliah.tambah}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            <Input
              label={copy.admin.mataKuliah.kode}
              placeholder="PM104"
              value={kode}
              onChange={(e) => setKode(e.target.value)}
              className="font-mono uppercase"
              required
            />
            <div className="sm:col-span-2 lg:col-span-1 xl:col-span-2">
              <Input
                label={copy.admin.mataKuliah.nama}
                placeholder="Sinematografi Dasar"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="w-32">
            <Input
              label="SKS (1–6)"
              type="number"
              inputMode="numeric"
              min={1}
              max={6}
              value={sks}
              onChange={(e) => setSks(e.target.value)}
              required
            />
          </div>

          {errorMsg && <Alert variant="error">{errorMsg}</Alert>}

          <Button type="submit" loading={createMutation.isPending} className="w-full sm:w-auto">
            Simpan Mata Kuliah
          </Button>
        </form>

        <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xs">
          <table className="w-full border-collapse text-left text-sm rtable">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-wider text-neutral-600">
                <th className="p-3.5 font-bold">Kode</th>
                <th className="p-3.5 font-bold">Nama Mata Kuliah</th>
                <th className="p-3.5 font-bold">SKS</th>
                <th className="p-3.5 text-right font-bold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-neutral-500">
                    Memuat data...
                  </td>
                </tr>
              ) : !courses || courses.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-neutral-500">
                    Belum ada mata kuliah.
                  </td>
                </tr>
              ) : (
                courses.map((c) => (
                  <tr key={c.id} className="hover:bg-neutral-50/60">
                    <td data-label="Kode" className="p-3.5 font-mono font-semibold">
                      {c.kode}
                    </td>
                    <td data-label="Nama Mata Kuliah" className="p-3.5 font-medium text-neutral-900">
                      {c.nama}
                    </td>
                    <td data-label="SKS" className="p-3.5">
                      {c.sks}
                    </td>
                    <td data-label="" className="p-3.5 md:text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleting({ id: c.id, nama: c.nama })}
                        className="text-rose-600 hover:bg-rose-50"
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
        isOpen={!!deleting}
        title="Hapus mata kuliah?"
        variant="danger"
        confirmLabel="Ya, Hapus"
        loading={deleteMutation.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() =>
          deleting &&
          deleteMutation.mutate(deleting.id, {
            onSuccess: () => {
              toast.success(`Mata kuliah ${deleting.nama} dihapus.`)
              setDeleting(null)
            },
            onError: (err) => {
              toast.error(mapErrorMessage(err), 'Gagal menghapus mata kuliah')
              setDeleting(null)
            },
          })
        }
        description={`Mata kuliah "${deleting?.nama ?? ''}" akan dihapus permanen.`}
      />
    </div>
  )
}
