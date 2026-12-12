import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Calendar, CandlestickChart, ChevronLeft, ChevronRight, FileSpreadsheet, RefreshCw, RotateCcw, Search, Star } from 'lucide-react'
import DataFreshness from './DataFreshness'
import { Badge, Button, Card, CardHeader, DataBadge, EmptyState, Input, Skeleton } from '@/components/ui/primitives'
import { useEarningsEvents, type EarningsEventItem } from '@/lib/events'
import { changeColor, cn, fmtCompact, fmtPct, fmtPrice } from '@/lib/utils'
import { useAppSelector } from '@/store'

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

function fmtEps(n: number | null) {
  return n == null ? '—' : fmtPrice(n, 2)
}

function fmtRev(n: number | null) {
  return n == null ? '—' : fmtCompact(n)
}

function SurpriseCell({ diff, pct, isRev }: { diff: number | null; pct: number | null; isRev?: boolean }) {
  if (diff == null) return <span className="text-muted">—</span>
  return (
    <span className={cn('num', changeColor(diff))}>
      {diff > 0 ? '+' : ''}
      {isRev ? fmtCompact(diff) : fmtPrice(diff, 2)}
      {pct != null && <span className="ml-1 text-[11px]">({fmtPct(pct)})</span>}
    </span>
  )
}

export default function EarningsCalendar() {
  const location = useLocation()
  const from = `${location.pathname}${location.search}`
  const watch = useAppSelector((s) => s.ui.watchlist)
  const [watchlistOnly, setWatchlistOnly] = useState(false)

  const [bucket, setBucket] = useState<'all' | 'today' | 'upcoming' | 'past'>('all')
  const [fromDate, setFromDate] = useState(() => isoDate(addDays(new Date(), -7)))
  const [toDate, setToDate] = useState(() => isoDate(addDays(new Date(), 14)))
  const [searchText, setSearchText] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const [exchange, setExchange] = useState('')
  const [sector, setSector] = useState('')
  const [timing, setTiming] = useState('')
  const [minMcap, setMinMcap] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(searchText.trim())
      setPage(1)
    }, 250)
    return () => clearTimeout(t)
  }, [searchText])

  const query = useEarningsEvents({
    q: debouncedQ || undefined,
    exchange: exchange || undefined,
    sector: sector || undefined,
    timing: timing || undefined,
    bucket,
    min_market_cap: minMcap ? Number(minMcap) * 1e9 : undefined,
    from_date: fromDate,
    to_date: toDate,
    page,
    page_size: pageSize,
  })

  const items = useMemo(() => {
    const raw = query.data?.items ?? []
    return watchlistOnly && watch.length > 0 ? raw.filter((e) => watch.includes(e.symbol)) : raw
  }, [query.data?.items, watchlistOnly, watch])
  const total = query.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const asOfStr = query.data?.asOf ? new Date(query.data.asOf * 1000).toLocaleString() : undefined

  const switchBucket = (next: 'all' | 'today' | 'upcoming' | 'past') => {
    const now = new Date()
    setBucket(next)
    setPage(1)
    if (next === 'today') {
      const s = isoDate(now)
      setFromDate(s)
      setToDate(s)
    } else if (next === 'upcoming') {
      setFromDate(isoDate(now))
      setToDate(isoDate(addDays(now, 21)))
    } else if (next === 'past') {
      setFromDate(isoDate(addDays(now, -14)))
      setToDate(isoDate(now))
    } else {
      setFromDate(isoDate(addDays(now, -7)))
      setToDate(isoDate(addDays(now, 14)))
    }
  }

  const shiftRange = (days: number) => {
    setFromDate(isoDate(addDays(new Date(fromDate), days)))
    setToDate(isoDate(addDays(new Date(toDate), days)))
    setPage(1)
  }

  const resetAll = () => {
    setSearchText('')
    setDebouncedQ('')
    setExchange('')
    setSector('')
    setTiming('')
    setMinMcap('')
    switchBucket('all')
  }

  const selectCls = 'h-8 rounded border border-line bg-bg-2 px-2.5 text-xs text-fg hover:border-cyan focus:border-cyan focus:outline-none'

  return (
    <div className="space-y-3">
      <Card className="p-3 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Earnings sections">
            {([
              ['all', 'All Earnings'],
              ['today', "Today's Earnings"],
              ['upcoming', 'Upcoming'],
              ['past', 'Recently Reported'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => switchBucket(id)}
                className={cn(
                  'rounded border px-2.5 py-1 text-xs transition-colors',
                  bucket === id ? 'border-accent bg-accent text-on-accent font-medium' : 'border-line bg-bg-2 text-fg-2 hover:border-cyan hover:text-cyan',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <Button type="button" variant="outline" size="sm" onClick={() => shiftRange(-7)}>
              <ChevronLeft size={13} /> Prev Week
            </Button>
            <Input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(1) }} className="w-36 text-xs" aria-label="From date" />
            <span className="text-xs text-muted">to</span>
            <Input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setPage(1) }} className="w-36 text-xs" aria-label="To date" />
            <Button type="button" variant="outline" size="sm" onClick={() => shiftRange(7)}>
              Next Week <ChevronRight size={13} />
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => query.refetch()} disabled={query.isFetching}>
              <RefreshCw size={13} className={cn(query.isFetching && 'animate-spin')} /> Refresh
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-line/60 pt-2.5">
          <div className="relative w-60 max-w-full">
            <Search size={14} className="pointer-events-none absolute left-2.5 top-2 text-muted" />
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search company or ticker…"
              className="pl-8 text-xs"
              aria-label="Search company or ticker"
            />
          </div>

          <select value={exchange} onChange={(e) => { setExchange(e.target.value); setPage(1) }} className={selectCls} aria-label="Exchange filter">
            <option value="">All Exchanges</option>
            {(query.data?.exchanges ?? []).map((ex) => <option key={ex} value={ex}>{ex}</option>)}
          </select>

          <select value={sector} onChange={(e) => { setSector(e.target.value); setPage(1) }} className={selectCls} aria-label="Sector filter">
            <option value="">All Sectors</option>
            {(query.data?.sectors ?? []).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>

          <select value={timing} onChange={(e) => { setTiming(e.target.value); setPage(1) }} className={selectCls} aria-label="Timing filter">
            <option value="">All Timings</option>
            <option value="BMO">BMO (Before Open)</option>
            <option value="AMC">AMC (After Close)</option>
            <option value="DMH">DMH (During Hours)</option>
          </select>

          <Input
            type="number"
            step="1"
            min="0"
            value={minMcap}
            onChange={(e) => { setMinMcap(e.target.value); setPage(1) }}
            placeholder="Min MCap ($B)"
            className="w-32 text-xs"
            aria-label="Minimum market cap in billions"
          />

          {watch.length > 0 && (
            <button
              type="button"
              onClick={() => setWatchlistOnly((w) => !w)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs transition-colors',
                watchlistOnly ? 'border-warn bg-warn/15 font-medium text-warn' : 'border-line bg-bg-2 text-fg-2 hover:border-cyan hover:text-cyan',
              )}
            >
              <Star size={12} className={watchlistOnly ? 'fill-warn text-warn' : ''} />
              Watchlist
            </button>
          )}

          <Button type="button" variant="ghost" size="sm" onClick={resetAll} className="ml-auto">
            <RotateCcw size={13} /> Reset
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={`Earnings Calendar · ${total} releases`}
          right={
            <div className="flex items-center gap-2">
              {asOfStr && <span className="hidden text-[11px] text-muted sm:inline">Updated {asOfStr}</span>}
              <DataBadge kind={query.data?.dataKind ?? 'delayed'} source={query.data?.source ?? 'Finnhub / FMP'} asOf={asOfStr} />
            </div>
          }
        />

        {query.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-9" />)}
          </div>
        ) : query.error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-down">Failed to load earnings calendar data.</p>
            <Button type="button" variant="outline" size="sm" onClick={() => query.refetch()} className="mt-3">Retry</Button>
          </div>
        ) : !query.data?.providerConfigured ? (
          <EmptyState
            icon={<Calendar size={24} />}
            title="No earnings calendar provider configured"
            hint="No keyless earnings provider has passed verification (EarningsNxt is not accessible). Set FINNHUB_API_KEY or FMP_API_KEY in trader_solution_be/.env, or wait for stored data."
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Calendar size={24} />}
            title="No earnings releases match your filters"
            hint="Try expanding the date range or clearing search, exchange, sector, or timing filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase tracking-widest text-muted">
                  <th className="px-3 py-1.5 text-left">Company</th>
                  <th className="px-3 py-1.5 text-left">Symbol</th>
                  <th className="px-3 py-1.5 text-left">Exchange</th>
                  <th className="px-3 py-1.5 text-left">Report Date</th>
                  <th className="px-3 py-1.5 text-left">Timing</th>
                  <th className="px-3 py-1.5 text-right">Est. EPS</th>
                  <th className="px-3 py-1.5 text-right">Actual EPS</th>
                  <th className="px-3 py-1.5 text-right">EPS Surprise</th>
                  <th className="px-3 py-1.5 text-right">Est. Rev</th>
                  <th className="px-3 py-1.5 text-right">Actual Rev</th>
                  <th className="px-3 py-1.5 text-right">Rev Surprise</th>
                  <th className="px-3 py-1.5 text-right">Links</th>
                </tr>
              </thead>
              <tbody>
                {items.map((e: EarningsEventItem) => {
                  const isWatched = watch.includes(e.symbol)
                  return (
                  <tr key={`${e.symbol}-${e.reportDate}`} className={cn('border-b border-line/50 transition-colors hover:bg-cyan/5', isWatched && 'bg-warn/[0.04]')}>
                    <td className="px-3 py-1.5 whitespace-nowrap">
                      <Link to={`/quote/${encodeURIComponent(e.symbol)}`} className="inline-flex items-center gap-1.5 font-medium text-fg hover:text-cyan">
                        {isWatched && <Star size={11} className="fill-warn text-warn shrink-0" />}
                        {e.companyName}
                      </Link>
                    </td>
                    <td className="px-3 py-1.5 whitespace-nowrap">
                      <Link to={`/quote/${encodeURIComponent(e.symbol)}`} className="font-semibold text-accent hover:underline">
                        {e.symbol}
                      </Link>
                    </td>
                    <td className="px-3 py-1.5 whitespace-nowrap text-muted">{e.exchange ?? '—'}</td>
                    <td className="num px-3 py-1.5 whitespace-nowrap text-fg-2">{e.reportDate}</td>
                    <td className="px-3 py-1.5 whitespace-nowrap">
                      {e.timing ? <Badge tone="info">{e.timing}</Badge> : <span className="text-muted">—</span>}
                    </td>
                    <td className="num px-3 py-1.5 text-right text-muted">{fmtEps(e.estimatedEps)}</td>
                    <td className="num px-3 py-1.5 text-right font-semibold text-fg">{fmtEps(e.reportedEps)}</td>
                    <td className="px-3 py-1.5 text-right whitespace-nowrap">
                      <SurpriseCell diff={e.epsSurprise} pct={e.epsSurprisePct} />
                    </td>
                    <td className="num px-3 py-1.5 text-right text-muted">{fmtRev(e.estimatedRevenue)}</td>
                    <td className="num px-3 py-1.5 text-right font-semibold text-fg">{fmtRev(e.reportedRevenue)}</td>
                    <td className="px-3 py-1.5 text-right whitespace-nowrap">
                      <SurpriseCell diff={e.revenueSurprise} pct={e.revenueSurprisePct} isRev />
                    </td>
                    <td className="px-3 py-1.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          to={`/charts?symbol=${encodeURIComponent(e.symbol)}`}
                          state={{ from }}
                          title="Open Chart"
                          aria-label={`Open ${e.symbol} chart`}
                          className="rounded p-1 text-muted hover:bg-bg-2 hover:text-cyan"
                        >
                          <CandlestickChart size={13} />
                        </Link>
                        <Link
                          to={`/research/${encodeURIComponent(e.symbol)}`}
                          title="Company Research"
                          aria-label={`Open ${e.symbol} research`}
                          className="rounded p-1 text-muted hover:bg-bg-2 hover:text-cyan"
                        >
                          <Search size={13} />
                        </Link>
                        <Link
                          to={`/financials?symbol=${encodeURIComponent(e.symbol)}`}
                          title="Financial Statements"
                          aria-label={`Open ${e.symbol} financials`}
                          className="rounded p-1 text-muted hover:bg-bg-2 hover:text-cyan"
                        >
                          <FileSpreadsheet size={13} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <DataFreshness data={query.data} category="earnings" />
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
      </Card>
    </div>
  )
}
