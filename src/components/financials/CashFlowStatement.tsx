import FinancialChart from '@/components/financials/FinancialChart'
import FinancialDataBadge from '@/components/financials/FinancialDataBadge'
import FinancialStatementTable, { type StatementSection } from '@/components/financials/FinancialStatementTable'
import { Card, CardHeader, EmptyState } from '@/components/ui/primitives'
import type { CashFlowPeriod, UnitScale } from '@/lib/fundamentals'

const SECTIONS: StatementSection<CashFlowPeriod>[] = [
  {
    id: 'operating',
    title: 'Operating Activities',
    rows: [
      { id: 'ni', label: 'Net Income', getValue: (p) => p.netIncome },
      { id: 'da', label: 'Depreciation & Amortization', getValue: (p) => p.depreciationAndAmortization },
      { id: 'sbc', label: 'Stock-Based Compensation', getValue: (p) => p.stockBasedCompensation },
      { id: 'dt', label: 'Deferred Taxes', getValue: (p) => p.deferredTaxes },
      { id: 'wc', label: 'Changes in Working Capital', getValue: (p) => p.changesInWorkingCapital },
      { id: 'otherOp', label: 'Other Operating Adjustments', getValue: (p) => p.otherOperatingActivities },
      { id: 'ocf', label: 'Net Cash from Operating Activities', getValue: (p) => p.operatingCashFlow, isTotal: true },
    ],
  },
  {
    id: 'investing',
    title: 'Investing Activities',
    rows: [
      { id: 'capex', label: 'Capital Expenditures', getValue: (p) => p.capitalExpenditures },
      { id: 'acq', label: 'Acquisitions', getValue: (p) => p.acquisitions },
      { id: 'invPurch', label: 'Investments Purchased', getValue: (p) => p.investmentsPurchased },
      { id: 'invSold', label: 'Investments Sold', getValue: (p) => p.investmentsSold },
      { id: 'otherInv', label: 'Other Investing Activities', getValue: (p) => p.otherInvestingActivities },
      { id: 'icf', label: 'Net Cash from Investing Activities', getValue: (p) => p.investingCashFlow, isTotal: true },
    ],
  },
  {
    id: 'financing',
    title: 'Financing Activities',
    rows: [
      { id: 'debtIss', label: 'Debt Issued / Net Borrowings', getValue: (p) => p.debtIssued },
      { id: 'debtRep', label: 'Debt Repaid', getValue: (p) => p.debtRepaid },
      { id: 'stockIss', label: 'Stock Issuance', getValue: (p) => p.stockIssued },
      { id: 'stockRep', label: 'Stock Repurchases', getValue: (p) => p.stockRepurchased },
      { id: 'divPaid', label: 'Dividends Paid', getValue: (p) => p.dividendsPaid },
      { id: 'otherFin', label: 'Other Financing Activities', getValue: (p) => p.otherFinancingActivities },
      { id: 'fcfFin', label: 'Net Cash from Financing Activities', getValue: (p) => p.financingCashFlow, isTotal: true },
    ],
  },
  {
    id: 'cashPos',
    title: 'Cash Position & Free Cash Flow',
    rows: [
      { id: 'begCash', label: 'Beginning Cash Balance', getValue: (p) => p.beginningCash },
      { id: 'netChg', label: 'Net Change in Cash', getValue: (p) => p.netChangeInCash, isSubtotal: true },
      { id: 'endCash', label: 'Ending Cash Balance', getValue: (p) => p.endingCash },
      { id: 'fcf', label: 'Free Cash Flow (OCF − |CapEx|)', getValue: (p) => p.freeCashFlow, isTotal: true },
    ],
  },
]

export default function CashFlowStatement({
  periods,
  unit,
  currency,
  source,
  fetchedAt,
}: {
  periods: CashFlowPeriod[]
  unit: UnitScale
  currency?: string | null
  source: string
  fetchedAt: number
}) {
  const chrono = [...periods].reverse().map((p) => ({
    label: `${p.fiscalPeriod} ${p.fiscalYear}`,
    ocf: p.operatingCashFlow,
    icf: p.investingCashFlow,
    fcfFin: p.financingCashFlow,
    fcf: p.freeCashFlow,
    capexAbs: p.capitalExpenditures != null ? Math.abs(p.capitalExpenditures) : null,
  }))

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Cash Flow Statement"
          right={<FinancialDataBadge kind="Reported" source={source} currency={currency} fetchedAt={fetchedAt} />}
        />
        {periods.length === 0 ? (
          <EmptyState title="No cash flow periods available" hint="Try switching between Annual and Quarterly or selecting another company." />
        ) : (
          <FinancialStatementTable periods={periods} sections={SECTIONS} unit={unit} currency={currency} />
        )}
      </Card>

      {chrono.length > 0 && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <FinancialChart title="Operating Cash Flow Trend" data={chrono} series={[{ key: 'ocf', label: 'Operating CF', color: 'cyan' }]} kind="bar" unit={unit} />
          <FinancialChart title="Investing Cash Flow Trend" data={chrono} series={[{ key: 'icf', label: 'Investing CF', color: 'accent' }]} kind="bar" unit={unit} />
          <FinancialChart title="Financing Cash Flow Trend" data={chrono} series={[{ key: 'fcfFin', label: 'Financing CF', color: 'down' }]} kind="bar" unit={unit} />
          <FinancialChart title="Free Cash Flow Trend" data={chrono} series={[{ key: 'fcf', label: 'Free CF', color: 'up' }]} kind="bar" unit={unit} />
          <div className="lg:col-span-2">
            <FinancialChart
              title="Operating Cash Flow vs Capital Expenditure"
              data={chrono}
              series={[
                { key: 'ocf', label: 'Operating CF', color: 'cyan' },
                { key: 'capexAbs', label: 'CapEx (abs)', color: 'down' },
              ]}
              kind="bar"
              unit={unit}
            />
          </div>
        </div>
      )}

      <p className="text-[11px] text-muted">
        Methodology: Free Cash Flow is calculated as Operating Cash Flow − |Capital Expenditures| only when both upstream figures are reported.
      </p>
    </div>
  )
}
