export function InstallGuide() {
  return (
    <section className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-5">
      <div>
        <h2 className="text-sm font-semibold text-neutral-900">Panduan Instal Aplikasi (PWA)</h2>
        <p className="mt-0.5 text-xs text-neutral-500">
          Instal SysPro di perangkat Anda untuk akses jadwal offline dan notifikasi instan.
        </p>
      </div>
      <div className="grid gap-3 text-xs text-neutral-700 sm:grid-cols-2">
        <div className="rounded-lg bg-neutral-50 p-3">
          <div className="font-semibold text-neutral-900">iOS (Safari, wajib iOS 16.4+ untuk Web Push)</div>
          <ol className="mt-1.5 list-inside list-decimal space-y-1">
            <li>Ketuk tombol Bagikan (Share) di bagian bawah Safari.</li>
            <li>
              Pilih <strong>"Tambah ke Layar Utama" (Add to Home Screen)</strong>.
            </li>
            <li>Buka SysPro dari Layar Utama, lalu aktifkan notifikasi di halaman ini.</li>
          </ol>
        </div>
        <div className="rounded-lg bg-neutral-50 p-3">
          <div className="font-semibold text-neutral-900">Android (Chrome) / Desktop</div>
          <p className="mt-1.5">
            Ketuk menu titik tiga di pojok kanan atas browser, lalu pilih <strong>"Instal aplikasi"</strong> atau{' '}
            <strong>"Tambahkan ke Layar utama"</strong>.
          </p>
        </div>
      </div>
    </section>
  )
}
