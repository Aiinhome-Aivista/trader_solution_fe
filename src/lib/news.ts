import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { DataKind, NewsItem } from '@/lib/market'

export const NEWS_CATEGORIES = [
  'All News',
  'Global Markets',
  'Stocks',
  'ETFs',
  'Forex',
  'Commodities',
  'Crypto',
  'Economy',
  'Central Banks',
  'Technology',
  'Banking & Finance',
  'Geopolitics',
] as const

export interface NewsArticle {
  providerArticleId: string
  headline: string
  summary: string | null
  contentUrl: string
  imageUrl: string | null
  videoUrl?: string | null
  publisher: string
  category: string
  relatedSymbols: string[]
  publishedAt: number
  source: string
  fetchedAt: number
}

export interface PaginatedNewsResponse {
  items: NewsArticle[]
  total: number
  page: number
  pageSize: number
  publishers: string[]
  sources: string[]
  dataKind: DataKind
  source: string
  asOf: number
}

export interface CompanyNewsResponse {
  symbol: string
  companyName: string
  exchange: string | null
  items: NewsArticle[]
  total: number
  page: number
  pageSize: number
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

export const useMarketNews = (params: {
  category?: string
  q?: string
  symbol?: string
  symbols?: string
  publisher?: string
  sort_by?: 'latest' | 'relevance'
  page?: number
  page_size?: number
}) =>
  useQuery({
    queryKey: ['market-news', params],
    queryFn: () => api.request<PaginatedNewsResponse>(`/news${buildQuery(params)}`),
    staleTime: 120_000,
    refetchInterval: 300_000,
  })

export const useCompanyNews = (
  symbol: string,
  params: {
    page?: number
    page_size?: number
  },
) =>
  useQuery({
    queryKey: ['company-news', symbol, params],
    queryFn: () => api.request<CompanyNewsResponse>(`/news/company/${encodeURIComponent(symbol)}${buildQuery(params)}`),
    enabled: symbol.trim().length > 0,
    staleTime: 120_000,
    refetchInterval: 300_000,
  })

export interface PreviewArticle {
  id: string
  headline: string
  summary: string | null
  contentUrl: string
  imageUrl: string | null
  videoUrl: string | null
  publisher: string
  category?: string
  relatedSymbols: string[]
  publishedAt: number
  source: string
}

export function toPreviewArticle(item: NewsItem | NewsArticle): PreviewArticle {
  if ('headline' in item) {
    return {
      id: item.providerArticleId || item.contentUrl,
      headline: item.headline,
      summary: item.summary,
      contentUrl: item.contentUrl,
      imageUrl: item.imageUrl,
      videoUrl: item.videoUrl ?? null,
      publisher: item.publisher,
      category: item.category,
      relatedSymbols: item.relatedSymbols ?? [],
      publishedAt: item.publishedAt,
      source: item.source,
    }
  }
  return {
    id: item.url,
    headline: item.title,
    summary: item.summary ?? null,
    contentUrl: item.url,
    imageUrl: item.imageUrl ?? null,
    videoUrl: item.videoUrl ?? null,
    publisher: item.source,
    relatedSymbols: item.relatedSymbols ?? [],
    publishedAt: item.publishedAt,
    source: item.source,
  }
}
