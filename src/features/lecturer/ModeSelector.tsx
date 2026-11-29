import { copy } from '../../lib/copy'

export type SelectableMode = 'online' | 'offline' | 'tidak_ada'

interface ModeSelectorProps {
  value: SelectableMode | null
  onChange: (mode: SelectableMode) => void
  disabled?: boolean
}

const OPTIONS: Array<{ value: SelectableMode; label: string; hint: string; dot: string }> = [
  { value: 'online', label: copy.mode.online, hint: 'Kuliah daring melalui tautan kelas.', dot: 'bg-status-online' },
  { value: 'offline', label: copy.mode.offline, hint: 'Kuliah tatap muka di ruangan.', dot: 'bg-status-offline' },
  {
    value: 'tidak_ada',
    label: copy.mode.tidak_ada,
    // TODO(keputusan A12): Tidak Ada membatalkan sesi dan membuat tagihan kelas pengganti.
    hint: 'Sesi dibatalkan dan tagihan kelas pengganti dibuat.',
    dot: 'bg-status-none',
  },
]

export function ModeSelector({ value, onChange, disabled }: ModeSelectorProps) {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label="Pilih mode kuliah">
      {OPTIONS.map((opt) => {
        const selected = value === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(opt.value)}
            className={`flex min-h-14 w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors disabled:opacity-50 ${
              selected
                ? 'border-neutral-900 bg-neutral-900 text-white'
                : 'border-neutral-300 bg-white text-neutral-900 hover:border-neutral-500'
            }`}
          >
            <span
              className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${
                selected ? 'border-white' : 'border-neutral-300'
              }`}
            >
              {selected && <span className="h-2 w-2 rounded-full bg-white" />}
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <span className={`h-2 w-2 rounded-full ${opt.dot}`} />
                {opt.label}
              </span>
              <span className={`mt-0.5 block text-xs ${selected ? 'text-neutral-300' : 'text-neutral-500'}`}>
                {opt.hint}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
