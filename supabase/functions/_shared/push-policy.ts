/**
 * Kebijakan pengiriman Web Push (fungsi murni, tanpa I/O).
 *
 * Notifikasi selalu tersimpan di inbox. Push ke perangkat dikirim oleh
 * `run-reminders` (setiap 5 menit) untuk notifikasi yang belum punya
 * `push_sent_at`, kecuali saat jam tenang (AGENTS 6.5 dan 9.4).
 */
import { isQuietHour } from './quiet-hours.ts'

/** Notifikasi lebih lama dari ini tidak lagi dikirim sebagai push. */
export const PUSH_LOOKBACK_MS = 24 * 60 * 60 * 1000

/** Batas jumlah notifikasi yang diproses per run. */
export const PUSH_MAX_PER_RUN = 500

/** Jumlah subscription yang dikirim paralel per batch (AGENTS 9.4). */
export const PUSH_BATCH_SIZE = 50

/** Push boleh dikirim sekarang? Tidak saat jam tenang 21.00–06.30 WIB. */
export function canSendPush(now: Date): boolean {
  return !isQuietHour(now)
}

/** Awal jendela notifikasi yang masih layak dikirim sebagai push. */
export function pushWindowStart(now: Date): Date {
  return new Date(now.getTime() - PUSH_LOOKBACK_MS)
}

/** 404 atau 410 dari push service berarti subscription tidak berlaku lagi. */
export function isExpiredSubscription(statusCode: number | undefined): boolean {
  return statusCode === 404 || statusCode === 410
}

export interface PushNotificationRow {
  id: string
  judul: string
  isi: string
  aksi_url: string | null
}

/** Isi pesan push yang dibaca service worker (`src/sw.ts`). */
export function buildPushPayload(n: PushNotificationRow): string {
  return JSON.stringify({
    id: n.id,
    judul: n.judul,
    isi: n.isi,
    aksi_url: n.aksi_url ?? '/',
  })
}

/** Bagi array menjadi potongan berukuran `size`. */
export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}
