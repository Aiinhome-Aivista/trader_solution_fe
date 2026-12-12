import type { RatiosData, StatementData, SummaryData } from '@/lib/financials'

const meta = {
  symbol: 'TST', currency: 'USD', source: 'fmp', sources: ['fmp'], last_updated: '2025-01-10T12:00:00', availability: 'available' as const,
  stale: false, served_from: 'provider' as const, message: null, warnings: [] as string[],
}
const periods = [
  { period_end_date: '2024-12-31', fiscal_year: 2024, fiscal_period: 'FY', currency: 'USD', source: 'fmp', reported_at: '2025-02-01', fetched_at: '2025-01-10T12:00:00' },
  { period_end_date: '2023-12-31', fiscal_year: 2023, fiscal_period: 'FY', currency: 'USD', source: 'fmp', reported_at: '2024-02-01', fetched_at: '2025-01-10T12:00:00' },
]

export const incomeFixture = (over: Partial<StatementData> = {}): StatementData => ({
  ...meta, period: 'annual', statement: 'income', scale: 'units', page: 1, limit: 5, has_more: false, periods, checks: [],
  rows: [
    { key: 'total_revenue', label: 'Total Revenue', section: 'Revenue', fmt: 'currency', is_total: true, kind: 'reported', values: [1_200_000_000, 1_000_000_000] },
    { key: 'cost_of_revenue', label: 'Cost of Revenue', section: 'Revenue', fmt: 'currency', is_total: false, kind: 'reported', values: [700_000_000, null] },
    { key: 'research_and_development', label: 'Research & Development', section: 'Operating Performance', fmt: 'currency', is_total: false, kind: 'reported', values: [null, null] },
    { key: 'net_income', label: 'Net Income', section: 'Profitability', fmt: 'currency', is_total: true, kind: 'reported', values: [-50_000_000, 150_000_000] },
    { key: 'eps_diluted', label: 'Diluted EPS', section: 'Per-Share Metrics', fmt: 'per_share', is_total: false, kind: 'reported', values: [2.24, 1.5] },
    { key: 'operating_margin', label: 'Operating Margin', section: 'Derived Metrics', fmt: 'percent', is_total: false, kind: 'calculated', methodology: 'Operating Income / Revenue', values: [0.25, 0.2], notes: [null, null] },
    { key: 'gross_margin', label: 'Gross Profit Margin', section: 'Derived Metrics', fmt: 'percent', is_total: false, kind: 'calculated', methodology: 'Gross Profit / Revenue', values: [0.4167, 0.4] },
  ],
  ...over,
})

export const balanceFixture = (): StatementData => ({
  ...incomeFixture(), statement: 'balance',
  rows: [{ key: 'total_assets', label: 'Total Assets', section: 'Non-Current Assets', fmt: 'currency', is_total: true, kind: 'reported', values: [2000, 1800] }],
  checks: [{ status: 'ok', difference: 0, detail: 'x' }, { status: 'mismatch', difference: 50, detail: 'Assets vs Liabilities + Equity' }],
})

export const ratiosFixture = (): RatiosData => ({
  ...meta, period: 'annual', periods,
  market: { price: 22.4, market_cap: 4.48e9, currency: 'USD', source: 'Yahoo Finance', as_of: null },
  ratios: [
    { key: 'gross_margin', label: 'Gross Profit Margin', group: 'Profitability', fmt: 'percent', description: 'Share of revenue left after direct costs.', methodology: 'Gross Profit / Revenue', market_dependent: false,
      latest: { value: 0.4167, kind: 'calculated', note: null, provider_value: 0.41 },
      values: [{ value: 0.4167, kind: 'calculated', note: null, provider_value: 0.41 }, { value: 0.4, kind: 'calculated', note: null, provider_value: null }] },
    { key: 'current_ratio', label: 'Current Ratio', group: 'Liquidity', fmt: 'ratio', description: 'Short-term coverage.', methodology: 'Current Assets / Current Liabilities', market_dependent: false,
      latest: { value: null, kind: 'unavailable', note: null, provider_value: null }, values: [{ value: null, kind: 'unavailable', note: null, provider_value: null }, { value: null, kind: 'unavailable', note: null, provider_value: null }] },
    { key: 'pe', label: 'Price-to-Earnings (P/E)', group: 'Valuation', fmt: 'multiple', description: 'Price per unit of earnings.', methodology: 'Price / EPS', market_dependent: true,
      latest: { value: 10, kind: 'calculated', note: 'Latest fiscal year', provider_value: null },
      values: [{ value: 10, kind: 'calculated', note: 'Latest fiscal year', provider_value: null }, { value: null, kind: 'unavailable', note: 'Needs the price at that date; shown for the latest period only', provider_value: null }] },
  ],
})

export const summaryFixture = (): SummaryData => ({
  ...meta, period: 'annual', period_end_date: '2024-12-31', fiscal_year: 2024,
  metrics: [
    { key: 'revenue', label: 'Revenue', fmt: 'currency', value: 1.2e9, kind: 'reported', note: null, period_end_date: '2024-12-31', fiscal_year: 2024, currency: 'USD', source: 'fmp' },
    { key: 'revenue_growth', label: 'Revenue Growth (YoY)', fmt: 'percent', value: 0.2, kind: 'calculated', note: null, period_end_date: '2024-12-31', fiscal_year: 2024, currency: 'USD', source: 'fmp' },
    { key: 'free_cash_flow', label: 'Free Cash Flow', fmt: 'currency', value: null, kind: 'unavailable', note: null, period_end_date: null, fiscal_year: null, currency: null, source: null },
  ],
})
