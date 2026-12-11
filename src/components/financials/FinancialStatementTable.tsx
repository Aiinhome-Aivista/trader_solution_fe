import { useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight } from 'lucide-react'
import { fmtFin, type UnitScale } from '@/lib/fundamentals'
import { changeColor, cn, fmtPct } from '@/lib/utils'

export interface StatementRowDef<T> {
  id: string
  label: string
  getValue: (period: T) => number | null | undefined
  getGrowth?: (period: T) => number | null | undefined
  isTotal?: boolean
  isSubtotal?: boolean
  unscaled?: boolean
  decimals?: number
}

export interface StatementSection<T> {
  id: string
  title: string
  rows: StatementRowDef<T>[]
}

export default function FinancialStatementTable<
  T extends { periodEndDate: string; fiscalYear: number; fiscalPeriod: string },
>({
  periods,
  sections,
  unit,
  currency,
}: {
  periods: T[]
  sections: StatementSection<T>[]
  unit: UnitScale
  currency?: string | null
}) {
  const [sortAsc, setSortAsc] = useState(false)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  const orderedPeriods = sortAsc ? [...periods].reverse() : periods

  const toggleSection = (id: string) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[12.5px]">
        <thead>
          <tr className="border-b border-line text-[10px] uppercase tracking-widest text-muted">
            <th className="sticky left-0 z-10 min-w-56 bg-card px-3 py-2 text-left">
              Financial Metric {currency ? `(${currency})` : ''}
            </th>
            {orderedPeriods.map((p, idx) => (
              <th
                key={p.periodEndDate}
                onClick={idx === 0 ? () => setSortAsc((s) => !s) : undefined}
                className={cn(
                  'min-w-32 px-3 py-2 text-right whitespace-nowrap',
                  idx === 0 && 'cursor-pointer select-none hover:text-fg',
                )}
              >
                <span className="inline-flex items-center gap-1">
                  {p.fiscalPeriod} {p.fiscalYear}
                  <span className="font-normal text-muted">({p.periodEndDate})</span>
                  {idx === 0 && (sortAsc ? <ArrowUp size={11} /> : <ArrowDown size={11} />)}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sections.map((sec) => {
            const isClosed = !!collapsed[sec.id]
            return (
              <FragmentSection
                key={sec.id}
                section={sec}
                isClosed={isClosed}
                onToggle={() => toggleSection(sec.id)}
                periods={orderedPeriods}
                unit={unit}
              />
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function FragmentSection<T extends { periodEndDate: string }>({
  section,
  isClosed,
  onToggle,
  periods,
  unit,
}: {
  section: StatementSection<T>
  isClosed: boolean
  onToggle: () => void
  periods: T[]
  unit: UnitScale
}) {
  return (
    <>
      <tr className="border-b border-line bg-bg-2/70">
        <td colSpan={periods.length + 1} className="px-3 py-1.5">
          <button
            type="button"
            onClick={onToggle}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-cyan hover:text-accent"
          >
            {isClosed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
            {section.title}
          </button>
        </td>
      </tr>
      {!isClosed &&
        section.rows.map((r) => (
          <tr
            key={r.id}
            className={cn(
              'border-b border-line/50 transition-colors hover:bg-cyan/5',
              r.isTotal && 'bg-accent/[0.04] font-semibold',
              r.isSubtotal && 'bg-bg-2/40 font-medium',
            )}
          >
            <td className="sticky left-0 z-10 bg-card px-3 py-1.5 whitespace-nowrap text-fg">
              {r.label}
            </td>
            {periods.map((p) => {
              const val = r.getValue(p)
              const growth = r.getGrowth?.(p)
              const neg = typeof val === 'number' && val < 0
              return (
                <td key={p.periodEndDate} className={cn('num px-3 py-1.5 text-right whitespace-nowrap', neg ? 'text-down' : 'text-fg')}>
                  <span>{fmtFin(val, unit, r.decimals ?? 2, !r.unscaled)}</span>
                  {growth != null && (
                    <span className={cn('ml-1.5 text-[10px]', changeColor(growth))}>
                      {fmtPct(growth)}
                    </span>
                  )}
                </td>
              )
            })}
          </tr>
        ))}
    </>
  )
}
