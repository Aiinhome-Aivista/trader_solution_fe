import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

export interface SmcZone {
  dir: 1 | -1
  lo: number
  hi: number
  time: number
  dist_pct: number
  status: string
  type?: string
}
export interface SmcEvent { time: number; level_time: number; type: 'BOS' | 'CHoCH'; dir: 'bull' | 'bear'; level: number }
export interface SrZone { low: number; high: number; touches: number; score: number; type: 'support' | 'resistance'; dist_atr: number }
export interface SmcSession {
  pdh?: number; pdl?: number; pdc?: number; or_hi?: number; or_lo?: number
  swept: { level: string; time: number }[]
  vwap: { time: number; value: number }[]
}
export interface SmcRead {
  price: number
  bias: 'bullish' | 'bearish' | 'neutral'
  atr: number
  intraday: boolean
  regime: { volatility: string; atr_pctile: number; trend: string; ema50_slope: number }
  last_event: { type: string; dir: string; level: number; time: number } | null
  events: SmcEvent[]
  order_blocks: SmcZone[]
  fvgs: SmcZone[]
  swings: { time: number; label: string; price: number }[]
  zones: SrZone[]
  session?: SmcSession
}

export interface SmcLayers { structure: boolean; orderBlocks: boolean; fvg: boolean; levels: boolean; vwap: boolean }
export const NO_LAYERS: SmcLayers = { structure: false, orderBlocks: false, fvg: false, levels: false, vwap: false }
export const anyLayer = (l: SmcLayers) => Object.values(l).some(Boolean)

export const useSmc = (symbol: string, tf: string, enabled: boolean) =>
  useQuery({
    queryKey: ['smc', symbol, tf],
    queryFn: () => api.request<{ read: SmcRead | null }>(`/market/smc?symbol=${encodeURIComponent(symbol)}&tf=${tf}`).then((r) => r.read),
    enabled,
    staleTime: 60_000,
  })
