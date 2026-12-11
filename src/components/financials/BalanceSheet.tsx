import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import FinancialDataBadge from '@/components/financials/FinancialDataBadge'
import FinancialStatementTable, { type StatementSection } from '@/components/financials/FinancialStatementTable'
import { Card, CardHeader, EmptyState } from '@/components/ui/primitives'
import type { BalanceSheetPeriod, UnitScale } from '@/lib/fundamentals'

const SECTIONS: StatementSection<BalanceSheetPeriod>[] = [
  {
    id: 'currAssets',
    title: 'Current Assets',
    rows: [
      { id: 'cash', label: 'Cash & Cash Equivalents', getValue: (p) => p.cashAndEquivalents },
      { id: 'sti', label: 'Short-Term Investments', getValue: (p) => p.shortTermInvestments },
      { id: 'ar', label: 'Accounts Receivable', getValue: (p) => p.accountsReceivable },
      { id: 'inv', label: 'Inventory', getValue: (p) => p.inventory },
      { id: 'otherCa', label: 'Other Current Assets', getValue: (p) => p.otherCurrentAssets },
      { id: 'totalCa', label: 'Total Current Assets', getValue: (p) => p.totalCurrentAssets, isSubtotal: true },
    ],
  },
  {
    id: 'nonCurrAssets',
    title: 'Non-Current Assets',
    rows: [
      { id: 'ppe', label: 'Property, Plant & Equipment', getValue: (p) => p.propertyPlantEquipment },
      { id: 'goodwill', label: 'Goodwill', getValue: (p) => p.goodwill },
      { id: 'intangibles', label: 'Intangible Assets', getValue: (p) => p.intangibleAssets },
      { id: 'lti', label: 'Long-Term Investments', getValue: (p) => p.longTermInvestments },
      { id: 'otherNca', label: 'Other Non-Current Assets', getValue: (p) => p.otherNonCurrentAssets },
      { id: 'totalNca', label: 'Total Non-Current Assets', getValue: (p) => p.totalNonCurrentAssets, isSubtotal: true },
      { id: 'totalAssets', label: 'Total Assets', getValue: (p) => p.totalAssets, isTotal: true },
    ],
  },
  {
    id: 'currLiab',
    title: 'Current Liabilities',
    rows: [
      { id: 'ap', label: 'Accounts Payable', getValue: (p) => p.accountsPayable },
      { id: 'stDebt', label: 'Short-Term Debt', getValue: (p) => p.shortTermDebt },
      { id: 'currLtDebt', label: 'Current Portion of LT Debt', getValue: (p) => p.currentPortionLongTermDebt },
      { id: 'otherCl', label: 'Other Current Liabilities', getValue: (p) => p.otherCurrentLiabilities },
      { id: 'totalCl', label: 'Total Current Liabilities', getValue: (p) => p.totalCurrentLiabilities, isSubtotal: true },
    ],
  },
  {
    id: 'nonCurrLiab',
    title: 'Non-Current Liabilities',
    rows: [
      { id: 'ltDebt', label: 'Long-Term Debt', getValue: (p) => p.longTermDebt },
      { id: 'dtl', label: 'Deferred Tax Liabilities', getValue: (p) => p.deferredTaxLiabilities },
      { id: 'otherNcl', label: 'Other Non-Current Liabilities', getValue: (p) => p.otherNonCurrentLiabilities },
      { id: 'totalNcl', label: 'Total Non-Current Liabilities', getValue: (p) => p.totalNonCurrentLiabilities, isSubtotal: true },
      { id: 'totalLiab', label: 'Total Liabilities', getValue: (p) => p.totalLiabilities, isTotal: true },
    ],
  },
  {
    id: 'equity',
    title: "Shareholders' Equity",
    rows: [
      { id: 'commonStock', label: 'Common Stock', getValue: (p) => p.commonStock },
      { id: 'retainedEarnings', label: 'Retained Earnings', getValue: (p) => p.retainedEarnings },
      { id: 'apic', label: 'Additional Paid-In Capital', getValue: (p) => p.additionalPaidInCapital },
      { id: 'treasury', label: 'Treasury Stock', getValue: (p) => p.treasuryStock },
      { id: 'otherEq', label: 'Other Equity', getValue: (p) => p.otherEquity },
      { id: 'totalEquity', label: "Total Shareholders' Equity", getValue: (p) => p.totalEquity, isTotal: true },
    ],
  },
  {
    id: 'metrics',
    title: 'Additional Balance Sheet Metrics (Calculated)',
    rows: [
      { id: 'wc', label: 'Working Capital', getValue: (p) => p.workingCapital },
      { id: 'netDebt', label: 'Net Debt', getValue: (p) => p.netDebt },
      { id: 'bookValue', label: 'Book Value', getValue: (p) => p.bookValue },
      { id: 'dte', label: 'Debt-to-Equity', getValue: (p) => p.debtToEquity, unscaled: true },
      { id: 'cr', label: 'Current Ratio', getValue: (p) => p.currentRatio, unscaled: true },
    ],
  },
]

export default function BalanceSheet({
  periods,
  unit,
  currency,
  source,
  fetchedAt,
}: {
  periods: BalanceSheetPeriod[]
  unit: UnitScale
  currency?: string | null
  source: string
  fetchedAt: number
}) {
  const latest = periods[0]
  return (
    <div className="space-y-3">
      {latest && latest.accountingEquationValid !== null && (
        <div
          className={
            latest.accountingEquationValid
              ? 'flex items-center gap-2 rounded border border-up/40 bg-up/10 px-3 py-2 text-xs text-up'
              : 'flex items-center gap-2 rounded border border-warn/40 bg-warn/10 px-3 py-2 text-xs text-warn'
          }
        >
          {latest.accountingEquationValid ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
          <span>
            {latest.accountingEquationValid
              ? `Accounting equation validated for ${latest.fiscalPeriod} ${latest.fiscalYear}: Total Assets = Total Liabilities + Shareholders' Equity.`
              : `Accounting equation variance detected for ${latest.fiscalPeriod} ${latest.fiscalYear} (likely minority interest or unmapped line items).`}
          </span>
        </div>
      )}

      <Card>
        <CardHeader
          title="Balance Sheet"
          right={<FinancialDataBadge kind="Reported" source={source} currency={currency} fetchedAt={fetchedAt} />}
        />
        {periods.length === 0 ? (
          <EmptyState title="No balance sheet periods available" hint="Try switching between Annual and Quarterly or selecting another company." />
        ) : (
          <FinancialStatementTable periods={periods} sections={SECTIONS} unit={unit} currency={currency} />
        )}
      </Card>
    </div>
  )
}
