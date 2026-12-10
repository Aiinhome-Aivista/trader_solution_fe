import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

export interface StrategyMeta { id: string; name: string; kind: 'trend' | 'mr'; rule: string; exits: string[] }
export interface ExitMeta { id: string; name: string; rule: string }
export interface Catalog { strategies: StrategyMeta[]; exits: ExitMeta[]; cost_profiles: { id: string; description: string }[] }

export interface LabStats {
  n: number; win_rate: number | null; avg_r: number | null; avg_net_pct: number | null; profit_factor: number | null
  avg_days: number | null; best_pct: number | null; worst_pct: number | null
}
export interface LabTrade {
  entry_date: string; exit_date: string; entry_px: number; exit_px: number; stop: number; days: number
  gross_pct: number; net_pct: number; r: number; risk_pct: number
}
export interface CurvePoint { date: string; equity: number; bh: number; dd: number }
export interface Backtest {
  symbol: string
  strategy: { id: string; name: string; kind: string; rule: string }
  exit: { id: string; name: string; rule: string }
  cost: { profile: string; round_trip_pct: number; description: string }
  benchmark: string | null
  bars: number; from: string | null; to: string | null; capital: number
  stats: LabStats
  curve_stats: { total_return_pct: number | null; buy_hold_pct: number | null; max_drawdown_pct: number | null; cagr_pct: number | null }
  curve: CurvePoint[]
  trades: LabTrade[]
  setup_on_last_bar: { date: string; triggered: boolean; stop: number | null; close: number }
}
export interface LeaderRow extends LabStats {
  strategy: string; name: string; exit: string; exit_name: string
  in_sample: { n: number; avg_r: number | null }; out_sample: { n: number; avg_r: number | null }; holds_up: boolean
}
export interface Leaderboard {
  symbol: string; benchmark: string | null; cost: { profile: string; round_trip_pct: number }
  combinations_tested: number; min_trades: number; rows: LeaderRow[]; note: string
}

export interface LabParams { symbol: string; strategy: string; exit: string; cost: string; costBps: number; capital: number }

const costQuery = (p: Pick<LabParams, 'cost' | 'costBps'>) =>
  (p.cost ? `&cost=${p.cost}` : '') + (p.cost === 'custom' ? `&cost_bps=${p.costBps}` : '')

export const useCatalog = () =>
  useQuery({ queryKey: ['lab-catalog'], queryFn: () => api.request<Catalog>('/lab/catalog'), staleTime: Infinity })

export const useBacktest = (p: LabParams | null) =>
  useQuery({
    queryKey: ['lab-backtest', p],
    enabled: !!p,
    retry: false,
    staleTime: 5 * 60_000,
    queryFn: () => api.request<Backtest>(
      `/lab/backtest?symbol=${encodeURIComponent(p!.symbol)}&strategy=${p!.strategy}&exit=${p!.exit}&capital=${p!.capital}${costQuery(p!)}`),
  })

export const useLeaderboard = (p: LabParams | null, enabled: boolean) =>
  useQuery({
    queryKey: ['lab-leaderboard', p?.symbol, p?.cost, p?.costBps],
    enabled: !!p && enabled,
    retry: false,
    staleTime: 5 * 60_000,
    queryFn: () => api.request<Leaderboard>(`/lab/leaderboard?symbol=${encodeURIComponent(p!.symbol)}${costQuery(p!)}`),
  })
