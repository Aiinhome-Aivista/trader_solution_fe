import { Badge, Card } from '@/components/ui/primitives'
import { changeColor, cn, fmtPct } from '@/lib/utils'

export default function FinancialMetricCard({
  label,
  value,
  period,
  changePct,
  kind = 'Reported',
  onClick,
}: {
  label: string
  value: string
  period?: string
  changePct?: number | null
  kind?: 'Reported' | 'Calculated'
  onClick?: () => void
}) {
  return (
    <Card
      onClick={onClick}
      className={cn('p-3 space-y-1 transition-colors', onClick && 'cursor-pointer hover:border-cyan')}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-muted">{label}</span>
        <Badge tone={kind === 'Calculated' ? 'ai' : 'info'}>{kind}</Badge>
      </div>
      <div className="num text-xl font-semibold text-fg">{value}</div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-muted">{period ?? '—'}</span>
        {changePct != null && (
          <span className={cn('num font-medium', changeColor(changePct))}>{fmtPct(changePct)}</span>
        )}
      </div>
    </Card>
  )
}
