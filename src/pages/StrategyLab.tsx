import { useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { QueryState } from '@/components/ui/QueryState'
import { Card, CardHeader, DataBadge, Input, Metric } from '@/components/ui/primitives'
import { SYMBOLS, useCandles, type Candle } from '@/lib/market'
import { useThemeColors } from '@/lib/theme'
import { fmtPct, fmtPrice } from '@/lib/utils'

interface Trade { entry: number; exit: number; entryPx: number; exitPx: number; ret: number }

/** Long-only SMA crossover on daily closes, fully invested, no fees or slippage. */
function backtest(c: Candle[], fast: number, slow: number, capital: number) {
  const sma = (i: number, n: number) => { let s = 0; for (let k = i - n + 1; k <= i; k++) s += c[k].close; return s / n }
  let eq = capital
  let inPos = false
  let entryPx = 0
  let entryIdx = 0
  let peak = capital
  const curve: { time: number; equity: number; bh: number; dd: number }[] = []
  const trades: Trade[] = []
  const base = c[slow - 1].close
  for (let i = slow; i < c.length; i++) {
    if (inPos) eq *= c[i].close / c[i - 1].close
    const f = sma(i, fast)
    const s = sma(i, slow)
    if (!inPos && f > s) { inPos = true; entryPx = c[i].close; entryIdx = i }
    else if (inPos && f < s) {
      inPos = false
      trades.push({ entry: c[entryIdx].time, exit: c[i].time, entryPx, exitPx: c[i].close, ret: c[i].close / entryPx - 1 })
    }
    peak = Math.max(peak, eq)
    curve.push({ time: c[i].time, equity: +eq.toFixed(2), bh: +((capital * c[i].close) / base).toFixed(2), dd: +((eq / peak - 1) * 100).toFixed(2) })
  }
  if (inPos) {
    const last = c[c.length - 1]
    trades.push({ entry: c[entryIdx].time, exit: last.time, entryPx, exitPx: last.close, ret: last.close / entryPx - 1 })
  }
  return { curve, trades }
}

const d = (t: number) => new Date(t * 1000).toISOString().slice(0, 10)
const label = 'space-y-1 text-[10px] font-semibold uppercase tracking-widest text-muted'

export default function StrategyLab() {
  const k = useThemeColors()
  const [symbol, setSymbol] = useState('AAPL')
  const [fast, setFast] = useState(20)
  const [slow, setSlow] = useState(50)
  const [capital, setCapital] = useState(10000)
  const { data: candles, isLoading, error } = useCandles(symbol, '1D')
  const valid = fast >= 2 && slow > fast && !!candles && candles.length > slow + 5
  const res = useMemo(() => (valid && candles ? backtest(candles, fast, slow, capital) : null), [valid, candles, fast, slow, capital])

  const stats = useMemo(() => {
    if (!res || res.curve.length === 0) return null
    const last = res.curve[res.curve.length - 1]
    const wins = res.trades.filter((t) => t.ret > 0)
    return {
      total: (last.equity / capital - 1) * 100,
      bh: (last.bh / capital - 1) * 100,
      maxDd: Math.min(...res.curve.map((p) => p.dd)),
      trades: res.trades.length,
      win: res.trades.length ? (wins.length / res.trades.length) * 100 : 0,
      avg: res.trades.length ? (res.trades.reduce((a, t) => a + t.ret, 0) / res.trades.length) * 100 : 0,
    }
  }, [res, capital])

  const axis = { tick: { fill: k.fg2, fontSize: 10 }, axisLine: false, tickLine: false } as const
  const tip = {
    contentStyle: { background: k.elevated, border: `1px solid ${k.line}`, borderRadius: 4, color: k.fg },
    labelFormatter: (t: unknown) => d(Number(t)),
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="text-sm font-semibold uppercase tracking-widest">Strategy Lab</h1>
        <DataBadge kind="historical" source="Yahoo Finance daily candles" />
      </div>
      <Card className="flex flex-wrap items-end gap-3 p-3">
        <label className={label}>Symbol
          <select value={symbol} onChange={(e) => setSymbol(e.target.value)} className="block h-8 rounded border border-line bg-bg-2 px-2 text-xs normal-case tracking-normal text-fg hover:border-cyan">
            {SYMBOLS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className={label}>Fast SMA
          <Input type="number" className="w-24" value={fast} min={2} onChange={(e) => setFast(Number(e.target.value))} />
        </label>
        <label className={label}>Slow SMA
          <Input type="number" className="w-24" value={slow} min={3} onChange={(e) => setSlow(Number(e.target.value))} />
        </label>
        <label className={label}>Capital
          <Input type="number" className="w-28" value={capital} min={1} onChange={(e) => setCapital(Math.max(1, Number(e.target.value)))} />
        </label>
        <span className="pb-2 text-xs text-muted">Long when the fast SMA is above the slow SMA, otherwise in cash.</span>
      </Card>

      {!valid && !isLoading && !error && <p className="text-sm text-warn">Slow SMA must be greater than fast SMA (at least 2), with enough price history.</p>}
      {(isLoading || error) && <Card><QueryState loading={isLoading} error={error} /></Card>}

      {res && stats && (
        <>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
            <Metric label="Strategy return" value={fmtPct(stats.total)} tone={stats.total >= 0 ? 'up' : 'down'} />
            <Metric label="Buy & hold" value={fmtPct(stats.bh)} tone={stats.bh >= 0 ? 'up' : 'down'} />
            <Metric label="Max drawdown" value={fmtPct(stats.maxDd)} tone="down" />
            <Metric label="Trades" value={stats.trades} />
            <Metric label="Win rate" value={`${stats.win.toFixed(0)}%`} />
            <Metric label="Avg trade" value={fmtPct(stats.avg)} tone={stats.avg >= 0 ? 'up' : 'down'} />
          </div>
          <Card>
            <CardHeader title="Equity curve vs buy & hold" />
            <div className="h-64 p-2">
              <ResponsiveContainer>
                <AreaChart data={res.curve}>
                  <CartesianGrid stroke={k.line} strokeOpacity={0.4} vertical={false} />
                  <XAxis dataKey="time" {...axis} tickFormatter={(t) => d(t).slice(0, 7)} minTickGap={50} />
                  <YAxis {...axis} width={56} domain={['auto', 'auto']} tickFormatter={(v) => fmtPrice(v, 0)} />
                  <Tooltip {...tip} formatter={(v, n) => [fmtPrice(Number(v)), n === 'equity' ? 'Strategy' : 'Buy & hold']} />
                  <Area type="monotone" dataKey="bh" stroke={k.fg2} fill="none" strokeDasharray="4 3" strokeWidth={1.2} isAnimationActive={false} />
                  <Area type="monotone" dataKey="equity" stroke={k.accent} fill={k.accent} fillOpacity={0.12} strokeWidth={1.8} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
            <Card>
              <CardHeader title="Drawdown" />
              <div className="h-48 p-2">
                <ResponsiveContainer>
                  <AreaChart data={res.curve}>
                    <CartesianGrid stroke={k.line} strokeOpacity={0.4} vertical={false} />
                    <XAxis dataKey="time" {...axis} tickFormatter={(t) => d(t).slice(0, 7)} minTickGap={50} />
                    <YAxis {...axis} width={44} tickFormatter={(v) => `${v}%`} />
                    <Tooltip {...tip} formatter={(v) => [`${v}%`, 'Drawdown']} />
                    <Area type="monotone" dataKey="dd" stroke={k.down} fill={k.down} fillOpacity={0.2} strokeWidth={1.4} isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card>
              <CardHeader title="Trades" />
              <div className="max-h-48 overflow-y-auto">
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="sticky top-0 bg-card text-left text-[10px] uppercase tracking-widest text-muted">
                      <th className="px-3 py-1.5">Entry</th><th>Exit</th><th className="text-right">In</th><th className="text-right">Out</th><th className="px-3 text-right">Return</th>
                    </tr>
                  </thead>
                  <tbody>
                    {res.trades.map((t) => (
                      <tr key={t.entry} className="border-t border-line/50">
                        <td className="num px-3 py-1">{d(t.entry)}</td>
                        <td className="num">{d(t.exit)}</td>
                        <td className="num text-right">{fmtPrice(t.entryPx)}</td>
                        <td className="num text-right">{fmtPrice(t.exitPx)}</td>
                        <td className={`num px-3 text-right ${t.ret >= 0 ? 'text-up' : 'text-down'}`}>{fmtPct(t.ret * 100)}</td>
                      </tr>
                    ))}
                    {res.trades.length === 0 && <tr><td colSpan={5} className="p-4 text-center text-muted">No trades in this period.</td></tr>}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
          <p className="text-[11px] text-muted">Simplified backtest on daily closes: no commissions, slippage or taxes. Past performance does not predict future results. Parameter optimization is not built yet.</p>
        </>
      )}
    </div>
  )
}
