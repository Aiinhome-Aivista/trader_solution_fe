import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Maximize2 } from 'lucide-react'
import PriceChart, { type ChartType } from '@/components/charts/PriceChart'
import { QueryState } from '@/components/ui/QueryState'
import { Card, CardHeader, DataBadge } from '@/components/ui/primitives'
import { useCandles, useQuotes } from '@/lib/market'
import { changeColor, cn, fmtCompact, fmtPct, fmtPrice } from '@/lib/utils'

const TIMEFRAMES = ['1D', '1W', '1M']
const TYPES: { id: ChartType; label: string }[] = [
  { id: 'candles', label: 'Candles' },
  { id: 'line', label: 'Line' },
  { id: 'area', label: 'Area' },
]

export default function QuoteDetail() {
  const { symbol = '' } = useParams()
  const [tf, setTf] = useState('1D')
  const [type, setType] = useState<ChartType>('area')
  const { data: quotes, isLoading: qLoading, error: qError } = useQuotes([symbol])
  const q = quotes?.[0]
  const { data: candles, isLoading, error } = useCandles(symbol, tf)

  const stats: [string, string][] = q
    ? [
        ['Previous close', fmtPrice(q.prevClose)],
        ['Day range', q.dayLow != null && q.dayHigh != null ? `${fmtPrice(q.dayLow)} – ${fmtPrice(q.dayHigh)}` : '—'],
        ['52-week range', q.low52 != null && q.high52 != null ? `${fmtPrice(q.low52)} – ${fmtPrice(q.high52)}` : '—'],
        ['Volume', q.volume ? fmtCompact(q.volume) : '—'],
        ['Exchange', q.exchange || '—'],
        ['Currency', q.currency || '—'],
      ]
    : []

  return (
    <div className="space-y-4">
      <Link to="/" className="inline-flex items-center gap-1 text-xs text-muted hover:text-fg"><ArrowLeft size={14} /> Dashboard</Link>

      {q ? (
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <h1 className="text-lg font-semibold">{q.name}</h1>
            <span className="text-xs text-muted">{q.symbol}</span>
          </div>
          <span className="num text-3xl font-semibold">{fmtPrice(q.price)}</span>
          <span className={cn('num text-lg', changeColor(q.changePct))}>
            {q.change > 0 ? '+' : ''}{fmtPrice(q.change)} ({fmtPct(q.changePct)})
          </span>
          <DataBadge kind="delayed" source="Yahoo Finance" asOf={new Date(q.asOf * 1000).toLocaleString()} />
          <Link
            to={`/charts?symbol=${encodeURIComponent(q.symbol)}`}
            title="Open in full chart"
            aria-label="Open in full chart"
            className="ml-auto self-start inline-flex items-center justify-center rounded p-1.5 text-muted hover:bg-bg-2 hover:text-fg"
          >
            <Maximize2 size={16} />
          </Link>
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
          <QueryState loading={isLoading} error={error ?? (candles ? new Error('No data') : null)} />
        )}
      </Card>

      {stats.length > 0 && (
        <Card>
          <CardHeader title="Key statistics" />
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
    </div>
  )
}
