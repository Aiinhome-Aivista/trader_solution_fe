import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, FileText, Maximize2, Search } from 'lucide-react'
import PriceChart, { type ChartType } from '@/components/charts/PriceChart'
import FinancialOverview from '@/components/financials/FinancialOverview'
import { QueryState } from '@/components/ui/QueryState'
import { Badge, Card, CardHeader, DataBadge } from '@/components/ui/primitives'
import { timeAgo, useCandles, useInstrumentDetail, useNews } from '@/lib/market'
import { changeColor, cn, fmtCompact, fmtPct, fmtPrice } from '@/lib/utils'

const TIMEFRAMES = ['1D', '1W', '1M']
const TYPES: { id: ChartType; label: string }[] = [
  { id: 'candles', label: 'Candles' },
  { id: 'line', label: 'Line' },
  { id: 'area', label: 'Area' },
]

export default function QuoteDetail() {
  const { symbol = '' } = useParams()
  const location = useLocation()
  const from = `${location.pathname}${location.search}`
  const [tf, setTf] = useState('1D')
  const [type, setType] = useState<ChartType>('area')
  const { data: q, isLoading: qLoading, error: qError } = useInstrumentDetail(symbol)
  const { data: candles, isLoading, error } = useCandles(symbol, tf)
  const { data: news = [], error: newsError } = useNews(symbol)

  const digits = q?.assetClass === 'forex' ? 4 : 2
  const stats: [string, string][] = q
    ? [
        ['Asset class', q.assetClass.toUpperCase()],
        ['Exchange', q.exchange || '—'],
        ['Currency', q.currency || '—'],
        ['Previous close', q.prevClose != null ? fmtPrice(q.prevClose, digits) : '—'],
        ['Day range', q.dayLow != null && q.dayHigh != null ? `${fmtPrice(q.dayLow, digits)} – ${fmtPrice(q.dayHigh, digits)}` : '—'],
        ['52-week range', q.low52 != null && q.high52 != null ? `${fmtPrice(q.low52, digits)} – ${fmtPrice(q.high52, digits)}` : '—'],
        ['Volume', q.volume ? fmtCompact(q.volume) : '—'],
        ...(q.country ? [['Country', q.country] as [string, string]] : []),
        ...(q.category ? [['Category', q.category] as [string, string]] : []),
        ...(q.issuer ? [['Issuer', q.issuer] as [string, string]] : []),
        ...(q.expenseRatio != null ? [['Expense ratio', `${q.expenseRatio.toFixed(2)}%`] as [string, string]] : []),
        ...(q.aum != null ? [['AUM', fmtCompact(q.aum)] as [string, string]] : []),
        ...(q.sector ? [['Sector', q.sector] as [string, string]] : []),
        ...(q.indexType ? [['Index type', q.indexType] as [string, string]] : []),
        ...(q.baseCurrency && q.quoteCurrency ? [['Pair', `${q.baseCurrency}/${q.quoteCurrency}`] as [string, string]] : []),
        ...(q.bid != null ? [['Bid', fmtPrice(q.bid, digits)] as [string, string]] : []),
        ...(q.ask != null ? [['Ask', fmtPrice(q.ask, digits)] as [string, string]] : []),
        ...(q.spread != null ? [['Spread', q.spread.toFixed(5)] as [string, string]] : []),
        ...(q.marketCap != null ? [['Market cap', fmtCompact(q.marketCap)] as [string, string]] : []),
        ...(q.underlying ? [['Underlying', q.underlying] as [string, string]] : []),
        ...(q.contractSize ? [['Contract size', q.contractSize] as [string, string]] : []),
        ...(q.expiry ? [['Expiry', q.expiry] as [string, string]] : []),
        ...(q.strike != null ? [['Strike', fmtPrice(q.strike)] as [string, string]] : []),
        ...(q.openInterest != null ? [['Open interest', fmtCompact(q.openInterest)] as [string, string]] : []),
      ]
    : []

  const recentCandles = candles ? [...candles].reverse().slice(0, 10) : []
  const asOfStr = q?.asOf ? new Date(q.asOf * 1000).toLocaleString() : undefined

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link to={q ? `/markets?tab=${q.assetClass}` : '/markets'} className="inline-flex items-center gap-1 text-xs text-muted hover:text-fg">
          <ArrowLeft size={14} /> {q ? `${q.assetClass.toUpperCase()} Market` : 'Markets'}
        </Link>
        <Link to="/" className="text-xs text-muted hover:text-fg">Dashboard</Link>
      </div>

      {q ? (
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold">{q.name}</h1>
              <Badge tone="info">{q.assetClass.toUpperCase()}</Badge>
            </div>
            <span className="text-xs text-muted">{q.symbol}{q.exchange ? ` · ${q.exchange}` : ''}</span>
          </div>
          {q.price != null ? (
            <>
              <span className="num text-3xl font-semibold">{fmtPrice(q.price, digits)}</span>
              {q.change != null && q.changePct != null && (
                <span className={cn('num text-lg', changeColor(q.changePct))}>
                  {q.change > 0 ? '+' : ''}{fmtPrice(q.change, digits)} ({fmtPct(q.changePct)})
                </span>
              )}
            </>
          ) : (
            <span className="text-sm text-muted">Live quote unavailable</span>
          )}
          <DataBadge kind={q.dataKind} source={q.source} asOf={asOfStr} />
          <div className="ml-auto self-start flex items-center gap-2">
            <Link
              to={`/research/${encodeURIComponent(q.symbol)}`}
              title="Open Company Research & Insights"
              className="inline-flex items-center gap-1.5 rounded border border-line bg-bg-2 px-2.5 py-1 text-xs font-medium text-fg-2 transition-colors hover:border-cyan hover:text-cyan"
            >
              <Search size={13} />
              <span>Company Insights</span>
            </Link>
            {q.assetClass === 'stocks' && (
              <Link
                to={`/financials/${encodeURIComponent(q.symbol)}`}
                title="Open full financial statements"
                className="inline-flex items-center gap-1.5 rounded border border-line bg-bg-2 px-2.5 py-1 text-xs font-medium text-fg-2 transition-colors hover:border-cyan hover:text-cyan"
              >
                <FileText size={13} />
                <span>Financials</span>
              </Link>
            )}
            <Link
              to={`/charts?symbol=${encodeURIComponent(q.symbol)}`}
              state={{ from }}
              title="Open in full chart"
              aria-label="Open in full chart"
              className="inline-flex items-center justify-center rounded p-1.5 text-muted hover:bg-bg-2 hover:text-fg"
            >
              <Maximize2 size={16} />
            </Link>
          </div>
        </div>
      ) : (
        <QueryState loading={qLoading} error={qError ?? new Error('Unknown symbol')} />
      )}

      <Card>
        <CardHeader
          title="Price history"
          right={
            <div className="flex items-center gap-4 text-xs">
              <div className="flex gap-1">
                {TIMEFRAMES.map((t) => (
                  <button key={t} onClick={() => setTf(t)} className={cn('rounded px-2 py-1', tf === t ? 'bg-accent text-on-accent' : 'text-muted hover:text-fg')}>{t}</button>
                ))}
              </div>
              <div className="flex gap-1">
                {TYPES.map((t) => (
                  <button key={t.id} onClick={() => setType(t.id)} className={cn('rounded px-2 py-1', type === t.id ? 'bg-bg-2 text-fg' : 'text-muted hover:text-fg')}>{t.label}</button>
                ))}
              </div>
            </div>
          }
        />
        {candles && candles.length > 0 ? (
          <PriceChart candles={candles} type={type} showVolume={false} height={420} />
        ) : (
          <QueryState loading={isLoading} error={error ?? (candles ? new Error('No historical chart data available') : null)} />
        )}
      </Card>

      {q?.assetClass === 'stocks' && (
        <section className="space-y-2" aria-label="Financials">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-semibold uppercase tracking-widest text-fg-2">Financials · annual</h2>
            <Link to={`/financials/${encodeURIComponent(q.symbol)}`} className="text-xs text-accent hover:underline">
              Income statement, balance sheet, cash flow &amp; ratios →
            </Link>
          </div>
          <FinancialOverview symbol={q.symbol} period="annual" compact />
        </section>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {stats.length > 0 && (
          <Card>
            <CardHeader title="Overview & Key Statistics" right={<DataBadge kind={q?.dataKind ?? 'delayed'} source={q?.source ?? 'Yahoo Finance'} asOf={asOfStr} />} />
            <dl className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-3">
              {stats.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="num text-sm">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
        )}

        <Card>
          <CardHeader title="Related News" right={<DataBadge kind="delayed" source="Yahoo Finance RSS" />} />
          {newsError || news.length === 0 ? (
            <p className="p-6 text-center text-xs text-muted">No recent headlines available for {symbol}.</p>
          ) : (
            <ul className="divide-y divide-line/50">
              {news.slice(0, 6).map((n) => (
                <li key={n.url} className="px-4 py-2.5">
                  <a href={n.url} target="_blank" rel="noreferrer" className="group flex items-start justify-between gap-2 text-xs hover:text-cyan">
                    <span className="line-clamp-2 text-fg group-hover:text-cyan">{n.title}</span>
                    <ExternalLink size={12} className="mt-0.5 shrink-0 text-muted" />
                  </a>
                  <span className="text-[10px] text-muted">{n.source} · {timeAgo(n.publishedAt)} ago</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {recentCandles.length > 0 && (
        <Card>
          <CardHeader title={`Historical Data (${tf})`} right={<DataBadge kind="historical" source="Yahoo Finance" />} />
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase tracking-widest text-muted">
                  <th className="px-3 py-1.5 text-left">Date</th>
                  <th className="px-3 py-1.5 text-right">Open</th>
                  <th className="px-3 py-1.5 text-right">High</th>
                  <th className="px-3 py-1.5 text-right">Low</th>
                  <th className="px-3 py-1.5 text-right">Close</th>
                  <th className="px-3 py-1.5 text-right">Volume</th>
                </tr>
              </thead>
              <tbody>
                {recentCandles.map((c) => (
                  <tr key={c.time} className="border-b border-line/50 hover:bg-cyan/5">
                    <td className="num px-3 py-1.5 text-muted">{new Date(c.time * 1000).toISOString().slice(0, 10)}</td>
                    <td className="num px-3 py-1.5 text-right">{fmtPrice(c.open, digits)}</td>
                    <td className="num px-3 py-1.5 text-right">{fmtPrice(c.high, digits)}</td>
                    <td className="num px-3 py-1.5 text-right">{fmtPrice(c.low, digits)}</td>
                    <td className="num px-3 py-1.5 text-right font-semibold">{fmtPrice(c.close, digits)}</td>
                    <td className="num px-3 py-1.5 text-right text-muted">{c.volume ? fmtCompact(c.volume) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
