const WIB_TIMEZONE = 'Asia/Jakarta'

/** Format jam ke HH.mm WIB (contoh: "08.00") sesuai PRD */
export function formatTimeWib(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: WIB_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(date)
    .replace(':', '.')
}

/** Format tanggal ke Bahasa Indonesia (contoh: "Rabu, 14 Okt") */
export function formatDateWib(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: WIB_TIMEZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  }).format(date)
}

/** Format lengkap tanggal dan jam ke Bahasa Indonesia */
export function formatDateTimeId(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate
  const tgl = new Intl.DateTimeFormat('id-ID', {
    timeZone: WIB_TIMEZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
  const jam = formatTimeWib(date)
  return `${tgl}, ${jam} WIB`
}

/** Format tanggal ke YYYY-MM-DD dalam zona Asia/Jakarta */
export function toDateStringWib(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate
  return date.toLocaleDateString('en-CA', { timeZone: WIB_TIMEZONE })
}
// ---------------------------------------------------------------------------
// Aritmetika tanggal kalender (string "YYYY-MM-DD" dalam WIB).
// Semua perhitungan memakai UTC agar tidak terpengaruh zona waktu perangkat.
// ---------------------------------------------------------------------------

function parseYmd(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

function toYmd(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/** Tambah n hari ke tanggal "YYYY-MM-DD". */
export function addDaysYmd(ymd: string, n: number): string {
  const d = parseYmd(ymd)
  d.setUTCDate(d.getUTCDate() + n)
  return toYmd(d)
}

/** Hari dalam minggu (0 = Minggu) untuk tanggal "YYYY-MM-DD". */
export function dayOfWeekYmd(ymd: string): number {
  return parseYmd(ymd).getUTCDay()
}

/** Senin pada minggu yang memuat tanggal tersebut. */
export function startOfWeekYmd(ymd: string): string {
  const dow = dayOfWeekYmd(ymd)
  return addDaysYmd(ymd, dow === 0 ? -6 : 1 - dow)
}

/** Tanggal pertama bulan ("YYYY-MM-01"). */
export function startOfMonthYmd(ymd: string): string {
  return `${ymd.slice(0, 7)}-01`
}

/** Geser bulan sebanyak n, hasilnya tanggal 1 bulan tersebut. */
export function addMonthsYmd(ymd: string, n: number): string {
  const d = parseYmd(startOfMonthYmd(ymd))
  d.setUTCMonth(d.getUTCMonth() + n)
  return toYmd(d)
}

/** Label bulan dan tahun, contoh "Desember 2026". */
export function formatMonthYearYmd(ymd: string): string {
  return new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(
    parseYmd(ymd)
  )
}

/** Label tanggal pendek, contoh "7 Des". */
export function formatShortDateYmd(ymd: string): string {
  return new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', day: 'numeric', month: 'short' }).format(
    parseYmd(ymd)
  )
}

/**
 * Nilai untuk <input type="datetime-local"> yang mewakili jam WIB,
 * terlepas dari zona waktu perangkat. Contoh: "2026-12-07T09:00".
 */
export function toDateTimeLocalWib(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate
  const wib = new Date(date.getTime() + 7 * 3600 * 1000)
  return wib.toISOString().slice(0, 16)
}

/** Ubah nilai datetime-local (dibaca sebagai WIB) menjadi ISO UTC. */
export function fromDateTimeLocalWib(value: string): string {
  return new Date(`${value}:00+07:00`).toISOString()
}
