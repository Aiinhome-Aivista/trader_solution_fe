import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Calendar, CandlestickChart, ChevronLeft, ChevronRight, FileSpreadsheet, RefreshCw, RotateCcw, Search } from 'lucide-react'
import { Badge, Button, Card, CardHeader, DataBadge, EmptyState, Input, Skeleton } from '@/components/ui/primitives'
import { useIpoEvents, type IpoEventItem } from '@/lib/events'
import { fmtDate, fmtInrCr, fmtNum, fmtSubscription, IPO_SECTIONS, ipoStatusTone } from '@/lib/eventsFormat'
import { cn } from '@/lib/utils'
import DataFreshness from './DataFreshness'
import SourceLink from './SourceLink'

export default function IpoCalendar() {
  const location = useLocation()
  const from = `${location.pathname}${location.search}`

  const [section, setSection] = useState<string>('')
  const [searchText, setSearchText] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const [country, setCountry] = useState('')
  const [exchange, setExchange] = useState('')
  const [status, setStatus] = useState('')
  const [industry, setIndustry] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(searchText.trim())
      setPage(1)
    }, 250)
    return () => clearTimeout(t)
  }, [searchText])

  const effectiveStatus = section || status
  const query = useIpoEvents({
    q: debouncedQ || undefined,
    country: country || undefined,
    exchange: exchange || undefined,
    status: effectiveStatus || undefined,
    industry: industry || undefined,
    from_date: fromDate || undefined,
    to_date: toDate || undefined,
    page,
    page_size: pageSize,
  })

  const items = useMemo(() => query.data?.items ?? [], [query.data?.items])
  const total = query.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const asOfStr = query.data?.asOf ? new Date(query.data.asOf * 1000).toLocaleString() : undefined

  const resetAll = () => {
    setSection('')
    setSearchText('')
    setDebouncedQ('')
    setCountry('')
    setExchange('')
    setStatus('')
    setIndustry('')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  const selectCls = 'h-8 rounded border border-line bg-bg-2 px-2.5 text-xs text-fg hover:border-cyan focus:border-cyan focus:outline-none'

  return (
    <div className="space-y-3">
      <Card className="p-3 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="IPO sections">
            {IPO_SECTIONS.map(([id, label]) => (
              <button
                key={id || 'all'}
                type="button"
                aria-pressed={section === id}
                onClick={() => { setSection(id); setStatus(''); setPage(1) }}
                className={cn(
                  'rounded border px-2.5 py-1 text-xs transition-colors',
                  section === id ? 'border-accent bg-accent text-on-accent font-medium' : 'border-line bg-bg-2 text-fg-2 hover:border-cyan hover:text-cyan',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-1.5 text-xs text-muted">
            <Input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(1) }} className="w-36 text-xs" aria-label="IPO from date" />
            <span>to</span>
            <Input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setPage(1) }} className="w-36 text-xs" aria-label="IPO to date" />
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
              placeholder="Search company or symbol…"
              className="pl-8 text-xs"
              aria-label="Search IPOs"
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

          <select value={status} onChange={(e) => { setStatus(e.target.value); setSection(''); setPage(1) }} className={selectCls} aria-label="Status filter">
            <option value="">All Statuses</option>
            {(query.data?.statuses ?? []).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>

          <select value={industry} onChange={(e) => { setIndustry(e.target.value); setPage(1) }} className={selectCls} aria-label="Industry filter">
            <option value="">All Industries</option>
            {(query.data?.industries ?? []).map((ind) => <option key={ind} value={ind}>{ind}</option>)}
          </select>

          <Button type="button" variant="ghost" size="sm" onClick={resetAll} className="ml-auto">
            <RotateCcw size={13} /> Reset
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={`IPO Calendar · ${total} offerings`}
          right={
            <div className="flex items-center gap-2">
              {asOfStr && <span className="hidden text-[11px] text-muted sm:inline">Updated {asOfStr}</span>}
              <DataBadge kind={query.data?.dataKind ?? 'delayed'} source={query.data?.source ?? 'IPOs.markets / Xflot'} asOf={asOfStr} />
            </div>
          }
        />

        {query.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-9" />)}
          </div>
        ) : query.error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-down">Failed to load IPO calendar data.</p>
            <Button type="button" variant="outline" size="sm" onClick={() => query.refetch()} className="mt-3">Retry</Button>
          </div>
        ) : !query.data?.providerConfigured ? (
          <EmptyState
            icon={<Calendar size={24} />}
            title="IPO data is unavailable"
            hint="No IPO provider is enabled or reachable and nothing has been stored yet. Check Provider Status or the EVENTS_*_ENABLED settings."
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Calendar size={24} />}
            title="No IPOs match your filters"
            hint="Try expanding the date range or clearing country, exchange, or status filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase tracking-widest text-muted">
                  <th className="px-3 py-1.5 text-left">Company</th>
                  <th className="px-3 py-1.5 text-left">Symbol</th>
                  <th className="px-3 py-1.5 text-left">Exchange</th>
                  <th className="px-3 py-1.5 text-left">Opens</th>
                  <th className="px-3 py-1.5 text-left">Closes</th>
                  <th className="px-3 py-1.5 text-left">Listing</th>
                  <th className="px-3 py-1.5 text-right">Price band</th>
                  <th className="px-3 py-1.5 text-right">Issue size</th>
                  <th className="px-3 py-1.5 text-right">Lot</th>
                  <th className="px-3 py-1.5 text-right">Subscribed</th>
                  <th className="px-3 py-1.5 text-right">GMP (unofficial)</th>
                  <th className="px-3 py-1.5 text-left">Status</th>
                  <th className="px-3 py-1.5 text-right">Links</th>
                </tr>
              </thead>
              <tbody>
                {items.map((ipo: IpoEventItem, idx) => (
                  <tr key={`${ipo.companyName}-${ipo.expectedDate ?? idx}-${ipo.source}`} className="border-b border-line/50 transition-colors hover:bg-cyan/5">
                    <td className="px-3 py-1.5 whitespace-nowrap">
                      {ipo.symbol ? (
                        <Link to={`/quote/${encodeURIComponent(ipo.symbol)}`} className="font-medium text-fg hover:text-cyan">{ipo.companyName}</Link>
                      ) : (
                        <span className="font-medium text-fg">{ipo.companyName}</span>
                      )}
                    </td>
                    <td className="px-3 py-1.5 whitespace-nowrap">
                      {ipo.symbol ? (
                        <Link to={`/quote/${encodeURIComponent(ipo.symbol)}`} className="font-semibold text-accent hover:underline">{ipo.symbol}</Link>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="px-3 py-1.5 whitespace-nowrap text-muted">
                      {ipo.exchange ?? '—'}
                      {ipo.board && <span className="ml-1 text-[10px] uppercase">{ipo.board}</span>}
                    </td>
                    <td className="num px-3 py-1.5 whitespace-nowrap text-fg-2">{fmtDate(ipo.openDate)}</td>
                    <td className="num px-3 py-1.5 whitespace-nowrap text-fg-2">{fmtDate(ipo.closeDate)}</td>
                    <td className="num px-3 py-1.5 whitespace-nowrap text-fg-2">{fmtDate(ipo.listingDate)}</td>
                    <td className="num px-3 py-1.5 text-right whitespace-nowrap text-muted">{ipo.priceRange ?? '—'}</td>
                    <td className="num px-3 py-1.5 text-right whitespace-nowrap">{fmtInrCr(ipo.issueSizeCr)}</td>
                    <td className="num px-3 py-1.5 text-right">{ipo.lotSize != null ? fmtNum(ipo.lotSize, 0) : '—'}</td>
                    <td className="num px-3 py-1.5 text-right">{fmtSubscription(ipo.subscriptionX)}</td>
                    <td className="num px-3 py-1.5 text-right whitespace-nowrap" title="Grey-market premium: unofficial, unverified, not published by any exchange">
                      {ipo.gmp != null ? (
                        <>
                          ₹{fmtNum(ipo.gmp, 0)}
                          {ipo.gmpPct != null && <span className="ml-1 text-[10px] text-muted">({fmtNum(ipo.gmpPct, 1)}%)</span>}
                          <Badge tone="warn" className="ml-1">Unofficial</Badge>
                          {ipo.gmpDisputed && <Badge tone="down" className="ml-1">Disputed</Badge>}
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-3 py-1.5 whitespace-nowrap">
                      {ipo.status ? <Badge tone={ipoStatusTone(ipo.status)}>{ipo.status}</Badge> : <span className="text-muted">—</span>}
                      {ipo.recordType === 'regulatory_filing_detected' && (
                        <Badge tone="warn" className="ml-1" title="Detected in a regulatory filing — not a confirmed IPO or listing date">
                          Filing detected{ipo.filingForm ? ` · ${ipo.filingForm}` : ''}
                        </Badge>
                      )}
                    </td>
                    <td className="px-3 py-1.5 text-right whitespace-nowrap">
                      {!ipo.symbol && !ipo.sourceUrl && <span className="text-muted">—</span>}
                      {!ipo.symbol && ipo.sourceUrl && <SourceLink url={ipo.sourceUrl} label={ipo.filingForm ? `${ipo.filingForm} filing` : 'Announcement'} />}
                      {ipo.symbol && (
                        <div className="inline-flex items-center gap-1">
                          <Link to={`/charts?symbol=${encodeURIComponent(ipo.symbol)}`} state={{ from }} title="Open Chart" className="rounded p-1 text-muted hover:bg-bg-2 hover:text-cyan">
                            <CandlestickChart size={13} />
                          </Link>
                          <Link to={`/research/${encodeURIComponent(ipo.symbol)}`} title="Company Research" className="rounded p-1 text-muted hover:bg-bg-2 hover:text-cyan">
                            <Search size={13} />
                          </Link>
                          <Link to={`/financials?symbol=${encodeURIComponent(ipo.symbol)}`} title="Financial Statements" className="rounded p-1 text-muted hover:bg-bg-2 hover:text-cyan">
                            <FileSpreadsheet size={13} />
                          </Link>
                          <SourceLink url={ipo.sourceUrl} label="Announcement" />
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <DataFreshness data={query.data} category="ipo" note={'Rows tagged "Filing detected" come from regulator filings (SEC EDGAR): a filing is not a confirmed IPO and carries no listing date. GMP (grey-market premium) is unofficial and unverified. It is not published by any exchange or regulator and is not investment advice.'} />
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
