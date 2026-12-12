import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Newspaper, CandlestickChart, Users } from 'lucide-react'
import ChartTickerSearch from '@/components/charts/ChartTickerSearch'
import BalanceSheet from '@/components/financials/BalanceSheet'
import CashFlowStatement from '@/components/financials/CashFlowStatement'
import FinancialOverview from '@/components/financials/FinancialOverview'
import FinancialPeriodSelector from '@/components/financials/FinancialPeriodSelector'
import FinancialRatios from '@/components/financials/FinancialRatios'
import IncomeStatement from '@/components/financials/IncomeStatement'
import { Badge, Card, EmptyState } from '@/components/ui/primitives'
import { fmtMoneyCompact, useProfile, type PeriodKind } from '@/lib/financials'
import { cn } from '@/lib/utils'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'income', label: 'Income Statement' },
  { id: 'balance', label: 'Balance Sheet' },
  { id: 'cashflow', label: 'Cash Flow' },
  { id: 'ratios', label: 'Financial Ratios' },
] as const
type TabId = (typeof TABS)[number]['id']

const EXAMPLES = ['AAPL', 'MSFT', 'NVDA', 'GOOGL', 'AMZN', 'TSLA', 'META', 'JPM']

export default function Financials() {
  const { symbol: raw } = useParams()
  const symbol = raw?.toUpperCase() ?? ''
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = (TABS.find((t) => t.id === params.get('tab'))?.id ?? 'overview') as TabId
  const period: PeriodKind = params.get('period') === 'quarterly' ? 'quarterly' : 'annual'

  // The company lives in the path and the view in the query string, so switching tab or period never loses the selection.
  const update = (next: Record<string, string>) => {
    const p = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) p.set(k, v)
    setParams(p, { replace: true })
  }
  const pick = (s: string) => navigate(`/financials/${encodeURIComponent(s)}?${params.toString()}`)

  const profile = useProfile(symbol)
  const p = profile.data?.availability === 'available' ? profile.data : undefined

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-lg font-semibold">Financial Statements</h1>
        <ChartTickerSearch symbol={symbol} onSelect={pick} />
        {symbol && <div className="ml-auto"><FinancialPeriodSelector value={period} onChange={(v) => update({ period: v })} /></div>}
      </div>

      {!symbol ? (
        <Card>
          <EmptyState title="Search a company to research its financials"
            hint="Income statement, balance sheet, cash flow and ratios for listed companies worldwide, annual or quarterly." />
          <div className="flex flex-wrap justify-center gap-2 pb-6">
            {EXAMPLES.map((s) => (
              <Link key={s} to={`/financials/${s}`} className="rounded border border-line bg-bg-2 px-2.5 py-1 text-xs font-semibold text-accent hover:border-cyan">{s}</Link>
            ))}
          </div>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-x-4 gap-y-1" data-testid="company-header">
            <div>
              <div className="text-base font-semibold">{p?.company_name ?? symbol}</div>
              <div className="text-xs text-muted">{symbol}{p?.exchange ? ` · ${p.exchange}` : ''}</div>
            </div>
            {p?.sector && <Badge tone="info">{p.sector}</Badge>}
            {p?.industry && <Badge>{p.industry}</Badge>}
            {p?.country && <Badge>{p.country}</Badge>}
            {p?.currency && <Badge>Reports in {p.currency}</Badge>}
            {p?.market_cap != null && <span className="text-xs text-muted">Market cap {fmtMoneyCompact(p.market_cap, p.currency)}</span>}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line">
            <div role="tablist" className="flex gap-1">
              {TABS.map((t) => (
                <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => update({ tab: t.id })}
                  className={cn('-mb-px border-b-2 px-3 py-2 text-xs font-medium uppercase tracking-wider transition-colors',
                    tab === t.id ? 'border-accent text-accent' : 'border-transparent text-fg-2 hover:text-cyan')}>
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3 pb-1 text-xs text-muted">
              <Link to={`/research/${encodeURIComponent(symbol)}`} className="inline-flex items-center gap-1 hover:text-cyan"><Users size={12} /> Valuation &amp; Peers</Link>
              <Link to={`/charts?symbol=${encodeURIComponent(symbol)}`} className="inline-flex items-center gap-1 hover:text-cyan"><CandlestickChart size={12} /> Technical</Link>
              <Link to={`/quote/${encodeURIComponent(symbol)}`} className="inline-flex items-center gap-1 hover:text-cyan"><Newspaper size={12} /> News &amp; Quote</Link>
            </div>
          </div>

          {tab === 'overview' && <FinancialOverview symbol={symbol} period={period} />}
          {tab === 'income' && <IncomeStatement symbol={symbol} period={period} />}
          {tab === 'balance' && <BalanceSheet symbol={symbol} period={period} />}
          {tab === 'cashflow' && <CashFlowStatement symbol={symbol} period={period} />}
          {tab === 'ratios' && <FinancialRatios symbol={symbol} period={period} />}
          {p?.description && tab === 'overview' && (
            <Card><div className="p-3 text-xs leading-relaxed text-fg-2"><b className="text-fg">About {p.company_name}</b> — {p.description.slice(0, 600)}{p.description.length > 600 ? '…' : ''}</div></Card>
          )}
        </>
      )}
    </div>
  )
}
