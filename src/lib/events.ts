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
  previousValue: string | null
  forecastValue: string | null
  actualValue: string | null
  unit: string | null
  description: string | null
  source: string
  fetchedAt: number
}

export interface PaginatedEconomicEventsResponse {
  items: EconomicEventItem[]
  total: number
  page: number
  pageSize: number
  countries: string[]
  regions: string[]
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
  country?: string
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
