import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

export type PeriodType = 'annual' | 'quarterly'
export type UnitScale = 'units' | 'thousands' | 'millions' | 'billions'

export const UNIT_DIVISOR: Record<UnitScale, number> = {
  units: 1,
  thousands: 1e3,
  millions: 1e6,
  billions: 1e9,
}

export const UNIT_LABEL: Record<UnitScale, string> = {
  units: 'Units',
  thousands: 'Thousands (K)',
  millions: 'Millions (M)',
  billions: 'Billions (B)',
}

export function fmtFin(val: number | null | undefined, unit: UnitScale = 'millions', decimals = 2, scale = true): string {
  if (val == null || Number.isNaN(val)) return '—'
  const v = scale ? val / UNIT_DIVISOR[unit] : val
  const abs = Math.abs(v).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  return v < 0 ? `(${abs})` : abs
}

export interface CompanyProfile {
  symbol: string
  companyName: string
  sector: string | null
  industry: string | null
  country: string | null
  exchange: string | null
  currency: string | null
  website: string | null
  description: string | null
  marketCap: number | null
  price: number | null
  source: string
  updatedAt: number
}

export interface IncomeStatementPeriod {
  periodEndDate: string
  fiscalYear: number
  fiscalPeriod: string
  currency: string | null
  reportedAt: string | null
  source: string
  fetchedAt: number
  totalRevenue: number | null
  operatingRevenue: number | null
  costOfRevenue: number | null
  grossProfit: number | null
  researchAndDevelopment: number | null
  sellingGeneralAndAdmin: number | null
  otherOperatingExpenses: number | null
  totalOperatingExpenses: number | null
  operatingIncome: number | null
  ebitda: number | null
  depreciationAndAmortization: number | null
  ebit: number | null
  interestExpense: number | null
  incomeBeforeTax: number | null
  incomeTaxExpense: number | null
  netIncome: number | null
  netIncomeCommon: number | null
  basicEps: number | null
  dilutedEps: number | null
  basicShares: number | null
  dilutedShares: number | null
  revenueGrowthPct: number | null
  grossProfitGrowthPct: number | null
  operatingIncomeGrowthPct: number | null
  netIncomeGrowthPct: number | null
  epsGrowthPct: number | null
}

export interface BalanceSheetPeriod {
  periodEndDate: string
  fiscalYear: number
  fiscalPeriod: string
  currency: string | null
  reportedAt: string | null
  source: string
  fetchedAt: number
  cashAndEquivalents: number | null
  shortTermInvestments: number | null
  accountsReceivable: number | null
  inventory: number | null
  otherCurrentAssets: number | null
  totalCurrentAssets: number | null
  propertyPlantEquipment: number | null
  goodwill: number | null
  intangibleAssets: number | null
  longTermInvestments: number | null
  otherNonCurrentAssets: number | null
  totalNonCurrentAssets: number | null
  totalAssets: number | null
  accountsPayable: number | null
  shortTermDebt: number | null
  currentPortionLongTermDebt: number | null
  otherCurrentLiabilities: number | null
  totalCurrentLiabilities: number | null
  longTermDebt: number | null
  deferredTaxLiabilities: number | null
  otherNonCurrentLiabilities: number | null
  totalNonCurrentLiabilities: number | null
  totalLiabilities: number | null
  commonStock: number | null
  retainedEarnings: number | null
  additionalPaidInCapital: number | null
  treasuryStock: number | null
  otherEquity: number | null
  totalEquity: number | null
  totalDebt: number | null
  workingCapital: number | null
  netDebt: number | null
  bookValue: number | null
  debtToEquity: number | null
  currentRatio: number | null
  accountingEquationValid: boolean | null
  equationDiff: number | null
}

export interface CashFlowPeriod {
  periodEndDate: string
  fiscalYear: number
  fiscalPeriod: string
  currency: string | null
  reportedAt: string | null
  source: string
  fetchedAt: number
  netIncome: number | null
  depreciationAndAmortization: number | null
  stockBasedCompensation: number | null
  deferredTaxes: number | null
  changesInWorkingCapital: number | null
  otherOperatingActivities: number | null
  operatingCashFlow: number | null
  capitalExpenditures: number | null
  acquisitions: number | null
  investmentsPurchased: number | null
  investmentsSold: number | null
  otherInvestingActivities: number | null
  investingCashFlow: number | null
  debtIssued: number | null
  debtRepaid: number | null
  stockIssued: number | null
  stockRepurchased: number | null
  dividendsPaid: number | null
  otherFinancingActivities: number | null
  financingCashFlow: number | null
  beginningCash: number | null
  netChangeInCash: number | null
  endingCash: number | null
  freeCashFlow: number | null
}

export interface FinancialRatioPeriod {
  periodEndDate: string
  fiscalYear: number
  fiscalPeriod: string
  currency: string | null
  source: string
  fetchedAt: number
  grossMargin: number | null
  operatingMargin: number | null
  netMargin: number | null
  roa: number | null
  roe: number | null
  roic: number | null
  currentRatio: number | null
  quickRatio: number | null
  cashRatio: number | null
  debtToEquity: number | null
  debtToAssets: number | null
  netDebtToEbitda: number | null
  interestCoverage: number | null
  assetTurnover: number | null
  inventoryTurnover: number | null
  receivablesTurnover: number | null
  eps: number | null
  bookValuePerShare: number | null
  peRatio: number | null
  pbRatio: number | null
  psRatio: number | null
  enterpriseValue: number | null
  evToEbitda: number | null
  fcfYield: number | null
}

export interface FinancialStatementResponse<T> {
  symbol: string
  companyName: string
  statementType: 'income' | 'balance' | 'cashflow'
  periodType: PeriodType
  currency: string | null
  periods: T[]
  source: string
  fetchedAt: number
  available: boolean
  stale: boolean
}

export interface FinancialRatiosResponse {
  symbol: string
  companyName: string
  periodType: PeriodType
  currency: string | null
  periods: FinancialRatioPeriod[]
  source: string
  fetchedAt: number
  available: boolean
}

export interface FinancialSummaryResponse {
  profile: CompanyProfile
  periodType: PeriodType
  income: IncomeStatementPeriod[]
  balance: BalanceSheetPeriod[]
  cashflow: CashFlowPeriod[]
  ratios: FinancialRatioPeriod[]
  source: string
  fetchedAt: number
}

export const useFinancialSummary = (symbol: string, period: PeriodType) =>
  useQuery({
    queryKey: ['fin-summary', symbol, period],
    queryFn: () => api.request<FinancialSummaryResponse>(`/fundamentals/${encodeURIComponent(symbol)}/summary?period=${period}&limit=5`),
    enabled: symbol.trim().length > 0,
    staleTime: 600_000,
  })

export const useFinancialStatement = <T,>(symbol: string, statement: 'income' | 'balance' | 'cashflow', period: PeriodType, enabled = true) =>
  useQuery({
    queryKey: ['fin-stmt', symbol, statement, period],
    queryFn: () =>
      api.request<FinancialStatementResponse<T>>(
        `/fundamentals/${encodeURIComponent(symbol)}/financials?statement=${statement}&period=${period}&limit=8`,
      ),
    enabled: enabled && symbol.trim().length > 0,
    staleTime: 600_000,
  })

export const useFinancialRatios = (symbol: string, period: PeriodType, enabled = true) =>
  useQuery({
    queryKey: ['fin-ratios', symbol, period],
    queryFn: () => api.request<FinancialRatiosResponse>(`/fundamentals/${encodeURIComponent(symbol)}/ratios?period=${period}&limit=8`),
    enabled: enabled && symbol.trim().length > 0,
    staleTime: 600_000,
  })

export const SUPPORTED_CURRENCIES = [
  'USD', 'INR', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'HKD', 'SGD',
  'KRW', 'BRL', 'AED', 'SAR', 'SEK', 'NOK', 'DKK', 'NZD', 'ZAR', 'MXN', 'TWD',
] as const

export interface FxRateResponse {
  fromCurrency: string
  toCurrency: string
  rate: number
  source: string
  fetchedAt: number
}

export const useFxRate = (fromCurrency: string | null | undefined, toCurrency: string | null | undefined) => {
  const src = fromCurrency?.trim().toUpperCase() ?? ''
  const dst = toCurrency?.trim().toUpperCase() ?? ''
  return useQuery({
    queryKey: ['fx-rate', src, dst],
    queryFn: () => api.request<FxRateResponse>(`/fundamentals/fx-rate?from_currency=${encodeURIComponent(src)}&to_currency=${encodeURIComponent(dst)}`),
    enabled: src.length === 3 && dst.length === 3 && src !== dst,
    staleTime: 900_000,
    retry: 1,
  })
}

function scaleMonetary<T extends { currency?: string | null }>(item: T, keys: readonly (keyof T)[], rate: number, currency: string): T {
  const out = { ...item, currency }
  for (const k of keys) {
    const v = item[k]
    if (typeof v === 'number') (out as Record<string, unknown>)[k as string] = v * rate
  }
  return out
}

const INCOME_MONETARY_KEYS = [
  'totalRevenue', 'operatingRevenue', 'costOfRevenue', 'grossProfit',
  'researchAndDevelopment', 'sellingGeneralAndAdmin', 'otherOperatingExpenses', 'totalOperatingExpenses',
  'operatingIncome', 'ebitda', 'depreciationAndAmortization', 'ebit', 'interestExpense',
  'incomeBeforeTax', 'incomeTaxExpense', 'netIncome', 'netIncomeCommon', 'basicEps', 'dilutedEps',
] as const

const BALANCE_MONETARY_KEYS = [
  'cashAndEquivalents', 'shortTermInvestments', 'accountsReceivable', 'inventory', 'otherCurrentAssets', 'totalCurrentAssets',
  'propertyPlantEquipment', 'goodwill', 'intangibleAssets', 'longTermInvestments', 'otherNonCurrentAssets', 'totalNonCurrentAssets', 'totalAssets',
  'accountsPayable', 'shortTermDebt', 'currentPortionLongTermDebt', 'otherCurrentLiabilities', 'totalCurrentLiabilities',
  'longTermDebt', 'deferredTaxLiabilities', 'otherNonCurrentLiabilities', 'totalNonCurrentLiabilities', 'totalLiabilities',
  'commonStock', 'retainedEarnings', 'additionalPaidInCapital', 'treasuryStock', 'otherEquity', 'totalEquity',
  'totalDebt', 'workingCapital', 'netDebt', 'bookValue', 'equationDiff',
] as const

const CASHFLOW_MONETARY_KEYS = [
  'netIncome', 'depreciationAndAmortization', 'stockBasedCompensation', 'deferredTaxes', 'changesInWorkingCapital', 'otherOperatingActivities', 'operatingCashFlow',
  'capitalExpenditures', 'acquisitions', 'investmentsPurchased', 'investmentsSold', 'otherInvestingActivities', 'investingCashFlow',
  'debtIssued', 'debtRepaid', 'stockIssued', 'stockRepurchased', 'dividendsPaid', 'otherFinancingActivities', 'financingCashFlow',
  'beginningCash', 'netChangeInCash', 'endingCash', 'freeCashFlow',
] as const

const RATIO_MONETARY_KEYS = ['eps', 'bookValuePerShare', 'enterpriseValue'] as const

export const convertIncomePeriods = (rows: IncomeStatementPeriod[], rate: number, currency: string) =>
  rate === 1 ? rows : rows.map((r) => scaleMonetary(r, INCOME_MONETARY_KEYS, rate, currency))

export const convertBalancePeriods = (rows: BalanceSheetPeriod[], rate: number, currency: string) =>
  rate === 1 ? rows : rows.map((r) => scaleMonetary(r, BALANCE_MONETARY_KEYS, rate, currency))

export const convertCashFlowPeriods = (rows: CashFlowPeriod[], rate: number, currency: string) =>
  rate === 1 ? rows : rows.map((r) => scaleMonetary(r, CASHFLOW_MONETARY_KEYS, rate, currency))

export const convertRatioPeriods = (rows: FinancialRatioPeriod[], rate: number, currency: string) =>
  rate === 1 ? rows : rows.map((r) => scaleMonetary(r, RATIO_MONETARY_KEYS, rate, currency))

export function convertSummaryCurrency(summary: FinancialSummaryResponse, rate: number, currency: string): FinancialSummaryResponse {
  if (rate === 1) return summary
  return {
    ...summary,
    profile: scaleMonetary(summary.profile, ['marketCap', 'price'], rate, currency),
    income: convertIncomePeriods(summary.income, rate, currency),
    balance: convertBalancePeriods(summary.balance, rate, currency),
    cashflow: convertCashFlowPeriods(summary.cashflow, rate, currency),
    ratios: convertRatioPeriods(summary.ratios, rate, currency),
  }
}
