import { useMemo, useState, type FormEvent } from 'react'
import {
  useClasses,
  useProfilesByRole,
  useCreateClasses,
  useDeleteClass,
  useAddSchedule,
  useDeleteSchedule,
  useEnrollStudent,
  useUnenrollStudent,
} from './useClasses'
import { useCourses } from '../courses/useCourses'
import { useSemesters } from '../semesters/useSemesters'
import { useStudentGroups } from '../cohorts/useCohorts'
import { copy } from '../../../lib/copy'
import { Button } from '../../../components/ui/Button'
import { Badge } from '../../../components/ui/Badge'
import { Card } from '../../../components/ui/Card'
import { Input } from '../../../components/ui/Input'
import { Select } from '../../../components/ui/Select'
import { Modal } from '../../../components/ui/Modal'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Alert } from '../../../components/ui/Alert'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { useToast } from '../../../app/providers/useToast'
import { mapErrorMessage } from '../../../lib/errors'
import { formatGroupLabel } from '../../../lib/labels'

const fieldClass =
  'min-h-11 rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-200'

const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

export function ClassesPage() {
  const { data: classes, isLoading } = useClasses()
  const { data: courses } = useCourses()
  const { data: semesters } = useSemesters()
  const { data: studentGroups } = useStudentGroups()
  const { data: lecturers } = useProfilesByRole('dosen')
  const { data: students } = useProfilesByRole('mahasiswa')

  const createClassesMutation = useCreateClasses()
  const deleteClassMutation = useDeleteClass()
  const addScheduleMutation = useAddSchedule()
  const deleteScheduleMutation = useDeleteSchedule()
  const enrollMutation = useEnrollStudent()
  const unenrollMutation = useUnenrollStudent()

  const [semesterId, setSemesterId] = useState('')
  const [courseId, setCourseId] = useState('')
  const [dosenId, setDosenId] = useState('')
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([])
  const [jumlahPertemuan, setJumlahPertemuan] = useState(16)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const [selectedClassId, setSelectedClassId] = useState<string | null>(null)
  const [hari, setHari] = useState('1')
  const [jamMulai, setJamMulai] = useState('08:00')
  const [jamSelesai, setJamSelesai] = useState('10:30')
  const [mahasiswaId, setMahasiswaId] = useState('')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [filterSemesterId, setFilterSemesterId] = useState('')
  const [deletingClass, setDeletingClass] = useState<{ id: string; label: string } | null>(null)
  const toast = useToast()

  const filteredClasses = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (classes ?? []).filter((cl) => {
      if (filterSemesterId && cl.semesters?.id !== filterSemesterId) return false
      if (!q) return true
      return [cl.courses?.kode, cl.courses?.nama, cl.profiles?.nama, formatGroupLabel(cl.student_groups)]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [classes, search, filterSemesterId])

  function handleGroupToggle(groupId: string) {
    setSelectedGroupIds((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId]
    )
  }

  function handleCreateClasses(e: FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)
    if (!semesterId || !courseId || !dosenId) {
      setErrorMsg('Semester, mata kuliah, dan dosen pengampu wajib dipilih.')
      return
    }
    if (selectedGroupIds.length === 0) {
      setErrorMsg('Pilih minimal satu kelompok mahasiswa.')
      return
    }

    createClassesMutation.mutate(
      {
        semester_id: semesterId,
        course_id: courseId,
        dosen_id: dosenId,
        group_ids: selectedGroupIds,
        jumlah_pertemuan: jumlahPertemuan,
      },
      {
        onSuccess: () => {
          const msg = `Berhasil membuka ${selectedGroupIds.length} kelas. Mahasiswa kelompok ter-enroll otomatis.`
          setSuccessMsg(msg)
          toast.success(msg)
          setSelectedGroupIds([])
          setIsCreateOpen(false)
        },
        onError: (err) => setErrorMsg(mapErrorMessage(err)),
      }
    )
  }

  function handleAddSchedule(e: FormEvent, classId: string) {
    e.preventDefault()
    if (jamSelesai <= jamMulai) {
      toast.error('Jam selesai harus setelah jam mulai.')
      return
    }
    addScheduleMutation.mutate(
      {
        class_id: classId,
        hari: Number(hari),
        jam_mulai: jamMulai,
        jam_selesai: jamSelesai,
      },
      {
        onSuccess: () => toast.success('Jadwal rutin ditambahkan.'),
        onError: (err) => toast.error(mapErrorMessage(err), 'Gagal menambah jadwal'),
      }
    )
  }

  function handleEnrollManual(e: FormEvent, classId: string) {
    e.preventDefault()
    if (!mahasiswaId) return
    enrollMutation.mutate(
      { class_id: classId, mahasiswa_id: mahasiswaId, sumber: 'manual' },
      {
        onSuccess: () => {
          setMahasiswaId('')
          toast.success('Mahasiswa berhasil ditambahkan ke kelas.')
        },
        onError: (err) => toast.error(mapErrorMessage(err), 'Gagal menambah enrollment'),
      }
    )
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        title={copy.admin.classes.title}
        description={copy.admin.classes.subtitle}
        actions={
          <Button
            onClick={() => {
              setErrorMsg(null)
              setSuccessMsg(null)
              setIsCreateOpen(true)
            }}
            className="w-full sm:w-auto"
          >
            + {copy.admin.classes.newClass}
          </Button>
        }
      />

      {successMsg && (
        <Alert variant="success" onClose={() => setSuccessMsg(null)}>
          {successMsg}
        </Alert>
      )}

      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title={copy.admin.classes.newClass}
        description="Anda dapat memilih beberapa kelompok sekaligus untuk membuat kelas paralel secara serentak."
        maxWidth="xl"
      >
        <form onSubmit={handleCreateClasses} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Semester"
              value={semesterId}
              onChange={(e) => setSemesterId(e.target.value)}
              required
            >
              <option value="">-- Pilih Semester --</option>
              {semesters?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nama} {s.aktif ? '(Aktif)' : ''}
                </option>
              ))}
            </Select>

            <Select
              label="Mata Kuliah"
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              required
            >
              <option value="">-- Pilih Mata Kuliah --</option>
              {courses?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.kode} - {c.nama} ({c.sks} SKS)
                </option>
              ))}
            </Select>

            <Select
              label="Dosen Pengampu"
              value={dosenId}
              onChange={(e) => setDosenId(e.target.value)}
              required
            >
              <option value="">-- Pilih Dosen --</option>
              {lecturers?.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nama}
                </option>
              ))}
            </Select>

            <Input
              type="number"
              label="Jumlah Pertemuan (N)"
              min={1}
              max={32}
              value={jumlahPertemuan}
              onChange={(e) => setJumlahPertemuan(Number(e.target.value))}
              helperText="Standar 16 pertemuan (termasuk UTS dan UAS)"
              required
            />
          </div>

          <div>
            <div className="mb-1.5 block text-sm font-medium text-neutral-700">
              Pilih Kelompok Mahasiswa (Bisa Banyak Sekaligus)
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {studentGroups && studentGroups.length > 0 ? (
                studentGroups.map((grp) => {
                  const isChecked = selectedGroupIds.includes(grp.id)
                  const label = grp.cohorts ? `${grp.cohorts.tahun} ${grp.nama}` : grp.nama
                  return (
                    <label
                      key={grp.id}
                      className={`flex min-h-11 cursor-pointer select-none items-center gap-2 rounded-lg border px-3 text-sm transition-colors ${
                        isChecked
                          ? 'border-neutral-900 bg-neutral-900 text-white font-medium'
                          : 'border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleGroupToggle(grp.id)}
                        className="rounded border-neutral-300"
                      />
                      <span>Kelas {label}</span>
                    </label>
                  )
                })
              ) : (
                <p className="text-xs text-neutral-500 col-span-3">
                  Belum ada kelompok mahasiswa. Tambahkan di menu Angkatan & Kelompok terlebih dahulu.
                </p>
              )}
            </div>
          </div>

          {errorMsg && <Alert variant="error">{errorMsg}</Alert>}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              loading={createClassesMutation.isPending}
              disabled={selectedGroupIds.length === 0}
            >
              Buka Kelas Terpilih ({selectedGroupIds.length})
            </Button>
          </div>
        </form>
      </Modal>

      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-semibold text-neutral-900">
            Daftar Kelas Terbuka{' '}
            <span className="font-normal text-neutral-500">({filteredClasses.length})</span>
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:flex">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari mata kuliah, dosen, kelas..."
              aria-label="Cari kelas"
              className={`${fieldClass} sm:w-64`}
            />
            <select
              value={filterSemesterId}
              onChange={(e) => setFilterSemesterId(e.target.value)}
              aria-label="Filter semester"
              className={fieldClass}
            >
              <option value="">Semua Semester</option>
              {semesters?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nama}
                </option>
              ))}
            </select>
          </div>
        </div>
        {isLoading ? (
          <p className="text-sm text-neutral-600">Memuat daftar kelas...</p>
        ) : filteredClasses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
            {classes && classes.length > 0 ? 'Tidak ada kelas yang sesuai filter.' : 'Belum ada kelas yang dibuka.'}
          </div>
        ) : (
          filteredClasses.map((cl) => {
            const isExpanded = selectedClassId === cl.id
            const groupName = cl.student_groups
              ? `${cl.student_groups.cohorts?.tahun ?? ''} ${cl.student_groups.nama}`
              : 'Tanpa Kelompok'
            return (
              <Card key={cl.id} className="space-y-4 p-4 sm:p-5">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-neutral-900">
                        {cl.courses?.kode} - {cl.courses?.nama}
                      </h3>
                      <Badge variant="outline" className="font-semibold">
                        Kelas {groupName}
                      </Badge>
                      <span className="text-xs text-neutral-500">
                        {cl.jumlah_pertemuan} pertemuan
                      </span>
                    </div>
                    <p className="text-xs text-neutral-600 mt-1">
                      Semester: <span className="font-medium text-neutral-800">{cl.semesters?.nama}</span> · Dosen: <span className="font-medium text-neutral-800">{cl.profiles?.nama}</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 md:flex-none"
                      aria-expanded={isExpanded}
                      onClick={() => setSelectedClassId(isExpanded ? null : cl.id)}
                    >
                      {isExpanded ? 'Tutup Detail' : 'Kelola Jadwal & Mahasiswa'}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDeletingClass({ id: cl.id, label: `${cl.courses?.nama ?? ''} (${groupName})` })}
                    >
                      Hapus
                    </Button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="pt-4 border-t border-neutral-200 grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-sm text-neutral-900">Jadwal Rutin Mingguan</h4>
                        <span className="text-xs text-neutral-500">
                          {cl.class_schedules?.length ?? 0} jadwal
                        </span>
                      </div>
                      <ul className="space-y-2 text-sm">
                        {cl.class_schedules?.map((sch) => (
                          <li
                            key={sch.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-neutral-50 py-1 pl-3 pr-1"
                          >
                            <span className="font-medium text-neutral-800">
                              {NAMA_HARI[sch.hari]}, {sch.jam_mulai.slice(0, 5)} – {sch.jam_selesai.slice(0, 5)} WIB
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                deleteScheduleMutation.mutate(sch.id, {
                                  onError: (err) => toast.error(mapErrorMessage(err), 'Gagal menghapus jadwal'),
                                })
                              }
                              className="min-h-11 px-3 text-xs font-medium text-rose-600 underline hover:text-rose-800"
                            >
                              Hapus
                            </button>
                          </li>
                        ))}
                      </ul>

                      {(cl.class_schedules?.length ?? 0) === 0 && (
                        <p className="text-xs text-neutral-500">Belum ada jadwal rutin.</p>
                      )}

                      <form onSubmit={(e) => handleAddSchedule(e, cl.id)} className="grid grid-cols-2 gap-2 pt-2 sm:flex sm:flex-wrap">
                        <select
                          value={hari}
                          onChange={(e) => setHari(e.target.value)}
                          aria-label="Hari"
                          className={`${fieldClass} col-span-2 sm:col-span-1`}
                        >
                          {NAMA_HARI.map((namaHari, idx) => (
                            <option key={namaHari} value={idx}>
                              {namaHari}
                            </option>
                          ))}
                        </select>
                        <input
                          type="time"
                          value={jamMulai}
                          onChange={(e) => setJamMulai(e.target.value)}
                          aria-label="Jam mulai"
                          className={fieldClass}
                          required
                        />
                        <input
                          type="time"
                          value={jamSelesai}
                          onChange={(e) => setJamSelesai(e.target.value)}
                          aria-label="Jam selesai"
                          className={fieldClass}
                          required
                        />
                        <Button type="submit" size="sm" className="col-span-2 sm:col-span-1" loading={addScheduleMutation.isPending}>
                          + Jadwal
                        </Button>
                      </form>
                    </div>

                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-x-2">
                        <h4 className="font-bold text-sm text-neutral-900">
                          Mahasiswa Terdaftar ({cl.enrollments?.length ?? 0})
                        </h4>
                        <span className="text-xs text-neutral-500">
                          Otomatis dari kelompok & enrollment manual
                        </span>
                      </div>
                      <ul className="max-h-64 space-y-1.5 overflow-y-auto rounded-lg border border-neutral-200 bg-neutral-50 p-2 text-sm">
                        {cl.enrollments?.map((en) => (
                          <li
                            key={en.id}
                            className="flex items-center justify-between gap-2 rounded-md border border-neutral-200 bg-white px-2 py-1.5"
                          >
                            <div className="flex min-w-0 flex-wrap items-center gap-2">
                              <span className="font-medium text-neutral-800">{en.profiles?.nama}</span>
                              <Badge variant={en.sumber === 'manual' ? 'warning' : 'outline'} size="sm">
                                {en.sumber === 'manual' ? 'Lintas Kelompok' : 'Kelompok'}
                              </Badge>
                            </div>
                            {en.sumber === 'manual' ? (
                              <button
                                type="button"
                                onClick={() =>
                                  unenrollMutation.mutate(en.id, {
                                    onError: (err) => toast.error(mapErrorMessage(err)),
                                  })
                                }
                                className="min-h-9 shrink-0 px-2 text-xs font-medium text-rose-600 underline hover:text-rose-800"
                              >
                                Keluarkan
                              </button>
                            ) : (
                              <span className="text-[11px] text-neutral-400">Terkunci</span>
                            )}
                          </li>
                        ))}
                      </ul>

                      <form onSubmit={(e) => handleEnrollManual(e, cl.id)} className="space-y-2 pt-1">
                        <label htmlFor={`enroll-${cl.id}`} className="block text-xs font-semibold text-neutral-700">
                          Tambah Enrollment Lintas Kelompok (Manual)
                        </label>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <select
                            id={`enroll-${cl.id}`}
                            value={mahasiswaId}
                            onChange={(e) => setMahasiswaId(e.target.value)}
                            className={`${fieldClass} min-w-0 flex-1`}
                          >
                            <option value="">-- Pilih Mahasiswa Lintas Kelompok --</option>
                            {students?.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.nama}
                              </option>
                            ))}
                          </select>
                          <Button type="submit" size="sm" loading={enrollMutation.isPending}>
                            + Tambah
                          </Button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </Card>
            )
          })
        )}
      </div>

      <ConfirmDialog
        isOpen={!!deletingClass}
        title="Hapus kelas?"
        variant="danger"
        confirmLabel="Ya, Hapus"
        loading={deleteClassMutation.isPending}
        onClose={() => setDeletingClass(null)}
        onConfirm={() =>
          deletingClass &&
          deleteClassMutation.mutate(deletingClass.id, {
            onSuccess: () => {
              toast.success('Kelas dihapus.')
              setDeletingClass(null)
            },
            onError: (err) => {
              toast.error(mapErrorMessage(err), 'Gagal menghapus kelas')
              setDeletingClass(null)
            },
          })
        }
        description={`Hapus kelas ${deletingClass?.label ?? ''}? Sesi yang sudah terbentuk dapat terhapus.`}
      />
    </div>
  )
}