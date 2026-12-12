import StatementView from '@/components/financials/StatementView'
import type { PeriodKind } from '@/lib/financials'

export default function IncomeStatement({ symbol, period }: { symbol: string; period: PeriodKind }) {
  return (
    <StatementView symbol={symbol} period={period} statement="income" title="Income Statement (Profit & Loss)" charts={[
      { title: 'Revenue & Gross Profit', keys: { revenue: 'total_revenue', gross: 'gross_profit' },
        series: [{ key: 'revenue', label: 'Revenue', color: 'accent' }, { key: 'gross', label: 'Gross profit', color: 'cyan' }] },
      { title: 'Operating Income & Net Income', keys: { operating: 'operating_income', net: 'net_income' },
        series: [{ key: 'operating', label: 'Operating income', color: 'accent' }, { key: 'net', label: 'Net income', color: 'up' }] },
    ]} />
  )
}
