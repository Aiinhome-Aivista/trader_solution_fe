import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { DataKind } from '@/lib/market'

export const ECONOMIC_CATEGORIES = [
  'GDP',
  'Inflation / CPI',
  'PPI',
  'Interest Rate Decisions',
  'Employment / NFP',
  'Unemployment Rate',
  'Retail Sales',
  'PMI',
  'Consumer Confidence',
  'Central Bank Speeches',
  'Trade Balance',
  'Manufacturing Data',
  'Housing Data',
] as const

/** Data-transparency block returned by every calendar endpoint. */
export interface Freshness {
  stale: boolean
  warning: string | null
  attributions: { provider: string; text: string; url: string }[]
  coverage: string | null
  lastSuccessfulSync: number | null
}

export interface EconomicEventItem {
  providerEventId: string
  eventName: string
  country: string
  region: string
  currency: string | null
  category: string
  impact: 'High' | 'Medium' | 'Low' | null
  eventDate: string
  eventTime: string
  timezone: string
  originalTimezone: string
  timestamp: number
  /** Source publishes the date only (e.g. central-bank meeting calendars); eventTime is empty. */
  allDay: boolean
  previousValue: string | null
  forecastValue: string | null
  actualValue: string | null
  unit: string | null
  description: string | null
  /** Page on the publisher's site the record came from. */
  sourceUrl?: string | null
  source: string
  fetchedAt: number
}

export interface PaginatedEconomicEventsResponse extends Freshness {
  items: EconomicEventItem[]
  total: number
  page: number
  pageSize: number
  countries: string[]
  regions: string[]
  currencies: string[]
  categories: string[]
  impacts: string[]
  providerConfigured: boolean
  dataKind: DataKind
  source: string
  asOf: number
}

function buildQuery(params: Record<string, string | number | boolean | undefined>) {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') qs.set(k, String(v))
  }
  const s = qs.toString()
  return s ? `?${s}` : ''
}

export const useEconomicEvents = (params: {
  q?: string
  country?: string
  currency?: string
  region?: string
  category?: string
  impact?: string
  from_date?: string
  to_date?: string
  tz?: string
  page?: number
  page_size?: number
}) =>
  useQuery({
    queryKey: ['economic-events', params],
    queryFn: () => api.request<PaginatedEconomicEventsResponse>(`/events/economic${buildQuery(params)}`),
    staleTime: 180_000,
    refetchInterval: 300_000,
  })

export interface EarningsEventItem {
  symbol: string
  companyName: string
  exchange: string | null
  country: string | null
  sector: string | null
  marketCap: number | null
  reportDate: string
  timing: string | null
  estimatedEps: number | null
  reportedEps: number | null
  epsSurprise: number | null
  epsSurprisePct: number | null
  estimatedRevenue: number | null
  reportedRevenue: number | null
  revenueSurprise: number | null
  revenueSurprisePct: number | null
  currency: string | null
  status: 'upcoming' | 'today' | 'reported'
  source: string
  fetchedAt: number
}

export interface PaginatedEarningsResponse extends Freshness {
  items: EarningsEventItem[]
  total: number
  page: number
  pageSize: number
  exchanges: string[]
  sectors: string[]
  timings: string[]
  providerConfigured: boolean
  dataKind: DataKind
  source: string
  asOf: number
}

export const useEarningsEvents = (params: {
  symbol?: string
  q?: string
  exchange?: string
  sector?: string
  timing?: string
  bucket?: 'all' | 'today' | 'upcoming' | 'past'
  min_market_cap?: number
  from_date?: string
  to_date?: string
  page?: number
  page_size?: number
}) =>
  useQuery({
    queryKey: ['earnings-events', params],
    queryFn: () => api.request<PaginatedEarningsResponse>(`/events/earnings${buildQuery(params)}`),
    staleTime: 180_000,
    refetchInterval: 300_000,
  })

export interface DividendEventItem {
  symbol: string
  companyName: string
  exchange: string | null
  country: string | null
  sector: string | null
  dividendAmount: number | null
  dividendYield: number | null
  trailingYield: number | null
  forwardYield: number | null
  exDividendDate: string
  recordDate: string | null
  paymentDate: string | null
  declarationDate: string | null
  frequency: string | null
  /** Original payment currency; never converted. */
  currency: string | null
  dividendType: string | null
  sourceUrl?: string | null
  status: 'upcoming' | 'today' | 'recent'
  source: string
  fetchedAt: number
}

export type DividendBucket = 'all' | 'upcoming' | 'today' | 'week' | 'recent' | 'announced' | 'payments' | 'historical'

export interface PaginatedDividendsResponse extends Freshness {
  items: DividendEventItem[]
  total: number
  page: number
  pageSize: number
  countries: string[]
  exchanges: string[]
  sectors: string[]
  dividendTypes: string[]
  dataKind: DataKind
  source: string
  asOf: number
}

export const useDividendEvents = (params: {
  symbol?: string
  q?: string
  country?: string
  exchange?: string
  sector?: string
  dividend_type?: string
  ex_date?: string
  payment_date?: string
  from_date?: string
  to_date?: string
  min_yield?: number
  max_yield?: number
  bucket?: DividendBucket
  sort_by?: 'exDividendDate' | 'paymentDate' | 'declarationDate' | 'dividendYield' | 'dividendAmount' | 'companyName' | 'symbol' | 'country'
  sort_dir?: 'asc' | 'desc'
  page?: number
  page_size?: number
}) =>
  useQuery({
    queryKey: ['dividend-events', params],
    queryFn: () => api.request<PaginatedDividendsResponse>(`/events/dividends${buildQuery(params)}`),
    staleTime: 180_000,
    refetchInterval: 300_000,
  })

export interface IpoEventItem {
  companyName: string
  description: string | null
  symbol: string | null
  exchange: string | null
  country: string | null
  industry: string | null
  expectedDate: string | null
  priceRange: string | null
  finalPrice: number | null
  sharesOffered: number | null
  dealSize: number | null
  status: string | null
  openDate: string | null
  closeDate: string | null
  listingDate: string | null
  priceBandLow: number | null
  priceBandHigh: number | null
  issueSizeCr: number | null
  lotSize: number | null
  subscriptionX: number | null
  listingGainPct: number | null
  /** UNOFFICIAL grey-market premium (INR). Never an exchange value. */
  gmp: number | null
  gmpPct: number | null
  gmpDisputed: boolean | null
  gmpClassification: 'unofficial' | null
  board: string | null
  /** Original filing / announcement. */
  sourceUrl?: string | null
  /** `regulatory_filing_detected` = discovered in a regulator filing (NOT a confirmed IPO). */
  recordType?: 'confirmed_ipo' | 'regulatory_filing_detected' | null
  pipelineStage?: string | null
  filingForm?: string | null
  filingDate?: string | null
  registrantId?: string | null
  sources: string[]
  source: string
  fetchedAt: number
}

export interface PaginatedIposResponse extends Freshness {
  items: IpoEventItem[]
  total: number
  page: number
  pageSize: number
  countries: string[]
  exchanges: string[]
  statuses: string[]
  industries: string[]
  providerConfigured: boolean
  dataKind: DataKind
  source: string
  asOf: number
}

export const useIpoEvents = (params: {
  q?: string
  symbol?: string
  sort_by?: 'expectedDate' | 'companyName' | 'status' | 'filingDate'
  sort_order?: 'asc' | 'desc'
  country?: string
  exchange?: string
  status?: string
  record_type?: 'confirmed_ipo' | 'regulatory_filing_detected'
  industry?: string
  from_date?: string
  to_date?: string
  page?: number
  page_size?: number
}) =>
  useQuery({
    queryKey: ['ipo-events', params],
    queryFn: () => api.request<PaginatedIposResponse>(`/events/ipos${buildQuery(params)}`),
    staleTime: 180_000,
    refetchInterval: 300_000,
  })

export interface CorporateActionItem {
  symbol: string
  companyName: string
  exchange: string | null
  country: string | null
  actionType: string
  announcementDate: string | null
  effectiveDate: string | null
  description: string | null
  status: string | null
  bucket: 'upcoming' | 'latest' | 'historical'
  source: string
  fetchedAt: number
}

export interface PaginatedCorporateActionsResponse {
  items: CorporateActionItem[]
  total: number
  page: number
  pageSize: number
  actionTypes: string[]
  countries: string[]
  exchanges: string[]
  dataKind: DataKind
  source: string
  asOf: number
}

export const useCorporateActions = (params: {
  symbol?: string
  q?: string
  action_type?: string
  country?: string
  exchange?: string
  bucket?: 'all' | 'upcoming' | 'latest' | 'historical'
  from_date?: string
  to_date?: string
  sort_by?: 'effectiveDate' | 'companyName' | 'actionType' | 'symbol'
  sort_dir?: 'asc' | 'desc'
  page?: number
  page_size?: number
}) =>
  useQuery({
    queryKey: ['corporate-actions', params],
    queryFn: () => api.request<PaginatedCorporateActionsResponse>(`/events/corporate-actions${buildQuery(params)}`),
    staleTime: 180_000,
    refetchInterval: 300_000,
  })

export type EventCategory = 'economic' | 'dividend' | 'ipo'

export interface CoverageCountry {
  countryCode: string
  country: string
  /** covered = records and fresh; stale = records but none current; supported_no_data = an enabled provider claims it, nothing stored; no_provider = no enabled provider. */
  status: 'covered' | 'stale' | 'supported_no_data' | 'no_provider'
  supportedBy: string[]
  returnedRecords: boolean
  fresh: boolean
  latestRecordDate: string | null
  records: number
  providers: string[]
  exchanges: string[]
}

export interface LicensingItem {
  provider: string
  classification: string
  enabled: boolean
  licence: string
  attributionRequired: boolean
  commercialUse: string
  redistribution: string
  authRequirement: string
  rateLimit: string
  sourceFormat: string
  disabledReason: string | null
}

export interface CoverageCategory {
  enabledProviders: string[]
  providerCount: number
  registeredProviders: number
  targetCountries: number
  supportedCountries: number
  coveredCountries: number
  freshCountries: number
  coveragePct: number
  freshPct: number
  lastRefresh: number | null
  missingCountries: string[]
  licensing: LicensingItem[]
  otherCountries: string[]
  targetExchanges: string[]
  coveredExchanges: string[]
  countries: CoverageCountry[]
}

export const useCoverage = (enabled = true) =>
  useQuery({
    enabled,
    queryKey: ['event-coverage'],
    queryFn: () => api.request<{ generatedAt: number; categories: Record<EventCategory, CoverageCategory> }>('/events/coverage'),
    staleTime: 300_000,
  })

export interface ProviderStatusItem {
  provider: string
  category: 'economic' | 'dividend' | 'ipo'
  classification: string
  enabled: boolean
  availability: 'available' | 'degraded' | 'unavailable' | 'disabled' | 'unknown'
  lastSuccessfulSync: number | null
  lastFailedSync: number | null
  latestError: string | null
  latestDataTimestamp: number | null
  coverage: string
  note: string
  refreshMinutes: number
  countries: string[]
  exchanges: string[]
  sourceFormat: string
  authRequirement: string
  licence: string
  attributionRequired: boolean
  commercialUse: string
  redistribution: string
  rateLimit: string
  homepage: string
  disabledReason: string | null
}

export const useProviderStatus = (enabled = true) =>
  useQuery({
    enabled,
    queryKey: ['event-provider-status'],
    queryFn: () => api.request<{ providers: ProviderStatusItem[]; generatedAt: number }>('/events/providers/status'),
    staleTime: 60_000,
    refetchInterval: 300_000,
  })
