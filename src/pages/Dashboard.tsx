import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Sparkles } from 'lucide-react'
import { Badge, Card, CardHeader, DataBadge, Skeleton } from '@/components/ui/primitives'
import { useThemeColors } from '@/lib/theme'
import { INDEX_SYMBOLS, timeAgo, useNews, useQuotes, type Quote } from '@/lib/market'
import NewsPreviewPopover from '@/components/news/NewsPreviewPopover'
import { COUNTRIES, UNIVERSES } from '@/lib/universes'
import { changeColor, cn, fmtCompact, fmtPct, fmtPrice } from '@/lib/utils'
import { useAppSelector } from '@/store'

const LIVE = <DataBadge kind="delayed" source="Yahoo Finance" />

function MoverList({ title, rows, showVolume }: { title: string; rows: Quote[]; showVolume?: boolean }) {
  return (
    <Card>
      <CardHeader title={title} right={LIVE} />
      <ul>
        {rows.map((q) => (
          <li key={q.symbol} className="flex items-center justify-between border-b border-line/50 px-4 py-2 last:border-0">
            <Link to={`/charts?symbol=${q.symbol}`} state={{ from: '/' }} className="font-semibold hover:text-accent">{q.symbol}</Link>
            <span className="num text-muted">{showVolume ? fmtCompact(q.volume) : fmtPrice(q.price)}</span>
            <span className={cn('num w-16 text-right', changeColor(q.changePct))}>{fmtPct(q.changePct)}</span>
          </li>
        ))}
        {rows.length === 0 && <li className="space-y-2 p-3"><Skeleton /><Skeleton /><Skeleton /></li>}
      </ul>
    </Card>
  )
}

function heatBg(pct: number, up: string, down: string) {
  const a = Math.min(0.85, 0.18 + Math.abs(pct) * 0.16)
  return `color-mix(in srgb, ${pct >= 0 ? up : down} ${Math.round(a * 100)}%, transparent)`
}

export default function Dashboard() {
  const c = useThemeColors()
  const watch = useAppSelector((s) => s.ui.watchlist)
  const [uid, setUid] = useState(() => {
    const saved = localStorage.getItem('tx.universe')
    return UNIVERSES.some((u) => u.id === saved) ? saved! : UNIVERSES[0].id
  })
  const uni = UNIVERSES.find((u) => u.id === uid)!
  const pick = (id: string) => { setUid(id); localStorage.setItem('tx.universe', id) }
  const pickCountry = (c: string) => pick(UNIVERSES.find((u) => u.country === c)!.id)
  const { data: raw, error, isFetching } = useQuotes(Object.keys(uni.sectors))
  const stocks = useMemo(() => (raw ?? []).map((q) => ({ ...q, sector: uni.sectors[q.symbol] ?? '' })), [raw, uni])
  const { data: idx = [] } = useQuotes(INDEX_SYMBOLS)
  const { data: news = [], error: newsError } = useNews()

  const sorted = [...stocks].sort((a, b) => b.changePct - a.changePct)
  const gainers = sorted.slice(0, 5)
  const losers = sorted.slice(-5).reverse()
  const active = [...stocks].sort((a, b) => b.volume - a.volume).slice(0, 5)
  const adv = stocks.filter((q) => q.changePct > 0).length
  const dec = stocks.filter((q) => q.changePct < 0).length
  const total = Math.max(stocks.length, 1)
  const watched = stocks.filter((q) => watch.includes(q.symbol))
  const sectors = [...new Set(stocks.map((q) => q.sector).filter(Boolean))]
    .map((sector) => {
      const rows = stocks.filter((q) => q.sector === sector)
      return { sector, changePct: +(rows.reduce((a, q) => a + q.changePct, 0) / rows.length).toFixed(2) }
    })
    .sort((a, b) => b.changePct - a.changePct)
  const avgChg = stocks.reduce((a, q) => a + q.changePct, 0) / total
  const heat = [...new Set(stocks.map((q) => q.sector).filter(Boolean))]
    .map((sector) => {
      const rows = stocks.filter((q) => q.sector === sector).sort((a, b) => b.price * b.volume - a.price * a.volume)
      const tv = rows.map((q) => q.price * q.volume)
      const sum = tv.reduce((a, b) => a + b, 0)
      return { sector, rows, total: Math.max(sum, 1), weight: Math.sqrt(sum / 1e9), avg: rows.reduce((a, q) => a + q.changePct, 0) / Math.max(rows.length, 1) }
    })
    .filter((g) => g.rows.length > 0)
    .sort((a, b) => b.weight - a.weight)
  const nearHigh = stocks.filter((q) => q.high52 && q.price >= q.high52 * 0.97).sort((a, b) => b.price / b.high52! - a.price / a.high52!).slice(0, 4)
  const nearLow = stocks.filter((q) => q.low52 && q.price <= q.low52 * 1.1).sort((a, b) => a.price / a.low52! - b.price / b.low52!).slice(0, 4)
  const swing = [...stocks].filter((q) => q.dayHigh && q.dayLow).sort((a, b) => (b.dayHigh! - b.dayLow!) / b.price - (a.dayHigh! - a.dayLow!) / a.price).slice(0, 4)
  const mk = (q: Quote, value: string, tone = 'text-fg-2') => ({ label: q.symbol, value, tone, to: `/quote/${q.symbol}` })
  const insights = [
    { title: 'Strongest', items: gainers.slice(0, 3).map((q) => mk(q, fmtPct(q.changePct), 'text-up')) },
    { title: 'Weakest', items: losers.slice(0, 3).map((q) => mk(q, fmtPct(q.changePct), 'text-down')) },
    { title: 'Within 3% of 52-week high', items: nearHigh.map((q) => mk(q, `${(((q.high52! - q.price) / q.high52!) * 100).toFixed(1)}% off`)) },
    { title: 'Within 10% of 52-week low', items: nearLow.map((q) => mk(q, `${(((q.price - q.low52!) / q.low52!) * 100).toFixed(1)}% above`)) },
    { title: 'Widest intraday range', items: swing.map((q) => mk(q, `${(((q.dayHigh! - q.dayLow!) / q.price) * 100).toFixed(1)}%`)) },
    { title: 'Volume leaders', items: active.slice(0, 3).map((q) => mk(q, fmtCompact(q.volume))) },
    ...(sectors.length ? [{ title: 'Sectors', items: [
      { label: sectors[0].sector, value: fmtPct(sectors[0].changePct), tone: 'text-up', to: '/markets' },
      { label: sectors[sectors.length - 1].sector, value: fmtPct(sectors[sectors.length - 1].changePct), tone: 'text-down', to: '/markets' },
    ] }] : []),
  ]

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-sm font-semibold uppercase tracking-widest">Market Overview</h1>
          <select
            value={uni.country}
            onChange={(e) => pickCountry(e.target.value)}
            aria-label="Country"
            className="h-8 rounded border border-line bg-bg-2 px-2 text-xs font-semibold hover:border-cyan"
          >
            {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select
            value={uid}
            onChange={(e) => pick(e.target.value)}
            aria-label="Index for heatmap, insights and movers"
            className="h-8 rounded border border-accent/50 bg-bg-2 px-2 text-xs font-semibold text-accent hover:border-accent"
          >
            {UNIVERSES.filter((u) => u.country === uni.country).map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
          </select>
          {isFetching && !raw && <span className="text-[11px] text-muted">Loading {uni.label}…</span>}
        </div>
        <span className="text-xs text-muted">
          {error ? 'Live data unavailable, retrying…' : `${uni.note} · ${stocks.length} loaded · live from Yahoo Finance, 30s refresh`}
        </span>
      </div>

      <div className="ticker overflow-hidden" aria-label="Global indices">
        <div className="ticker-track flex w-max gap-3">
          {[...idx, ...idx].map((i, n) => (
            <Link
              key={`${i.symbol}-${n}`}
              to={`/quote/${encodeURIComponent(i.symbol)}`}
              aria-hidden={n >= idx.length}
              tabIndex={n >= idx.length ? -1 : 0}
              className="block w-60 shrink-0 rounded-md border border-line bg-card p-3 shadow-[var(--shadow-card)] transition-colors hover:border-cyan"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-muted">{i.name}</span>
                {LIVE}
              </div>
              <div className="mt-1 flex items-end justify-between">
                <div>
                  <div className="num text-xl font-semibold">{fmtPrice(i.price)}</div>
                  <div className={cn('num text-sm', changeColor(i.changePct))}>{fmtPct(i.changePct)}</div>
                </div>
                <div className="h-10 w-20">
                  <ResponsiveContainer>
                    <LineChart data={i.spark.map((v) => ({ v }))} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
                      <YAxis domain={['dataMin', 'dataMax']} hide />
                      <Line type="monotone" dataKey="v" dot={false} strokeWidth={1.8} stroke={i.changePct >= 0 ? c.up : c.down} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </Link>
          ))}
          {idx.length === 0 && <Skeleton className="h-20 w-60" />}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:items-stretch">
        <Card className="flex flex-col lg:col-span-2">
          <CardHeader title="Market heatmap · tile size = traded value" right={LIVE} />
          {stocks.length === 0 ? (
            <div className="grid flex-1 grid-cols-6 gap-1 p-2">{Array.from({ length: 12 }, (_, n) => <Skeleton key={n} className="h-16" />)}</div>
          ) : (
            <div className="flex min-h-[340px] flex-1 flex-wrap content-stretch gap-1 p-2">
              {heat.map((g) => (
                <div
                  key={g.sector}
                  className="flex min-w-[150px] flex-col gap-0.5"
                  style={{ flex: `${Math.max(g.weight, 1)} 1 ${Math.max(g.weight * 3.2, 120)}px` }}
                >
                  <div className="flex items-center justify-between px-0.5 text-[10px] font-semibold uppercase tracking-widest text-muted">
                    <span className="truncate">{g.sector}</span>
                    <span className={cn('num', changeColor(g.avg))}>{fmtPct(g.avg)}</span>
                  </div>
                  <div className="flex flex-1 flex-wrap content-stretch gap-0.5">
                    {g.rows.map((q) => (
                      <Link
                        key={q.symbol}
                        to={`/quote/${q.symbol}`}
                        title={`${q.name} · ${fmtPrice(q.price)} · ${fmtPct(q.changePct)}`}
                        style={{ background: heatBg(q.changePct, c.up, c.down), flex: `${Math.max(q.price * q.volume / g.total, 0.05) * 100} 1 62px` }}
                        className="flex min-h-[52px] flex-col justify-center rounded-sm border border-line/50 px-2 py-1 transition-colors hover:border-cyan"
                      >
                        <span className="text-xs font-semibold">{q.symbol}</span>
                        <span className="num text-[11px]">{fmtPct(q.changePct)}</span>
                        <span className="num hidden text-[10px] text-fg-2 xl:block">{fmtPrice(q.price)}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="flex items-center justify-end gap-2 border-t border-line px-3 py-1.5 text-[10px] text-muted">
            <span>-3%</span>
            <span className="h-2 w-28 rounded-full" style={{ background: `linear-gradient(90deg, ${c.down}, ${c.elevated}, ${c.up})` }} />
            <span>+3%</span>
          </div>
        </Card>

        <Card className="flex flex-col">
          <CardHeader title="Market insights" right={<Badge tone="ai"><Sparkles size={10} /> AUTO</Badge>} />
          {stocks.length === 0 ? (
            <div className="space-y-2 p-3"><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
          ) : (
            <div className="flex flex-1 flex-col gap-3 p-3 text-xs text-fg-2">
              <div>
                <div className="mb-1 flex items-baseline justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-muted">Breadth</span>
                  <span className={cn('num text-sm font-semibold', changeColor(avgChg))}>{fmtPct(avgChg)} <span className="text-[10px] font-normal text-muted">avg</span></span>
                </div>
                <div className="flex h-2 overflow-hidden rounded-full bg-bg-2">
                  <div className="bg-up" style={{ width: `${(adv / total) * 100}%` }} />
                  <div className="bg-down" style={{ width: `${(dec / total) * 100}%` }} />
                </div>
                <div className="mt-1 flex justify-between text-[11px]"><span className="text-up">{adv} up</span><span className="text-down">{dec} down</span></div>
              </div>
              {insights.map((i) => (
                <div key={i.title} className="border-l-2 border-ai pl-2">
                  <div className="text-[10px] font-semibold uppercase tracking-widest text-ai">{i.title}</div>
                  <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5">
                    {i.items.map((it) => (
                      <Link key={it.label} to={it.to} className="hover:text-cyan">
                        <b className="text-fg">{it.label}</b> <span className={cn('num', it.tone)}>{it.value}</span>
                      </Link>
                    ))}
                    {i.items.length === 0 && <span className="text-muted">None right now</span>}
                  </div>
                </div>
              ))}
              <p className="mt-auto text-[10px] text-muted">Rule-based summary of live quotes. Not an AI model, not investment advice.</p>
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <MoverList title="Top gainers" rows={gainers} />
        <MoverList title="Top losers" rows={losers} />
        <MoverList title="Most active" rows={active} showVolume />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={`Sector performance · avg of ${uni.label} constituents`} right={LIVE} />
          <div className="h-64 p-2">
            <ResponsiveContainer>
              <BarChart data={sectors} layout="vertical" margin={{ left: 24, right: 16 }}>
                <XAxis type="number" tick={{ fill: c.fg2, fontSize: 11 }} tickFormatter={(v) => `${v}%`} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="sector" width={110} tick={{ fill: c.fg2, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: c.elevated }} contentStyle={{ background: c.elevated, border: `1px solid ${c.line}`, borderRadius: 4, color: c.fg }} formatter={(v) => [`${v}%`, 'Change']} />
                <Bar dataKey="changePct" radius={2} isAnimationActive={false}>
                  {sectors.map((s) => <Cell key={s.sector} fill={s.changePct >= 0 ? c.up : c.down} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="Market breadth" right={LIVE} />
          <div className="space-y-3 p-4">
            <div className="flex h-3 overflow-hidden rounded-full bg-bg-2">
              <div className="bg-up" style={{ width: `${(adv / total) * 100}%` }} />
              <div className="bg-down" style={{ width: `${(dec / total) * 100}%` }} />
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-up">{adv} advancing</span>
              <span className="text-down">{dec} declining</span>
            </div>
            <p className="text-xs text-muted">Computed from the {stocks.length} {uni.label} constituents loaded.</p>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card>
          <CardHeader title="Watchlist" right={<Link to="/watchlists" className="text-xs text-accent">Manage</Link>} />
          {watched.length === 0 ? (
            <p className="p-4 text-sm text-muted">Star instruments in Markets to add them here.</p>
          ) : (
            <ul>
              {watched.map((q) => (
                <li key={q.symbol} className="flex items-center justify-between border-b border-line/50 px-4 py-2 last:border-0">
                  <span className="font-semibold">{q.symbol}</span>
                  <span className="num text-muted">{fmtPrice(q.price)}</span>
                  <span className={cn('num w-16 text-right', changeColor(q.changePct))}>{fmtPct(q.changePct)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="News" right={<DataBadge kind="live" source="Yahoo Finance" />} />
          {newsError && <p className="p-4 text-sm text-muted">News is unavailable right now.</p>}
          <ul>
            {news.slice(0, 6).map((n) => (
              <li key={n.url} className="border-b border-line/50 last:border-0">
                <NewsPreviewPopover article={n} className="px-4 py-2">
                  <a href={n.url} target="_blank" rel="noreferrer noopener" className="text-sm hover:text-accent">{n.title}</a>
                  <div className="text-xs text-muted">{n.source} · {timeAgo(n.publishedAt)} ago</div>
                </NewsPreviewPopover>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
