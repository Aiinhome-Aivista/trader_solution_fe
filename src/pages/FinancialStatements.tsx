import { useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import BalanceSheet from '@/components/financials/BalanceSheet'
import CashFlowStatement from '@/components/financials/CashFlowStatement'
import FinancialHeader from '@/components/financials/FinancialHeader'
import FinancialOverview, { type FinTab } from '@/components/financials/FinancialOverview'
import FinancialPeriodSelector from '@/components/financials/FinancialPeriodSelector'
import FinancialRatios from '@/components/financials/FinancialRatios'
import IncomeStatement from '@/components/financials/IncomeStatement'
import { Button, Card, DataBadge, Skeleton, Tabs } from '@/components/ui/primitives'
import {
  convertBalancePeriods,
  convertCashFlowPeriods,
  convertIncomePeriods,
  convertRatioPeriods,
  convertSummaryCurrency,
  useFinancialRatios,
  useFinancialStatement,
  useFinancialSummary,
  useFxRate,
  type BalanceSheetPeriod,
  type CashFlowPeriod,
  type IncomeStatementPeriod,
  type PeriodType,
  type UnitScale,
} from '@/lib/fundamentals'

const FIN_TABS = ['Overview', 'Income Statement', 'Balance Sheet', 'Cash Flow', 'Financial Ratios'] as const

export default function FinancialStatements() {
  const { symbol: paramSym } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialSym = (paramSym ?? searchParams.get('symbol') ?? 'AAPL').toUpperCase()

  const [symbol, setSymbol] = useState(initialSym)
  const [tab, setTab] = useState<FinTab>('Overview')
  const [period, setPeriod] = useState<PeriodType>('annual')
  const [unit, setUnit] = useState<UnitScale>('millions')
  const [selectedCurrency, setSelectedCurrency] = useState<string | null>(null)

  const summaryQ = useFinancialSummary(symbol, period)
  const incomeQ = useFinancialStatement<IncomeStatementPeriod>(symbol, 'income', period, tab === 'Income Statement')
  const balanceQ = useFinancialStatement<BalanceSheetPeriod>(symbol, 'balance', period, tab === 'Balance Sheet')
  const cashflowQ = useFinancialStatement<CashFlowPeriod>(symbol, 'cashflow', period, tab === 'Cash Flow')
  const ratiosQ = useFinancialRatios(symbol, period, tab === 'Financial Ratios')

  const selectCompany = (next: string) => {
    const clean = next.trim().toUpperCase()
    if (!clean) return
    setSymbol(clean)
    setSelectedCurrency(null)
    setSearchParams({ symbol: clean })
  }

  const refreshActive = () => {
    summaryQ.refetch()
    if (tab === 'Income Statement') incomeQ.refetch()
    else if (tab === 'Balance Sheet') balanceQ.refetch()
    else if (tab === 'Cash Flow') cashflowQ.refetch()
    else if (tab === 'Financial Ratios') ratiosQ.refetch()
  }

  const profile = summaryQ.data?.profile
  const reportedCurrency = (profile?.currency ?? summaryQ.data?.income[0]?.currency ?? null)?.toUpperCase() ?? null
  const displayCurrency = selectedCurrency ?? reportedCurrency ?? 'USD'
  const fxQ = useFxRate(reportedCurrency, displayCurrency)
  const activeFxRate =
    reportedCurrency && displayCurrency !== reportedCurrency && fxQ.data?.rate ? fxQ.data.rate : 1
  const effectiveCurrency =
    activeFxRate !== 1 ? displayCurrency : (reportedCurrency ?? displayCurrency)

  const convertedSummary = useMemo(
    () => (summaryQ.data ? convertSummaryCurrency(summaryQ.data, activeFxRate, effectiveCurrency) : undefined),
    [summaryQ.data, activeFxRate, effectiveCurrency],
  )
  const convertedIncome = useMemo(
    () => (incomeQ.data ? convertIncomePeriods(incomeQ.data.periods, activeFxRate, effectiveCurrency) : undefined),
    [incomeQ.data, activeFxRate, effectiveCurrency],
  )
  const convertedBalance = useMemo(
    () => (balanceQ.data ? convertBalancePeriods(balanceQ.data.periods, activeFxRate, effectiveCurrency) : undefined),
    [balanceQ.data, activeFxRate, effectiveCurrency],
  )
  const convertedCashflow = useMemo(
    () => (cashflowQ.data ? convertCashFlowPeriods(cashflowQ.data.periods, activeFxRate, effectiveCurrency) : undefined),
    [cashflowQ.data, activeFxRate, effectiveCurrency],
  )
  const convertedRatios = useMemo(
    () => (ratiosQ.data ? convertRatioPeriods(ratiosQ.data.periods, activeFxRate, effectiveCurrency) : undefined),
    [ratiosQ.data, activeFxRate, effectiveCurrency],
  )

  const fetchedAt = summaryQ.data?.fetchedAt
  const asOfStr = fetchedAt ? new Date(fetchedAt * 1000).toLocaleString() : undefined

  const activeLoading =
    tab === 'Overview'
      ? summaryQ.isLoading
      : tab === 'Income Statement'
        ? incomeQ.isLoading
        : tab === 'Balance Sheet'
          ? balanceQ.isLoading
          : tab === 'Cash Flow'
            ? cashflowQ.isLoading
            : ratiosQ.isLoading

  const activeError =
    tab === 'Overview'
      ? summaryQ.error
      : tab === 'Income Statement'
        ? incomeQ.error
        : tab === 'Balance Sheet'
          ? balanceQ.error
          : tab === 'Cash Flow'
            ? cashflowQ.error
            : ratiosQ.error

  const activeFetching =
    summaryQ.isFetching || incomeQ.isFetching || balanceQ.isFetching || cashflowQ.isFetching || ratiosQ.isFetching

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-sm font-semibold uppercase tracking-widest">Financial Statements</h1>
          <p className="text-xs text-muted">
            Analyze company financial performance, profitability, assets, liabilities, cash flows, and financial ratios.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <FinancialPeriodSelector
            period={period}
            onPeriod={setPeriod}
            unit={unit}
            onUnit={setUnit}
            reportedCurrency={reportedCurrency}
            displayCurrency={displayCurrency}
            onCurrency={setSelectedCurrency}
            fxRate={fxQ.data?.rate}
            fxLoading={fxQ.isLoading}
            fxError={Boolean(fxQ.error)}
            onRefresh={refreshActive}
            isFetching={activeFetching}
          />
          <DataBadge kind="historical" source={summaryQ.data?.source ?? 'Yahoo Finance'} asOf={asOfStr} />
        </div>
      </div>

      <FinancialHeader symbol={symbol} profile={convertedSummary?.profile ?? profile} onSelectSymbol={selectCompany} />

      <Tabs tabs={FIN_TABS} value={tab} onChange={setTab} />

      {activeLoading ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-24" />)}
          </div>
          <Skeleton className="h-80" />
        </div>
      ) : activeError ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-down">Failed to load financial statements for {symbol}.</p>
          <p className="mt-1 text-xs text-muted">Check that the ticker is a supported publicly listed company and retry.</p>
          <Button type="button" variant="outline" size="sm" onClick={refreshActive} className="mt-3">Retry</Button>
        </Card>
      ) : (
        <>
          {tab === 'Overview' && convertedSummary && (
            <FinancialOverview summary={convertedSummary} unit={unit} onNavigateTab={setTab} />
          )}
          {tab === 'Income Statement' && incomeQ.data && convertedIncome && (
            <IncomeStatement
              periods={convertedIncome}
              unit={unit}
              currency={effectiveCurrency}
              source={incomeQ.data.source}
              fetchedAt={incomeQ.data.fetchedAt}
            />
          )}
          {tab === 'Balance Sheet' && balanceQ.data && convertedBalance && (
            <BalanceSheet
              periods={convertedBalance}
              unit={unit}
              currency={effectiveCurrency}
              source={balanceQ.data.source}
              fetchedAt={balanceQ.data.fetchedAt}
            />
          )}
          {tab === 'Cash Flow' && cashflowQ.data && convertedCashflow && (
            <CashFlowStatement
              periods={convertedCashflow}
              unit={unit}
              currency={effectiveCurrency}
              source={cashflowQ.data.source}
              fetchedAt={cashflowQ.data.fetchedAt}
            />
          )}
          {tab === 'Financial Ratios' && ratiosQ.data && convertedRatios && (
            <FinancialRatios
              periods={convertedRatios}
              currency={effectiveCurrency}
              fetchedAt={ratiosQ.data.fetchedAt}
            />
          )}
        </>
      )}
    </div>
  )
}
