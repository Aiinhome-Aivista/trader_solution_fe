import { Link } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { QueryState } from '@/components/ui/QueryState'
import { Badge, Button, Card, CardHeader } from '@/components/ui/primitives'
import { ApiError } from '@/lib/api'
import { useNarrate, useResearch, type Factor, type ResearchNote as Note } from '@/lib/research'
import { cn } from '@/lib/utils'

const pct = (x: number | null | undefined, d = 1) => (x == null ? '—' : `${(x * 100).toFixed(d)}%`)
const signed = (x: number | null | undefined) => (x == null ? '—' : `${x > 0 ? '+' : ''}${(x * 100).toFixed(1)}%`)
const num = (x: number | null | undefined, d = 1) => (x == null ? '—' : x.toFixed(d))
const tone = (x: number | null | undefined) => (x == null ? 'text-muted' : x > 0 ? 'text-up' : x < 0 ? 'text-down' : 'text-muted')

function money(v: number | null | undefined, currency: string | null) {
  if (v == null) return '—'
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency ?? 'USD', notation: 'compact', maximumFractionDigits: 2 }).format(v)
  } catch {
    return Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(v)
  }
}

function aiError(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 401) return 'Sign in to use AI summaries.'
    if (e.status === 503) return 'No AI model is configured or reachable yet. Add a Gemini key or start a local model.'
    if (e.status === 429) return 'AI usage limit reached for today.'
  }
  return 'The AI summary could not be written.'
}

function FactorBar({ f }: { f: Factor }) {
  return (
    <div title={f.inputs.map((i) => `${i.label}: ${Math.abs(i.value) < 10 ? i.value.toFixed(2) : i.value.toFixed(1)}`).join('\n') || 'No data'}>
      <div className="mb-0.5 flex justify-between text-[11px]"><span className="text-fg-2">{f.label}</span><span className="num">{f.score == null ? 'n/a' : f.score.toFixed(1)}</span></div>
      <div className="h-1.5 rounded-full bg-bg-2"><div className="h-1.5 rounded-full bg-accent" style={{ width: `${(f.score ?? 0) * 10}%` }} /></div>
    </div>
  )
}

function Summary({ note }: { note: Note }) {
  const m = useNarrate()
  return (
    <Card className="border-ai/40">
      <CardHeader title="Plain-language summary" right={<Badge tone="ai"><Sparkles size={10} /> AI</Badge>} />
      <div className="space-y-2 p-3 text-[13px]">
        {m.data ? (
          <>
            <p className="whitespace-pre-line leading-relaxed">{m.data.text}</p>
            {m.data.warnings.length > 0 && (
              <p className="rounded border border-down/40 bg-down/10 px-2 py-1 text-[11px] text-down">
                Check these figures, they are not in the data above: {m.data.warnings.join(', ')}
              </p>
            )}
            <p className="text-[11px] text-muted">Written by {m.data.provider} ({m.data.model}){m.data.cached ? ', cached' : ''} from the facts on this page only. Not investment advice.</p>
          </>
        ) : (
          <>
            <p className="text-muted">An AI model restates the facts on this page in plain English. It cannot add numbers of its own, and any figure it writes that is not in the data is flagged.</p>
            <Button onClick={() => m.mutate(note.symbol)} disabled={m.isPending} className="bg-ai text-white shadow-none hover:bg-ai/80">
              <Sparkles size={14} /> {m.isPending ? 'Writing…' : 'Write summary'}
            </Button>
            {m.isError && <p className="text-[12px] text-warn">{aiError(m.error)}</p>}
          </>
        )}
      </div>
    </Card>
  )
}

export default function ResearchNote({ symbol }: { symbol: string }) {
  const { data: n, isLoading, error } = useResearch(symbol)
  if (!n) {
    const msg = error instanceof ApiError && error.status === 404 ? 'No company fundamentals for this symbol.' : null
    return msg ? <Card><p className="p-4 text-sm text-muted">{msg}</p></Card> : <Card><QueryState loading={isLoading} error={error} /></Card>
  }
  const cur = n.currency
  const qs = n.results.quarters
  const good = n.flags.filter((f) => f.tone === 'good')
  const bad = n.flags.filter((f) => f.tone === 'bad')
  const a = n.analysts
  const total = a.counts ? Object.values(a.counts).reduce<number>((s, v) => s + (v ?? 0), 0) : 0

  return (
    <>
      <div className="flex items-center gap-3">
        <h3 className="text-sm font-semibold uppercase tracking-widest">Company note</h3>
        <Badge tone="info">RULES-BASED · NOT ADVICE</Badge>
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Business" />
          <div className="space-y-2 p-3 text-[13px]">
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-fg-2">
              {n.business.sector && <span>Sector: <b>{n.business.sector}</b></span>}
              {n.business.industry && <span>Industry: <b>{n.business.industry}</b></span>}
              {n.business.country && <span>Country: <b>{n.business.country}</b></span>}
              {n.business.employees != null && <span>Employees: <b>{n.business.employees.toLocaleString('en-US')}</b></span>}
              <span>Market cap: <b>{money(n.market.market_cap, cur)}</b></span>
            </div>
            <p className="leading-relaxed text-fg-2">{n.business.summary ?? 'No business description available.'}</p>
          </div>
        </Card>
        <Card>
          <CardHeader title="Factor score" right={<span className="text-[11px] text-muted">descriptive</span>} />
          <div className="space-y-3 p-3">
            <div className="flex items-baseline gap-2">
              <span className="num text-4xl font-semibold">{n.score.total ?? '—'}</span><span className="text-sm text-muted">/ 100</span>
            </div>
            <div className="space-y-2">{n.score.factors.map((f) => <FactorBar key={f.key} f={f} />)}</div>
            <p className="text-[10.5px] leading-snug text-muted">{n.score.method} Hover a bar to see its inputs.</p>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Results" right={
          <span className="flex gap-3 text-[11px]">
            <span>Revenue vs year ago <b className={tone(n.results.yoy.revenue)}>{signed(n.results.yoy.revenue)}</b></span>
            <span>Net income <b className={tone(n.results.yoy.net_income)}>{signed(n.results.yoy.net_income)}</b></span>
            <span className="text-muted">Revenue CAGR <b>{pct(n.results.revenue_cagr)}</b></span>
          </span>
        } />
        {qs.length ? (
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="border-b border-line text-left text-[10px] uppercase tracking-widest text-muted">
                <th className="px-3 py-1.5">Quarter ended</th><th className="text-right">Revenue</th><th className="text-right">Operating income</th>
                <th className="text-right">Net income</th><th className="text-right">Op. margin</th><th className="px-3 text-right">Net margin</th>
              </tr>
            </thead>
            <tbody>
              {[...qs].reverse().map((q) => (
                <tr key={q.date} className="border-b border-line/50">
                  <td className="px-3 py-1.5">{q.date}</td>
                  <td className="num text-right">{money(q.revenue, cur)}</td>
                  <td className="num text-right">{money(q.operating_income, cur)}</td>
                  <td className={cn('num text-right', tone(q.net_income))}>{money(q.net_income, cur)}</td>
                  <td className="num text-right">{pct(q.op_margin)}</td>
                  <td className="num px-3 text-right">{pct(q.net_margin)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="p-4 text-sm text-muted">No quarterly results available from the data provider.</p>}
        <p className="px-3 py-1.5 text-[10.5px] text-muted">The provider may skip quarters; year-on-year figures appear only when a quarter about 12 months earlier exists.</p>
      </Card>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <Card>
          <CardHeader title="Valuation vs sector peers" />
          <table className="w-full text-[12.5px]">
            <thead><tr className="border-b border-line text-left text-[10px] uppercase tracking-widest text-muted">
              <th className="px-3 py-1.5">Measure</th><th className="text-right">This stock</th><th className="text-right">Peer median</th><th className="px-3 text-right">Difference</th>
            </tr></thead>
            <tbody>
              {n.valuation.vs_peers.map((v) => (
                <tr key={v.key} className="border-b border-line/50">
                  <td className="px-3 py-1.5">{v.label}</td>
                  <td className="num text-right">{num(v.value)}</td>
                  <td className="num text-right">{num(v.peer_median)}</td>
                  <td className="num px-3 text-right">{v.diff_pct == null ? '—' : signed(v.diff_pct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="space-y-1 px-3 py-2 text-[11px] text-muted">
            {n.valuation.peers.length > 0 ? (
              <p>Peers: {n.valuation.peers.map((p, i) => <span key={p.symbol}>{i > 0 && ', '}<Link to={`/research/${p.symbol}`} className="hover:text-cyan">{p.symbol}</Link></span>)}. {n.valuation.peer_basis}</p>
            ) : <p>No peer list for this market yet.</p>}
            <p>A median is shown only with at least 3 peers. Cheaper or pricier than peers is a comparison, not a verdict.</p>
          </div>
        </Card>
        <Card>
          <CardHeader title="Finances & quality" />
          <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 p-3 text-[12.5px]">
            {[
              ['Gross margin', pct(n.quality.gross_margin)], ['Operating margin', pct(n.quality.op_margin)],
              ['Net margin', pct(n.quality.net_margin)], ['Return on equity', pct(n.quality.roe)],
              ['Return on assets', pct(n.quality.roa)], ['Free cash flow', money(n.health.free_cash_flow, cur)],
              ['Cash', money(n.health.total_cash, cur)], ['Debt', money(n.health.total_debt, cur)],
              ...(n.business.financial ? [] : [['Debt / equity', n.health.debt_to_equity == null ? '—' : `${n.health.debt_to_equity.toFixed(0)}%`], ['Current ratio', num(n.health.current_ratio, 2)]]),
              ['Dividend yield', pct(n.market.dividend_yield)], ['Beta', num(n.market.beta, 2)],
            ].map(([k, v]) => <div key={k} className="flex justify-between border-b border-line/40 py-0.5"><span className="text-fg-2">{k}</span><span className="num">{v}</span></div>)}
          </div>
          {n.business.financial && <p className="px-3 pb-2 text-[10.5px] text-muted">Leverage ratios are not shown for banks and insurers: debt is part of how they operate.</p>}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Card>
          <CardHeader title="What looks strong" />
          <ul className="space-y-1.5 p-3 text-[12.5px]">
            {good.length ? good.map((f) => <li key={f.title}><b className="text-up">{f.title}</b><span className="text-fg-2"> · {f.detail}</span></li>) : <li className="text-muted">Nothing stands out on the available data.</li>}
          </ul>
        </Card>
        <Card>
          <CardHeader title="What looks weak" />
          <ul className="space-y-1.5 p-3 text-[12.5px]">
            {bad.length ? bad.map((f) => <li key={f.title}><b className="text-down">{f.title}</b><span className="text-fg-2"> · {f.detail}</span></li>) : <li className="text-muted">Nothing stands out on the available data.</li>}
          </ul>
        </Card>
      </div>

      {a.mean_target != null && (
        <Card>
          <CardHeader title="Analyst views" right={<span className="text-[11px] text-muted">{a.count ?? '—'} analysts · reported by the data provider</span>} />
          <div className="space-y-2 p-3 text-[12.5px]">
            <div className="flex flex-wrap gap-x-6 gap-y-1">
              <span>Mean target <b className="num">{num(a.mean_target, 2)}</b> <span className={cn('num', tone(a.upside))}>({signed(a.upside)} vs price)</span></span>
              {a.key && <span>Consensus <b>{a.key.replace('_', ' ')}</b></span>}
            </div>
            {total > 0 && (
              <div className="flex h-2 overflow-hidden rounded-full bg-bg-2" aria-label="Analyst rating split">
                {[['strongBuy', 'bg-up'], ['buy', 'bg-up/60'], ['hold', 'bg-muted/50'], ['sell', 'bg-down/60'], ['strongSell', 'bg-down']].map(([k, c]) => (
                  <div key={k} className={c} title={`${k}: ${a.counts[k] ?? 0}`} style={{ width: `${((a.counts[k] ?? 0) / total) * 100}%` }} />
                ))}
              </div>
            )}
            <p className="text-[10.5px] text-muted">Analyst targets are opinions of third parties and are often wrong. Shown as a fact, not a recommendation.</p>
          </div>
        </Card>
      )}

      <Summary note={n} />
      <p className="text-[11px] text-muted">
        Educational information from Yahoo Finance data, which can be delayed or incomplete. Rules are fixed and visible; nothing here predicts prices or is investment advice.
      </p>
    </>
  )
}
