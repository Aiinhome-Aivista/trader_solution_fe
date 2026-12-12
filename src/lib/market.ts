import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

export type AssetClass = 'stocks' | 'etfs' | 'indices' | 'forex' | 'crypto' | 'futures' | 'options'
export type DataKind = 'live' | 'delayed' | 'historical' | 'demo'

export interface Quote {
  symbol: string
  name: string
  price: number
  prevClose: number
  change: number
  changePct: number
  volume: number
  dayHigh: number | null
  dayLow: number | null
  high52: number | null
  low52: number | null
  currency: string
  exchange: string
  asOf: number
  spark: number[]
  sector: string
}

export interface MarketInstrument {
  symbol: string
  name: string
  assetClass: AssetClass
  exchange: string | null
  country: string | null
  currency: string | null
  price: number | null
  prevClose: number | null
  change: number | null
  changePct: number | null
  volume: number | null
  dayHigh: number | null
  dayLow: number | null
  high52: number | null
  low52: number | null
  asOf: number | null
  dataKind: DataKind
  source: string
  sector: string | null
  category: string | null
  issuer: string | null
  expenseRatio: number | null
  aum: number | null
  indexType: string | null
  baseCurrency: string | null
  quoteCurrency: string | null
  bid: number | null
  ask: number | null
  spread: number | null
  coin: string | null
  marketCap: number | null
  underlying: string | null
  expiry: string | null
  contractSize: string | null
  strike: number | null
  optionType: 'call' | 'put' | null
  openInterest: number | null
  impliedVolatility: number | null
}

export interface PaginatedInstrumentsResponse {
  assetClass: AssetClass
  items: MarketInstrument[]
  total: number
  page: number
  pageSize: number
  dataKind: DataKind
  source: string
  asOf: number | null
  facets: Record<string, string[]>
}

export interface OptionContract {
  contractSymbol: string
  underlying: string
  optionType: 'call' | 'put'
  strike: number
  expiration: number
  expiryDate: string
  lastPrice: number | null
  change: number | null
  changePct: number | null
  bid: number | null
  ask: number | null
  volume: number | null
  openInterest: number | null
  impliedVolatility: number | null
  inTheMoney: boolean
}

export interface OptionsChainResponse {
  underlying: string
  underlyingName: string | null
  underlyingPrice: number | null
  currency: string | null
  exchange: string | null
  expirations: number[]
  selectedExpiration: number | null
  items: OptionContract[]
  total: number
  page: number
  pageSize: number
  dataKind: DataKind
  source: string
  asOf: number | null
}

export interface Candle {
  time: number // unix seconds
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface NewsItem {
  title: string
  url: string
  source: string
  publishedAt: number
  summary?: string | null
  imageUrl?: string | null
  videoUrl?: string | null
  relatedSymbols?: string[]
}

/** Tracked universe: Yahoo symbol -> sector. */
export const UNIVERSE: Record<string, string> = {
  AAPL: 'Technology', MSFT: 'Technology', NVDA: 'Technology', AVGO: 'Technology', ORCL: 'Technology',
  GOOGL: 'Communication', META: 'Communication', NFLX: 'Communication',
  AMZN: 'Consumer Cyclical', TSLA: 'Consumer Cyclical', HD: 'Consumer Cyclical',
  WMT: 'Consumer Defensive', COST: 'Consumer Defensive', KO: 'Consumer Defensive',
  JPM: 'Financials', V: 'Financials', BAC: 'Financials',
  UNH: 'Healthcare', LLY: 'Healthcare', JNJ: 'Healthcare',
  XOM: 'Energy', CVX: 'Energy',
  CAT: 'Industrials', GE: 'Industrials',
  LIN: 'Materials', NEE: 'Utilities', PLD: 'Real Estate',
}
export const SYMBOLS = Object.keys(UNIVERSE)

export const INDEX_SYMBOLS = [
  '^GSPC', '^IXIC', '^DJI', '^RUT', '^VIX', '^GSPTSE', '^BVSP', '^MXX',
  '^FTSE', '^GDAXI', '^FCHI', '^STOXX50E', '^AEX', '^IBEX', 'FTSEMIB.MI', '^SSMI',
  '^N225', '^HSI', '000001.SS', '^KS11', '^TWII', '^STI', '^NSEI', '^BSESN',
  '^AXJO', '^KLSE', '^JKSE', '^SET.BK', '^TASI.SR', '^J203.JO',
]

/** SPDR sector ETFs used as live sector proxies. */
export const SECTOR_ETFS: Record<string, string> = {
  XLK: 'Technology', XLE: 'Energy', XLB: 'Materials', XLV: 'Healthcare', XLU: 'Utilities',
  XLF: 'Financials', XLRE: 'Real Estate', XLI: 'Industrials', XLC: 'Communication',
  XLY: 'Consumer Cyclical', XLP: 'Consumer Defensive',
}

const REFRESH = 30_000

async function fetchQuotes(symbols: string[]): Promise<Quote[]> {
  const rows = await api.request<Omit<Quote, 'sector'>[]>(`/market/quotes?symbols=${encodeURIComponent(symbols.join(','))}`)
  return rows.map((r) => ({ ...r, sector: UNIVERSE[r.symbol] ?? SECTOR_ETFS[r.symbol] ?? '' }))
}

export const useQuotes = (symbols: string[]) =>
  useQuery({ queryKey: ['quotes', symbols.join(',')], queryFn: () => fetchQuotes(symbols), refetchInterval: REFRESH, staleTime: 15_000 })

function buildQuery(params: Record<string, string | number | undefined>) {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') qs.set(k, String(v))
  }
  const s = qs.toString()
  return s ? `?${s}` : ''
}

export const useMarketInstruments = (
  assetClass: Exclude<AssetClass, 'options'>,
  params: Record<string, string | number | undefined>,
) =>
  useQuery({
    queryKey: ['market-instruments', assetClass, params],
    queryFn: () => api.request<PaginatedInstrumentsResponse>(`/market/instruments/${assetClass}${buildQuery(params)}`),
    refetchInterval: REFRESH,
    staleTime: 15_000,
  })

export const useOptionsChain = (params: Record<string, string | number | undefined>) =>
  useQuery({
    queryKey: ['market-options', params],
    queryFn: () => api.request<OptionsChainResponse>(`/market/options${buildQuery(params)}`),
    refetchInterval: REFRESH,
    staleTime: 15_000,
  })

export const useOptionUnderlyings = () =>
  useQuery({
    queryKey: ['market-options-underlyings'],
    queryFn: () => api.request<string[]>('/market/options/underlyings'),
    staleTime: 300_000,
  })

export const useInstrumentDetail = (symbol: string) =>
  useQuery({
    queryKey: ['market-instrument', symbol],
    queryFn: () => api.request<MarketInstrument>(`/market/instrument/${encodeURIComponent(symbol)}`),
    enabled: symbol.trim().length > 0,
    refetchInterval: REFRESH,
    staleTime: 15_000,
  })

export const useCandles = (symbol: string, tf: string) =>
  useQuery({
    queryKey: ['candles', symbol, tf],
    queryFn: () => api.request<Candle[]>(`/market/candles?symbol=${encodeURIComponent(symbol)}&tf=${tf}`),
    enabled: symbol.trim().length > 0,
  })

export const useNews = (symbols?: string) =>
  useQuery({
    queryKey: ['news', symbols ?? ''],
    queryFn: () => api.request<NewsItem[]>(`/market/news${symbols ? `?symbols=${encodeURIComponent(symbols)}` : ''}`),
    refetchInterval: 300_000,
  })

export function timeAgo(unix: number) {
  const m = Math.max(0, Math.round((Date.now() / 1000 - unix) / 60))
  return m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`
}

export interface SearchHit {
  symbol: string
  name: string
  type: string
  exchange: string
}

export const searchSymbols = (q: string) => api.request<SearchHit[]>(`/market/search?q=${encodeURIComponent(q)}`)
