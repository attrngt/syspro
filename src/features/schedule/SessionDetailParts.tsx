import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ModeBadge, type SessionMode, type SessionStatus } from '../../components/ui/Badge'
import { Icon } from '../../components/ui/Icon'
import { formatDateWib, formatTimeWib } from '../../lib/time'
import { copy } from '../../lib/copy'
import { formatGroupLabel, sessionTags, modeLabel, sumberLabel } from '../../lib/labels'
import type { SessionDetailItem } from '../lecturer/useLecturerSessions'

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="-ml-1 inline-flex min-h-11 items-center gap-1 px-1 text-sm font-medium text-neutral-600 hover:text-neutral-900"
    >
      <Icon name="chevronLeft" className="h-4 w-4" />
      {children}
    </Link>
  )
}

function InfoRow({ icon, label, children }: { icon: 'calendar' | 'clock' | 'user' | 'users' | 'pin'; label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <Icon name={icon} className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
      <div className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-4">
        <div className="text-xs text-neutral-500">{label}</div>
        <div className="text-sm font-medium text-neutral-900 sm:text-right">{children}</div>
      </div>
    </div>
  )
}

export function SessionInfoCard({ session, showDosen = true }: { session: SessionDetailItem; showDosen?: boolean }) {
  const cls = session.classes
  const nTotal = cls?.jumlah_pertemuan ?? session.pertemuan_ke
  const tags = sessionTags(session)
  const cancelled = session.status === 'dibatalkan'

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {cls?.courses?.kode && <div className="font-mono text-xs text-neutral-500">{cls.courses.kode}</div>}
          <h2 className={`text-lg font-bold leading-snug text-neutral-900 sm:text-xl ${cancelled ? 'line-through decoration-neutral-400' : ''}`}>
            {cls?.courses?.nama ?? 'Mata Kuliah'}
          </h2>
          {tags.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <span key={t} className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-xs font-semibold text-amber-800">
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
        <ModeBadge mode={session.mode as SessionMode} status={session.status as SessionStatus} />
      </div>

      <div className="mt-4 divide-y divide-neutral-100 border-t border-neutral-100">
        <InfoRow icon="calendar" label="Hari, tanggal">
          {formatDateWib(session.tanggal)} {session.tanggal.slice(0, 4)}
        </InfoRow>
        <InfoRow icon="clock" label="Waktu">
          <span className="font-mono">
            {formatTimeWib(session.mulai_at)} – {formatTimeWib(session.selesai_at)} WIB
          </span>
        </InfoRow>
        <InfoRow icon="users" label="Kelas & pertemuan">
          Kelas {formatGroupLabel(cls?.student_groups)} · {copy.dosen.pertemuanLabel(session.pertemuan_ke, nTotal)}
        </InfoRow>
        {showDosen && cls?.profiles?.nama && (
          <InfoRow icon="user" label="Dosen">
            {cls.profiles.nama}
          </InfoRow>
        )}
        {session.mode_source && (
          <InfoRow icon="user" label="Sumber mode">
            {sumberLabel(session.mode_source)}
          </InfoRow>
        )}
        <InfoRow icon="pin" label={copy.lokasi.ruangan}>
          {session.ruangan || <span className="font-normal text-neutral-400">{copy.lokasi.belumDiisi}</span>}
        </InfoRow>
      </div>

      {session.link_online && (
        <a
          href={session.link_online}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-status-online px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700 sm:w-auto"
        >
          {copy.lokasi.bukaLink}
          <Icon name="external" className="h-4 w-4" />
        </a>
      )}
    </div>
  )
}

export function ConfirmationHistory({ session, showActor = false }: { session: SessionDetailItem; showActor?: boolean }) {
  const items = [...(session.session_confirmations ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at))
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold text-neutral-900">{copy.konfirmasi.riwayat}</h2>
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-neutral-300 bg-white p-4 text-center text-xs text-neutral-500">
          Belum ada riwayat konfirmasi untuk sesi ini.
        </p>
      ) : (
        <ol className="relative space-y-3 border-l border-neutral-200 pl-5">
          {items.map((item) => (
            <li key={item.id} className="relative">
              <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-neutral-900" />
              <div className="text-sm font-semibold text-neutral-900">
                {item.mode_lama ? (
                  <>
                    <span className="text-neutral-500">{modeLabel(item.mode_lama)}</span> → {modeLabel(item.mode_baru)}
                  </>
                ) : (
                  modeLabel(item.mode_baru)
                )}
              </div>
              <div className="mt-0.5 text-xs text-neutral-500">
                {sumberLabel(item.sumber)}
                {showActor && item.profiles?.nama ? ` (${item.profiles.nama})` : ''} ·{' '}
                {formatDateWib(item.created_at)} {formatTimeWib(item.created_at)} WIB
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
