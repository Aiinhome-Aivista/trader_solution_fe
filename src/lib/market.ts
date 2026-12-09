import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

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

export const useCandles = (symbol: string, tf: string) =>
  useQuery({
    queryKey: ['candles', symbol, tf],
    queryFn: () => api.request<Candle[]>(`/market/candles?symbol=${encodeURIComponent(symbol)}&tf=${tf}`),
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
