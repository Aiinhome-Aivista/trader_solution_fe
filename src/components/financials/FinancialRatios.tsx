import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import FinancialDataBadge, { KindBadge } from '@/components/financials/FinancialDataBadge'
import { FinancialLoading, FinancialProblem } from '@/components/financials/FinancialStatementTable'
import { Card, CardHeader } from '@/components/ui/primitives'
import { fmtCell, fmtMoneyCompact, periodLabel, useRatios, type PeriodKind, type RatioCellData, type RatioItemData } from '@/lib/financials'
import { cn } from '@/lib/utils'

const GROUPS = ['Profitability', 'Liquidity', 'Leverage', 'Efficiency', 'Valuation']

function show(item: RatioItemData, c: RatioCellData, currency: string | null): string {
  if (c.value == null) return '—'
  if (item.fmt === 'currency') return fmtMoneyCompact(c.value, currency)
  return fmtCell(c.value, item.fmt === 'per_share' ? 'per_share' : item.fmt)
}

export default function FinancialRatios({ symbol, period }: { symbol: string; period: PeriodKind }) {
  const { data, isLoading, error } = useRatios(symbol, period, period === 'annual' ? 5 : 8)
  const [closed, setClosed] = useState<Record<string, boolean>>({})
  const [openInfo, setOpenInfo] = useState<string | null>(null)

  if (isLoading) return <Card><CardHeader title="Financial Ratios" /><FinancialLoading /></Card>
  if (error || !data || data.availability === 'unavailable') return <Card><CardHeader title="Financial Ratios" /><FinancialProblem error={error} data={data} /></Card>

  return (
    <Card>
      <CardHeader title="Financial Ratios & Key Metrics" />
      {data.market && (
        <p className="border-b border-line px-3 py-1.5 text-[11px] text-muted">
          Market inputs for valuation: price {data.market.price ?? '—'} {data.market.currency ?? ''}, market cap {fmtMoneyCompact(data.market.market_cap)} ·{' '}
          {data.market.source}. Valuation multiples apply to the latest period only.
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-max text-[12px]" aria-label="Financial ratios table">
          <thead>
            <tr className="border-b border-line text-[10px] uppercase tracking-widest text-muted">
              <th className="sticky left-0 z-10 bg-card px-3 py-1.5 text-left font-semibold">Ratio</th>
              {data.periods.map((p) => (
                <th key={p.period_end_date} className="px-3 py-1.5 text-right font-semibold">
                  <div>{periodLabel(p, data.period)}</div>
                  <div className="font-normal normal-case tracking-normal">{p.period_end_date}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {GROUPS.map((g) => {
              const items = data.ratios.filter((r) => r.group === g)
              if (!items.length) return null
              const isOpen = !closed[g]
              return (
                <GroupRows key={g} name={g} open={isOpen} onToggle={() => setClosed((c) => ({ ...c, [g]: isOpen }))}>
                  {items.map((it) => (
                    <RatioRow key={it.key} item={it} currency={data.currency} cols={data.periods.length}
                      info={openInfo === it.key} onInfo={() => setOpenInfo(openInfo === it.key ? null : it.key)} />
                  ))}
                </GroupRows>
              )
            })}
          </tbody>
        </table>
      </div>
      <FinancialDataBadge meta={data} />
    </Card>
  )
}

function GroupRows({ name, open, onToggle, children }: { name: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <>
      <tr className="border-b border-line bg-bg-2/60">
        <th colSpan={99} className="sticky left-0 px-3 py-1 text-left">
          <button type="button" onClick={onToggle} aria-expanded={open} className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-widest text-fg-2 hover:text-cyan">
            {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />} {name}
          </button>
        </th>
      </tr>
      {open && children}
    </>
  )
}

function RatioRow({ item, currency, cols, info, onInfo }: { item: RatioItemData; currency: string | null; cols: number; info: boolean; onInfo: () => void }) {
  return (
    <>
      <tr data-testid={`ratio-${item.key}`} className="border-b border-line/50 hover:bg-cyan/5">
        <td className="sticky left-0 z-10 bg-card px-3 py-1.5 text-left">
          <button type="button" onClick={onInfo} aria-expanded={info} className="text-left hover:text-cyan" title="What is this and how is it calculated?">
            {item.label}
          </button>
        </td>
        {item.values.map((c, i) => (
          <td key={i} className={cn('num px-3 py-1.5 text-right', c.value == null ? 'text-muted' : c.value < 0 && 'text-down')} title={c.note ?? undefined}>
            <div>{show(item, c, currency)}</div>
            {c.value != null && <div className="mt-0.5"><KindBadge kind={c.kind} title={c.note ?? undefined} /></div>}
            {c.value == null && c.note && i === 0 && <div className="max-w-[10rem] whitespace-normal text-[10px] font-normal text-muted">{c.note}</div>}
          </td>
        ))}
      </tr>
      {info && (
        <tr className="border-b border-line/50 bg-bg-2/40" data-testid={`ratio-info-${item.key}`}>
          <td colSpan={cols + 1} className="px-3 py-2 text-[11px] text-fg-2">
            <p>{item.description}</p>
            <p className="mt-1"><b>Method:</b> {item.methodology}</p>
            {item.values.some((c) => c.provider_value != null && c.kind === 'calculated') && (
              <p className="mt-1 text-muted">
                Provider-reported: {item.values.map((c) => (c.provider_value == null ? '—' : show(item, { ...c, value: c.provider_value }, currency))).join(' · ')}
              </p>
            )}
          </td>
        </tr>
      )}
    </>
  )
}
