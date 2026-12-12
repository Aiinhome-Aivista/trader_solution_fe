import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

export type StatementKind = 'income' | 'balance' | 'cashflow'
export type PeriodKind = 'annual' | 'quarterly'
export type Availability = 'available' | 'partial' | 'unavailable'
export type DataKindLabel = 'reported' | 'calculated' | 'unavailable'
export type RowFmt = 'currency' | 'per_share' | 'shares' | 'percent'

export interface Meta {
  symbol: string
  period: PeriodKind
  currency: string | null
  source: string | null
  sources: string[]
  last_updated: string | null
  availability: Availability
  stale: boolean
  served_from: 'provider' | 'database' | 'cache' | 'none'
  message: string | null
  warnings: string[]
}
export interface PeriodMeta {
  period_end_date: string
  fiscal_year: number | null
  fiscal_period: string | null
  currency: string
  source: string
  reported_at: string | null
  fetched_at: string | null
}
export interface StatementRowData {
  key: string
  label: string
  section: string
  fmt: RowFmt
  is_total: boolean
  kind: DataKindLabel
  methodology?: string | null
  values: (number | null)[]
  notes?: (string | null)[]
}
export interface BalanceCheck { status: 'ok' | 'mismatch' | 'unavailable'; difference: number | null; detail: string }
export interface StatementData extends Meta {
  statement: StatementKind
  scale: 'units'
  page: number
  limit: number
  has_more: boolean
  periods: PeriodMeta[]
  rows: StatementRowData[]
  checks: BalanceCheck[]
}
export interface RatioCellData { value: number | null; kind: DataKindLabel; note: string | null; provider_value: number | null }
export interface RatioItemData {
  key: string
  label: string
  group: string
  fmt: 'percent' | 'ratio' | 'multiple' | 'currency' | 'per_share'
  description: string
  methodology: string
  market_dependent: boolean
  latest: RatioCellData
  values: RatioCellData[]
}
export interface RatiosData extends Meta {
  periods: PeriodMeta[]
  ratios: RatioItemData[]
  market: { price: number | null; market_cap: number | null; currency: string | null; source: string; as_of: string | null } | null
}
export interface SummaryMetricData {
  key: string
  label: string
  fmt: 'currency' | 'per_share' | 'percent' | 'ratio'
  value: number | null
  kind: DataKindLabel
  note: string | null
  period_end_date: string | null
  fiscal_year: number | null
  currency: string | null
  source: string | null
}
export interface SummaryData extends Meta { period_end_date: string | null; fiscal_year: number | null; metrics: SummaryMetricData[] }

const ENDPOINT: Record<StatementKind, string> = { income: 'income-statement', balance: 'balance-sheet', cashflow: 'cash-flow' }
const enc = encodeURIComponent
const STALE = 10 * 60_000

export const useStatement = (symbol: string, statement: StatementKind, period: PeriodKind, limit = 5, enabled = true) =>
  useQuery({
    queryKey: ['fin', 'statement', symbol, statement, period, limit],
    queryFn: () => api.request<StatementData>(`/fundamentals/${enc(symbol)}/${ENDPOINT[statement]}?period=${period}&limit=${limit}`),
    enabled: enabled && !!symbol,
    staleTime: STALE,
    retry: false,
  })

export const useRatios = (symbol: string, period: PeriodKind, limit = 5, enabled = true) =>
  useQuery({
    queryKey: ['fin', 'ratios', symbol, period, limit],
    queryFn: () => api.request<RatiosData>(`/fundamentals/${enc(symbol)}/ratios?period=${period}&limit=${limit}`),
    enabled: enabled && !!symbol,
    staleTime: STALE,
    retry: false,
  })

export const useSummary = (symbol: string, period: PeriodKind, enabled = true) =>
  useQuery({
    queryKey: ['fin', 'summary', symbol, period],
    queryFn: () => api.request<SummaryData>(`/fundamentals/${enc(symbol)}/summary?period=${period}`),
    enabled: enabled && !!symbol,
    staleTime: STALE,
    retry: false,
  })

// ---------------------------------------------------------------- formatting

export type Scale = 'units' | 'thousands' | 'millions' | 'billions'
const DIV: Record<Scale, number> = { units: 1, thousands: 1e3, millions: 1e6, billions: 1e9 }

/** One scale per table so columns are comparable: chosen from the largest currency figure shown. */
export function pickScale(rows: Pick<StatementRowData, 'fmt' | 'values'>[]): Scale {
  let max = 0
  for (const r of rows) if (r.fmt === 'currency') for (const v of r.values) if (v != null) max = Math.max(max, Math.abs(v))
  return max >= 1e7 ? 'millions' : max >= 1e4 ? 'thousands' : 'units'
}

export const scaleLabel = (s: Scale) => (s === 'units' ? 'units' : s)

const nf = (digits: number) => new Intl.NumberFormat('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })

/** Negative numbers always render as (1,234); null renders as an em dash — never as 0. */
export function fmtCell(v: number | null | undefined, fmt: RowFmt | 'ratio' | 'multiple', scale: Scale = 'units'): string {
  if (v == null || !Number.isFinite(v)) return '—'
  let body: string
  let neg = v < 0
  const a = Math.abs(v)
  switch (fmt) {
    case 'percent':
      body = `${nf(1).format(a * 100)}%`
      break
    case 'per_share':
      body = nf(2).format(a)
      break
    case 'shares':
      body = `${nf(2).format(a / 1e6)}M`
      break
    case 'ratio':
      body = nf(2).format(a)
      break
    case 'multiple':
      body = `${nf(2).format(a)}×`
      break
    default:
      body = nf(0).format(a / DIV[scale])
  }
  if (Number(body.replace(/[^0-9.]/g, '')) === 0) neg = false // "(0)" is noise
  return neg ? `(${body})` : body
}

export function fmtMoneyCompact(v: number | null | undefined, currency?: string | null): string {
  if (v == null || !Number.isFinite(v)) return '—'
  const s = Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(Math.abs(v))
  const body = `${currency ? `${currency} ` : ''}${s}`
  return v < 0 ? `(${body})` : body
}

export function periodLabel(p: PeriodMeta, period: PeriodKind): string {
  if (period === 'annual') return p.fiscal_year ? `FY ${p.fiscal_year}` : p.period_end_date.slice(0, 4)
  return p.fiscal_year && p.fiscal_period ? `${p.fiscal_period} ${p.fiscal_year}` : p.period_end_date
}

export const fmtDate = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : '—')
export const fmtStamp = (iso: string | null | undefined) => (iso ? new Date(iso.endsWith('Z') ? iso : `${iso}Z`).toLocaleString() : '—')

/** Chronological (oldest → newest) series for charts, from a statement row. */
export function seriesOf(data: StatementData | undefined, keys: Record<string, string>, period: PeriodKind) {
  if (!data) return []
  const rows = Object.fromEntries(data.rows.map((r) => [r.key, r]))
  return data.periods
    .map((p, i) => {
      const pt: Record<string, string | number | null> = { period: periodLabel(p, period) }
      for (const [out, key] of Object.entries(keys)) pt[out] = rows[key]?.values[i] ?? null
      return pt
    })
    .reverse()
}

export interface ProfileData {
  symbol: string
  company_name: string | null
  exchange: string | null
  industry: string | null
  sector: string | null
  country: string | null
  website: string | null
  currency: string | null
  market_cap: number | null
  description: string | null
  source: string | null
  last_updated: string | null
  availability: Availability
  stale: boolean
  served_from: string
  message: string | null
}

export const useProfile = (symbol: string, enabled = true) =>
  useQuery({
    queryKey: ['fin', 'profile', symbol],
    queryFn: () => api.request<ProfileData>(`/fundamentals/${enc(symbol)}/profile`),
    enabled: enabled && !!symbol,
    staleTime: 60 * 60_000,
    retry: false,
  })

export function metricText(m: SummaryMetricData): string {
  if (m.value == null) return 'Unavailable'
  if (m.fmt === 'currency') return fmtMoneyCompact(m.value, m.currency)
  if (m.fmt === 'per_share') return `${m.currency ? `${m.currency} ` : ''}${fmtCell(m.value, 'per_share')}`
  return fmtCell(m.value, m.fmt === 'ratio' ? 'ratio' : 'percent')
}

export const PERIOD_LIMIT: Record<PeriodKind, number> = { annual: 5, quarterly: 8 }
