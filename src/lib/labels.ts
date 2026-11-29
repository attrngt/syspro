import { copy } from './copy'

/** Label kelompok dari data, contoh "2025 A". Tidak pernah ditulis sebagai konstanta (AGENTS 11.2). */
export function formatGroupLabel(
  group: { nama: string; cohorts?: { tahun: number } | null } | null | undefined
): string {
  if (!group) return '-'
  return `${group.cohorts?.tahun ?? ''} ${group.nama}`.trim() || '-'
}

/** Label jenis sesi untuk tag kartu jadwal. */
export function sessionTags(s: { jenis?: string | null; pengganti_dari_id?: string | null }): string[] {
  const tags: string[] = []
  if (s.jenis === 'uts') tags.push('UTS')
  if (s.jenis === 'uas') tags.push('UAS')
  if (s.pengganti_dari_id) tags.push('Pengganti')
  return tags
}

const MODE_LABEL: Record<string, string> = {
  online: copy.mode.online,
  offline: copy.mode.offline,
  tidak_ada: copy.mode.tidak_ada,
}

const SUMBER_LABEL: Record<string, string> = {
  dosen: 'Dosen',
  admin: 'Admin',
  default: 'Default sistem',
}

export function modeLabel(mode: string | null | undefined) {
  return mode ? (MODE_LABEL[mode] ?? mode) : copy.mode.menunggu
}

export function sumberLabel(sumber: string | null | undefined) {
  return sumber ? (SUMBER_LABEL[sumber] ?? sumber) : '-'
}
