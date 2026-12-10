import { useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { QueryState } from '@/components/ui/QueryState'
import { Badge, Button, Card, CardHeader, DataBadge, Input, Metric, Tabs } from '@/components/ui/primitives'
import { ApiError } from '@/lib/api'
import { useBacktest, useCatalog, useLeaderboard, type Backtest, type LabParams, type LeaderRow } from '@/lib/lab'
import { SYMBOLS } from '@/lib/market'
import { useThemeColors } from '@/lib/theme'
import { cn, fmtPct, fmtPrice } from '@/lib/utils'

const TABS = ['Backtest', 'Leaderboard'] as const
const label = 'space-y-1 text-[10px] font-semibold uppercase tracking-widest text-muted'
const sel = 'block h-8 rounded border border-line bg-bg-2 px-2 text-xs normal-case tracking-normal text-fg hover:border-cyan'
const r2 = (x: number | null | undefined) => (x == null ? '—' : `${x > 0 ? '+' : ''}${x.toFixed(2)}R`)
const tone = (x: number | null | undefined) => (x == null ? undefined : x >= 0 ? ('up' as const) : ('down' as const))

function errText(e: unknown) {
  if (e instanceof ApiError && (e.status === 422 || e.status === 502)) return e.message
  return 'Could not run the backtest.'
}

function Result({ b }: { b: Backtest }) {
  const k = useThemeColors()
  const axis = { tick: { fill: k.fg2, fontSize: 10 }, axisLine: false, tickLine: false } as const
  const tip = { contentStyle: { background: k.elevated, border: `1px solid ${k.line}`, borderRadius: 4, color: k.fg } }
  const s = b.stats
  const c = b.curve_stats
  const last = b.setup_on_last_bar
  return (
    <>
      <Card className={cn('px-3 py-2 text-[12.5px]', last.triggered ? 'border-accent/60' : '')}>
        {last.triggered
          ? <><b className="text-accent">Setup on the latest bar ({last.date}).</b> This rule's conditions are met at the last close of {fmtPrice(last.close)}; the backtest would enter at the next open with a stop at {fmtPrice(last.stop ?? 0)}. A description of a rule firing, not a recommendation.</>
          : <span className="text-fg-2">No setup on the latest bar ({last.date}).</span>}
      </Card>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-8">
        <Metric label="Strategy return" value={c.total_return_pct == null ? '—' : fmtPct(c.total_return_pct)} tone={tone(c.total_return_pct)} />
        <Metric label="Buy & hold" value={c.buy_hold_pct == null ? '—' : fmtPct(c.buy_hold_pct)} tone={tone(c.buy_hold_pct)} />
        <Metric label="CAGR" value={c.cagr_pct == null ? '—' : fmtPct(c.cagr_pct)} tone={tone(c.cagr_pct)} />
        <Metric label="Max drawdown" value={c.max_drawdown_pct == null ? '—' : fmtPct(c.max_drawdown_pct)} tone="down" />
        <Metric label="Trades" value={s.n} />
        <Metric label="Win rate" value={s.win_rate == null ? '—' : `${(s.win_rate * 100).toFixed(0)}%`} />
        <Metric label="Avg R / trade" value={r2(s.avg_r)} tone={tone(s.avg_r)} />
        <Metric label="Profit factor" value={s.profit_factor ?? '—'} />
      </div>
      <Card>
        <CardHeader title="Equity curve vs buy & hold" right={<span className="text-[11px] text-muted">{b.from} → {b.to} · {b.bars} daily bars</span>} />
        <div className="h-64 p-2">
          <ResponsiveContainer>
            <AreaChart data={b.curve}>
              <CartesianGrid stroke={k.line} strokeOpacity={0.4} vertical={false} />
              <XAxis dataKey="date" {...axis} tickFormatter={(t: string) => t.slice(0, 7)} minTickGap={50} />
              <YAxis {...axis} width={56} domain={['auto', 'auto']} tickFormatter={(v: number) => fmtPrice(v, 0)} />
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
              <AreaChart data={b.curve}>
                <CartesianGrid stroke={k.line} strokeOpacity={0.4} vertical={false} />
                <XAxis dataKey="date" {...axis} tickFormatter={(t: string) => t.slice(0, 7)} minTickGap={50} />
                <YAxis {...axis} width={44} tickFormatter={(v: number) => `${v}%`} />
                <Tooltip {...tip} formatter={(v) => [`${v}%`, 'Drawdown']} />
                <Area type="monotone" dataKey="dd" stroke={k.down} fill={k.down} fillOpacity={0.2} strokeWidth={1.4} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title={`Trades (${b.trades.length})`} />
          <div className="max-h-48 overflow-y-auto">
            <table className="w-full text-[12px]">
              <thead>
                <tr className="sticky top-0 bg-card text-left text-[10px] uppercase tracking-widest text-muted">
                  <th className="px-3 py-1.5">Entry</th><th>Exit</th><th className="text-right">In</th><th className="text-right">Out</th>
                  <th className="text-right">Net</th><th className="px-3 text-right">R</th>
                </tr>
              </thead>
              <tbody>
                {[...b.trades].reverse().map((t) => (
                  <tr key={t.entry_date} className="border-t border-line/50">
                    <td className="num px-3 py-1">{t.entry_date}</td><td className="num">{t.exit_date}</td>
                    <td className="num text-right">{fmtPrice(t.entry_px)}</td><td className="num text-right">{fmtPrice(t.exit_px)}</td>
                    <td className={cn('num text-right', t.net_pct >= 0 ? 'text-up' : 'text-down')}>{fmtPct(t.net_pct)}</td>
                    <td className={cn('num px-3 text-right', t.r >= 0 ? 'text-up' : 'text-down')}>{r2(t.r)}</td>
                  </tr>
                ))}
                {b.trades.length === 0 && <tr><td colSpan={6} className="p-4 text-center text-muted">This rule never triggered in the period.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
      <Card className="space-y-1 p-3 text-[12px] text-fg-2">
        <p><b className="text-fg">Entry:</b> {b.strategy.rule} Entered at the next day's open; the stop is set before entry.</p>
        <p><b className="text-fg">Exit:</b> {b.exit.rule}</p>
        <p><b className="text-fg">Costs:</b> {b.cost.round_trip_pct}% per round trip. {b.cost.description}.</p>
        <p><b className="text-fg">Market filter:</b> {b.benchmark ? `relative strength and the market-trend filter use ${b.benchmark}.` : 'no benchmark could be loaded, so the market filter is off.'}</p>
        <p className="text-[11px] text-muted">R is profit as a multiple of the risk taken (entry minus stop). The strategy is only in the market part of the time, so buy & hold can win in strong uptrends. Historical simulation: no taxes, perfect fills assumed, past results do not predict future ones.</p>
      </Card>
    </>
  )
}

function Leaderboard({ params, onPick }: { params: LabParams; onPick: (r: LeaderRow) => void }) {
  const { data, isLoading, error } = useLeaderboard(params, true)
  if (!data) return <Card><QueryState loading={isLoading} error={error} /></Card>
  return (
    <Card>
      <CardHeader title={`${data.symbol} · ${data.combinations_tested} strategy and exit combinations`} right={<span className="text-[11px] text-muted">at least {data.min_trades} trades · cost {data.cost.round_trip_pct}%</span>} />
      <p className="border-b border-line/50 bg-warn/5 px-3 py-2 text-[11.5px] text-warn">{data.note} "Held up" means positive average R both in the first 70% and the last 30% of the dates, with at least 3 trades in each.</p>
      <table className="w-full text-[12.5px]">
        <thead>
          <tr className="border-b border-line text-left text-[10px] uppercase tracking-widest text-muted">
            <th className="px-3 py-1.5">Strategy</th><th>Exit</th><th className="text-right">Trades</th><th className="text-right">Win</th>
            <th className="text-right">Avg R</th><th className="text-right">PF</th><th className="text-right">Early R</th><th className="text-right">Late R</th><th className="px-3 text-right">Held up</th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((r) => (
            <tr key={`${r.strategy}-${r.exit}`} onClick={() => onPick(r)} className="cursor-pointer border-b border-line/50 hover:bg-cyan/5">
              <td className="px-3 py-1.5 font-medium">{r.name}</td><td className="text-fg-2">{r.exit_name}</td>
              <td className="num text-right">{r.n}</td><td className="num text-right">{r.win_rate == null ? '—' : `${(r.win_rate * 100).toFixed(0)}%`}</td>
              <td className={cn('num text-right', (r.avg_r ?? 0) >= 0 ? 'text-up' : 'text-down')}>{r2(r.avg_r)}</td>
              <td className="num text-right">{r.profit_factor ?? '—'}</td>
              <td className={cn('num text-right', (r.in_sample.avg_r ?? 0) >= 0 ? 'text-up' : 'text-down')}>{r2(r.in_sample.avg_r)}</td>
              <td className={cn('num text-right', (r.out_sample.avg_r ?? 0) >= 0 ? 'text-up' : 'text-down')}>{r2(r.out_sample.avg_r)}</td>
              <td className="px-3 text-right">{r.holds_up ? <Badge tone="up">YES</Badge> : <Badge tone="neutral">NO</Badge>}</td>
            </tr>
          ))}
          {data.rows.length === 0 && <tr><td colSpan={9} className="p-6 text-center text-muted">No combination reached {data.min_trades} trades on this stock.</td></tr>}
        </tbody>
      </table>
      <p className="px-3 py-2 text-[11px] text-muted">Click a row to open it in the Backtest tab. Early R and Late R are the average R in the first 70% and last 30% of the dates.</p>
    </Card>
  )
}

export default function StrategyLab() {
  const { data: cat } = useCatalog()
  const [tab, setTab] = useState<(typeof TABS)[number]>('Backtest')
  const [form, setForm] = useState<LabParams>({ symbol: 'AAPL', strategy: 'breakout20', exit: 'trail3', cost: '', costBps: 20, capital: 10000 })
  const [run, setRun] = useState<LabParams | null>(form)
  const strat = cat?.strategies.find((s) => s.id === form.strategy)
  const exits = cat?.exits.filter((e) => strat?.exits.includes(e.id)) ?? []
  const { data, isFetching, isLoading, error } = useBacktest(run)

  const set = <K extends keyof LabParams>(key: K, v: LabParams[K]) => setForm((f) => ({ ...f, [key]: v }))
  // mean-reversion exit is only valid for mean-reversion strategies: fix the exit rule when the strategy changes
  const setStrategy = (id: string) => {
    const next = cat?.strategies.find((x) => x.id === id)
    setForm((f) => ({ ...f, strategy: id, exit: next && !next.exits.includes(f.exit) ? 'trail3' : f.exit }))
  }
  const submit = () => setRun({ ...form, symbol: form.symbol.trim().toUpperCase() || 'AAPL' })
  const pick = (r: LeaderRow) => { const p = { ...form, strategy: r.strategy, exit: r.exit }; setForm(p); setRun(p); setTab('Backtest') }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-sm font-semibold uppercase tracking-widest">Strategy Lab</h1>
        <div className="flex items-center gap-2"><Badge tone="info">SIMULATION · NOT ADVICE</Badge><DataBadge kind="historical" source="Yahoo Finance daily candles (up to 10 years)" /></div>
      </div>
      <Card className="flex flex-wrap items-end gap-3 p-3">
        <label className={label}>Symbol
          <Input list="lab-symbols" className="block w-32" value={form.symbol} onChange={(e) => set('symbol', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="AAPL, RELIANCE.NS" />
          <datalist id="lab-symbols">{SYMBOLS.map((s) => <option key={s} value={s} />)}</datalist>
        </label>
        <label className={label}>Strategy
          <select className={cn(sel, 'w-56')} value={form.strategy} onChange={(e) => setStrategy(e.target.value)}>
            <optgroup label="Trend / breakout">{cat?.strategies.filter((s) => s.kind === 'trend').map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>
            <optgroup label="Mean reversion">{cat?.strategies.filter((s) => s.kind === 'mr').map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>
          </select>
        </label>
        <label className={label}>Exit rule
          <select className={cn(sel, 'w-44')} value={form.exit} onChange={(e) => set('exit', e.target.value)}>
            {exits.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </label>
        <label className={label}>Costs
          <select className={cn(sel, 'w-40')} value={form.cost} onChange={(e) => set('cost', e.target.value)}>
            <option value="">Auto (by market)</option>
            {cat?.cost_profiles.map((c) => <option key={c.id} value={c.id}>{c.id.replace('_', ' ')}</option>)}
          </select>
        </label>
        {form.cost === 'custom' && (
          <label className={label}>Round trip (bps)
            <Input type="number" className="block w-24" min={0} max={500} value={form.costBps} onChange={(e) => set('costBps', Number(e.target.value))} />
          </label>
        )}
        <label className={label}>Capital
          <Input type="number" className="block w-28" min={1} value={form.capital} onChange={(e) => set('capital', Math.max(1, Number(e.target.value)))} />
        </label>
        <Button onClick={submit} disabled={isFetching}>{isFetching ? 'Running…' : 'Run'}</Button>
      </Card>
      {strat && <p className="text-[12px] text-fg-2"><b className="text-fg">{strat.name}:</b> {strat.rule}</p>}

      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'Backtest' && (
        <>
          {error && <Card><p className="p-4 text-sm text-warn">{errText(error)}</p></Card>}
          {isLoading && <Card><QueryState loading error={null} /></Card>}
          {data && <Result b={data} />}
        </>
      )}
      {tab === 'Leaderboard' && run && <Leaderboard params={run} onPick={pick} />}
    </div>
  )
}
