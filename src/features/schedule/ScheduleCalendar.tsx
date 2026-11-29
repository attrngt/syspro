import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ModeBadge, type SessionMode, type SessionStatus } from '../../components/ui/Badge'
import { Icon } from '../../components/ui/Icon'
import {
  addDaysYmd,
  addMonthsYmd,
  dayOfWeekYmd,
  formatDateWib,
  formatMonthYearYmd,
  formatShortDateYmd,
  formatTimeWib,
  startOfMonthYmd,
  startOfWeekYmd,
  toDateStringWib,
} from '../../lib/time'

export interface ScheduleItem {
  id: string
  tanggal: string
  mulai_at: string
  selesai_at: string
  mode: SessionMode
  status: SessionStatus
  title: string
  subtitle?: string
  meta?: string
  tags?: string[]
  href: string
}

const WEEKDAYS_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

/** Warna titik ringkas per sesi pada kalender bulanan. */
function dotClass(item: ScheduleItem) {
  if (item.status === 'dibatalkan') return 'bg-neutral-300'
  if (item.status === 'default_offline') return 'bg-status-offline/60'
  if (item.mode === 'online') return 'bg-status-online'
  if (item.mode === 'offline') return 'bg-status-offline'
  if (item.mode === 'tidak_ada') return 'bg-status-none'
  return 'bg-status-waiting'
}

export function ScheduleCard({ item, showDate = false }: { item: ScheduleItem; showDate?: boolean }) {
  const cancelled = item.status === 'dibatalkan'
  return (
    <Link
      to={item.href}
      className="group block rounded-xl border border-neutral-200 bg-white p-4 transition-colors hover:border-neutral-400 focus-visible:border-neutral-900"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-neutral-600">
            {showDate && <span>{formatDateWib(item.tanggal)}</span>}
            {showDate && <span className="text-neutral-300">•</span>}
            <span className="font-mono text-neutral-800">
              {formatTimeWib(item.mulai_at)}–{formatTimeWib(item.selesai_at)} WIB
            </span>
          </div>
          <div
            className={`mt-1 font-semibold leading-snug text-neutral-900 ${cancelled ? 'text-neutral-500 line-through' : ''}`}
          >
            {item.title}
          </div>
          {item.subtitle && <div className="mt-0.5 text-xs text-neutral-600">{item.subtitle}</div>}
          {(item.meta || (item.tags && item.tags.length > 0)) && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-neutral-500">
              {item.tags?.map((t) => (
                <span
                  key={t}
                  className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-800"
                >
                  {t}
                </span>
              ))}
              {item.meta && <span className="truncate">{item.meta}</span>}
            </div>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <ModeBadge mode={item.mode} status={item.status} />
          <Icon
            name="chevronRight"
            className="h-4 w-4 text-neutral-300 transition-colors group-hover:text-neutral-600"
          />
        </div>
      </div>
    </Link>
  )
}

function NavButton({ dir, onClick, label }: { dir: 'prev' | 'next'; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid h-11 w-11 place-items-center rounded-lg border border-neutral-300 bg-white text-neutral-700 transition-colors hover:bg-neutral-50"
    >
      <Icon name={dir === 'prev' ? 'chevronLeft' : 'chevronRight'} className="h-4 w-4" />
    </button>
  )
}

function groupByDate(items: ScheduleItem[]) {
  const map = new Map<string, ScheduleItem[]>()
  for (const it of items) {
    const list = map.get(it.tanggal)
    if (list) list.push(it)
    else map.set(it.tanggal, [it])
  }
  for (const list of map.values()) list.sort((a, b) => a.mulai_at.localeCompare(b.mulai_at))
  return map
}

/** Tanggal awal tampilan: hari ini, atau sesi pertama jika semester belum dimulai. */
function initialAnchor(items: ScheduleItem[], today: string) {
  if (items.length === 0) return today
  const first = items.reduce((min, it) => (it.tanggal < min ? it.tanggal : min), items[0].tanggal)
  const last = items.reduce((max, it) => (it.tanggal > max ? it.tanggal : max), items[0].tanggal)
  if (today < first) return first
  if (today > last) return last
  return today
}

export function ScheduleCalendar({
  items,
  emptyText = 'Belum ada jadwal.',
}: {
  items: ScheduleItem[]
  emptyText?: string
}) {
  const today = toDateStringWib(new Date())
  const [view, setView] = useState<'minggu' | 'bulan'>('minggu')
  const [anchor, setAnchor] = useState<string | null>(null)
  const [selectedDay, setSelectedDay] = useState<string | null>(null)

  const byDate = useMemo(() => groupByDate(items), [items])
  const current = anchor ?? initialAnchor(items, today)

  const weekStart = startOfWeekYmd(current)
  const weekDays = Array.from({ length: 7 }, (_, i) => addDaysYmd(weekStart, i))
  const monthStart = startOfMonthYmd(current)

  function shift(dir: -1 | 1) {
    setSelectedDay(null)
    setAnchor(view === 'minggu' ? addDaysYmd(weekStart, dir * 7) : addMonthsYmd(monthStart, dir))
  }

  function goToday() {
    setSelectedDay(null)
    setAnchor(today)
  }

  const rangeLabel =
    view === 'minggu'
      ? `${formatShortDateYmd(weekDays[0])} – ${formatShortDateYmd(weekDays[6])} ${weekDays[6].slice(0, 4)}`
      : formatMonthYearYmd(monthStart)

  const weekCount = weekDays.reduce((n, d) => n + (byDate.get(d)?.length ?? 0), 0)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-neutral-300 bg-white p-0.5" role="tablist">
          {(['minggu', 'bulan'] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={view === v}
              onClick={() => {
                setView(v)
                setSelectedDay(null)
              }}
              className={`min-h-10 rounded-md px-4 text-sm font-medium transition-colors ${
                view === v ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              {v === 'minggu' ? 'Minggu' : 'Bulan'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <NavButton dir="prev" onClick={() => shift(-1)} label={view === 'minggu' ? 'Minggu sebelumnya' : 'Bulan sebelumnya'} />
          <button
            type="button"
            onClick={goToday}
            className="min-h-11 rounded-lg border border-neutral-300 bg-white px-3 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
          >
            Hari Ini
          </button>
          <NavButton dir="next" onClick={() => shift(1)} label={view === 'minggu' ? 'Minggu berikutnya' : 'Bulan berikutnya'} />
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-neutral-900 sm:text-lg">{rangeLabel}</h2>
        {view === 'minggu' && <span className="text-xs text-neutral-500">{weekCount} sesi</span>}
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
          {emptyText}
        </div>
      ) : view === 'minggu' ? (
        <div className="space-y-5">
          {weekDays.map((d) => {
            const list = byDate.get(d) ?? []
            const isToday = d === today
            return (
              <section key={d} aria-label={formatDateWib(d)}>
                <h3
                  className={`mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${
                    isToday ? 'text-neutral-900' : 'text-neutral-500'
                  }`}
                >
                  <span>{formatDateWib(d)}</span>
                  {isToday && (
                    <span className="rounded bg-neutral-900 px-1.5 py-0.5 text-[10px] text-white">Hari ini</span>
                  )}
                  <span className="h-px flex-1 bg-neutral-200" />
                  {list.length > 0 && <span className="font-medium normal-case">{list.length} sesi</span>}
                </h3>
                {list.length === 0 ? (
                  <p className="px-1 text-xs text-neutral-400">Tidak ada kuliah.</p>
                ) : (
                  <div className="grid gap-2.5 lg:grid-cols-2">
                    {list.map((it) => (
                      <ScheduleCard key={it.id} item={it} />
                    ))}
                  </div>
                )}
              </section>
            )
          })}
        </div>
      ) : (
        <MonthGrid
          monthStart={monthStart}
          byDate={byDate}
          today={today}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
        />
      )}
    </div>
  )
}

function MonthGrid({
  monthStart,
  byDate,
  today,
  selectedDay,
  onSelectDay,
}: {
  monthStart: string
  byDate: Map<string, ScheduleItem[]>
  today: string
  selectedDay: string | null
  onSelectDay: (d: string) => void
}) {
  const gridStart = startOfWeekYmd(monthStart)
  const nextMonth = addMonthsYmd(monthStart, 1)
  const lastDay = addDaysYmd(nextMonth, -1)
  const lastDow = dayOfWeekYmd(lastDay)
  const gridEnd = addDaysYmd(lastDay, lastDow === 0 ? 0 : 7 - lastDow)
  const days: string[] = []
  for (let d = gridStart; d <= gridEnd; d = addDaysYmd(d, 1)) days.push(d)

  const monthDays = days.filter((d) => d >= monthStart && d < nextMonth)
  const defaultDay =
    monthDays.find((d) => d === today) ?? monthDays.find((d) => (byDate.get(d)?.length ?? 0) > 0) ?? monthStart
  const active = selectedDay && selectedDay >= monthStart && selectedDay < nextMonth ? selectedDay : defaultDay
  const activeList = byDate.get(active) ?? []
  const monthTotal = monthDays.reduce((n, d) => n + (byDate.get(d)?.length ?? 0), 0)

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
      <div className="rounded-xl border border-neutral-200 bg-white p-2 sm:p-3">
        <div className="grid grid-cols-7 text-center text-[11px] font-semibold uppercase text-neutral-500">
          {WEEKDAYS_SHORT.map((w) => (
            <div key={w} className="py-1.5">
              {w}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((d) => {
            const inMonth = d >= monthStart && d < nextMonth
            const list = byDate.get(d) ?? []
            const isActive = d === active
            const isToday = d === today
            return (
              <button
                key={d}
                type="button"
                disabled={!inMonth}
                onClick={() => onSelectDay(d)}
                aria-pressed={isActive}
                aria-label={`${formatDateWib(d)}, ${list.length} sesi`}
                className={`flex aspect-square min-h-11 flex-col items-center justify-start rounded-lg pt-1.5 text-sm transition-colors sm:aspect-auto sm:h-16 ${
                  !inMonth
                    ? 'invisible'
                    : isActive
                      ? 'bg-neutral-900 text-white'
                      : isToday
                        ? 'bg-neutral-100 font-bold text-neutral-900 ring-1 ring-neutral-900'
                        : 'text-neutral-800 hover:bg-neutral-100'
                }`}
              >
                <span className="leading-none">{Number(d.slice(8))}</span>
                {list.length > 0 && (
                  <span className="mt-1.5 flex max-w-full flex-wrap justify-center gap-0.5 px-1">
                    {list.slice(0, 4).map((it) => (
                      <span
                        key={it.id}
                        className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-white' : dotClass(it)}`}
                      />
                    ))}
                    {list.length > 4 && (
                      <span className={`text-[9px] leading-none ${isActive ? 'text-white' : 'text-neutral-500'}`}>
                        +{list.length - 4}
                      </span>
                    )}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-neutral-100 px-1 pt-2 text-[11px] text-neutral-500">
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-status-online" /> Online
          </span>
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-status-offline" /> Offline
          </span>
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-status-waiting" /> Menunggu
          </span>
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-neutral-300" /> Dibatalkan
          </span>
          <span className="ml-auto">{monthTotal} sesi bulan ini</span>
        </div>
      </div>

      <section aria-live="polite" className="space-y-2.5">
        <h3 className="text-sm font-semibold text-neutral-900">{formatDateWib(active)}</h3>
        {activeList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-6 text-center text-sm text-neutral-500">
            Tidak ada kuliah pada tanggal ini.
          </div>
        ) : (
          activeList.map((it) => <ScheduleCard key={it.id} item={it} />)
        )}
      </section>
    </div>
  )
}
