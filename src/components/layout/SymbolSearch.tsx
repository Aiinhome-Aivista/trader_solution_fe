import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Input } from '@/components/ui/primitives'
import { UNIVERSE, searchSymbols, type SearchHit } from '@/lib/market'
import { cn } from '@/lib/utils'

const TICKER = /^[A-Za-z0-9.\-^=&]{1,20}$/

/** Header search: instant local matches plus live Yahoo symbol search. Enter opens the highlighted result, or the typed ticker. */
export default function SymbolSearch() {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [debounced, setDebounced] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const listId = useId()

  useEffect(() => {
    const t = setTimeout(() => setDebounced(text.trim()), 200)
    return () => clearTimeout(t)
  }, [text])

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const { data: remote = [], isFetching } = useQuery({
    queryKey: ['search', debounced],
    queryFn: () => searchSymbols(debounced),
    enabled: debounced.length > 0,
    staleTime: 300_000,
  })

  const q = text.trim().toUpperCase()
  const local: SearchHit[] = q
    ? Object.keys(UNIVERSE).filter((s) => s.startsWith(q)).slice(0, 3).map((s) => ({ symbol: s, name: UNIVERSE[s], type: 'EQUITY', exchange: 'Tracked' }))
    : []
  const hits = [...local, ...remote.filter((r) => !local.some((l) => l.symbol === r.symbol))].slice(0, 8)
  const direct = q && TICKER.test(q) && !hits.some((h) => h.symbol === q) ? q : null
  const rows: { symbol: string; name: string; meta: string }[] = [
    ...hits.map((h) => ({ symbol: h.symbol, name: h.name, meta: [h.type, h.exchange].filter(Boolean).join(' · ') })),
    ...(direct ? [{ symbol: direct, name: `Open ${direct} directly`, meta: 'Ticker' }] : []),
  ]

  const go = (symbol: string) => {
    navigate(`/quote/${encodeURIComponent(symbol)}`)
    setText('')
    setOpen(false)
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, rows.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
    else if (e.key === 'Escape') setOpen(false)
    else if (e.key === 'Enter') {
      e.preventDefault()
      const pick = rows[active] ?? rows[0]
      if (pick) go(pick.symbol)
    }
  }

  return (
    <div ref={box} className="relative w-[34rem] max-w-full shrink">
      <Search size={15} className="pointer-events-none absolute left-2.5 top-2 text-muted" />
      <Input
        className="pl-8"
        placeholder="Search tickers, companies, indices…"
        aria-label="Search symbols"
        role="combobox"
        aria-expanded={open && rows.length > 0}
        aria-controls={listId}
        autoComplete="off"
        value={text}
        onChange={(e) => { setText(e.target.value); setOpen(true); setActive(0) }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKey}
      />
      {open && text.trim() && (
        <ul id={listId} role="listbox" className="absolute left-0 top-10 z-[100] max-h-96 w-full overflow-y-auto rounded-md border border-line bg-card py-1 shadow-2xl">
          {rows.map((r, i) => (
            <li key={r.symbol} role="option" aria-selected={i === active}>
              <button
                onMouseEnter={() => setActive(i)}
                onClick={() => go(r.symbol)}
                className={cn('flex w-full items-center gap-3 px-3 py-2 text-left text-xs', i === active ? 'bg-cyan/10' : '')}
              >
                <span className="w-24 shrink-0 truncate font-semibold text-accent">{r.symbol}</span>
                <span className="min-w-0 flex-1 truncate text-fg">{r.name}</span>
                <span className="w-36 shrink-0 truncate text-right text-[10px] uppercase tracking-wider text-muted">{r.meta}</span>
              </button>
            </li>
          ))}
          {rows.length === 0 && <li className="px-3 py-2 text-xs text-muted">{isFetching ? 'Searching…' : 'No matches'}</li>}
          {rows.length > 0 && isFetching && <li className="px-3 py-1 text-[10px] text-muted">Searching…</li>}
        </ul>
      )}
    </div>
  )
}
