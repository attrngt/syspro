import { describe, it, expect } from 'vitest'
import { formatTimeWib, formatDateWib, formatDateTimeId, toDateStringWib, addDaysYmd, startOfWeekYmd, addMonthsYmd, formatMonthYearYmd, formatShortDateYmd, toDateTimeLocalWib, fromDateTimeLocalWib } from './time'

describe('formatTimeWib', () => {
  it('mengonversi waktu UTC ke format HH.mm WIB (UTC+7)', () => {
    const utcDate = new Date('2026-10-14T01:00:00Z')
    expect(formatTimeWib(utcDate)).toBe('08.00')
  })

  it('memformat tanggal ke nama hari dan tanggal pendek WIB', () => {
    const utcDate = new Date('2026-10-14T01:00:00Z')
    const formatted = formatDateWib(utcDate)
    expect(formatted).toContain('14')
  })

  it('memformat tanggal lengkap beserta jam WIB', () => {
    const utcDate = new Date('2026-10-14T01:00:00Z')
    const formatted = formatDateTimeId(utcDate)
    expect(formatted).toContain('08.00 WIB')
  })

  it('toDateStringWib mengembalikan string YYYY-MM-DD dalam WIB', () => {
    const utcDate = new Date('2026-10-14T18:00:00Z') // 15 Okt 01.00 WIB
    expect(toDateStringWib(utcDate)).toBe('2026-10-15')
  })
})
describe('aritmetika tanggal kalender', () => {
  it('menambah hari melewati batas bulan dan tahun', () => {
    expect(addDaysYmd('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDaysYmd('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('menentukan Senin awal minggu', () => {
    expect(startOfWeekYmd('2026-12-06')).toBe('2026-11-30') // Minggu
    expect(startOfWeekYmd('2026-12-07')).toBe('2026-12-07') // Senin
    expect(startOfWeekYmd('2026-12-10')).toBe('2026-12-07') // Kamis
  })

  it('menggeser bulan', () => {
    expect(addMonthsYmd('2026-12-15', 1)).toBe('2027-01-01')
    expect(addMonthsYmd('2026-01-31', -1)).toBe('2025-12-01')
  })

  it('format bulan dan tanggal pendek', () => {
    expect(formatMonthYearYmd('2026-12-01')).toBe('Desember 2026')
    expect(formatShortDateYmd('2026-12-07')).toBe('7 Des')
  })
})

describe('datetime-local WIB', () => {
  it('menampilkan jam WIB terlepas dari zona perangkat', () => {
    expect(toDateTimeLocalWib('2026-12-07T02:00:00.000Z')).toBe('2026-12-07T09:00')
  })

  it('mengonversi kembali ke UTC', () => {
    expect(fromDateTimeLocalWib('2026-12-07T09:00')).toBe('2026-12-07T02:00:00.000Z')
  })
})
