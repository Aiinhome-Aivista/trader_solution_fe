import FinancialChart, { type ChartSeries } from '@/components/financials/FinancialChart'
import FinancialStatementTable from '@/components/financials/FinancialStatementTable'
import { PERIOD_LIMIT, seriesOf, useStatement, type PeriodKind, type StatementKind } from '@/lib/financials'

export interface ChartSpec {
  title: string
  keys: Record<string, string> // chart series key -> statement row key
  series: ChartSeries[]
  kind?: 'bar' | 'line'
  format?: 'money' | 'percent'
}

/** Shared body of the three statement tabs: trend charts (same data as the table) above the table. */
export default function StatementView({ symbol, period, statement, title, charts }: {
  symbol: string
  period: PeriodKind
  statement: StatementKind
  title: string
  charts: ChartSpec[]
}) {
  const { data, isLoading, error } = useStatement(symbol, statement, period, PERIOD_LIMIT[period])
  const ready = data && data.availability !== 'unavailable'
  return (
    <div className="space-y-4">
      {ready && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {charts.map((c) => (
            <FinancialChart key={c.title} title={`${c.title} (${period})`} data={seriesOf(data, c.keys, period)} series={c.series}
              kind={c.kind} format={c.format} currency={data.currency} />
          ))}
        </div>
      )}
      <FinancialStatementTable title={title} data={data} isLoading={isLoading} error={error} />
    </div>
  )
}
