import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Maximize2, Minimize2 } from 'lucide-react'
import ChartTickerSearch from '@/components/charts/ChartTickerSearch'
import PriceChart, { type ChartType, type Overlays } from '@/components/charts/PriceChart'
import { QueryState } from '@/components/ui/QueryState'
import { Card, DataBadge } from '@/components/ui/primitives'
import { useCandles, useQuotes } from '@/lib/market'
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

function Pane({
  symbol,
  onSymbol,
  tf,
  type,
  volume,
  overlays,
  height,
  smcLayers,
  isExpanded,
  onToggleExpand,
}: {
  symbol: string
  onSymbol: (s: string) => void
  tf: string
  type: ChartType
  volume: boolean
  overlays: Overlays
  height: number | string
  smcLayers: SmcLayers
  isExpanded: boolean
  onToggleExpand: () => void
}) {
  const { data: quotes } = useQuotes([symbol])
  const quote = quotes?.[0]
  const { data: candles, isLoading, error } = useCandles(symbol, tf)
  const smcOn = anyLayer(smcLayers)
  const { data: smc } = useSmc(symbol, tf, smcOn)
  return (
    <Card className={cn('flex min-h-0 flex-col', isExpanded && 'flex-1')}>
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-3 py-1.5">
        <ChartTickerSearch symbol={symbol} onSelect={onSymbol} />
        {quote && (
          <div className="flex items-baseline gap-2">
            <span className="num text-sm font-semibold">{fmtPrice(quote.price)}</span>
            <span className={cn('num text-xs', changeColor(quote.changePct))}>{fmtPct(quote.changePct)}</span>
            {quote.exchange && <span className="hidden text-[10px] uppercase tracking-wider text-muted sm:inline">{quote.exchange}</span>}
          </div>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-3">
          {smcOn && smc && (
            <span className="flex flex-wrap items-center gap-x-3 text-[11px] text-fg-2">
              <span>Structure: <b className={smc.bias === 'bullish' ? 'text-up' : smc.bias === 'bearish' ? 'text-down' : 'text-muted'}>{smc.bias}</b></span>
              <span>Trend: <b>{smc.regime.trend}</b></span>
              <span>Volatility: <b>{smc.regime.volatility}</b></span>
              {smc.last_event && <span>Last: <b>{smc.last_event.type} {smc.last_event.dir === 'bull' ? 'up' : 'down'}</b></span>}
              {smc.session?.swept.map((s) => <span key={s.level} className="text-accent">{s.level} swept</span>)}
            </span>
          )}
          <button
            type="button"
            onClick={onToggleExpand}
            title={isExpanded ? 'Back to Multi-Chart View' : `Expand ${symbol} to full screen`}
            aria-label={isExpanded ? 'Back to Multi-Chart View' : `Expand ${symbol} to full screen`}
            className={cn(
              'inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs transition-colors',
              isExpanded
                ? 'border border-accent/40 bg-accent/15 font-medium text-accent hover:bg-accent/25'
                : 'text-muted hover:bg-bg-2 hover:text-cyan',
            )}
          >
            {isExpanded ? (
              <>
                <ArrowLeft size={14} />
                <span>Back to Multi-Chart View</span>
              </>
            ) : (
              <Maximize2 size={14} />
            )}
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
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
  const navigate = useNavigate()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const from = (location.state as { from?: string } | null)?.from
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
  const [expandedPane, setExpandedPane] = useState<number | null>(null)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === root.current)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])

  useEffect(() => {
    if (expandedPane === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && document.activeElement?.tagName !== 'INPUT') {
        setExpandedPane(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [expandedPane])

  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen())

  const all = [first, ...extra]
  const updateSymbol = (index: number, next: string) => {
    if (index === 0) setParams({ symbol: next }, { state: location.state })
    else setExtra((prev) => prev.map((e, k) => (k === index - 1 ? next : e)))
  }

  const h = expandedPane !== null
    ? '100%'
    : layout === 1
      ? (full ? 'calc(100vh - 110px)' : 540)
      : layout === 2
        ? (full ? 'calc(100vh - 110px)' : 480)
        : (full ? 'calc(50vh - 75px)' : 310)

  const isExpanded = expandedPane !== null

  return (
    <div
      ref={root}
      className={cn(
        'space-y-3',
        isExpanded && 'fixed inset-0 z-50 flex flex-col space-y-2 bg-bg p-3',
        !isExpanded && full && 'overflow-y-auto bg-bg p-3',
      )}
    >
      <Card className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-1.5 text-xs">
        <div className="flex items-center gap-2.5">
          {!isExpanded && (
            <button
              type="button"
              onClick={() => (from ? navigate(from) : window.history.length > 1 ? navigate(-1) : navigate('/markets'))}
              className="inline-flex items-center gap-1 rounded border border-line bg-bg-2 px-2 py-1 text-xs text-fg-2 transition-colors hover:border-cyan hover:text-cyan"
              aria-label="Back to previous screen"
            >
              <ArrowLeft size={13} /> Back
            </button>
          )}
          <h1 className="whitespace-nowrap text-sm font-semibold uppercase tracking-widest">Advanced Charts</h1>
          <DataBadge kind="delayed" source="Yahoo Finance" />
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <div className="flex gap-1" role="group" aria-label="Timeframe">
            {TIMEFRAMES.map((t) => <button key={t} type="button" onClick={() => setTf(t)} className={seg(tf === t)}>{t}</button>)}
          </div>
          <div className="flex gap-1" role="group" aria-label="Chart type">
            {TYPES.map((t) => <button key={t.id} type="button" onClick={() => setType(t.id)} className={seg(type === t.id)}>{t.label}</button>)}
          </div>
          <div className="flex flex-wrap items-center gap-3" role="group" aria-label="Indicators">
            {IND.map((i) => (
              <label key={i.id} className={cn('flex cursor-pointer items-center gap-1.5 whitespace-nowrap', i.cls)}>
                <input type="checkbox" checked={!!overlays[i.id]} onChange={(e) => setOverlays({ ...overlays, [i.id]: e.target.checked })} /> {i.label}
              </label>
            ))}
            <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-fg-2">
              <input type="checkbox" checked={volume} onChange={(e) => setVolume(e.target.checked)} /> Volume
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3" role="group" aria-label="Smart money">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted">Smart money</span>
            {SMC.map((l) => (
              <label key={l.id} title={l.hint} className={cn('flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-ai', l.intradayOnly && !INTRADAY.has(tf) && 'opacity-40')}>
                <input type="checkbox" checked={smcLayers[l.id]} onChange={(e) => setSmcLayers({ ...smcLayers, [l.id]: e.target.checked })} /> {l.label}
              </label>
            ))}
          </div>
          {!isExpanded && (
            <div className="flex gap-1" role="group" aria-label="Layout">
              {LAYOUTS.map((l) => <button key={l.id} type="button" onClick={() => setLayout(l.id)} className={seg(layout === l.id)}>{l.label}</button>)}
            </div>
          )}
          {isExpanded ? (
            <button
              type="button"
              onClick={() => setExpandedPane(null)}
              className="inline-flex items-center gap-1.5 rounded border border-accent/40 bg-accent/15 px-2.5 py-1 font-medium text-accent transition-colors hover:bg-accent/25"
            >
              <ArrowLeft size={14} /> Back to Multi-Chart View
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleFull}
              className="flex items-center gap-1.5 rounded px-2 py-1 text-fg-2 transition-colors hover:text-cyan"
              aria-label="Toggle full screen"
            >
              {full ? <Minimize2 size={14} /> : <Maximize2 size={14} />} {full ? 'Exit' : 'Full screen'}
            </button>
          )}
        </div>
      </Card>

      {isExpanded ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <Pane
            key={expandedPane}
            symbol={all[expandedPane]}
            onSymbol={(s) => updateSymbol(expandedPane, s)}
            tf={tf}
            type={type}
            volume={volume}
            overlays={overlays}
            height={h}
            smcLayers={smcLayers}
            isExpanded
            onToggleExpand={() => setExpandedPane(null)}
          />
        </div>
      ) : (
        <div className={cn('grid gap-3', layout === 1 ? 'grid-cols-1' : layout === 2 ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1 md:grid-cols-2')}>
          {all.slice(0, layout).map((sym, n) => (
            <Pane
              key={n}
              symbol={sym}
              onSymbol={(s) => updateSymbol(n, s)}
              tf={tf}
              type={type}
              volume={volume}
              overlays={overlays}
              height={h}
              smcLayers={smcLayers}
              isExpanded={false}
              onToggleExpand={() => setExpandedPane(n)}
            />
          ))}
        </div>
      )}

      {!isExpanded && (
        <p className="text-[11px] text-muted">
          Candle size follows the timeframe; intraday charts (5m, 15m, 1h) show the exchange&apos;s local time. Smart-money layers describe what price has already done using fixed rules and are not predictions or investment advice. Drawing tools and saved layouts are not built yet. Data from Yahoo Finance and may be delayed.
        </p>
      )}
    </div>
  )
}
