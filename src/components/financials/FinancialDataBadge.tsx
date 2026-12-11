import { Badge } from '@/components/ui/primitives'

export type FinDataClass = 'Reported' | 'Calculated' | 'Unavailable' | 'Stale'

const TONE: Record<FinDataClass, 'info' | 'ai' | 'neutral' | 'warn'> = {
  Reported: 'info',
  Calculated: 'ai',
  Unavailable: 'neutral',
  Stale: 'warn',
}

export default function FinancialDataBadge({
  kind = 'Reported',
  source,
  period,
  currency,
  fetchedAt,
}: {
  kind?: FinDataClass
  source?: string
  period?: string
  currency?: string | null
  fetchedAt?: number
}) {
  const parts = [
    source && `Source: ${source}`,
    period && `Period: ${period}`,
    currency && `Currency: ${currency}`,
    fetchedAt && `Fetched: ${new Date(fetchedAt * 1000).toLocaleString()}`,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <Badge tone={TONE[kind]} title={parts || undefined}>
      {kind.toUpperCase()}
      {source ? ` · ${source}` : ''}
    </Badge>
  )
}
