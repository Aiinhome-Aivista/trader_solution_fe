import type { Quote } from '@/lib/market'

export type Field = 'price' | 'changePct' | 'volumeM' | 'fromHigh52' | 'sector'
export type Op = '>' | '<' | '='
export interface RuleSpec { field: Field; op: Op; value: string }
export interface SortSpec { field: Exclude<Field, 'sector'>; dir: 'asc' | 'desc' }

/** A filter as produced by the AI screen endpoint (same shape the Screener page edits by hand). */
export interface ScreenSpec {
  engine: 'llm'
  join: 'AND' | 'OR'
  rules: RuleSpec[]
  sort: SortSpec | null
  limit: number
  explain: string
}

export const metric = (q: Quote, f: Field): number | string =>
  f === 'price' ? q.price : f === 'changePct' ? q.changePct : f === 'volumeM' ? q.volume / 1e6
    : f === 'fromHigh52' ? (q.high52 ? ((q.high52 - q.price) / q.high52) * 100 : NaN) : q.sector

export function test(q: Quote, r: RuleSpec): boolean {
  if (r.value === '') return true
  const m = metric(q, r.field)
  if (r.field === 'sector') return m === r.value
  const v = Number(r.value)
  return r.op === '>' ? (m as number) > v : (m as number) < v
}

/** Deterministic: the model only wrote the spec; every number shown comes from live quotes. */
export function applySpec(quotes: Quote[], spec: Pick<ScreenSpec, 'join' | 'rules' | 'sort' | 'limit'>): Quote[] {
  const active = spec.rules.filter((r) => r.value !== '')
  let rows = active.length
    ? quotes.filter((q) => (spec.join === 'AND' ? active.every((r) => test(q, r)) : active.some((r) => test(q, r))))
    : [...quotes]
  if (spec.sort) {
    const { field, dir } = spec.sort
    const k = dir === 'asc' ? 1 : -1
    rows = rows.filter((q) => Number.isFinite(metric(q, field) as number))
      .sort((a, b) => k * ((metric(a, field) as number) - (metric(b, field) as number)))
  }
  return rows.slice(0, spec.limit)
}
