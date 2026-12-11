import FinancialDataBadge from '@/components/financials/FinancialDataBadge'
import FinancialStatementTable, { type StatementSection } from '@/components/financials/FinancialStatementTable'
import { Card, CardHeader, EmptyState } from '@/components/ui/primitives'
import type { IncomeStatementPeriod, UnitScale } from '@/lib/fundamentals'

const SECTIONS: StatementSection<IncomeStatementPeriod>[] = [
  {
    id: 'revenue',
    title: 'Revenue',
    rows: [
      { id: 'totalRevenue', label: 'Total Revenue', getValue: (p) => p.totalRevenue, getGrowth: (p) => p.revenueGrowthPct, isTotal: true },
      { id: 'operatingRevenue', label: 'Operating Revenue', getValue: (p) => p.operatingRevenue },
      { id: 'costOfRevenue', label: 'Cost of Revenue', getValue: (p) => p.costOfRevenue },
      { id: 'grossProfit', label: 'Gross Profit', getValue: (p) => p.grossProfit, getGrowth: (p) => p.grossProfitGrowthPct, isSubtotal: true },
    ],
  },
  {
    id: 'opex',
    title: 'Operating Expenses',
    rows: [
      { id: 'rd', label: 'Research & Development', getValue: (p) => p.researchAndDevelopment },
      { id: 'sga', label: 'Selling, General & Admin', getValue: (p) => p.sellingGeneralAndAdmin },
      { id: 'otherOpex', label: 'Other Operating Expenses', getValue: (p) => p.otherOperatingExpenses },
      { id: 'totalOpex', label: 'Total Operating Expenses', getValue: (p) => p.totalOperatingExpenses, isSubtotal: true },
      { id: 'operatingIncome', label: 'Operating Income', getValue: (p) => p.operatingIncome, getGrowth: (p) => p.operatingIncomeGrowthPct, isTotal: true },
    ],
  },
  {
    id: 'profitability',
    title: 'Profitability & Taxes',
    rows: [
      { id: 'ebitda', label: 'EBITDA', getValue: (p) => p.ebitda },
      { id: 'da', label: 'Depreciation & Amortization', getValue: (p) => p.depreciationAndAmortization },
      { id: 'ebit', label: 'EBIT', getValue: (p) => p.ebit },
      { id: 'interestExpense', label: 'Interest Expense', getValue: (p) => p.interestExpense },
      { id: 'ebt', label: 'Income Before Tax', getValue: (p) => p.incomeBeforeTax, isSubtotal: true },
      { id: 'tax', label: 'Income Tax Expense', getValue: (p) => p.incomeTaxExpense },
      { id: 'netIncome', label: 'Net Income', getValue: (p) => p.netIncome, getGrowth: (p) => p.netIncomeGrowthPct, isTotal: true },
      { id: 'netIncomeCommon', label: 'Net Income to Common', getValue: (p) => p.netIncomeCommon },
    ],
  },
  {
    id: 'pershare',
    title: 'Per-Share & Shares',
    rows: [
      { id: 'basicEps', label: 'Basic EPS', getValue: (p) => p.basicEps, unscaled: true },
      { id: 'dilutedEps', label: 'Diluted EPS', getValue: (p) => p.dilutedEps, getGrowth: (p) => p.epsGrowthPct, unscaled: true, isSubtotal: true },
      { id: 'basicShares', label: 'Basic Avg Shares', getValue: (p) => p.basicShares, decimals: 0 },
      { id: 'dilutedShares', label: 'Diluted Avg Shares', getValue: (p) => p.dilutedShares, decimals: 0 },
    ],
  },
]

export default function IncomeStatement({
  periods,
  unit,
  currency,
  source,
  fetchedAt,
}: {
  periods: IncomeStatementPeriod[]
  unit: UnitScale
  currency?: string | null
  source: string
  fetchedAt: number
}) {
  return (
    <Card>
      <CardHeader
        title="Income Statement (Profit & Loss)"
        right={<FinancialDataBadge kind="Reported" source={source} currency={currency} fetchedAt={fetchedAt} />}
      />
      {periods.length === 0 ? (
        <EmptyState title="No income statement periods available" hint="Try switching between Annual and Quarterly or selecting another company." />
      ) : (
        <FinancialStatementTable periods={periods} sections={SECTIONS} unit={unit} currency={currency} />
      )}
    </Card>
  )
}
