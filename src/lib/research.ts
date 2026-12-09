import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

export interface Quarter {
  date: string; revenue: number | null; gross_profit: number | null; operating_income: number | null
  net_income: number | null; op_margin: number | null; net_margin: number | null
}
export interface Flag { tone: 'good' | 'bad'; title: string; detail: string }
export interface Factor { key: string; label: string; score: number | null; inputs: { label: string; value: number }[] }
export interface VsPeer { key: string; label: string; value: number | null; peer_median: number | null; diff_pct: number | null; peers_used: number }
export interface PeerRow {
  symbol: string; name: string; pe: number | null; forward_pe: number | null; pb: number | null; ps: number | null
  op_margin: number | null; roe: number | null; market_cap: number | null
}
export interface ResearchNote {
  symbol: string; name: string; currency: string | null; exchange: string | null; generated_at: number
  business: { sector: string | null; industry: string | null; country: string | null; employees: number | null; website: string | null; summary: string | null; financial: boolean }
  market: { price: number | null; market_cap: number | null; high52: number | null; low52: number | null; dma50: number | null; dma200: number | null; beta: number | null; dividend_yield: number | null }
  results: { quarters: Quarter[]; annual: { date: string; revenue: number | null; net_income: number | null; fcf: number | null }[]; revenue_cagr: number | null; yoy: { revenue: number | null; net_income: number | null } }
  quality: { gross_margin: number | null; op_margin: number | null; net_margin: number | null; roe: number | null; roa: number | null }
  health: { debt_to_equity: number | null; current_ratio: number | null; total_cash: number | null; total_debt: number | null; free_cash_flow: number | null }
  analysts: { mean_target: number | null; upside: number | null; key: string | null; count: number | null; counts: Record<string, number | null> }
  valuation: { vs_peers: VsPeer[]; peers: PeerRow[]; peer_basis: string | null }
  flags: Flag[]
  score: { total: number | null; factors: Factor[]; method: string }
}

export const useResearch = (symbol: string) =>
  useQuery({
    queryKey: ['research', symbol],
    queryFn: () => api.request<ResearchNote>(`/research/${encodeURIComponent(symbol)}`),
    staleTime: 30 * 60_000,
    retry: false,
  })

export interface Narration { text: string; warnings: string[]; provider: string; model: string; cached: boolean }

export const useNarrate = () =>
  useMutation({
    mutationFn: (symbol: string) => api.request<Narration>('/ai/research/narrate', { method: 'POST', body: JSON.stringify({ symbol }) }),
  })
