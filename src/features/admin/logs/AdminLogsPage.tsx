import { useState } from 'react'
import { useModeChangeLogs, useSystemAdminLogs } from './useAdminLogs'
import { formatDateWib, formatTimeWib } from '../../../lib/time'
import { modeLabel, sumberLabel } from '../../../lib/labels'
import { PageHeader } from '../../../components/ui/PageHeader'

export function AdminLogsPage() {
  const [tab, setTab] = useState<'mode' | 'admin'>('mode')
  const { data: modeLogs, isLoading: loadingMode } = useModeChangeLogs()
  const { data: adminLogs, isLoading: loadingAdmin } = useSystemAdminLogs()

  return (
    <div className="space-y-6">
      <PageHeader
        title="Log Audit & Riwayat"
        description="Catatan permanen seluruh perubahan mode kuliah dan aksi admin."
      />

      <div className="inline-flex w-full rounded-lg border border-neutral-300 bg-white p-0.5 sm:w-auto" role="tablist">
        {(
          [
            { id: 'mode', label: 'Riwayat Perubahan Mode' },
            { id: 'admin', label: 'Log Aksi Admin' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`min-h-10 flex-1 rounded-md px-4 text-sm font-medium transition-colors sm:flex-none ${
              tab === t.id ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'mode' ? (
        <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xs">
          <table className="w-full text-left border-collapse text-sm rtable">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-wider text-neutral-600">
                <th className="p-3.5 font-bold">Waktu (WIB)</th>
                <th className="p-3.5 font-bold">Mata Kuliah & Kelas</th>
                <th className="p-3.5 font-bold">Perubahan Mode</th>
                <th className="p-3.5 font-bold">Aktor & Sumber</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loadingMode ? (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-neutral-500">Memuat riwayat mode...</td>
                </tr>
              ) : !modeLogs || modeLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-neutral-500">Belum ada riwayat perubahan mode.</td>
                </tr>
              ) : (
                modeLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-neutral-50/60">
                    <td data-label="Waktu (WIB)" className="p-3.5 font-mono text-xs">
                      {formatDateWib(log.created_at)} · {formatTimeWib(log.created_at)}
                    </td>
                    <td data-label="Mata Kuliah & Kelas" className="p-3.5">
                      <div className="font-medium">
                        {log.sessions?.classes?.courses?.kode} - {log.sessions?.classes?.courses?.nama} (Kelas{' '}
                        {log.sessions?.classes?.student_groups ? `${log.sessions.classes.student_groups.cohorts?.tahun ?? ''} ${log.sessions.classes.student_groups.nama}`.trim() : '-'})
                      </div>
                      {log.sessions?.tanggal && (
                        <div className="text-xs text-neutral-500">
                          Jadwal: {formatDateWib(log.sessions.tanggal)}{' '}
                          {formatTimeWib(log.sessions.mulai_at)} WIB
                        </div>
                      )}
                    </td>
                    <td data-label="Perubahan Mode" className="p-3.5 text-sm">
                      <span className="text-neutral-500">{modeLabel(log.mode_lama)}</span> →{' '}
                      <span className="font-semibold">{modeLabel(log.mode_baru)}</span>
                    </td>
                    <td data-label="Aktor & Sumber" className="p-3.5">
                      <span className="font-medium">{log.profiles?.nama ?? 'Sistem Otomatis'}</span>
                      <span className="text-xs text-neutral-600 ml-1">
                        (sumber: {sumberLabel(log.sumber)})
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xs">
          <table className="w-full text-left border-collapse text-sm rtable">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-wider text-neutral-600">
                <th className="p-3.5 font-bold">Waktu (WIB)</th>
                <th className="p-3.5 font-bold">Aktor</th>
                <th className="p-3.5 font-bold">Aksi</th>
                <th className="p-3.5 font-bold">Target</th>
                <th className="p-3.5 font-bold">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loadingAdmin ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-neutral-500">Memuat log admin...</td>
                </tr>
              ) : !adminLogs || adminLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-neutral-500">Belum ada log aksi admin.</td>
                </tr>
              ) : (
                adminLogs.map((item) => (
                  <tr key={item.id} className="hover:bg-neutral-50/60">
                    <td data-label="Waktu (WIB)" className="p-3.5 font-mono text-xs">
                      {formatDateWib(item.created_at)} · {formatTimeWib(item.created_at)}
                    </td>
                    <td data-label="Aktor" className="p-3.5 font-medium">{item.profiles?.nama ?? 'Sistem'}</td>
                    <td data-label="Aksi" className="p-3.5 font-mono text-xs">{item.aksi}</td>
                    <td data-label="Target" className="p-3.5 text-xs text-neutral-600">
                      {item.target_tipe ?? '-'}
                    </td>
                    <td data-label="Detail" className="p-3.5 font-mono text-xs text-neutral-700">
                      <div className="max-w-md break-all">{item.detail ? JSON.stringify(item.detail) : '-'}</div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}