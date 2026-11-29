-- Hapus trigger lama v1 `holidays_cancel_sessions`.
--
-- Trigger ini (migrasi awal) membatalkan semua sesi pada tanggal libur yang baru
-- ditambahkan lewat UPDATE langsung tanpa `app.via_rpc`, sehingga:
--   1. `guard_session_mode` menolaknya, dan RPC `admin_upsert_holiday` gagal dengan
--      "Mode dan status sesi hanya boleh diubah lewat fungsi resmi" setiap kali tanggal
--      tersebut sudah memiliki sesi.
--   2. Bertentangan dengan AGENTS 6.8 / keputusan final 9: tanggal merah tanpa flag
--      `is_libur_kuliah` tidak boleh membatalkan sesi, dan pembatalan karena libur
--      wajib lewat `batalkan_sesi_internal` (notifikasi + tagihan pengganti).
--
-- Pembatalan karena libur sudah ditangani `admin_upsert_holiday` (v2.2).

drop trigger if exists holidays_cancel_sessions on public.holidays;
drop function if exists public.cancel_sessions_on_holiday();
