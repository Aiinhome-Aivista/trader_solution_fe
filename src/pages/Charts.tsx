import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Maximize2, Minimize2 } from 'lucide-react'
import PriceChart, { type ChartType, type Overlays } from '@/components/charts/PriceChart'
import { QueryState } from '@/components/ui/QueryState'
import { Card, DataBadge } from '@/components/ui/primitives'
import { SYMBOLS, useCandles, useQuotes } from '@/lib/market'
import { NO_LAYERS, anyLayer, useSmc, type SmcLayers } from '@/lib/smc'
import { changeColor, cn, fmtPct, fmtPrice } from '@/lib/utils'

const TYPES: { id: ChartType; label: string }[] = [
  { id: 'candles', label: 'Candles' },
  { id: 'ohlc', label: 'OHLC' },
  { id: 'line', label: 'Line' },
  { id: 'area', label: 'Area' },
]
const TIMEFRAMES = ['5m', '15m', '1h', '1D', '1W', '1M']
const INTRADAY = new Set(['5m', '15m', '1h'])
const SMC: { id: keyof SmcLayers; label: string; hint: string; intradayOnly?: boolean }[] = [
  { id: 'structure', label: 'Structure', hint: 'Break of structure (BOS) and change of character (CHoCH)' },
  { id: 'orderBlocks', label: 'Order blocks', hint: 'Last opposite candle before a structure break' },
  { id: 'fvg', label: 'FVG', hint: 'Unfilled fair value gaps (three-candle imbalances)' },
  { id: 'levels', label: 'Levels', hint: 'Support/resistance zones; previous day high/low and opening range on intraday', },
  { id: 'vwap', label: 'VWAP', hint: 'Volume-weighted average price of the session', intradayOnly: true },
]
const LAYOUTS = [{ id: 1, label: '1×1' }, { id: 2, label: '1×2' }, { id: 4, label: '2×2' }]
const IND: { id: keyof Overlays; label: string; cls: string }[] = [
  { id: 'sma20', label: 'SMA 20', cls: 'text-accent' },
  { id: 'sma50', label: 'SMA 50', cls: 'text-cyan' },
  { id: 'sma200', label: 'SMA 200', cls: 'text-ai' },
]
const DEFAULTS = ['AAPL', 'MSFT', 'NVDA', 'TSLA']

const seg = (on: boolean) => cn('rounded px-2 py-1 transition-colors', on ? 'bg-accent text-on-accent' : 'text-fg-2 hover:text-cyan')

function Pane({ symbol, onSymbol, tf, type, volume, overlays, height, symbols, smcLayers }: {
  symbol: string; onSymbol: (s: string) => void; tf: string; type: ChartType; volume: boolean
  overlays: Overlays; height: number | string; symbols: string[]; smcLayers: SmcLayers
}) {
  const { data: quotes } = useQuotes(symbols)
  const quote = quotes?.find((q) => q.symbol === symbol)
  const { data: candles, isLoading, error } = useCandles(symbol, tf)
  const smcOn = anyLayer(smcLayers)
  const { data: smc } = useSmc(symbol, tf, smcOn)
  return (
    <Card className="flex min-h-0 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-3 py-1.5">
        <select
          value={symbol}
          onChange={(e) => onSymbol(e.target.value)}
          className="h-7 rounded border border-line bg-bg-2 px-2 text-xs font-semibold hover:border-cyan"
          aria-label="Symbol"
        >
          {(quotes ?? []).map((q) => <option key={q.symbol} value={q.symbol}>{q.symbol} — {q.name}</option>)}
          {!quote && <option value={symbol}>{symbol}</option>}
        </select>
        {quote && (
          <>
            <span className="num text-sm font-semibold">{fmtPrice(quote.price)}</span>
            <span className={cn('num text-xs', changeColor(quote.changePct))}>{fmtPct(quote.changePct)}</span>
          </>
        )}
        {smcOn && smc && (
          <span className="ml-auto flex flex-wrap items-center gap-x-3 text-[11px] text-fg-2">
            <span>Structure: <b className={smc.bias === 'bullish' ? 'text-up' : smc.bias === 'bearish' ? 'text-down' : 'text-muted'}>{smc.bias}</b></span>
            <span>Trend: <b>{smc.regime.trend}</b></span>
            <span>Volatility: <b>{smc.regime.volatility}</b></span>
            {smc.last_event && <span>Last: <b>{smc.last_event.type} {smc.last_event.dir === 'bull' ? 'up' : 'down'}</b></span>}
            {smc.session?.swept.map((s) => <span key={s.level} className="text-accent">{s.level} swept</span>)}
          </span>
        )}
      </div>
      <div className="min-h-0 flex-1">
        {candles && candles.length > 0 ? (
          <PriceChart candles={candles} type={type} showVolume={volume} overlays={overlays} height={height} intraday={INTRADAY.has(tf)} smc={smcOn ? smc : null} smcLayers={smcLayers} />
        ) : (
          <QueryState loading={isLoading} error={error ?? (candles ? new Error('No data') : null)} />
        )}
      </div>
    </Card>
  )
}

export default function Charts() {
  const [params, setParams] = useSearchParams()
  const first = (params.get('symbol') ?? 'AAPL').toUpperCase()
  const [extra, setExtra] = useState<string[]>(DEFAULTS.slice(1))
  const [layout, setLayout] = useState(1)
  const [type, setType] = useState<ChartType>('candles')
  const [volume, setVolume] = useState(true)
  const [tf, setTf] = useState(() => (TIMEFRAMES.includes(params.get('tf') ?? '') ? (params.get('tf') as string) : '1D'))
  const [overlays, setOverlays] = useState<Overlays>({ sma20: true, sma50: true })
  // ?smc=structure,orderBlocks,fvg,levels,vwap (or "all") preselects layers, so a view can be shared as a link
  const [smcLayers, setSmcLayers] = useState<SmcLayers>(() => {
    const q = params.get('smc')
    if (!q) return { ...NO_LAYERS, structure: true }
    const want = q === 'all' ? Object.keys(NO_LAYERS) : q.split(',')
    return Object.fromEntries(Object.keys(NO_LAYERS).map((k) => [k, want.includes(k)])) as unknown as SmcLayers
  })
  const [full, setFull] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === root.current)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])
  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen())

  const symbols = SYMBOLS.includes(first) ? SYMBOLS : [...SYMBOLS, first]
  const all = [first, ...extra]
  const h = layout === 1 ? (full ? 'calc(100vh - 140px)' : 520) : layout === 2 ? (full ? 'calc(100vh - 160px)' : 460) : (full ? 'calc(50vh - 100px)' : 300)

  return (
    <div ref={root} className={cn('space-y-3', full && 'overflow-y-auto bg-bg p-3')}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-sm font-semibold uppercase tracking-widest">Advanced Charts</h1>
        <DataBadge kind="delayed" source="Yahoo Finance" />
      </div>

      <Card className="flex flex-wrap items-center gap-x-5 gap-y-2 px-3 py-1.5 text-xs">
        <div className="flex gap-1" role="group" aria-label="Timeframe">
          {TIMEFRAMES.map((t) => <button key={t} onClick={() => setTf(t)} className={seg(tf === t)}>{t}</button>)}
        </div>
        <div className="flex gap-1" role="group" aria-label="Chart type">
          {TYPES.map((t) => <button key={t.id} onClick={() => setType(t.id)} className={seg(type === t.id)}>{t.label}</button>)}
        </div>
        <div className="flex items-center gap-3" role="group" aria-label="Indicators">
          {IND.map((i) => (
            <label key={i.id} className={cn('flex cursor-pointer items-center gap-1.5', i.cls)}>
              <input type="checkbox" checked={!!overlays[i.id]} onChange={(e) => setOverlays({ ...overlays, [i.id]: e.target.checked })} /> {i.label}
            </label>
          ))}
          <label className="flex cursor-pointer items-center gap-1.5 text-fg-2">
            <input type="checkbox" checked={volume} onChange={(e) => setVolume(e.target.checked)} /> Volume
          </label>
        </div>
        <div className="flex items-center gap-3" role="group" aria-label="Smart money">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-muted">Smart money</span>
          {SMC.map((l) => (
            <label key={l.id} title={l.hint} className={cn('flex cursor-pointer items-center gap-1.5 text-ai', l.intradayOnly && !INTRADAY.has(tf) && 'opacity-40')}>
              <input type="checkbox" checked={smcLayers[l.id]} onChange={(e) => setSmcLayers({ ...smcLayers, [l.id]: e.target.checked })} /> {l.label}
            </label>
          ))}
        </div>
        <div className="flex gap-1" role="group" aria-label="Layout">
          {LAYOUTS.map((l) => <button key={l.id} onClick={() => setLayout(l.id)} className={seg(layout === l.id)}>{l.label}</button>)}
        </div>
        <button onClick={toggleFull} className="ml-auto flex items-center gap-1.5 rounded px-2 py-1 text-fg-2 hover:text-cyan" aria-label="Toggle full screen">
          {full ? <Minimize2 size={14} /> : <Maximize2 size={14} />} {full ? 'Exit' : 'Full screen'}
        </button>
      </Card>

      <div className={cn('grid gap-3', layout === 1 ? 'grid-cols-1' : layout === 2 ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1 md:grid-cols-2')}>
        {all.slice(0, layout).map((sym, n) => (
          <Pane
            key={n}
            symbol={sym}
            symbols={symbols}
            onSymbol={(s) => (n === 0 ? setParams({ symbol: s }) : setExtra(extra.map((e, k) => (k === n - 1 ? s : e))))}
            tf={tf} type={type} volume={volume} overlays={overlays} height={h} smcLayers={smcLayers}
          />
        ))}
      </div>
      <p className="text-[11px] text-muted">
        Candle size follows the timeframe; intraday charts (5m, 15m, 1h) show the exchange's local time. Smart-money layers describe what price has already done using fixed rules and are not predictions or investment advice. Drawing tools and saved layouts are not built yet. Data from Yahoo Finance and may be delayed.
      </p>
    </div>
  )
}
