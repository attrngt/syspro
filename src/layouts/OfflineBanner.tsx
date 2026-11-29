import { useIsOnline } from '../lib/useIsOnline'
import { copy } from '../lib/copy'
import { Icon } from '../components/ui/Icon'

export function OfflineBanner() {
  const isOnline = useIsOnline()
  if (isOnline) return null
  return (
    <div
      role="status"
      className="sticky top-0 z-40 flex items-center justify-center gap-2 bg-amber-400 px-4 py-2 text-center text-xs font-semibold text-neutral-950"
    >
      <Icon name="wifiOff" className="h-4 w-4 shrink-0" />
      <span>{copy.offline.offlineBanner}</span>
    </div>
  )
}
