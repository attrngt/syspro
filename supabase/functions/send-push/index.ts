import { z } from 'npm:zod@3'
import { corsHeaders } from '../_shared/cors.ts'
import { createAdminClient } from '../_shared/supabase-admin.ts'
import { canSendPush } from '../_shared/push-policy.ts'
import { configureVapid, deliverPush, type PendingPushRow } from '../_shared/push-delivery.ts'

// Pengiriman push untuk notifikasi tertentu (dipanggil server dengan service role).
// Pengiriman rutin dilakukan oleh run-reminders setiap 5 menit.
const PayloadSchema = z.object({
  notification_ids: z.array(z.string().uuid()).max(500),
})

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Hanya service role yang boleh memicu pengiriman push.
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  const auth = req.headers.get('Authorization') ?? ''
  if (!serviceKey || auth !== `Bearer ${serviceKey}`) {
    return json({ ok: false, pesan: 'Tidak diizinkan' }, 401)
  }

  if (!canSendPush(new Date())) {
    return json({ ok: true, skipped: true })
  }
  if (!configureVapid()) {
    return json({ ok: false, pesan: 'Kunci VAPID belum dikonfigurasi' }, 500)
  }

  try {
    const parsed = PayloadSchema.safeParse(await req.json())
    if (!parsed.success) {
      return json({ ok: false, pesan: 'Input tidak valid' }, 400)
    }

    const supabaseAdmin = createAdminClient()
    const { data: notifs } = await supabaseAdmin
      .from('notifications')
      .select('id, user_id, judul, isi, aksi_url')
      .in('id', parsed.data.notification_ids)
      .is('push_sent_at', null)

    const res = await deliverPush(supabaseAdmin, (notifs ?? []) as PendingPushRow[])
    return json({ ok: true, ...res })
  } catch {
    return json({ ok: false, pesan: 'Kesalahan pengiriman push' }, 500)
  }
})
