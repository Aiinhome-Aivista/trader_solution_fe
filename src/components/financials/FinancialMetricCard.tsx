import { KindBadge } from '@/components/financials/FinancialDataBadge'
import { metricText, type SummaryMetricData } from '@/lib/financials'
import { cn } from '@/lib/utils'

export default function FinancialMetricCard({ metric }: { metric: SummaryMetricData }) {
  const missing = metric.value == null
  const tone = !missing && (metric.fmt === 'percent' || metric.key === 'free_cash_flow' || metric.key === 'net_income') && metric.value! < 0 ? 'text-down' : ''
  return (
    <div className="rounded border border-line bg-bg-2 px-3 py-2" data-testid={`metric-${metric.key}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="text-[10px] font-semibold uppercase tracking-widest text-muted">{metric.label}</div>
        <KindBadge kind={metric.kind} title={metric.note ?? undefined} />
      </div>
      <div className={cn('num mt-0.5 text-base font-semibold', missing && 'text-sm font-normal text-muted', tone)}>{metricText(metric)}</div>
      <div className="mt-0.5 text-[10px] text-muted">
        {metric.period_end_date ? `Period ending ${metric.period_end_date}` : 'No reporting period'}
        {metric.source ? ` · ${metric.source}` : ''}
      </div>
    </div>
  )
}
