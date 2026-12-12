import StatementView from '@/components/financials/StatementView'
import type { PeriodKind } from '@/lib/financials'

export default function CashFlowStatement({ symbol, period }: { symbol: string; period: PeriodKind }) {
  return (
    <StatementView symbol={symbol} period={period} statement="cashflow" title="Cash Flow Statement" charts={[
      { title: 'Operating Cash Flow vs Free Cash Flow', keys: { ocf: 'operating_cash_flow', fcf: 'free_cash_flow' },
        series: [{ key: 'ocf', label: 'Operating cash flow', color: 'cyan' }, { key: 'fcf', label: 'Free cash flow', color: 'accent' }] },
      { title: 'Investing & Financing Cash Flow', keys: { investing: 'investing_cash_flow', financing: 'financing_cash_flow' },
        series: [{ key: 'investing', label: 'Investing', color: 'down' }, { key: 'financing', label: 'Financing', color: 'fg2' }] },
    ]} />
  )
}
