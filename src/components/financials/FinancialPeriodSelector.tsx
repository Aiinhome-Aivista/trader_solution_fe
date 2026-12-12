import { cn } from '@/lib/utils'
import type { PeriodKind } from '@/lib/financials'

const OPTIONS: { id: PeriodKind; label: string }[] = [
  { id: 'annual', label: 'Annual' },
  { id: 'quarterly', label: 'Quarterly' },
]

export default function FinancialPeriodSelector({ value, onChange }: { value: PeriodKind; onChange: (p: PeriodKind) => void }) {
  return (
    <div role="group" aria-label="Reporting period" className="inline-flex rounded border border-line bg-bg-2 p-0.5 text-xs">
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn('rounded px-3 py-1 font-medium transition-colors', value === o.id ? 'bg-accent text-on-accent' : 'text-fg-2 hover:text-fg')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
