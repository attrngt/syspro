import webpush from 'npm:web-push@3.6.7'
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import {
  buildPushPayload,
  chunk,
  isExpiredSubscription,
  PUSH_BATCH_SIZE,
  type PushNotificationRow,
} from './push-policy.ts'

export interface PendingPushRow extends PushNotificationRow {
  user_id: string
}

interface SubscriptionRow {
  id: string
  profile_id: string
  endpoint: string
  p256dh: string
  auth: string
}

let vapidReady = false

/**
 * Siapkan kunci VAPID dari secret Edge Function.
 * Butuh VAPID_PUBLIC_KEY (atau VITE_VAPID_PUBLIC_KEY) dan VAPID_PRIVATE_KEY.
 * Hanya hasil sukses yang di-cache agar secret yang baru ditambahkan langsung terbaca.
 */
export function configureVapid(): boolean {
  if (vapidReady) return true
  const pub = Deno.env.get('VAPID_PUBLIC_KEY') ?? Deno.env.get('VITE_VAPID_PUBLIC_KEY') ?? ''
  const priv = Deno.env.get('VAPID_PRIVATE_KEY') ?? ''
  const subject = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:it@prodi.example.ac.id'
  if (!pub || !priv) return false
  try {
    webpush.setVapidDetails(subject, pub, priv)
    vapidReady = true
  } catch {
    console.error('[push] Konfigurasi VAPID tidak valid')
  }
  return vapidReady
}

/**
 * Kirim push untuk notifikasi yang diberikan. `push_sent_at` diisi jika minimal satu
 * perangkat menerima. Kegagalan per endpoint dicatat dengan ID saja dan tidak
 * menghentikan batch. Subscription 404/410 dihapus.
 */
export async function deliverPush(
  supabaseAdmin: SupabaseClient,
  notifs: PendingPushRow[]
): Promise<{ sent: number; failed: number }> {
  if (notifs.length === 0 || !configureVapid()) return { sent: 0, failed: 0 }

  const userIds = [...new Set(notifs.map((n) => n.user_id))]
  const { data: subs, error } = await supabaseAdmin
    .from('push_subscriptions')
    .select('id, profile_id, endpoint, p256dh, auth')
    .in('profile_id', userIds)
  if (error) {
    console.error('[push] Gagal membaca push_subscriptions')
    return { sent: 0, failed: notifs.length }
  }

  const subsByUser = new Map<string, SubscriptionRow[]>()
  for (const s of (subs ?? []) as SubscriptionRow[]) {
    const list = subsByUser.get(s.profile_id) ?? []
    list.push(s)
    subsByUser.set(s.profile_id, list)
  }

  const expired = new Set<string>()
  let sent = 0
  let failed = 0

  for (const notif of notifs) {
    const targets = (subsByUser.get(notif.user_id) ?? []).filter((s) => !expired.has(s.id))
    if (targets.length === 0) continue

    const payload = buildPushPayload(notif)
    let anySuccess = false

    for (const batch of chunk(targets, PUSH_BATCH_SIZE)) {
      const results = await Promise.allSettled(
        batch.map((sub) =>
          webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload, {
            TTL: 60 * 60 * 12,
          })
        )
      )
      results.forEach((res, i) => {
        if (res.status === 'fulfilled') {
          anySuccess = true
          return
        }
        const statusCode = (res.reason as { statusCode?: number } | null)?.statusCode
        if (isExpiredSubscription(statusCode)) expired.add(batch[i].id)
        // Log hanya ID (AGENTS aturan 12).
        console.error(`[push] gagal notif=${notif.id} sub=${batch[i].id} status=${statusCode ?? '-'}`)
      })
    }

    if (anySuccess) {
      await supabaseAdmin
        .from('notifications')
        .update({ push_sent_at: new Date().toISOString() })
        .eq('id', notif.id)
        .is('push_sent_at', null)
      sent++
    } else {
      failed++
    }
  }

  if (expired.size > 0) {
    await supabaseAdmin.from('push_subscriptions').delete().in('id', [...expired])
  }

  return { sent, failed }
}
