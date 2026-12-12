import { useEffect, useId, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { searchSymbols, type SearchHit } from '@/lib/market'
import { cn } from '@/lib/utils'

const TICKER = /^[A-Za-z0-9.\-^=&]{1,20}$/

const QUICK_PICKS: SearchHit[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', type: 'EQUITY', exchange: 'NASDAQ' },
  { symbol: 'RELIANCE.NS', name: 'Reliance Industries Ltd', type: 'EQUITY', exchange: 'NSE' },
  { symbol: 'SPY', name: 'SPDR S&P 500 ETF Trust', type: 'ETF', exchange: 'NYSEArca' },
  { symbol: 'NIFTYBEES.NS', name: 'Nippon India Nifty 50 BeES', type: 'ETF', exchange: 'NSE' },
  { symbol: '^GSPC', name: 'S&P 500', type: 'INDEX', exchange: 'SNP' },
  { symbol: '^NSEI', name: 'NIFTY 50', type: 'INDEX', exchange: 'NSE' },
  { symbol: 'EURUSD=X', name: 'EUR/USD', type: 'CURRENCY', exchange: 'CCY' },
  { symbol: 'BTC-USD', name: 'Bitcoin USD', type: 'CRYPTOCURRENCY', exchange: 'CCC' },
  { symbol: 'ES=F', name: 'E-Mini S&P 500 Futures', type: 'FUTURE', exchange: 'CME' },
  { symbol: 'GC=F', name: 'Gold Futures', type: 'FUTURE', exchange: 'COMEX' },
]

function formatAssetType(type: string) {
  if (type === 'CRYPTOCURRENCY') return 'CRYPTO'
  if (type === 'CURRENCY') return 'FOREX'
  return type || 'TICKER'
}

export default function ChartTickerSearch({
  symbol,
  onSelect,
}: {
  symbol: string
  onSelect: (symbol: string) => void
}) {
  const [text, setText] = useState('')
  const [debounced, setDebounced] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()

  useEffect(() => {
    const t = setTimeout(() => setDebounced(text.trim()), 200)
    return () => clearTimeout(t)
  }, [text])

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const query = open ? debounced : ''
  const { data: remote = [], isFetching } = useQuery({
    queryKey: ['search', query],
    queryFn: () => searchSymbols(query),
    enabled: query.length > 0 && query.toUpperCase() !== symbol,
    staleTime: 300_000,
  })

  const q = text.trim().toUpperCase()
  const showQuick = !q || q === symbol
  const hits: SearchHit[] = showQuick
    ? QUICK_PICKS
    : remote
  const direct = !showQuick && q && TICKER.test(q) && !hits.some((h) => h.symbol.toUpperCase() === q)
    ? { symbol: q, name: `Load ${q} directly`, type: 'TICKER', exchange: 'Direct' }
    : null
  const rows = direct ? [...hits, direct] : hits

  const pick = (sym: string) => {
    const next = sym.trim().toUpperCase()
    if (!next) return
    onSelect(next)
    setText(next)
    setOpen(false)
    inputRef.current?.blur()
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((a) => Math.min(a + 1, Math.max(rows.length - 1, 0)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Escape') {
      setOpen(false)
      setText(symbol)
      inputRef.current?.blur()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const selected = rows[active] ?? (TICKER.test(q) ? { symbol: q } : null)
      if (selected) pick(selected.symbol)
    }
  }

  const displayValue = open ? text : symbol

  return (
    <div ref={box} className="relative w-56 max-w-full sm:w-64">
      <Search size={13} className="pointer-events-none absolute left-2 top-2 text-muted" />
      <input
        ref={inputRef}
        type="text"
        value={displayValue}
        placeholder="Search company name or ticker…"
        aria-label="Search chart ticker"
        role="combobox"
        aria-expanded={open && rows.length > 0}
        aria-controls={listId}
        autoComplete="off"
        onFocus={(e) => {
          setText(symbol)
          setOpen(true)
          setActive(0)
          const input = e.currentTarget // React clears currentTarget after the handler returns
          requestAnimationFrame(() => input.select())
        }}
        onChange={(e) => {
          setText(e.target.value)
          setOpen(true)
          setActive(0)
        }}
        onKeyDown={onKeyDown}
        className="h-7 w-full rounded border border-line bg-bg-2 pl-7 pr-2 text-xs font-semibold text-fg placeholder:font-normal placeholder:text-muted focus:border-cyan focus:outline-none hover:border-cyan"
      />
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 top-8 z-50 max-h-80 w-80 max-w-[90vw] overflow-y-auto rounded-md border border-line bg-card py-1 shadow-2xl"
        >
          {showQuick && (
            <li className="px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-muted">
              Global examples · type any ticker or name
            </li>
          )}
          {rows.map((r, i) => (
            <li key={`${r.symbol}-${r.exchange}`} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => {
                  e.preventDefault()
                  pick(r.symbol)
                }}
                className={cn(
                  'flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs transition-colors',
                  i === active ? 'bg-cyan/10' : 'hover:bg-bg-2/70',
                )}
              >
                <span className="w-24 shrink-0 truncate font-semibold text-accent">{r.symbol}</span>
                <span className="min-w-0 flex-1 truncate text-fg">{r.name}</span>
                <span className="flex shrink-0 items-center gap-1 text-[10px] uppercase tracking-wider">
                  {r.exchange && (
                    <span className="rounded border border-line bg-bg-2 px-1.5 py-0.5 text-muted">
                      {r.exchange}
                    </span>
                  )}
                  <span className="rounded bg-cyan/10 px-1.5 py-0.5 text-cyan">
                    {formatAssetType(r.type)}
                  </span>
                </span>
              </button>
            </li>
          ))}
          {rows.length === 0 && (
            <li className="px-3 py-2 text-xs text-muted">
              {isFetching ? 'Searching global markets…' : 'No matching tickers'}
            </li>
          )}
          {rows.length > 0 && isFetching && (
            <li className="px-3 py-1 text-[10px] text-muted">Searching global markets…</li>
          )}
        </ul>
      )}
    </div>
  )
}
