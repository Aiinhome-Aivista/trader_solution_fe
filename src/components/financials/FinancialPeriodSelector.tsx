import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/primitives'
import { UNIT_LABEL, type PeriodType, type UnitScale } from '@/lib/fundamentals'
import { cn } from '@/lib/utils'

export default function FinancialPeriodSelector({
  period,
  onPeriod,
  unit,
  onUnit,
  currency,
  onRefresh,
  isFetching,
}: {
  period: PeriodType
  onPeriod: (p: PeriodType) => void
  unit: UnitScale
  onUnit: (u: UnitScale) => void
  currency?: string | null
  onRefresh: () => void
  isFetching?: boolean
}) {
  return (
    <div className="flex flex-wrap items-center gap-2.5 text-xs">
      <div className="flex rounded border border-line bg-bg-2 p-0.5" role="group" aria-label="Reporting period">
        {(['annual', 'quarterly'] as const).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPeriod(p)}
            className={cn(
              'rounded px-2.5 py-1 capitalize transition-colors',
              period === p ? 'bg-accent text-on-accent font-medium' : 'text-fg-2 hover:text-cyan',
            )}
          >
            {p}
          </button>
        ))}
      </div>

      <select
        value={unit}
        onChange={(e) => onUnit(e.target.value as UnitScale)}
        className="h-8 rounded border border-line bg-bg-2 px-2.5 text-xs text-fg hover:border-cyan focus:border-cyan focus:outline-none"
        aria-label="Display unit"
      >
        {(Object.keys(UNIT_LABEL) as UnitScale[]).map((u) => (
          <option key={u} value={u}>{UNIT_LABEL[u]}</option>
        ))}
      </select>

      {currency && (
        <span className="rounded border border-line bg-bg-2 px-2 py-1 text-[11px] font-medium text-fg-2">
          Currency: {currency}
        </span>
      )}

      <Button type="button" variant="outline" size="sm" onClick={onRefresh} disabled={isFetching}>
        <RefreshCw size={13} className={cn(isFetching && 'animate-spin')} /> Refresh
      </Button>
    </div>
  )
}
