import { Link } from 'react-router-dom'
import { useNotifications, useMarkNotificationRead } from './usePushSubscription'
import { formatDateWib, formatTimeWib } from '../../lib/time'
import { PageHeader } from '../../components/ui/PageHeader'
import { CardSkeleton } from '../../components/ui/Skeleton'
import { Icon } from '../../components/ui/Icon'

export function NotificationListPage() {
  const { data: notifications, isLoading } = useNotifications()
  const markReadMutation = useMarkNotificationRead()
  const unread = (notifications ?? []).filter((n) => !n.read_at).length

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        title="Notifikasi"
        description={unread > 0 ? `${unread} notifikasi belum dibaca` : 'Semua notifikasi sudah dibaca.'}
      />

      {isLoading ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : !notifications || notifications.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-500">
          <Icon name="bell" className="mb-2 h-8 w-8 text-neutral-300" />
          Belum ada notifikasi.
        </div>
      ) : (
        <ul className="space-y-2.5">
          {notifications.map((n) => {
            const isUnread = !n.read_at
            return (
              <li
                key={n.id}
                className={`rounded-xl border p-4 transition-colors ${
                  isUnread ? 'border-neutral-300 bg-white' : 'border-neutral-200 bg-neutral-50/60'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${isUnread ? 'bg-status-online' : 'bg-transparent'}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                      <div className={`text-sm leading-snug ${isUnread ? 'font-semibold text-neutral-900' : 'font-medium text-neutral-700'}`}>
                        {isUnread && <span className="sr-only">Belum dibaca: </span>}
                        {n.judul}
                      </div>
                      <time className="shrink-0 text-xs text-neutral-500" dateTime={n.created_at}>
                        {formatDateWib(n.created_at)} · {formatTimeWib(n.created_at)}
                      </time>
                    </div>

                    <p className="mt-1 break-words text-sm text-neutral-600">{n.isi}</p>

                    {(n.aksi_url || isUnread) && (
                      <div className="mt-2 flex flex-wrap items-center gap-x-4">
                        {n.aksi_url && (
                          <Link
                            to={n.aksi_url}
                            onClick={() => {
                              if (isUnread) markReadMutation.mutate(n.id)
                            }}
                            className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-neutral-900 hover:underline"
                          >
                            Buka Sesi
                            <Icon name="chevronRight" className="h-4 w-4" />
                          </Link>
                        )}
                        {isUnread && (
                          <button
                            type="button"
                            onClick={() => markReadMutation.mutate(n.id)}
                            disabled={markReadMutation.isPending && markReadMutation.variables === n.id}
                            className="inline-flex min-h-11 items-center text-sm text-neutral-600 underline underline-offset-4 hover:text-neutral-900 disabled:opacity-50"
                          >
                            Tandai dibaca
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
