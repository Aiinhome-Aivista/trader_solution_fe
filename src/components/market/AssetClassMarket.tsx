import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowDown, ArrowUp, CandlestickChart, ChevronLeft, ChevronRight, RotateCcw, Search, Star } from 'lucide-react'
import { Button, Card, CardHeader, DataBadge, EmptyState, Input, Skeleton } from '@/components/ui/primitives'
import { useMarketInstruments, type AssetClass, type MarketInstrument } from '@/lib/market'
import { changeColor, cn, fmtCompact, fmtPct, fmtPrice } from '@/lib/utils'
import { toggleWatch, useAppDispatch, useAppSelector } from '@/store'

type ColDef = {
  id: string
  label: string
  numeric?: boolean
  render: (row: MarketInstrument) => React.ReactNode
}

const fmtOptPrice = (n: number | null, digits = 2) => (n == null ? '—' : fmtPrice(n, digits))
const fmtOptPct = (n: number | null) => (n == null ? '—' : fmtPct(n))
const fmtOptCompact = (n: number | null) => (n == null ? '—' : fmtCompact(n))

function getColumns(assetClass: Exclude<AssetClass, 'options'>): ColDef[] {
  const baseStart: ColDef[] = [
    {
      id: 'symbol',
      label: 'Symbol',
      render: (r) => (
        <Link to={`/quote/${encodeURIComponent(r.symbol)}`} className="font-semibold text-accent hover:underline">
          {r.symbol}
        </Link>
      ),
    },
    {
      id: 'name',
      label: 'Name',
      render: (r) => <span className="text-fg">{r.name}</span>,
    },
    {
      id: 'exchange',
      label: 'Exchange',
      render: (r) => <span className="text-muted">{r.exchange ?? '—'}</span>,
    },
  ]

  const priceCols = (digits = 2): ColDef[] => [
    { id: 'price', label: 'Price', numeric: true, render: (r) => <span className="num">{fmtOptPrice(r.price, digits)}</span> },
    {
      id: 'change',
      label: 'Chg',
      numeric: true,
      render: (r) => (
        <span className={cn('num', r.change != null ? changeColor(r.change) : 'text-muted')}>
          {r.change == null ? '—' : `${r.change > 0 ? '+' : ''}${fmtPrice(r.change, digits)}`}
        </span>
      ),
    },
    {
      id: 'changePct',
      label: 'Chg %',
      numeric: true,
      render: (r) => (
        <span className={cn('num', r.changePct != null ? changeColor(r.changePct) : 'text-muted')}>
          {fmtOptPct(r.changePct)}
        </span>
      ),
    },
  ]

  if (assetClass === 'etfs') {
    return [
      ...baseStart,
      { id: 'category', label: 'Category', render: (r) => <span className="text-fg-2">{r.category ?? '—'}</span> },
      { id: 'issuer', label: 'Issuer', render: (r) => <span className="text-muted">{r.issuer ?? '—'}</span> },
      ...priceCols(2),
      { id: 'expenseRatio', label: 'Exp Ratio', numeric: true, render: (r) => <span className="num text-muted">{r.expenseRatio != null ? `${r.expenseRatio.toFixed(2)}%` : '—'}</span> },
      { id: 'aum', label: 'AUM', numeric: true, render: (r) => <span className="num">{fmtOptCompact(r.aum)}</span> },
      { id: 'volume', label: 'Volume', numeric: true, render: (r) => <span className="num">{fmtOptCompact(r.volume)}</span> },
    ]
  }
  if (assetClass === 'indices') {
    return [
      ...baseStart,
      { id: 'country', label: 'Country', render: (r) => <span className="text-fg-2">{r.country ?? '—'}</span> },
      { id: 'sector', label: 'Sector', render: (r) => <span className="text-muted">{r.sector ?? '—'}</span> },
      { id: 'indexType', label: 'Type', render: (r) => <span className="text-muted">{r.indexType ?? '—'}</span> },
      ...priceCols(2),
      { id: 'volume', label: 'Volume', numeric: true, render: (r) => <span className="num">{fmtOptCompact(r.volume)}</span> },
    ]
  }
  if (assetClass === 'forex') {
    return [
      ...baseStart,
      {
        id: 'baseCurrency',
        label: 'Pair',
        render: (r) => <span className="text-fg-2">{r.baseCurrency && r.quoteCurrency ? `${r.baseCurrency}/${r.quoteCurrency}` : '—'}</span>,
      },
      ...priceCols(4),
      { id: 'bid', label: 'Bid', numeric: true, render: (r) => <span className="num text-muted">{fmtOptPrice(r.bid, 4)}</span> },
      { id: 'ask', label: 'Ask', numeric: true, render: (r) => <span className="num text-muted">{fmtOptPrice(r.ask, 4)}</span> },
      { id: 'spread', label: 'Spread', numeric: true, render: (r) => <span className="num text-cyan">{r.spread != null ? r.spread.toFixed(5) : '—'}</span> },
    ]
  }
  if (assetClass === 'crypto') {
    return [
      ...baseStart,
      { id: 'coin', label: 'Coin', render: (r) => <span className="text-fg-2">{r.coin ?? '—'}</span> },
      ...priceCols(2),
      { id: 'marketCap', label: 'Market Cap', numeric: true, render: (r) => <span className="num">{fmtOptCompact(r.marketCap)}</span> },
      { id: 'volume', label: 'Volume 24h', numeric: true, render: (r) => <span className="num">{fmtOptCompact(r.volume)}</span> },
    ]
  }
  if (assetClass === 'futures') {
    return [
      ...baseStart,
      { id: 'underlying', label: 'Underlying', render: (r) => <span className="text-fg-2">{r.underlying ?? '—'}</span> },
      { id: 'category', label: 'Category', render: (r) => <span className="text-muted">{r.category ?? '—'}</span> },
      { id: 'contractSize', label: 'Contract Size', render: (r) => <span className="text-muted">{r.contractSize ?? '—'}</span> },
      { id: 'expiry', label: 'Expiry', render: (r) => <span className="num text-muted">{r.expiry ?? '—'}</span> },
      ...priceCols(2),
      { id: 'volume', label: 'Volume', numeric: true, render: (r) => <span className="num">{fmtOptCompact(r.volume)}</span> },
    ]
  }
  return [
    ...baseStart,
    { id: 'country', label: 'Country', render: (r) => <span className="text-fg-2">{r.country ?? '—'}</span> },
    { id: 'sector', label: 'Sector', render: (r) => <span className="text-muted">{r.sector ?? '—'}</span> },
    ...priceCols(2),
    { id: 'volume', label: 'Volume', numeric: true, render: (r) => <span className="num">{fmtOptCompact(r.volume)}</span> },
  ]
}

const TITLE: Record<Exclude<AssetClass, 'options'>, string> = {
  stocks: 'Stocks',
  etfs: 'Exchange-Traded Funds (ETFs)',
  indices: 'Global Market Indices',
  forex: 'Foreign Exchange (Forex)',
  crypto: 'Cryptocurrencies',
  futures: 'Futures Contracts',
}

export default function AssetClassMarket({ assetClass }: { assetClass: Exclude<AssetClass, 'options'> }) {
  const location = useLocation()
  const from = `${location.pathname}${location.search}`
  const [searchText, setSearchText] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [sortBy, setSortBy] = useState('symbol')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const watch = useAppSelector((s) => s.ui.watchlist)
  const dispatch = useAppDispatch()

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(searchText.trim())
      setPage(1)
    }, 200)
    return () => clearTimeout(t)
  }, [searchText])

  const setFilter = (k: string, v: string) => {
    setFilters((prev) => ({ ...prev, [k]: v }))
    setPage(1)
  }

  const resetAll = () => {
    setSearchText('')
    setDebouncedQ('')
    setFilters({})
    setSortBy('symbol')
    setSortDir('asc')
    setPage(1)
  }

  const { data, isLoading, isFetching, error, refetch } = useMarketInstruments(assetClass, {
    q: debouncedQ || undefined,
    country: filters.country || undefined,
    exchange: filters.exchange || undefined,
    category: filters.category || undefined,
    issuer: filters.issuer || undefined,
    sector: filters.sector || undefined,
    index_type: filters.index_type || undefined,
    base_currency: filters.base_currency || undefined,
    quote_currency: filters.quote_currency || undefined,
    coin: filters.coin || undefined,
    underlying: filters.underlying || undefined,
    min_aum: filters.min_aum ? Number(filters.min_aum) * 1e9 : undefined,
    max_expense_ratio: filters.max_expense_ratio ? Number(filters.max_expense_ratio) : undefined,
    min_market_cap: filters.min_market_cap ? Number(filters.min_market_cap) * 1e9 : undefined,
    min_volume: filters.min_volume ? Number(filters.min_volume) : undefined,
    max_spread: filters.max_spread ? Number(filters.max_spread) : undefined,
    sort_by: sortBy,
    sort_dir: sortDir,
    page,
    page_size: pageSize,
  })

  const cols = getColumns(assetClass)
  const facets = data?.facets ?? {}
  const items = data?.items ?? []
  const total = data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const asOfStr = data?.asOf ? new Date(data.asOf * 1000).toLocaleString() : undefined

  const toggleSort = (colId: string) => {
    if (sortBy === colId) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortBy(colId)
      setSortDir('asc')
    }
    setPage(1)
  }

  const selectCls = 'h-8 rounded border border-line bg-bg-2 px-2.5 text-xs text-fg hover:border-cyan focus:border-cyan focus:outline-none'

  return (
    <div className="space-y-3">
      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-60 max-w-full">
            <Search size={14} className="pointer-events-none absolute left-2.5 top-2 text-muted" />
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={`Search ${TITLE[assetClass].toLowerCase()}…`}
              className="pl-8 text-xs"
              aria-label={`Search ${assetClass}`}
            />
          </div>

          {facets.country && (
            <select value={filters.country ?? ''} onChange={(e) => setFilter('country', e.target.value)} className={selectCls} aria-label="Country">
              <option value="">All Countries</option>
              {facets.country.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          )}

          {facets.exchange && (
            <select value={filters.exchange ?? ''} onChange={(e) => setFilter('exchange', e.target.value)} className={selectCls} aria-label="Exchange">
              <option value="">All Exchanges</option>
              {facets.exchange.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          )}

          {assetClass === 'etfs' && (
            <>
              {facets.category && (
                <select value={filters.category ?? ''} onChange={(e) => setFilter('category', e.target.value)} className={selectCls} aria-label="Category">
                  <option value="">All Categories</option>
                  {facets.category.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              )}
              {facets.issuer && (
                <select value={filters.issuer ?? ''} onChange={(e) => setFilter('issuer', e.target.value)} className={selectCls} aria-label="Issuer">
                  <option value="">All Issuers</option>
                  {facets.issuer.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              )}
              <Input
                type="number"
                step="0.05"
                min="0"
                value={filters.max_expense_ratio ?? ''}
                onChange={(e) => setFilter('max_expense_ratio', e.target.value)}
                placeholder="Max Exp % (e.g. 0.25)"
                className="w-36 text-xs"
                aria-label="Max expense ratio"
              />
              <Input
                type="number"
                step="1"
                min="0"
                value={filters.min_aum ?? ''}
                onChange={(e) => setFilter('min_aum', e.target.value)}
                placeholder="Min AUM ($B)"
                className="w-32 text-xs"
                aria-label="Minimum AUM in billions"
              />
            </>
          )}

          {assetClass === 'indices' && (
            <>
              {facets.sector && (
                <select value={filters.sector ?? ''} onChange={(e) => setFilter('sector', e.target.value)} className={selectCls} aria-label="Sector">
                  <option value="">All Sectors</option>
                  {facets.sector.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              )}
              {facets.indexType && (
                <select value={filters.index_type ?? ''} onChange={(e) => setFilter('index_type', e.target.value)} className={selectCls} aria-label="Index Type">
                  <option value="">All Index Types</option>
                  {facets.indexType.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              )}
            </>
          )}

          {assetClass === 'forex' && (
            <>
              {facets.baseCurrency && (
                <select value={filters.base_currency ?? ''} onChange={(e) => setFilter('base_currency', e.target.value)} className={selectCls} aria-label="Base Currency">
                  <option value="">All Base</option>
                  {facets.baseCurrency.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              )}
              {facets.quoteCurrency && (
                <select value={filters.quote_currency ?? ''} onChange={(e) => setFilter('quote_currency', e.target.value)} className={selectCls} aria-label="Quote Currency">
                  <option value="">All Quote</option>
                  {facets.quoteCurrency.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              )}
              <Input
                type="number"
                step="0.0005"
                min="0"
                value={filters.max_spread ?? ''}
                onChange={(e) => setFilter('max_spread', e.target.value)}
                placeholder="Max spread"
                className="w-28 text-xs"
                aria-label="Max spread"
              />
            </>
          )}

          {assetClass === 'crypto' && (
            <>
              {facets.coin && (
                <select value={filters.coin ?? ''} onChange={(e) => setFilter('coin', e.target.value)} className={selectCls} aria-label="Coin">
                  <option value="">All Coins</option>
                  {facets.coin.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              )}
              <Input
                type="number"
                step="1"
                min="0"
                value={filters.min_market_cap ?? ''}
                onChange={(e) => setFilter('min_market_cap', e.target.value)}
                placeholder="Min MCap ($B)"
                className="w-32 text-xs"
                aria-label="Minimum market cap in billions"
              />
              <Input
                type="number"
                step="1000000"
                min="0"
                value={filters.min_volume ?? ''}
                onChange={(e) => setFilter('min_volume', e.target.value)}
                placeholder="Min Volume"
                className="w-32 text-xs"
                aria-label="Minimum volume"
              />
            </>
          )}

          {assetClass === 'futures' && (
            <>
              {facets.category && (
                <select value={filters.category ?? ''} onChange={(e) => setFilter('category', e.target.value)} className={selectCls} aria-label="Category">
                  <option value="">All Categories</option>
                  {facets.category.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              )}
              {facets.underlying && (
                <select value={filters.underlying ?? ''} onChange={(e) => setFilter('underlying', e.target.value)} className={selectCls} aria-label="Underlying">
                  <option value="">All Underlyings</option>
                  {facets.underlying.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              )}
            </>
          )}

          {assetClass === 'stocks' && facets.sector && (
            <select value={filters.sector ?? ''} onChange={(e) => setFilter('sector', e.target.value)} className={selectCls} aria-label="Sector">
              <option value="">All Sectors</option>
              {facets.sector.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          )}

          <Button type="button" variant="ghost" size="sm" onClick={resetAll} className="ml-auto">
            <RotateCcw size={13} /> Reset
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={`${TITLE[assetClass]} · ${total} instruments`}
          right={
            <div className="flex items-center gap-2">
              {isFetching && !isLoading && <span className="text-[11px] text-muted">Refreshing…</span>}
              {asOfStr && <span className="hidden text-[11px] text-muted sm:inline">Updated {asOfStr}</span>}
              <DataBadge kind={data?.dataKind ?? 'delayed'} source={data?.source ?? 'Yahoo Finance'} asOf={asOfStr} />
            </div>
          }
        />

        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-8" />)}
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-down">Failed to load {TITLE[assetClass]} data.</p>
            <Button type="button" variant="outline" size="sm" onClick={() => refetch()} className="mt-3">Retry</Button>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title={`No ${TITLE[assetClass].toLowerCase()} match your filters`}
            hint="Try clearing some filters or searching by another symbol or exchange."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-xs text-muted">
                  <th className="w-8 px-3 py-1.5" />
                  {cols.map((c) => {
                    const active = sortBy === c.id
                    return (
                      <th
                        key={c.id}
                        onClick={() => toggleSort(c.id)}
                        className={cn(
                          'cursor-pointer select-none px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest hover:text-fg',
                          c.numeric ? 'text-right' : 'text-left',
                        )}
                      >
                        <span className="inline-flex items-center gap-1">
                          {c.label}
                          {active && sortDir === 'asc' && <ArrowUp size={11} />}
                          {active && sortDir === 'desc' && <ArrowDown size={11} />}
                        </span>
                      </th>
                    )
                  })}
                  <th className="w-10 px-3 py-1.5 text-right text-[10px] font-semibold uppercase tracking-widest">Chart</th>
                </tr>
              </thead>
              <tbody>
                {items.map((r) => {
                  const starred = watch.includes(r.symbol)
                  return (
                    <tr key={r.symbol} className="border-b border-line/50 transition-colors hover:bg-cyan/5">
                      <td className="px-3 py-1.5">
                        <button
                          type="button"
                          aria-label={starred ? 'Remove from watchlist' : 'Add to watchlist'}
                          onClick={() => dispatch(toggleWatch(r.symbol))}
                        >
                          <Star size={14} className={starred ? 'fill-warn text-warn' : 'text-muted'} />
                        </button>
                      </td>
                      {cols.map((c) => (
                        <td key={c.id} className={cn('px-3 py-1.5 whitespace-nowrap', c.numeric && 'text-right')}>
                          {c.render(r)}
                        </td>
                      ))}
                      <td className="px-3 py-1.5 text-right">
                        <Link
                          to={`/charts?symbol=${encodeURIComponent(r.symbol)}`}
                          state={{ from }}
                          title={`Open ${r.symbol} in Advanced Charts`}
                          aria-label={`Open ${r.symbol} in Advanced Charts`}
                          className="inline-flex rounded p-1 text-muted hover:bg-bg-2 hover:text-cyan"
                        >
                          <CandlestickChart size={14} />
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2 text-xs text-muted">
          <span>
            Showing {total === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
          </span>
          <div className="flex items-center gap-2">
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1) }}
              className="h-7 rounded border border-line bg-bg-2 px-2 text-xs text-fg"
              aria-label="Rows per page"
            >
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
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
