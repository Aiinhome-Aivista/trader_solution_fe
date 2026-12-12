import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowDown, ArrowUp, CandlestickChart, ChevronLeft, ChevronRight, Coins, FileSpreadsheet, RefreshCw, RotateCcw, Search, Star } from 'lucide-react'
import { Button, Card, CardHeader, DataBadge, EmptyState, Input, Skeleton } from '@/components/ui/primitives'
import { useDividendEvents, type DividendBucket, type DividendEventItem } from '@/lib/events'
import DataFreshness from './DataFreshness'
import SourceLink from './SourceLink'
import { cn, fmtPrice } from '@/lib/utils'
import { useAppSelector } from '@/store'

function fmtAmount(amt: number | null, currency: string | null) {
  if (amt == null) return '—'
  return `${fmtPrice(amt, 2)}${currency ? ` ${currency}` : ''}`
}

function fmtYield(y: number | null) {
  return y == null ? '—' : `${y.toFixed(2)}%`
}

export default function DividendsCalendar() {
  const location = useLocation()
  const from = `${location.pathname}${location.search}`
  const watch = useAppSelector((s) => s.ui.watchlist)
  const [watchlistOnly, setWatchlistOnly] = useState(false)

  const [bucket, setBucket] = useState<DividendBucket>('all')
  const [searchText, setSearchText] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const [country, setCountry] = useState('')
  const [exchange, setExchange] = useState('')
  const [sector, setSector] = useState('')
  const [dividendType, setDividendType] = useState('')
  const [exDate, setExDate] = useState('')
  const [paymentDate, setPaymentDate] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [minYield, setMinYield] = useState('')
  const [maxYield, setMaxYield] = useState('')
  const [sortBy, setSortBy] = useState<'exDividendDate' | 'paymentDate' | 'dividendYield' | 'dividendAmount' | 'companyName'>('exDividendDate')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(searchText.trim())
      setPage(1)
    }, 250)
    return () => clearTimeout(t)
  }, [searchText])

  const query = useDividendEvents({
    q: debouncedQ || undefined,
    country: country || undefined,
    exchange: exchange || undefined,
    sector: sector || undefined,
    dividend_type: dividendType || undefined,
    ex_date: exDate || undefined,
    payment_date: paymentDate || undefined,
    from_date: fromDate || undefined,
    to_date: toDate || undefined,
    min_yield: minYield ? Number(minYield) : undefined,
    max_yield: maxYield ? Number(maxYield) : undefined,
    bucket,
    sort_by: sortBy,
    sort_dir: sortDir,
    page,
    page_size: pageSize,
  })

  const items = useMemo(() => {
    const raw = query.data?.items ?? []
    return watchlistOnly && watch.length > 0 ? raw.filter((d) => watch.includes(d.symbol)) : raw
  }, [query.data?.items, watchlistOnly, watch])
  const total = query.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const asOfStr = query.data?.asOf ? new Date(query.data.asOf * 1000).toLocaleString() : undefined

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortBy(col)
      setSortDir('asc')
    }
    setPage(1)
  }

  const resetAll = () => {
    setBucket('all')
    setSearchText('')
    setDebouncedQ('')
    setCountry('')
    setExchange('')
    setSector('')
    setFromDate('')
    setToDate('')
    setMinYield('')
    setMaxYield('')
    setSortBy('exDividendDate')
    setSortDir('asc')
    setPage(1)
  }

  const selectCls = 'h-8 rounded border border-line bg-bg-2 px-2.5 text-xs text-fg hover:border-cyan focus:border-cyan focus:outline-none'

  const renderSortIcon = (col: typeof sortBy) => {
    if (sortBy !== col) return null
    return sortDir === 'asc' ? <ArrowUp size={11} /> : <ArrowDown size={11} />
  }

  return (
    <div className="space-y-3">
      <Card className="p-3 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Dividend sections">
            {([
              ['all', 'All'],
              ['upcoming', 'Upcoming'],
              ['today', 'Ex-Dividend Today'],
              ['week', 'Ex-Dividend This Week'],
              ['announced', 'Recently Announced'],
              ['payments', 'Upcoming Payments'],
              ['recent', 'Recently Went Ex'],
              ['historical', 'Historical'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={bucket === id}
                onClick={() => { setBucket(id); setPage(1) }}
                className={cn(
                  'rounded border px-2.5 py-1 text-xs transition-colors',
                  bucket === id ? 'border-accent bg-accent text-on-accent font-medium' : 'border-line bg-bg-2 text-fg-2 hover:border-cyan hover:text-cyan',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-1.5 text-xs text-muted">
            <Input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(1) }} className="w-36 text-xs" aria-label="Ex-dividend from date" />
            <span>to</span>
            <Input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setPage(1) }} className="w-36 text-xs" aria-label="Ex-dividend to date" />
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
              placeholder="Search company or ticker…"
              className="pl-8 text-xs"
              aria-label="Search company or ticker"
            />
          </div>

          <select value={country} onChange={(e) => { setCountry(e.target.value); setPage(1) }} className={selectCls} aria-label="Country filter">
            <option value="">All Countries</option>
            {(query.data?.countries ?? []).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>

          <select value={exchange} onChange={(e) => { setExchange(e.target.value); setPage(1) }} className={selectCls} aria-label="Exchange filter">
            <option value="">All Exchanges</option>
            {(query.data?.exchanges ?? []).map((ex) => <option key={ex} value={ex}>{ex}</option>)}
          </select>

          <select value={sector} onChange={(e) => { setSector(e.target.value); setPage(1) }} className={selectCls} aria-label="Sector filter">
            <option value="">All Sectors</option>
            {(query.data?.sectors ?? []).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>

          <select value={dividendType} onChange={(e) => { setDividendType(e.target.value); setPage(1) }} className={selectCls} aria-label="Dividend type filter">
            <option value="">All Types</option>
            {(query.data?.dividendTypes ?? []).map((t) => <option key={t} value={t}>{t}</option>)}
          </select>

          <Input type="date" value={exDate} onChange={(e) => { setExDate(e.target.value); setPage(1) }} className="w-36 text-xs" aria-label="Ex-dividend date" title="Exact ex-dividend date" />
          <Input type="date" value={paymentDate} onChange={(e) => { setPaymentDate(e.target.value); setPage(1) }} className="w-36 text-xs" aria-label="Payment date" title="Exact payment date" />

          <Input type="number" step="0.25" min="0" value={minYield} onChange={(e) => { setMinYield(e.target.value); setPage(1) }} placeholder="Min Yield %" className="w-28 text-xs" aria-label="Minimum yield percent" />
          <Input type="number" step="0.25" min="0" value={maxYield} onChange={(e) => { setMaxYield(e.target.value); setPage(1) }} placeholder="Max Yield %" className="w-28 text-xs" aria-label="Maximum yield percent" />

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
          title={`Dividends Calendar · ${total} announcements`}
          right={
            <div className="flex items-center gap-2">
              {asOfStr && <span className="hidden text-[11px] text-muted sm:inline">Updated {asOfStr}</span>}
              <DataBadge kind={query.data?.dataKind ?? 'delayed'} source={query.data?.source ?? 'none'} asOf={asOfStr} />
            </div>
          }
        />

        {query.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-9" />)}
          </div>
        ) : query.error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-down">Failed to load dividends calendar data.</p>
            <Button type="button" variant="outline" size="sm" onClick={() => query.refetch()} className="mt-3">Retry</Button>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Coins size={24} />}
            title="No dividend events match your filters"
            hint="Try clearing filters. Global dividend coverage depends on licensed providers; open Provider status below to see which markets have data."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase tracking-widest text-muted">
                  <th onClick={() => toggleSort('companyName')} className="cursor-pointer select-none px-3 py-1.5 text-left hover:text-fg">
                    <span className="inline-flex items-center gap-1">Company {renderSortIcon('companyName')}</span>
                  </th>
                  <th className="px-3 py-1.5 text-left">Symbol</th>
                  <th onClick={() => toggleSort('dividendAmount')} className="cursor-pointer select-none px-3 py-1.5 text-right hover:text-fg">
                    <span className="inline-flex items-center gap-1">Amount / Share {renderSortIcon('dividendAmount')}</span>
                  </th>
                  <th onClick={() => toggleSort('dividendYield')} className="cursor-pointer select-none px-3 py-1.5 text-right hover:text-fg">
                    <span className="inline-flex items-center gap-1">Trailing Yield {renderSortIcon('dividendYield')}</span>
                  </th>
                  <th className="px-3 py-1.5 text-right">Forward Yield</th>
                  <th onClick={() => toggleSort('exDividendDate')} className="cursor-pointer select-none px-3 py-1.5 text-left hover:text-fg">
                    <span className="inline-flex items-center gap-1">Ex-Dividend {renderSortIcon('exDividendDate')}</span>
                  </th>
                  <th className="px-3 py-1.5 text-left">Record</th>
                  <th className="px-3 py-1.5 text-left">Payment</th>
                  <th className="px-3 py-1.5 text-left">Declared</th>
                  <th className="px-3 py-1.5 text-left">Type</th>
                  <th className="px-3 py-1.5 text-left">Exchange</th>
                  <th className="px-3 py-1.5 text-left">Frequency</th>
                  <th className="px-3 py-1.5 text-right">Links</th>
                </tr>
              </thead>
              <tbody>
                {items.map((d: DividendEventItem) => {
                  const isWatched = watch.includes(d.symbol)
                  return (
                  <tr key={`${d.symbol}-${d.exDividendDate}`} className={cn('border-b border-line/50 transition-colors hover:bg-cyan/5', isWatched && 'bg-warn/[0.04]')}>
                    <td className="px-3 py-1.5 min-w-[220px] max-w-[300px]">
                      <Link
                        to={`/quote/${encodeURIComponent(d.symbol)}`}
                        title={d.companyName}
                        className="inline-flex items-start gap-1.5 font-medium text-fg hover:text-cyan"
                      >
                        {isWatched && <Star size={11} className="mt-0.5 fill-warn text-warn shrink-0" />}
                        <span className="line-clamp-2 leading-snug">{d.companyName}</span>
                      </Link>
                    </td>
                    <td className="px-3 py-1.5 whitespace-nowrap">
                      <Link to={`/quote/${encodeURIComponent(d.symbol)}`} className="font-semibold text-accent hover:underline">
                        {d.symbol}
                      </Link>
                    </td>
                    <td className="num px-3 py-1.5 text-right font-semibold">{fmtAmount(d.dividendAmount, d.currency)}</td>
                    <td className="num px-3 py-1.5 text-right text-cyan">{fmtYield(d.trailingYield)}</td>
                    <td className="num px-3 py-1.5 text-right text-up">{fmtYield(d.forwardYield)}</td>
                    <td className="num px-3 py-1.5 whitespace-nowrap text-fg-2">{d.exDividendDate}</td>
                    <td className="num px-3 py-1.5 whitespace-nowrap text-muted">{d.recordDate ?? '—'}</td>
                    <td className="num px-3 py-1.5 whitespace-nowrap text-muted">{d.paymentDate ?? '—'}</td>
                    <td className="num px-3 py-1.5 whitespace-nowrap text-muted">{d.declarationDate ?? '—'}</td>
                    <td className="px-3 py-1.5 whitespace-nowrap text-muted">{d.dividendType ?? '—'}</td>
                    <td className="px-3 py-1.5 whitespace-nowrap text-muted">
                      {d.exchange ?? '—'}{d.country && <span className="ml-1 text-[10px]">({d.country})</span>}
                    </td>
                    <td className="px-3 py-1.5 whitespace-nowrap text-muted">{d.frequency ?? '—'}</td>
                    <td className="px-3 py-1.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Link to={`/charts?symbol=${encodeURIComponent(d.symbol)}`} state={{ from }} title="Open Chart" className="rounded p-1 text-muted hover:bg-bg-2 hover:text-cyan">
                          <CandlestickChart size={13} />
                        </Link>
                        <Link to={`/research/${encodeURIComponent(d.symbol)}`} title="Company Research" className="rounded p-1 text-muted hover:bg-bg-2 hover:text-cyan">
                          <Search size={13} />
                        </Link>
                        <Link to={`/financials?symbol=${encodeURIComponent(d.symbol)}`} title="Financial Statements" className="rounded p-1 text-muted hover:bg-bg-2 hover:text-cyan">
                          <FileSpreadsheet size={13} />
                        </Link>
                        <SourceLink url={d.sourceUrl} label="Announcement" />
                      </div>
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <DataFreshness data={query.data} category="dividend" />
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
