import FinancialChart from '@/components/financials/FinancialChart'
import FinancialDataBadge from '@/components/financials/FinancialDataBadge'
import FinancialMetricCard from '@/components/financials/FinancialMetricCard'
import { FinancialLoading, FinancialProblem } from '@/components/financials/FinancialStatementTable'
import { Card, CardHeader } from '@/components/ui/primitives'
import { PERIOD_LIMIT, seriesOf, useStatement, useSummary, type PeriodKind } from '@/lib/financials'

const CARD_ORDER = ['revenue', 'revenue_growth', 'gross_profit', 'operating_income', 'net_income', 'eps', 'total_assets', 'total_debt',
  'operating_cash_flow', 'free_cash_flow', 'total_liabilities', 'debt_to_equity', 'roe', 'roa']

export default function FinancialOverview({ symbol, period, compact = false }: { symbol: string; period: PeriodKind; compact?: boolean }) {
  const summary = useSummary(symbol, period)
  const limit = PERIOD_LIMIT[period]
  const income = useStatement(symbol, 'income', period, limit, !compact)
  const cash = useStatement(symbol, 'cashflow', period, limit, !compact)

  const metrics = summary.data
    ? [...summary.data.metrics].sort((a, b) => CARD_ORDER.indexOf(a.key) - CARD_ORDER.indexOf(b.key)).filter((m) => !compact || CARD_ORDER.indexOf(m.key) < 10)
    : []

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Financial Overview" />
        {summary.isLoading ? (
          <FinancialLoading />
        ) : summary.error || !summary.data || summary.data.availability === 'unavailable' ? (
          <FinancialProblem error={summary.error} data={summary.data} />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 lg:grid-cols-5">
              {metrics.map((m) => <FinancialMetricCard key={m.key} metric={m} />)}
            </div>
            <FinancialDataBadge meta={summary.data} />
          </>
        )}
      </Card>

      {!compact && income.data && income.data.availability !== 'unavailable' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <FinancialChart title={`Revenue trend (${period})`} data={seriesOf(income.data, { revenue: 'total_revenue' }, period)}
            series={[{ key: 'revenue', label: 'Revenue', color: 'accent' }]} currency={income.data.currency} />
          <FinancialChart title={`Net income trend (${period})`} data={seriesOf(income.data, { net: 'net_income' }, period)}
            series={[{ key: 'net', label: 'Net income', color: 'up' }]} currency={income.data.currency} />
          <FinancialChart title={`Operating margin trend (${period})`} kind="line" format="percent"
            data={seriesOf(income.data, { margin: 'operating_margin', gross: 'gross_margin' }, period)}
            series={[{ key: 'margin', label: 'Operating margin', color: 'accent' }, { key: 'gross', label: 'Gross margin', color: 'cyan' }]} />
          {cash.data && cash.data.availability !== 'unavailable' && (
            <FinancialChart title={`Cash flow trend (${period})`} data={seriesOf(cash.data, { ocf: 'operating_cash_flow', fcf: 'free_cash_flow' }, period)}
              series={[{ key: 'ocf', label: 'Operating cash flow', color: 'cyan' }, { key: 'fcf', label: 'Free cash flow', color: 'accent' }]} currency={cash.data.currency} />
          )}
        </div>
      )}
    </div>
  )
}
