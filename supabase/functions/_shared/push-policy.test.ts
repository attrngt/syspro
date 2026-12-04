import { describe, expect, it } from 'vitest'
import {
  buildPushPayload,
  canSendPush,
  chunk,
  isExpiredSubscription,
  pushWindowStart,
  PUSH_LOOKBACK_MS,
} from './push-policy'

// Helper: jam WIB pada 7 Des 2026 -> Date UTC
const wib = (hh: number, mm = 0) => new Date(Date.UTC(2026, 11, 7, hh - 7, mm))

describe('canSendPush (jam tenang 21.00–06.30 WIB)', () => {
  it('mengizinkan push pada siang hari', () => {
    expect(canSendPush(wib(10))).toBe(true)
  })
  it('menahan push pukul 21.00 dan 23.00 WIB', () => {
    expect(canSendPush(wib(21))).toBe(false)
    expect(canSendPush(wib(23))).toBe(false)
  })
  it('menahan push pukul 06.29 dan mengizinkan pukul 06.30 WIB', () => {
    expect(canSendPush(wib(6, 29))).toBe(false)
    expect(canSendPush(wib(6, 30))).toBe(true)
  })
})

describe('pushWindowStart', () => {
  it('mundur 24 jam dari sekarang', () => {
    const now = wib(10)
    expect(now.getTime() - pushWindowStart(now).getTime()).toBe(PUSH_LOOKBACK_MS)
  })
})

describe('isExpiredSubscription', () => {
  it('404 dan 410 berarti subscription dihapus', () => {
    expect(isExpiredSubscription(404)).toBe(true)
    expect(isExpiredSubscription(410)).toBe(true)
  })
  it('error lain tidak menghapus subscription', () => {
    expect(isExpiredSubscription(500)).toBe(false)
    expect(isExpiredSubscription(undefined)).toBe(false)
  })
})

describe('buildPushPayload', () => {
  it('memakai "/" jika aksi_url kosong', () => {
    const payload = JSON.parse(buildPushPayload({ id: 'n1', judul: 'J', isi: 'I', aksi_url: null }))
    expect(payload).toEqual({ id: 'n1', judul: 'J', isi: 'I', aksi_url: '/' })
  })
})

describe('chunk', () => {
  it('membagi 120 item menjadi 50, 50, 20', () => {
    const parts = chunk(Array.from({ length: 120 }, (_, i) => i), 50)
    expect(parts.map((p) => p.length)).toEqual([50, 50, 20])
  })
})
