import { AlertTriangle } from 'lucide-react'
import { Badge } from '@/components/ui/primitives'
import { fmtStamp, type DataKindLabel, type Meta } from '@/lib/financials'

const TONE = { reported: 'info', calculated: 'ai', unavailable: 'neutral' } as const
const LABEL = { reported: 'Reported', calculated: 'Calculated', unavailable: 'Unavailable' } as const

/** Reported / Calculated / Unavailable chip. */
export function KindBadge({ kind, title }: { kind: DataKindLabel; title?: string }) {
  return <Badge tone={TONE[kind]} title={title}>{LABEL[kind]}</Badge>
}

/** Provenance strip shown under every financial view: provider, period type, currency, fetch time, staleness. */
export default function FinancialDataBadge({ meta }: { meta: Pick<Meta, 'source' | 'sources' | 'period' | 'currency' | 'last_updated' | 'stale' | 'served_from' | 'warnings'> }) {
  const src = meta.source === 'mixed' ? `mixed (${meta.sources.join(', ')})` : meta.source ?? '—'
  return (
    <div className="space-y-1 border-t border-line px-3 py-2 text-[11px] text-muted" data-testid="fin-provenance">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span>Provider: <b className="font-semibold text-fg-2">{src}</b></span>
        <span>Basis: <b className="font-semibold text-fg-2">{meta.period === 'annual' ? 'Annual' : 'Quarterly'}</b></span>
        <span>Currency: <b className="font-semibold text-fg-2">{meta.currency ?? '—'}</b></span>
        <span>Fetched: <b className="font-semibold text-fg-2">{fmtStamp(meta.last_updated)}</b></span>
        <Badge tone="neutral" title="Financial statements are historical filings, not live quotes">HISTORICAL FILINGS</Badge>
        {meta.stale && (
          <Badge tone="warn" title="Providers were unavailable; stored data is shown">
            <AlertTriangle size={10} /> STALE
          </Badge>
        )}
      </div>
      {meta.warnings.map((w) => (
        <p key={w} className="text-warn">{w}</p>
      ))}
    </div>
  )
}
