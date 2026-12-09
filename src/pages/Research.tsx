import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import PriceChart from '@/components/charts/PriceChart'
import { QueryState } from '@/components/ui/QueryState'
import { Button, Card, CardHeader, DataBadge, EmptyState, Input, Metric } from '@/components/ui/primitives'
import { SYMBOLS, UNIVERSE, timeAgo, useCandles, useNews, useQuotes } from '@/lib/market'
import { changeColor, cn, fmtCompact, fmtPct, fmtPrice } from '@/lib/utils'

export default function Research() {
  const { symbol } = useParams()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const sym = symbol?.toUpperCase()
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (q.trim()) navigate(`/research/${encodeURIComponent(q.trim().toUpperCase())}`)
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-sm font-semibold uppercase tracking-widest">Company Research</h1>
        <form onSubmit={submit} className="flex w-full max-w-sm gap-2">
          <div className="relative flex-1">
            <Search size={14} className="pointer-events-none absolute left-2.5 top-2.5 text-muted" />
            <Input className="pl-8" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ticker, e.g. AAPL" aria-label="Ticker" />
          </div>
          <Button type="submit">Open</Button>
        </form>
      </div>
      {sym ? (
        <Company symbol={sym} />
      ) : (
        <Card>
          <CardHeader title="Browse" />
          <EmptyState icon={<Search size={26} />} title="Search a ticker or pick one below" hint="Overview, price history, peers and news come from live Yahoo Finance data." />
          <div className="flex flex-wrap justify-center gap-2 px-4 pb-6">
            {SYMBOLS.map((s) => (
              <Link key={s} to={`/research/${s}`} className="rounded border border-line px-2 py-1 text-xs hover:border-cyan hover:text-cyan">{s}</Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}

function Company({ symbol }: { symbol: string }) {
  const sector = UNIVERSE[symbol]
  const peers = SYMBOLS.filter((s) => UNIVERSE[s] === sector && s !== symbol)
  const { data, isLoading, error } = useQuotes([symbol, ...peers])
  const quote = data?.find((x) => x.symbol === symbol)
  const peerRows = (data ?? []).filter((x) => x.symbol !== symbol)
  const { data: candles } = useCandles(symbol, '1D')
  const { data: news = [] } = useNews(symbol)

  if (!quote) return <Card><QueryState loading={isLoading} error={error ?? new Error('Unknown symbol')} /></Card>
  const pos52 = quote.high52 && quote.low52 ? ((quote.price - quote.low52) / (quote.high52 - quote.low52)) * 100 : null

  return (
    <>
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <h2 className="text-lg font-semibold">{quote.name}</h2>
          <span className="text-xs text-muted">{quote.symbol} · {quote.exchange}{sector ? ` · ${sector}` : ''}</span>
        </div>
        <span className="num text-3xl font-semibold">{fmtPrice(quote.price)}</span>
        <span className={cn('num text-lg', changeColor(quote.changePct))}>
          {quote.change > 0 ? '+' : ''}{fmtPrice(quote.change)} ({fmtPct(quote.changePct)})
        </span>
        <DataBadge kind="delayed" source="Yahoo Finance" />
      </div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-6">
        <Metric label="Prev close" value={fmtPrice(quote.prevClose)} />
        <Metric label="Day low" value={quote.dayLow != null ? fmtPrice(quote.dayLow) : '—'} />
        <Metric label="Day high" value={quote.dayHigh != null ? fmtPrice(quote.dayHigh) : '—'} />
        <Metric label="52w low" value={quote.low52 != null ? fmtPrice(quote.low52) : '—'} />
        <Metric label="52w high" value={quote.high52 != null ? fmtPrice(quote.high52) : '—'} />
        <Metric label="Volume" value={quote.volume ? fmtCompact(quote.volume) : '—'} />
      </div>
      {pos52 != null && (
        <Card className="px-3 py-2">
          <div className="mb-1 flex justify-between text-[10px] font-semibold uppercase tracking-widest text-muted">
            <span>52-week range position</span><span>{pos52.toFixed(0)}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-bg-2"><div className="h-1.5 rounded-full bg-accent" style={{ width: `${pos52}%` }} /></div>
        </Card>
      )}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Price history (daily)" right={<Link to={`/charts?symbol=${symbol}`} state={{ from: `/research/${symbol}` }} className="text-xs text-cyan hover:underline">Full chart →</Link>} />
          {candles?.length ? <PriceChart candles={candles} type="area" showVolume={false} height={340} overlays={{ sma50: true }} /> : <QueryState loading error={null} />}
        </Card>
        <Card>
          <CardHeader title="News" />
          <ul>
            {news.slice(0, 8).map((n) => (
              <li key={n.url} className="border-b border-line/50 px-3 py-2 last:border-0">
                <a href={n.url} target="_blank" rel="noreferrer noopener" className="text-[13px] hover:text-cyan">{n.title}</a>
                <div className="text-[11px] text-muted">{n.source} · {timeAgo(n.publishedAt)} ago</div>
              </li>
            ))}
            {news.length === 0 && <li className="p-3 text-xs text-muted">No recent headlines.</li>}
          </ul>
        </Card>
      </div>
      {peerRows.length > 0 && (
        <Card>
          <CardHeader title={`Peers · ${sector}`} />
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="border-b border-line text-left text-[10px] uppercase tracking-widest text-muted">
                <th className="px-3 py-1.5">Symbol</th><th>Name</th><th className="text-right">Price</th><th className="text-right">Chg %</th><th className="px-3 text-right">Volume</th>
              </tr>
            </thead>
            <tbody>
              {peerRows.map((p) => (
                <tr key={p.symbol} className="border-b border-line/50 hover:bg-cyan/5">
                  <td className="px-3 py-1.5 font-semibold"><Link to={`/research/${p.symbol}`} className="hover:text-cyan">{p.symbol}</Link></td>
                  <td className="text-fg-2">{p.name}</td>
                  <td className="num text-right">{fmtPrice(p.price)}</td>
                  <td className={cn('num text-right', changeColor(p.changePct))}>{fmtPct(p.changePct)}</td>
                  <td className="num px-3 text-right">{fmtCompact(p.volume)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      <p className="text-[11px] text-muted">Financial statements, valuation ratios and analyst data need a fundamentals provider and are not connected yet.</p>
    </>
  )
}
