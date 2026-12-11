import FinancialChart from '@/components/financials/FinancialChart'
import FinancialMetricCard from '@/components/financials/FinancialMetricCard'
import { fmtFin, type FinancialSummaryResponse, type UnitScale } from '@/lib/fundamentals'

export type FinTab = 'Overview' | 'Income Statement' | 'Balance Sheet' | 'Cash Flow' | 'Financial Ratios'

export default function FinancialOverview({
  summary,
  unit,
  onNavigateTab,
}: {
  summary: FinancialSummaryResponse
  unit: UnitScale
  onNavigateTab: (tab: FinTab) => void
}) {
  const inc0 = summary.income[0]
  const bal0 = summary.balance[0]
  const cf0 = summary.cashflow[0]
  const rat0 = summary.ratios[0]
  const periodLabel = inc0 ? `${inc0.fiscalPeriod} ${inc0.fiscalYear}` : '—'

  const revChrono = [...summary.income].reverse().map((p) => ({
    label: `${p.fiscalPeriod} ${p.fiscalYear}`,
    revenue: p.totalRevenue,
    grossProfit: p.grossProfit,
    operatingIncome: p.operatingIncome,
    netIncome: p.netIncome,
    revGrowth: p.revenueGrowthPct,
  }))

  const cfChrono = [...summary.cashflow].reverse().map((p) => ({
    label: `${p.fiscalPeriod} ${p.fiscalYear}`,
    ocf: p.operatingCashFlow,
    fcf: p.freeCashFlow,
  }))

  const balChrono = [...summary.balance].reverse().map((p) => ({
    label: `${p.fiscalPeriod} ${p.fiscalYear}`,
    assets: p.totalAssets,
    liabilities: p.totalLiabilities,
  }))

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        <FinancialMetricCard label="Total Revenue" value={fmtFin(inc0?.totalRevenue, unit)} period={periodLabel} changePct={inc0?.revenueGrowthPct} kind="Reported" onClick={() => onNavigateTab('Income Statement')} />
        <FinancialMetricCard label="Revenue Growth" value={inc0?.revenueGrowthPct != null ? `${inc0.revenueGrowthPct.toFixed(2)}%` : '—'} period={periodLabel} kind="Calculated" onClick={() => onNavigateTab('Income Statement')} />
        <FinancialMetricCard label="Gross Profit" value={fmtFin(inc0?.grossProfit, unit)} period={periodLabel} changePct={inc0?.grossProfitGrowthPct} kind="Reported" onClick={() => onNavigateTab('Income Statement')} />
        <FinancialMetricCard label="Operating Income" value={fmtFin(inc0?.operatingIncome, unit)} period={periodLabel} changePct={inc0?.operatingIncomeGrowthPct} kind="Reported" onClick={() => onNavigateTab('Income Statement')} />
        <FinancialMetricCard label="Net Income" value={fmtFin(inc0?.netIncome, unit)} period={periodLabel} changePct={inc0?.netIncomeGrowthPct} kind="Reported" onClick={() => onNavigateTab('Income Statement')} />
        <FinancialMetricCard label="Diluted EPS" value={fmtFin(inc0?.dilutedEps, unit, 2, false)} period={periodLabel} changePct={inc0?.epsGrowthPct} kind="Reported" onClick={() => onNavigateTab('Income Statement')} />
        <FinancialMetricCard label="Total Assets" value={fmtFin(bal0?.totalAssets, unit)} period={periodLabel} kind="Reported" onClick={() => onNavigateTab('Balance Sheet')} />
        <FinancialMetricCard label="Total Liabilities" value={fmtFin(bal0?.totalLiabilities, unit)} period={periodLabel} kind="Reported" onClick={() => onNavigateTab('Balance Sheet')} />
        <FinancialMetricCard label="Total Debt" value={fmtFin(bal0?.totalDebt, unit)} period={periodLabel} kind="Reported" onClick={() => onNavigateTab('Balance Sheet')} />
        <FinancialMetricCard label="Operating Cash Flow" value={fmtFin(cf0?.operatingCashFlow, unit)} period={periodLabel} kind="Reported" onClick={() => onNavigateTab('Cash Flow')} />
        <FinancialMetricCard label="Free Cash Flow" value={fmtFin(cf0?.freeCashFlow, unit)} period={periodLabel} kind="Calculated" onClick={() => onNavigateTab('Cash Flow')} />
        <FinancialMetricCard label="Return on Equity" value={rat0?.roe != null ? `${rat0.roe.toFixed(2)}%` : '—'} period={periodLabel} kind="Calculated" onClick={() => onNavigateTab('Financial Ratios')} />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <FinancialChart title="Revenue Growth (%)" data={revChrono} series={[{ key: 'revGrowth', label: 'YoY/QoQ %', color: 'cyan' }]} kind="bar" isPct onNavigate={() => onNavigateTab('Income Statement')} />
        <FinancialChart title="Gross Profit Trend" data={revChrono} series={[{ key: 'grossProfit', label: 'Gross Profit', color: 'accent' }]} kind="bar" unit={unit} onNavigate={() => onNavigateTab('Income Statement')} />
        <FinancialChart title="Operating Income Trend" data={revChrono} series={[{ key: 'operatingIncome', label: 'Operating Income', color: 'cyan' }]} kind="line" unit={unit} onNavigate={() => onNavigateTab('Income Statement')} />
        <FinancialChart title="Net Income Trend" data={revChrono} series={[{ key: 'netIncome', label: 'Net Income', color: 'up' }]} kind="bar" unit={unit} onNavigate={() => onNavigateTab('Income Statement')} />
        <FinancialChart
          title="Operating Cash Flow vs Free Cash Flow"
          data={cfChrono}
          series={[
            { key: 'ocf', label: 'Operating CF', color: 'cyan' },
            { key: 'fcf', label: 'Free CF', color: 'up' },
          ]}
          kind="bar"
          unit={unit}
          onNavigate={() => onNavigateTab('Cash Flow')}
        />
        <FinancialChart
          title="Total Assets vs Total Liabilities"
          data={balChrono}
          series={[
            { key: 'assets', label: 'Total Assets', color: 'accent' },
            { key: 'liabilities', label: 'Total Liabilities', color: 'down' },
          ]}
          kind="bar"
          unit={unit}
          onNavigate={() => onNavigateTab('Balance Sheet')}
        />
      </div>
    </div>
  )
}
