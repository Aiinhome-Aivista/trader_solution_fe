import FinancialDataBadge from '@/components/financials/FinancialDataBadge'
import { Card, CardHeader, EmptyState } from '@/components/ui/primitives'
import type { FinancialRatioPeriod } from '@/lib/fundamentals'
import { fmtCompact } from '@/lib/utils'

interface RatioDef {
  label: string
  get: (r: FinancialRatioPeriod) => number | null
  suffix?: string
  compact?: boolean
  desc: string
  formula: string
}

interface RatioGroup {
  title: string
  items: RatioDef[]
}

const GROUPS: RatioGroup[] = [
  {
    title: 'Profitability Ratios',
    items: [
      { label: 'Gross Profit Margin', get: (r) => r.grossMargin, suffix: '%', desc: 'Share of revenue retained after direct cost of goods.', formula: 'Gross Profit / Total Revenue × 100' },
      { label: 'Operating Profit Margin', get: (r) => r.operatingMargin, suffix: '%', desc: 'Core operating profitability before interest and taxes.', formula: 'Operating Income / Total Revenue × 100' },
      { label: 'Net Profit Margin', get: (r) => r.netMargin, suffix: '%', desc: 'Bottom-line profit per unit of revenue.', formula: 'Net Income / Total Revenue × 100' },
      { label: 'Return on Assets (ROA)', get: (r) => r.roa, suffix: '%', desc: 'Efficiency at generating earnings from total assets.', formula: 'Net Income / Total Assets × 100' },
      { label: 'Return on Equity (ROE)', get: (r) => r.roe, suffix: '%', desc: 'Return generated on shareholders’ equity.', formula: 'Net Income / Shareholders’ Equity × 100' },
      { label: 'Return on Invested Capital (ROIC)', get: (r) => r.roic, suffix: '%', desc: 'Operating return on debt plus equity minus cash.', formula: 'Operating Income / (Equity + Debt − Cash) × 100' },
    ],
  },
  {
    title: 'Liquidity Ratios',
    items: [
      { label: 'Current Ratio', get: (r) => r.currentRatio, desc: 'Short-term obligations coverage using current assets.', formula: 'Current Assets / Current Liabilities' },
      { label: 'Quick Ratio', get: (r) => r.quickRatio, desc: 'Acid-test liquidity excluding inventory.', formula: '(Current Assets − Inventory) / Current Liabilities' },
      { label: 'Cash Ratio', get: (r) => r.cashRatio, desc: 'Immediate cash coverage of current liabilities.', formula: 'Cash & Equivalents / Current Liabilities' },
    ],
  },
  {
    title: 'Leverage Ratios',
    items: [
      { label: 'Debt-to-Equity', get: (r) => r.debtToEquity, desc: 'Financial leverage relative to equity capital.', formula: 'Total Debt / Shareholders’ Equity' },
      { label: 'Debt-to-Assets', get: (r) => r.debtToAssets, desc: 'Proportion of assets financed by liabilities.', formula: 'Total Liabilities / Total Assets' },
      { label: 'Net Debt / EBITDA', get: (r) => r.netDebtToEbitda, desc: 'Years of EBITDA required to pay off net debt.', formula: '(Total Debt − Cash) / EBITDA' },
      { label: 'Interest Coverage', get: (r) => r.interestCoverage, desc: 'Ability to service interest obligations from EBIT.', formula: 'EBIT / |Interest Expense|' },
    ],
  },
  {
    title: 'Efficiency Ratios',
    items: [
      { label: 'Asset Turnover', get: (r) => r.assetTurnover, desc: 'Revenue generated per unit of total assets.', formula: 'Total Revenue / Total Assets' },
      { label: 'Inventory Turnover', get: (r) => r.inventoryTurnover, desc: 'How many times inventory is sold and replaced.', formula: 'Cost of Revenue / Inventory' },
      { label: 'Receivables Turnover', get: (r) => r.receivablesTurnover, desc: 'Efficiency in collecting accounts receivable.', formula: 'Total Revenue / Accounts Receivable' },
    ],
  },
  {
    title: 'Valuation Metrics (Latest Price & Reported Fundamentals)',
    items: [
      { label: 'Earnings Per Share (EPS)', get: (r) => r.eps, desc: 'Diluted net income per share.', formula: 'Reported Diluted EPS' },
      { label: 'Book Value Per Share', get: (r) => r.bookValuePerShare, desc: 'Shareholders’ equity per diluted share.', formula: 'Total Equity / Diluted Shares' },
      { label: 'Price-to-Earnings (P/E)', get: (r) => r.peRatio, desc: 'Share price relative to diluted EPS.', formula: 'Current Price / Diluted EPS' },
      { label: 'Price-to-Book (P/B)', get: (r) => r.pbRatio, desc: 'Market cap relative to book equity.', formula: 'Market Cap / Shareholders’ Equity' },
      { label: 'Price-to-Sales (P/S)', get: (r) => r.psRatio, desc: 'Market cap relative to total revenue.', formula: 'Market Cap / Total Revenue' },
      { label: 'Enterprise Value (EV)', get: (r) => r.enterpriseValue, compact: true, desc: 'Total firm value including net debt.', formula: 'Market Cap + Net Debt' },
      { label: 'EV / EBITDA', get: (r) => r.evToEbitda, desc: 'Enterprise multiple vs operating cash earnings.', formula: 'Enterprise Value / EBITDA' },
      { label: 'Free Cash Flow Yield', get: (r) => r.fcfYield, suffix: '%', desc: 'Free cash flow relative to market capitalization.', formula: 'Free Cash Flow / Market Cap × 100' },
    ],
  },
]

function fmtRatio(val: number | null, suffix = '', compact = false) {
  if (val == null || Number.isNaN(val)) return '—'
  if (compact) return fmtCompact(val)
  return `${val.toFixed(2)}${suffix}`
}

export default function FinancialRatios({
  periods,
  currency,
  fetchedAt,
}: {
  periods: FinancialRatioPeriod[]
  currency?: string | null
  fetchedAt: number
}) {
  if (periods.length === 0) {
    return (
      <Card>
        <EmptyState title="No financial ratios available" hint="Insufficient financial statement inputs for this company or period." />
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {GROUPS.map((g) => (
        <Card key={g.title}>
          <CardHeader
            title={g.title}
            right={<FinancialDataBadge kind="Calculated" source="Statement Ratios" currency={currency} fetchedAt={fetchedAt} />}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase tracking-widest text-muted">
                  <th className="sticky left-0 z-10 min-w-52 bg-card px-3 py-1.5 text-left">Metric</th>
                  <th className="min-w-44 px-3 py-1.5 text-left">Methodology</th>
                  {periods.map((p) => (
                    <th key={p.periodEndDate} className="min-w-28 px-3 py-1.5 text-right whitespace-nowrap">
                      {p.fiscalPeriod} {p.fiscalYear}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {g.items.map((item) => (
                  <tr key={item.label} className="border-b border-line/50 transition-colors hover:bg-cyan/5">
                    <td className="sticky left-0 z-10 bg-card px-3 py-1.5">
                      <div className="font-medium text-fg">{item.label}</div>
                      <div className="text-[11px] text-muted">{item.desc}</div>
                    </td>
                    <td className="px-3 py-1.5 text-[11px] text-muted">{item.formula}</td>
                    {periods.map((p) => (
                      <td key={p.periodEndDate} className="num px-3 py-1.5 text-right whitespace-nowrap font-medium text-fg">
                        {fmtRatio(item.get(p), item.suffix, item.compact)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ))}
    </div>
  )
}
