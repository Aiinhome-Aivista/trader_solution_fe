import { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import FinancialDataBadge, { KindBadge } from '@/components/financials/FinancialDataBadge'
import { Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/primitives'
import { fmtCell, periodLabel, pickScale, scaleLabel, type StatementData } from '@/lib/financials'
import { cn } from '@/lib/utils'

export function FinancialLoading() {
  return (
    <div className="space-y-2 p-4" role="status" aria-label="Loading financial data">
      {Array.from({ length: 8 }, (_, n) => <Skeleton key={n} className="h-5" />)}
    </div>
  )
}

export function FinancialProblem({ error, data }: { error?: unknown; data?: Pick<StatementData, 'message' | 'availability'> }) {
  if (error) {
    return <EmptyState title="Financial data could not be loaded" hint="The request failed. It will be retried when you reload or change the selection." />
  }
  return (
    <EmptyState
      title="No financial data available"
      hint={data?.message ?? 'None of the configured data providers returned filings for this symbol and period.'}
    />
  )
}

export default function FinancialStatementTable({
  title, data, isLoading, error,
}: {
  title: string
  data: StatementData | undefined
  isLoading: boolean
  error: unknown
}) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const scale = useMemo(() => (data ? pickScale(data.rows) : 'units'), [data])
  const sections = useMemo(() => {
    const out: { name: string; rows: StatementData['rows'] }[] = []
    for (const r of data?.rows ?? []) {
      const last = out[out.length - 1]
      if (last && last.name === r.section) last.rows.push(r)
      else out.push({ name: r.section, rows: [r] })
    }
    return out
  }, [data])

  const body = () => {
    if (isLoading) return <FinancialLoading />
    if (error || !data || data.availability === 'unavailable' || data.periods.length === 0) return <FinancialProblem error={error} data={data} />
    return (
      <>
        {data.stale && (
          <p className="border-b border-warn/30 bg-warn/10 px-3 py-1.5 text-[11px] text-warn" role="status">
            {data.message ?? 'Showing stored data: providers are currently unavailable.'}
          </p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-max text-[12px]" aria-label={`${title} table`}>
            <thead>
              <tr className="border-b border-line text-[10px] uppercase tracking-widest text-muted">
                <th className="sticky left-0 z-10 bg-card px-3 py-1.5 text-left font-semibold">
                  {data.currency ?? '—'} · in {scaleLabel(scale)}
                  <span className="ml-1 normal-case tracking-normal">(per-share data in {data.currency ?? 'currency'})</span>
                </th>
                {data.periods.map((p) => (
                  <th key={p.period_end_date} className="px-3 py-1.5 text-right font-semibold" title={`Source: ${p.source}${p.reported_at ? ` · filed ${p.reported_at}` : ''}`}>
                    <div>{periodLabel(p, data.period)}</div>
                    <div className="font-normal normal-case tracking-normal">{p.period_end_date}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sections.map((sec) => {
                const isOpen = !collapsed[sec.name]
                return (
                  <SectionRows key={sec.name} name={sec.name} open={isOpen} onToggle={() => setCollapsed((c) => ({ ...c, [sec.name]: isOpen }))}
                    rows={sec.rows} cols={data.periods.length} scale={scale} source={data.source} />
                )
              })}
            </tbody>
          </table>
        </div>
        {data.checks.length > 0 && <AccountingCheck data={data} />}
        <FinancialDataBadge meta={data} />
      </>
    )
  }

  return (
    <Card>
      <CardHeader title={title} />
      {body()}
    </Card>
  )
}

function SectionRows({ name, open, onToggle, rows, cols, scale, source }: {
  name: string
  open: boolean
  onToggle: () => void
  rows: StatementData['rows']
  cols: number
  scale: ReturnType<typeof pickScale>
  source: string | null
}) {
  return (
    <>
      <tr className="border-b border-line bg-bg-2/60">
        <th colSpan={cols + 1} className="sticky left-0 px-3 py-1 text-left">
          <button type="button" onClick={onToggle} aria-expanded={open} className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-widest text-fg-2 hover:text-cyan">
            {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />} {name}
          </button>
        </th>
      </tr>
      {open && rows.map((r) => {
        const allMissing = r.values.every((v) => v == null)
        return (
          <tr key={r.key} data-testid={`row-${r.key}`} className={cn('border-b border-line/50 hover:bg-cyan/5', r.is_total && 'bg-accent/5 font-semibold')}>
            <td className="sticky left-0 z-10 bg-card px-3 py-1.5 text-left">
              <div className={cn('flex items-center gap-2', allMissing && 'text-muted')}>
                <span>{r.label}</span>
                {r.kind === 'calculated' && <KindBadge kind="calculated" title={r.methodology ?? undefined} />}
                {allMissing && r.kind === 'reported' && <span className="text-[10px] font-normal text-muted" title={`Not provided by ${source ?? 'the provider'}`}>Unavailable</span>}
              </div>
              {r.kind === 'calculated' && r.methodology && <div className="mt-0.5 max-w-xs whitespace-normal text-[10px] font-normal text-muted">{r.methodology}</div>}
            </td>
            {r.values.map((v, i) => (
              <td key={i} title={r.notes?.[i] ?? undefined}
                className={cn('num px-3 py-1.5 text-right', v != null && v < 0 && 'text-down', v == null && 'text-muted')}>
                {fmtCell(v, r.fmt, scale)}
                {r.notes?.[i] && <sup className="ml-0.5 text-muted">*</sup>}
              </td>
            ))}
          </tr>
        )
      })}
    </>
  )
}

function AccountingCheck({ data }: { data: StatementData }) {
  const bad = data.checks.filter((c) => c.status === 'mismatch').length
  const ok = data.checks.filter((c) => c.status === 'ok').length
  return (
    <p className={cn('border-t border-line px-3 py-2 text-[11px]', bad ? 'text-warn' : 'text-muted')} data-testid="accounting-check">
      Accounting equation (Assets = Liabilities + Equity): {ok} of {data.checks.length} periods reconcile
      {bad ? ` · ${bad} do not (${data.checks.find((c) => c.status === 'mismatch')?.detail})` : ''}
      {data.checks.some((c) => c.status === 'unavailable') ? ' · some periods lack the data to check' : ''}.
    </p>
  )
}
