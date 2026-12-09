import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowDown, ArrowUp, CandlestickChart, ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react'
import { Badge, Button, Card, CardHeader, DataBadge, EmptyState, Input, Skeleton } from '@/components/ui/primitives'
import { useOptionsChain, useOptionUnderlyings, type OptionContract } from '@/lib/market'
import { changeColor, cn, fmtCompact, fmtPct, fmtPrice } from '@/lib/utils'

const fmtOpt = (n: number | null, d = 2) => (n == null ? '—' : fmtPrice(n, d))

export default function OptionsMarket() {
  const location = useLocation()
  const from = `${location.pathname}${location.search}`
  const { data: underlyings = ['AAPL', 'MSFT', 'NVDA', 'TSLA', 'SPY', 'QQQ'] } = useOptionUnderlyings()
  const [underlying, setUnderlying] = useState('AAPL')
  const [customSym, setCustomSym] = useState('')
  const [expiration, setExpiration] = useState<string>('')
  const [optionType, setOptionType] = useState<'' | 'call' | 'put'>('')
  const [minStrike, setMinStrike] = useState('')
  const [maxStrike, setMaxStrike] = useState('')
  const [minOi, setMinOi] = useState('')
  const [minIv, setMinIv] = useState('')
  const [searchText, setSearchText] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const [sortBy, setSortBy] = useState('strike')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(searchText.trim())
      setPage(1)
    }, 200)
    return () => clearTimeout(t)
  }, [searchText])

  const { data, isLoading, isFetching, error, refetch } = useOptionsChain({
    underlying,
    expiration: expiration || undefined,
    option_type: optionType || undefined,
    min_strike: minStrike || undefined,
    max_strike: maxStrike || undefined,
    min_oi: minOi || undefined,
    min_iv: minIv || undefined,
    q: debouncedQ || undefined,
    sort_by: sortBy,
    sort_dir: sortDir,
    page,
    page_size: pageSize,
  })

  const items = data?.items ?? []
  const total = data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const asOfStr = data?.asOf ? new Date(data.asOf * 1000).toLocaleString() : undefined

  const resetFilters = () => {
    setOptionType('')
    setMinStrike('')
    setMaxStrike('')
    setMinOi('')
    setMinIv('')
    setSearchText('')
    setDebouncedQ('')
    setSortBy('strike')
    setSortDir('asc')
    setPage(1)
  }

  const toggleSort = (col: string) => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortBy(col)
      setSortDir('asc')
    }
    setPage(1)
  }

  const applyCustomUnderlying = (e: React.FormEvent) => {
    e.preventDefault()
    const next = customSym.trim().toUpperCase()
    if (!next) return
    setUnderlying(next)
    setExpiration('')
    setPage(1)
  }

  const selectCls = 'h-8 rounded border border-line bg-bg-2 px-2.5 text-xs text-fg hover:border-cyan focus:border-cyan focus:outline-none'

  const cols: { id: keyof OptionContract; label: string; numeric?: boolean }[] = [
    { id: 'contractSymbol', label: 'Contract' },
    { id: 'optionType', label: 'Type' },
    { id: 'strike', label: 'Strike', numeric: true },
    { id: 'expiryDate', label: 'Expiry' },
    { id: 'lastPrice', label: 'Last', numeric: true },
    { id: 'changePct', label: 'Chg %', numeric: true },
    { id: 'bid', label: 'Bid', numeric: true },
    { id: 'ask', label: 'Ask', numeric: true },
    { id: 'volume', label: 'Volume', numeric: true },
    { id: 'openInterest', label: 'Open Int', numeric: true },
    { id: 'impliedVolatility', label: 'IV %', numeric: true },
  ]

  return (
    <div className="space-y-3">
      <Card className="p-3 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={underlyings.includes(underlying) ? underlying : ''}
            onChange={(e) => {
              if (!e.target.value) return
              setUnderlying(e.target.value)
              setExpiration('')
              setPage(1)
            }}
            className={selectCls}
            aria-label="Underlying"
          >
            {!underlyings.includes(underlying) && <option value="">{underlying} (Custom)</option>}
            {underlyings.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>

          <form onSubmit={applyCustomUnderlying} className="flex items-center gap-1.5">
            <Input
              value={customSym}
              onChange={(e) => setCustomSym(e.target.value)}
              placeholder="Other ticker (e.g. AMD)"
              className="w-36 text-xs"
              aria-label="Custom underlying ticker"
            />
            <Button type="submit" variant="outline" size="sm">Load</Button>
          </form>

          <select
            value={expiration || (data?.selectedExpiration ? String(data.selectedExpiration) : '')}
            onChange={(e) => { setExpiration(e.target.value); setPage(1) }}
            className={selectCls}
            aria-label="Expiration date"
          >
            {(data?.expirations ?? []).map((ts) => (
              <option key={ts} value={String(ts)}>
                Exp {new Date(ts * 1000).toISOString().slice(0, 10)}
              </option>
            ))}
          </select>

          <select
            value={optionType}
            onChange={(e) => { setOptionType(e.target.value as '' | 'call' | 'put'); setPage(1) }}
            className={selectCls}
            aria-label="Option type"
          >
            <option value="">Calls & Puts</option>
            <option value="call">Calls Only</option>
            <option value="put">Puts Only</option>
          </select>

          {data?.underlyingPrice != null && (
            <div className="ml-auto flex items-center gap-2 text-xs">
              <span className="text-muted">{data.underlyingName ?? data.underlying}:</span>
              <span className="num font-semibold text-fg">{fmtPrice(data.underlyingPrice)}</span>
              {data.currency && <span className="text-muted">{data.currency}</span>}
              <Link
                to={`/charts?symbol=${encodeURIComponent(underlying)}`}
                state={{ from }}
                className="inline-flex items-center gap-1 rounded border border-line px-2 py-1 text-fg-2 hover:border-cyan hover:text-cyan"
              >
                <CandlestickChart size={13} /> Underlying Chart
              </Link>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-52 max-w-full">
            <Search size={14} className="pointer-events-none absolute left-2.5 top-2 text-muted" />
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Filter contract symbol…"
              className="pl-8 text-xs"
              aria-label="Filter contracts"
            />
          </div>
          <Input type="number" step="1" value={minStrike} onChange={(e) => { setMinStrike(e.target.value); setPage(1) }} placeholder="Min Strike" className="w-28 text-xs" aria-label="Min strike" />
          <Input type="number" step="1" value={maxStrike} onChange={(e) => { setMaxStrike(e.target.value); setPage(1) }} placeholder="Max Strike" className="w-28 text-xs" aria-label="Max strike" />
          <Input type="number" step="10" min="0" value={minOi} onChange={(e) => { setMinOi(e.target.value); setPage(1) }} placeholder="Min OI" className="w-24 text-xs" aria-label="Min open interest" />
          <Input type="number" step="5" min="0" value={minIv} onChange={(e) => { setMinIv(e.target.value); setPage(1) }} placeholder="Min IV %" className="w-24 text-xs" aria-label="Min implied volatility" />
          <Button type="button" variant="ghost" size="sm" onClick={resetFilters} className="ml-auto">
            <RotateCcw size={13} /> Reset
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={`Options Chain · ${underlying} · ${total} contracts`}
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
            <p className="text-sm text-down">Options chain unavailable for {underlying}.</p>
            <Button type="button" variant="outline" size="sm" onClick={() => refetch()} className="mt-3">Retry</Button>
          </div>
        ) : items.length === 0 ? (
          <EmptyState title="No option contracts match your filters" hint="Adjust strike, open interest, or IV filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-xs text-muted">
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
                  <th className="px-3 py-1.5 text-center text-[10px] font-semibold uppercase tracking-widest">ITM</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.contractSymbol} className={cn('border-b border-line/50 transition-colors hover:bg-cyan/5', c.inTheMoney && 'bg-accent/[0.03]')}>
                    <td className="px-3 py-1.5 whitespace-nowrap">
                      <Link to={`/quote/${encodeURIComponent(c.contractSymbol)}`} className="font-semibold text-accent hover:underline">
                        {c.contractSymbol}
                      </Link>
                    </td>
                    <td className="px-3 py-1.5">
                      <Badge tone={c.optionType === 'call' ? 'up' : 'down'}>{c.optionType.toUpperCase()}</Badge>
                    </td>
                    <td className="num px-3 py-1.5 text-right font-semibold">{fmtPrice(c.strike)}</td>
                    <td className="num px-3 py-1.5 text-muted whitespace-nowrap">{c.expiryDate || '—'}</td>
                    <td className="num px-3 py-1.5 text-right">{fmtOpt(c.lastPrice)}</td>
                    <td className={cn('num px-3 py-1.5 text-right', c.changePct != null ? changeColor(c.changePct) : 'text-muted')}>
                      {c.changePct == null ? '—' : fmtPct(c.changePct)}
                    </td>
                    <td className="num px-3 py-1.5 text-right text-muted">{fmtOpt(c.bid)}</td>
                    <td className="num px-3 py-1.5 text-right text-muted">{fmtOpt(c.ask)}</td>
                    <td className="num px-3 py-1.5 text-right">{c.volume == null ? '—' : fmtCompact(c.volume)}</td>
                    <td className="num px-3 py-1.5 text-right">{c.openInterest == null ? '—' : fmtCompact(c.openInterest)}</td>
                    <td className="num px-3 py-1.5 text-right text-cyan">{c.impliedVolatility == null ? '—' : `${c.impliedVolatility.toFixed(2)}%`}</td>
                    <td className="px-3 py-1.5 text-center">
                      {c.inTheMoney ? <Badge tone="info">ITM</Badge> : <span className="text-muted">—</span>}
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
