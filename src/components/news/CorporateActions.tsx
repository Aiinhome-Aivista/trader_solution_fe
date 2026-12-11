import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowDown, ArrowUp, CandlestickChart, ChevronLeft, ChevronRight, FileSpreadsheet, Layers, RefreshCw, RotateCcw, Search } from 'lucide-react'
import { Badge, Button, Card, CardHeader, DataBadge, EmptyState, Input, Skeleton } from '@/components/ui/primitives'
import { useCorporateActions, type CorporateActionItem } from '@/lib/events'
import { cn } from '@/lib/utils'

export default function CorporateActions() {
  const location = useLocation()
  const from = `${location.pathname}${location.search}`

  const [bucket, setBucket] = useState<'all' | 'latest' | 'upcoming' | 'historical'>('all')
  const [searchText, setSearchText] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const [actionType, setActionType] = useState('')
  const [country, setCountry] = useState('')
  const [exchange, setExchange] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [sortBy, setSortBy] = useState<'effectiveDate' | 'companyName' | 'actionType' | 'symbol'>('effectiveDate')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(searchText.trim())
      setPage(1)
    }, 250)
    return () => clearTimeout(t)
  }, [searchText])

  const query = useCorporateActions({
    q: debouncedQ || undefined,
    action_type: actionType || undefined,
    country: country || undefined,
    exchange: exchange || undefined,
    bucket,
    from_date: fromDate || undefined,
    to_date: toDate || undefined,
    sort_by: sortBy,
    sort_dir: sortDir,
    page,
    page_size: pageSize,
  })

  const items = useMemo(() => query.data?.items ?? [], [query.data?.items])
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

  const renderSortIcon = (col: typeof sortBy) => {
    if (sortBy !== col) return null
    return sortDir === 'asc' ? <ArrowUp size={11} /> : <ArrowDown size={11} />
  }

  const resetAll = () => {
    setBucket('all')
    setSearchText('')
    setDebouncedQ('')
    setActionType('')
    setCountry('')
    setExchange('')
    setFromDate('')
    setToDate('')
    setSortBy('effectiveDate')
    setSortDir('desc')
    setPage(1)
  }

  const selectCls = 'h-8 rounded border border-line bg-bg-2 px-2.5 text-xs text-fg hover:border-cyan focus:border-cyan focus:outline-none'

  return (
    <div className="space-y-3">
      <Card className="p-3 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Corporate action sections">
            {([
              ['all', 'All Corporate Actions'],
              ['latest', 'Latest'],
              ['upcoming', 'Upcoming'],
              ['historical', 'Historical'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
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
            <Input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(1) }} className="w-36 text-xs" aria-label="From date" />
            <span>to</span>
            <Input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setPage(1) }} className="w-36 text-xs" aria-label="To date" />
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
              aria-label="Search corporate actions"
            />
          </div>

          <select value={actionType} onChange={(e) => { setActionType(e.target.value); setPage(1) }} className={selectCls} aria-label="Action type filter">
            <option value="">All Action Types</option>
            {(query.data?.actionTypes ?? []).map((t) => <option key={t} value={t}>{t}</option>)}
          </select>

          <select value={country} onChange={(e) => { setCountry(e.target.value); setPage(1) }} className={selectCls} aria-label="Country filter">
            <option value="">All Countries</option>
            {(query.data?.countries ?? []).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>

          <select value={exchange} onChange={(e) => { setExchange(e.target.value); setPage(1) }} className={selectCls} aria-label="Exchange filter">
            <option value="">All Exchanges</option>
            {(query.data?.exchanges ?? []).map((ex) => <option key={ex} value={ex}>{ex}</option>)}
          </select>

          <Button type="button" variant="ghost" size="sm" onClick={resetAll} className="ml-auto">
            <RotateCcw size={13} /> Reset
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={`Corporate Actions · ${total} events`}
          right={
            <div className="flex items-center gap-2">
              {asOfStr && <span className="hidden text-[11px] text-muted sm:inline">Updated {asOfStr}</span>}
              <DataBadge kind={query.data?.dataKind ?? 'delayed'} source={query.data?.source ?? 'Yahoo Finance'} asOf={asOfStr} />
            </div>
          }
        />

        {query.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-9" />)}
          </div>
        ) : query.error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-down">Failed to load corporate actions data.</p>
            <Button type="button" variant="outline" size="sm" onClick={() => query.refetch()} className="mt-3">Retry</Button>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Layers size={24} />}
            title="No corporate actions match your filters"
            hint="Try clearing action type, country, exchange, or date filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase tracking-widest text-muted">
                  <th onClick={() => toggleSort('companyName')} className="cursor-pointer select-none px-3 py-1.5 text-left hover:text-fg">
                    <span className="inline-flex items-center gap-1">Company {renderSortIcon('companyName')}</span>
                  </th>
                  <th onClick={() => toggleSort('symbol')} className="cursor-pointer select-none px-3 py-1.5 text-left hover:text-fg">
                    <span className="inline-flex items-center gap-1">Symbol {renderSortIcon('symbol')}</span>
                  </th>
                  <th onClick={() => toggleSort('actionType')} className="cursor-pointer select-none px-3 py-1.5 text-left hover:text-fg">
                    <span className="inline-flex items-center gap-1">Action Type {renderSortIcon('actionType')}</span>
                  </th>
                  <th className="px-3 py-1.5 text-left">Announced</th>
                  <th onClick={() => toggleSort('effectiveDate')} className="cursor-pointer select-none px-3 py-1.5 text-left hover:text-fg">
                    <span className="inline-flex items-center gap-1">Effective Date {renderSortIcon('effectiveDate')}</span>
                  </th>
                  <th className="px-3 py-1.5 text-left">Description</th>
                  <th className="px-3 py-1.5 text-left">Status</th>
                  <th className="px-3 py-1.5 text-right">Links</th>
                </tr>
              </thead>
              <tbody>
                {items.map((ca: CorporateActionItem, idx) => (
                  <tr key={`${ca.symbol}-${ca.actionType}-${ca.effectiveDate ?? idx}`} className="border-b border-line/50 transition-colors hover:bg-cyan/5">
                    <td className="px-3 py-1.5 whitespace-nowrap">
                      <Link to={`/quote/${encodeURIComponent(ca.symbol)}`} className="font-medium text-fg hover:text-cyan">{ca.companyName}</Link>
                    </td>
                    <td className="px-3 py-1.5 whitespace-nowrap">
                      <Link to={`/quote/${encodeURIComponent(ca.symbol)}`} className="font-semibold text-accent hover:underline">{ca.symbol}</Link>
                    </td>
                    <td className="px-3 py-1.5 whitespace-nowrap">
                      <Badge tone="info">{ca.actionType}</Badge>
                    </td>
                    <td className="num px-3 py-1.5 whitespace-nowrap text-muted">{ca.announcementDate ?? '—'}</td>
                    <td className="num px-3 py-1.5 whitespace-nowrap text-fg-2">{ca.effectiveDate ?? '—'}</td>
                    <td className="px-3 py-1.5 text-fg-2">{ca.description ?? '—'}</td>
                    <td className="px-3 py-1.5 whitespace-nowrap">
                      {ca.status ? <Badge tone={ca.status === 'Completed' ? 'up' : 'neutral'}>{ca.status}</Badge> : <span className="text-muted">—</span>}
                    </td>
                    <td className="px-3 py-1.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Link to={`/charts?symbol=${encodeURIComponent(ca.symbol)}`} state={{ from }} title="Open Chart" className="rounded p-1 text-muted hover:bg-bg-2 hover:text-cyan">
                          <CandlestickChart size={13} />
                        </Link>
                        <Link to={`/research/${encodeURIComponent(ca.symbol)}`} title="Company Research" className="rounded p-1 text-muted hover:bg-bg-2 hover:text-cyan">
                          <Search size={13} />
                        </Link>
                        <Link to={`/financials?symbol=${encodeURIComponent(ca.symbol)}`} title="Financial Statements" className="rounded p-1 text-muted hover:bg-bg-2 hover:text-cyan">
                          <FileSpreadsheet size={13} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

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
