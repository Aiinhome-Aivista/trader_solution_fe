import { useState } from 'react'
import { AlertTriangle, Info } from 'lucide-react'
import { useProviderStatus, type Freshness } from '@/lib/events'
import { cn } from '@/lib/utils'

interface Props {
  data?: (Partial<Freshness> & { source?: string; asOf?: number; providerConfigured?: boolean }) | undefined
  /** Extra caveat shown under the source line (e.g. GMP is unofficial). */
  note?: string
  /** Which provider category the "Provider status" panel lists. */
  category?: 'economic' | 'earnings' | 'ipo'
}

const AVAIL_CLS: Record<string, string> = {
  available: 'text-up',
  degraded: 'text-warn',
  unavailable: 'text-down',
  disabled: 'text-muted',
  unknown: 'text-muted',
}

function ProviderStatusPanel({ category }: { category: 'economic' | 'earnings' | 'ipo' }) {
  const [open, setOpen] = useState(false)
  const q = useProviderStatus(open)
  const rows = (q.data?.providers ?? []).filter((p) => p.category === category)
  return (
    <div>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="text-cyan hover:underline">
        {open ? 'Hide provider status' : 'Provider status'}
      </button>
      {open && (
        <ul className="mt-1 space-y-1" data-testid="provider-status">
          {q.isLoading && <li>Loading…</li>}
          {q.error && <li className="text-down">Provider status is unavailable.</li>}
          {rows.map((p) => (
            <li key={p.provider} className="rounded border border-line/60 px-2 py-1">
              <span className="font-medium text-fg-2">{p.provider}</span>{' '}
              <span className={cn('font-semibold uppercase', AVAIL_CLS[p.availability])}>{p.availability}</span>
              {p.lastSuccessfulSync && <span> · last sync {new Date(p.lastSuccessfulSync * 1000).toLocaleString()}</span>}
              {p.latestError && <span className="text-down"> · {p.latestError}</span>}
              <div>{p.note}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Provider, attribution, last-update, coverage and stale-data warning for a calendar. Never claims real-time. */
export default function DataFreshness({ data, note, category }: Props) {
  if (!data) return null
  const updated = data.asOf ? new Date(data.asOf * 1000).toLocaleString() : null
  return (
    <div className="space-y-1.5 border-t border-line px-3 py-2 text-[11px] text-muted" data-testid="data-freshness">
      {data.stale && (
        <div role="alert" className="flex items-start gap-1.5 rounded border border-warn/40 bg-warn/10 px-2 py-1.5 text-warn">
          <AlertTriangle size={13} className="mt-px shrink-0" />
          <span>
            <strong className="font-semibold">Stale data.</strong> {data.warning ?? 'This data may be out of date.'}
            {updated && <> Last data update: {updated}.</>}
          </span>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>Source: {data.source || 'unavailable'}</span>
        {updated && <span>Last updated: {updated}</span>}
        <span>Delayed data — not real-time</span>
        {data.attributions?.map((a) => (
          <a key={a.provider} href={a.url} target="_blank" rel="noopener noreferrer nofollow" className="text-cyan hover:underline">
            {a.text}
          </a>
        ))}
      </div>
      {data.coverage && (
        <div className="flex items-start gap-1.5">
          <Info size={12} className="mt-px shrink-0" />
          <span>Coverage — {data.coverage}</span>
        </div>
      )}
      {note && <div className="text-warn">{note}</div>}
      {category && <ProviderStatusPanel category={category} />}
    </div>
  )
}
