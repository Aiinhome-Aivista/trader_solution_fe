import StatementView from '@/components/financials/StatementView'
import type { PeriodKind } from '@/lib/financials'

export default function BalanceSheet({ symbol, period }: { symbol: string; period: PeriodKind }) {
  return (
    <StatementView symbol={symbol} period={period} statement="balance" title="Balance Sheet" charts={[
      { title: 'Total Assets vs Total Liabilities', keys: { assets: 'total_assets', liabilities: 'total_liabilities' },
        series: [{ key: 'assets', label: 'Total assets', color: 'cyan' }, { key: 'liabilities', label: 'Total liabilities', color: 'down' }] },
      { title: 'Shareholders’ Equity', keys: { equity: 'total_equity' }, series: [{ key: 'equity', label: 'Equity', color: 'up' }] },
    ]} />
  )
}
