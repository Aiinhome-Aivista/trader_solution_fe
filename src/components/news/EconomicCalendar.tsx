import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Globe, List, RefreshCw, RotateCcw, Search, X } from 'lucide-react'
import { Badge, Button, Card, CardHeader, DataBadge, EmptyState, Input, Skeleton } from '@/components/ui/primitives'
import { ECONOMIC_CATEGORIES, useEconomicEvents, type EconomicEventItem } from '@/lib/events'
import { flagEmoji } from '@/lib/eventsFormat'
import { cn } from '@/lib/utils'
import DataFreshness from './DataFreshness'
import SourceLink from './SourceLink'

const COMMON_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Kolkata',
  'Asia/Tokyo',
  'Asia/Singapore',
]

function isoDate(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function addDays(d: Date, n: number) {
  const next = new Date(d)
  next.setDate(next.getDate() + n)
  return next
}

function impactBadge(impact: EconomicEventItem['impact']) {
  if (impact === 'High') return <Badge tone="down">HIGH</Badge>
  if (impact === 'Medium') return <Badge tone="warn">MEDIUM</Badge>
  if (impact === 'Low') return <Badge tone="neutral">LOW</Badge>
  return <span className="text-xs text-muted">—</span>
}

function fmtVal(val: string | null, unit: string | null) {
  if (val == null || val === '') return '—'
  return unit && !val.includes(unit) ? `${val}${unit}` : val
}

export default function EconomicCalendar() {
  const browserTz = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', [])
  const tzOptions = useMemo(
    () => (COMMON_TIMEZONES.includes(browserTz) ? COMMON_TIMEZONES : [browserTz, ...COMMON_TIMEZONES]),
    [browserTz],
  )

  const [view, setView] = useState<'list' | 'calendar'>('list')
  const [tz, setTz] = useState(browserTz)
  const [fromDate, setFromDate] = useState(() => isoDate(addDays(new Date(), -3)))
  const [toDate, setToDate] = useState(() => isoDate(addDays(new Date(), 11)))
  const [quickRange, setQuickRange] = useState<string>('')
  const [searchText, setSearchText] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const [country, setCountry] = useState('')
  const [region, setRegion] = useState('')
  const [currency, setCurrency] = useState('')
  const [category, setCategory] = useState('')
  const [impact, setImpact] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [selectedEvent, setSelectedEvent] = useState<EconomicEventItem | null>(null)
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [selectedDay, setSelectedDay] = useState<string>('')

  const monthStart = isoDate(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1))
  const monthEnd = isoDate(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0))

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(searchText.trim())
      setPage(1)
    }, 250)
    return () => clearTimeout(t)
  }, [searchText])

  const query = useEconomicEvents({
    q: debouncedQ || undefined,
    country: country || undefined,
    currency: currency || undefined,
    region: region || undefined,
    category: category || undefined,
    impact: impact || undefined,
    from_date: view === 'calendar' ? monthStart : fromDate,
    to_date: view === 'calendar' ? monthEnd : toDate,
    tz,
    page: view === 'calendar' ? 1 : page,
    page_size: view === 'calendar' ? 200 : pageSize,
  })

  const items = useMemo(() => query.data?.items ?? [], [query.data?.items])
  const total = query.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const asOfStr = query.data?.asOf ? new Date(query.data.asOf * 1000).toLocaleString() : undefined

  const applyQuick = (kind: 'today' | 'tomorrow' | 'week' | 'nextWeek') => {
    const base = new Date()
    setView('list')
    setQuickRange(kind)
    setPage(1)
    if (kind === 'today') {
      const s = isoDate(base)
      setFromDate(s)
      setToDate(s)
    } else if (kind === 'tomorrow') {
      const s = isoDate(addDays(base, 1))
      setFromDate(s)
      setToDate(s)
    } else if (kind === 'week') {
      const day = base.getDay()
      const diffMon = day === 0 ? -6 : 1 - day
      const start = addDays(base, diffMon)
      setFromDate(isoDate(start))
      setToDate(isoDate(addDays(start, 6)))
    } else {
      const day = base.getDay()
      const diffNextMon = day === 0 ? 1 : 8 - day
      const start = addDays(base, diffNextMon)
      setFromDate(isoDate(start))
      setToDate(isoDate(addDays(start, 6)))
    }
  }

  const resetAll = () => {
    setSearchText('')
    setDebouncedQ('')
    setCountry('')
    setRegion('')
    setCategory('')
    setImpact('')
    setQuickRange('')
    setSelectedDay('')
    setFromDate(isoDate(addDays(new Date(), -3)))
    setToDate(isoDate(addDays(new Date(), 11)))
    setPage(1)
  }

  const groupedByDate = useMemo(() => {
    const map = new Map<string, EconomicEventItem[]>()
    for (const ev of items) {
      const list = map.get(ev.eventDate) ?? []
      list.push(ev)
      map.set(ev.eventDate, list)
    }
    return [...map.entries()]
  }, [items])

  const eventsByDay = useMemo(() => {
    const map = new Map<string, EconomicEventItem[]>()
    for (const ev of items) {
      const list = map.get(ev.eventDate) ?? []
      list.push(ev)
      map.set(ev.eventDate, list)
    }
    return map
  }, [items])

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear()
    const month = calendarMonth.getMonth()
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const cells: (string | null)[] = Array.from({ length: firstDay }, () => null)
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(isoDate(new Date(year, month, d)))
    }
    while (cells.length % 7 !== 0) cells.push(null)
    return cells
  }, [calendarMonth])

  const selectCls = 'h-8 rounded border border-line bg-bg-2 px-2.5 text-xs text-fg hover:border-cyan focus:border-cyan focus:outline-none'

  return (
    <div className="space-y-3">
      <Card className="p-3 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded border border-line bg-bg-2 p-0.5 text-xs" role="group" aria-label="View mode">
            <button
              type="button"
              onClick={() => setView('list')}
              className={cn('inline-flex items-center gap-1.5 rounded px-2.5 py-1', view === 'list' ? 'bg-accent text-on-accent font-medium' : 'text-fg-2 hover:text-cyan')}
            >
              <List size={13} /> List View
            </button>
            <button
              type="button"
              onClick={() => setView('calendar')}
              className={cn('inline-flex items-center gap-1.5 rounded px-2.5 py-1', view === 'calendar' ? 'bg-accent text-on-accent font-medium' : 'text-fg-2 hover:text-cyan')}
            >
              <CalendarDays size={13} /> Calendar View
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {([
              ['today', 'Today'],
              ['tomorrow', 'Tomorrow'],
              ['week', 'This Week'],
              ['nextWeek', 'Next Week'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => applyQuick(id)}
                className={cn(
                  'rounded border px-2.5 py-1 text-xs transition-colors',
                  quickRange === id ? 'border-accent bg-accent/15 text-accent font-medium' : 'border-line bg-bg-2 text-fg-2 hover:border-cyan hover:text-cyan',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <Globe size={13} />
              <select value={tz} onChange={(e) => setTz(e.target.value)} className={selectCls} aria-label="Timezone">
                {tzOptions.map((z) => <option key={z} value={z}>{z}</option>)}
              </select>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => query.refetch()} disabled={query.isFetching}>
              <RefreshCw size={13} className={cn(query.isFetching && 'animate-spin')} /> Refresh
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-line/60 pt-2.5">
          <div className="relative w-56 max-w-full">
            <Search size={14} className="pointer-events-none absolute left-2.5 top-2 text-muted" />
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search economic events…"
              className="pl-8 text-xs"
              aria-label="Search economic events"
            />
          </div>

          <select value={country} onChange={(e) => { setCountry(e.target.value); setPage(1) }} className={selectCls} aria-label="Country filter">
            <option value="">All Countries</option>
            {(query.data?.countries ?? []).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>

          <select value={currency} onChange={(e) => { setCurrency(e.target.value); setPage(1) }} className={selectCls} aria-label="Currency filter">
            <option value="">All Currencies</option>
            {(query.data?.currencies ?? []).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>

          <select value={region} onChange={(e) => { setRegion(e.target.value); setPage(1) }} className={selectCls} aria-label="Region filter">
            <option value="">All Regions</option>
            {(query.data?.regions ?? []).map((r) => <option key={r} value={r}>{r}</option>)}
          </select>

          <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }} className={selectCls} aria-label="Event category filter">
            <option value="">All Categories</option>
            {ECONOMIC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>

          <select value={impact} onChange={(e) => { setImpact(e.target.value); setPage(1) }} className={selectCls} aria-label="Impact level filter">
            <option value="">All Impacts</option>
            <option value="High">High Impact</option>
            <option value="Medium">Medium Impact</option>
            <option value="Low">Low Impact</option>
          </select>

          {view === 'list' && (
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <Input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setQuickRange(''); setPage(1) }} className="w-36 text-xs" aria-label="From date" />
              <span>to</span>
              <Input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setQuickRange(''); setPage(1) }} className="w-36 text-xs" aria-label="To date" />
            </div>
          )}

          <Button type="button" variant="ghost" size="sm" onClick={resetAll} className="ml-auto">
            <RotateCcw size={13} /> Reset
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={`Economic Calendar · ${total} events (${tz})`}
          right={
            <div className="flex items-center gap-2">
              {asOfStr && <span className="hidden text-[11px] text-muted sm:inline">Updated {asOfStr}</span>}
              <DataBadge kind={query.data?.dataKind ?? 'delayed'} source={query.data?.source ?? 'ShowMyTrades'} asOf={asOfStr} />
            </div>
          }
        />

        {query.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-9" />)}
          </div>
        ) : query.error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-down">Failed to load economic calendar data.</p>
            <Button type="button" variant="outline" size="sm" onClick={() => query.refetch()} className="mt-3">Retry</Button>
          </div>
        ) : !query.data?.providerConfigured ? (
          <EmptyState
            icon={<CalendarDays size={24} />}
            title="Economic calendar data is unavailable"
            hint="No economic calendar provider is enabled or reachable and nothing has been stored yet. No placeholder events are shown."
          />
        ) : view === 'calendar' ? (
          <div className="space-y-3 p-3">
            <div className="flex items-center justify-between">
              <Button type="button" variant="outline" size="sm" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))}>
                <ChevronLeft size={14} /> Prev Month
              </Button>
              <span className="text-sm font-semibold">
                {calendarMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
              </span>
              <Button type="button" variant="outline" size="sm" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))}>
                Next Month <ChevronRight size={14} />
              </Button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-widest text-muted">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d} className="py-1">{d}</div>)}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day, idx) => {
                if (!day) return <div key={`empty-${idx}`} className="min-h-20 rounded border border-line/30 bg-bg/40" />
                const dayEvents = eventsByDay.get(day) ?? []
                const highCount = dayEvents.filter((e) => e.impact === 'High').length
                const medCount = dayEvents.filter((e) => e.impact === 'Medium').length
                const active = selectedDay === day
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(active ? '' : day)}
                    className={cn(
                      'flex min-h-20 flex-col items-start justify-between rounded border p-1.5 text-left transition-colors',
                      active ? 'border-accent bg-accent/10' : 'border-line bg-bg-2/50 hover:border-cyan',
                    )}
                  >
                    <span className="num text-xs font-semibold text-fg">{Number(day.slice(-2))}</span>
                    {dayEvents.length > 0 && (
                      <div className="w-full space-y-0.5 text-[10px]">
                        <div className="text-muted">{dayEvents.length} events</div>
                        <div className="flex flex-wrap gap-1">
                          {highCount > 0 && <span className="rounded bg-down/15 px-1 text-down">{highCount}H</span>}
                          {medCount > 0 && <span className="rounded bg-warn/15 px-1 text-warn">{medCount}M</span>}
                        </div>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>

            {selectedDay && (
              <div className="border-t border-line pt-3">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-fg-2">Events on {selectedDay}</h3>
                {(eventsByDay.get(selectedDay) ?? []).length === 0 ? (
                  <p className="text-xs text-muted">No scheduled events for {selectedDay}.</p>
                ) : (
                  <div className="space-y-1.5">
                    {(eventsByDay.get(selectedDay) ?? []).map((ev) => (
                      <button
                        key={ev.providerEventId}
                        type="button"
                        onClick={() => setSelectedEvent(ev)}
                        className="flex w-full items-center justify-between gap-3 rounded border border-line bg-bg-2 px-3 py-2 text-left text-xs hover:border-cyan"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="num text-muted">{ev.allDay ? 'All day' : ev.eventTime}</span>
                          {impactBadge(ev.impact)}
                          <span className="font-semibold text-fg">{ev.eventName}</span>
                          <span className="text-muted">({ev.country}{ev.currency ? ` · ${ev.currency}` : ''})</span>
                        </div>
                        <span className="num text-muted">
                          Actual: <b className="text-fg">{fmtVal(ev.actualValue, ev.unit)}</b> · Fcst: {fmtVal(ev.forecastValue, ev.unit)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<CalendarDays size={24} />}
            title="No economic events match your filters"
            hint="Try expanding the date range or clearing country, category, or impact filters."
          />
        ) : (
          <div className="divide-y divide-line">
            {groupedByDate.map(([dateStr, dayEvents]) => (
              <div key={dateStr}>
                <div className="bg-bg-2/70 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-cyan">
                  {dateStr} · {dayEvents.length} events
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-[12.5px]">
                    <thead>
                      <tr className="border-b border-line text-[10px] uppercase tracking-widest text-muted">
                        <th className="px-3 py-1.5 text-left">Time ({tz})</th>
                        <th className="px-3 py-1.5 text-left">Country</th>
                        <th className="px-3 py-1.5 text-left">Impact</th>
                        <th className="px-3 py-1.5 text-left">Event</th>
                        <th className="px-3 py-1.5 text-left">Category</th>
                        <th className="px-3 py-1.5 text-right">Actual</th>
                        <th className="px-3 py-1.5 text-right">Forecast</th>
                        <th className="px-3 py-1.5 text-right">Previous</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dayEvents.map((ev) => (
                        <tr
                          key={ev.providerEventId}
                          onClick={() => setSelectedEvent(ev)}
                          className={cn(
                            'cursor-pointer border-b border-line/50 transition-colors hover:bg-cyan/5',
                            ev.impact === 'High' && 'bg-down/[0.03]',
                          )}
                        >
                          <td className="num px-3 py-1.5 whitespace-nowrap text-muted">{ev.allDay ? 'All day' : ev.eventTime}</td>
                          <td className="px-3 py-1.5 whitespace-nowrap text-fg-2">
                            <span aria-hidden="true" className="mr-1">{flagEmoji(ev.country)}</span>
                            {ev.country}{ev.currency ? <span className="ml-1 rounded border border-line px-1 text-[10px] text-muted">{ev.currency}</span> : null}
                          </td>
                          <td className="px-3 py-1.5">{impactBadge(ev.impact)}</td>
                          <td className="px-3 py-1.5 font-medium text-fg">{ev.eventName}</td>
                          <td className="px-3 py-1.5 text-xs text-muted">{ev.category}</td>
                          <td className="num px-3 py-1.5 text-right font-semibold">{fmtVal(ev.actualValue, ev.unit)}</td>
                          <td className="num px-3 py-1.5 text-right text-muted">{fmtVal(ev.forecastValue, ev.unit)}</td>
                          <td className="num px-3 py-1.5 text-right text-muted">{fmtVal(ev.previousValue, ev.unit)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}

        <DataFreshness data={query.data} category="economic" />
        {view === 'list' && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2 text-xs text-muted">
            <span>Showing {total === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}</span>
            <div className="flex items-center gap-2">
              <select
                value={pageSize}
                onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1) }}
                className="h-7 rounded border border-line bg-bg-2 px-2 text-xs text-fg"
                aria-label="Rows per page"
              >
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
                <option value={100}>100 / page</option>
              </select>
              <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                <ChevronLeft size={13} /> Prev
              </Button>
              <span className="num">Page {page} / {totalPages}</span>
              <Button type="button" variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                Next <ChevronRight size={13} />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {selectedEvent && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={() => setSelectedEvent(null)}>
          <Card className="w-full max-w-lg p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 border-b border-line pb-2.5">
              <div>
                <div className="flex items-center gap-2">
                  {impactBadge(selectedEvent.impact)}
                  <span className="text-xs text-muted">{selectedEvent.category}</span>
                </div>
                <h3 className="mt-1 text-base font-semibold text-fg">{selectedEvent.eventName}</h3>
              </div>
              <button type="button" onClick={() => setSelectedEvent(null)} className="rounded p-1 text-muted hover:text-fg" aria-label="Close event details">
                <X size={16} />
              </button>
            </div>

            {selectedEvent.description && (
              <p className="text-xs text-fg-2">{selectedEvent.description}</p>
            )}

            <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
              <div>
                <dt className="text-muted">Country</dt>
                <dd className="font-medium">{selectedEvent.country}</dd>
              </div>
              <div>
                <dt className="text-muted">Currency</dt>
                <dd className="font-medium">{selectedEvent.currency ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-muted">Scheduled ({selectedEvent.timezone})</dt>
                <dd className="num font-medium">{selectedEvent.eventDate} {selectedEvent.allDay ? '(all day — time not published)' : selectedEvent.eventTime}</dd>
              </div>
              <div>
                <dt className="text-muted">Original Timezone</dt>
                <dd className="font-medium">{selectedEvent.originalTimezone}</dd>
              </div>
              <div>
                <dt className="text-muted">Previous</dt>
                <dd className="num font-medium">{fmtVal(selectedEvent.previousValue, selectedEvent.unit)}</dd>
              </div>
              <div>
                <dt className="text-muted">Forecast</dt>
                <dd className="num font-medium">{fmtVal(selectedEvent.forecastValue, selectedEvent.unit)}</dd>
              </div>
              <div>
                <dt className="text-muted">Actual</dt>
                <dd className="num font-semibold text-cyan">{fmtVal(selectedEvent.actualValue, selectedEvent.unit)}</dd>
              </div>
              <div>
                <dt className="text-muted">Source</dt>
                <dd className="font-medium">
                  {selectedEvent.source}
                  <SourceLink url={selectedEvent.sourceUrl} label="Release page" />
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      )}
    </div>
  )
}
