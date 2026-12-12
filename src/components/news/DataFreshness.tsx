import { useState } from 'react'
import { AlertTriangle, Info } from 'lucide-react'
import { useCoverage, useProviderStatus, type CoverageCountry, type EventCategory, type Freshness } from '@/lib/events'
import { cn } from '@/lib/utils'

interface Props {
  data?: (Partial<Freshness> & { source?: string; asOf?: number; providerConfigured?: boolean }) | undefined
  /** Extra caveat shown under the source line (e.g. GMP is unofficial). */
  note?: string
  /** Which provider category the "Provider status" panel lists. */
  category?: EventCategory
}

const AVAIL_CLS: Record<string, string> = {
  available: 'text-up',
  degraded: 'text-warn',
  unavailable: 'text-down',
  disabled: 'text-muted',
  unknown: 'text-muted',
}

const COVERAGE_CLS: Record<CoverageCountry['status'], string> = {
  covered: 'border-up/40 text-up',
  stale: 'border-warn/50 text-warn',
  supported_no_data: 'border-dashed border-line text-muted',
  no_provider: 'border-line text-muted line-through',
}

const COVERAGE_TITLE = (x: CoverageCountry) =>
  x.status === 'covered'
    ? `${x.records} records from ${x.providers.join(', ')} (latest ${x.latestRecordDate ?? 'n/a'})`
    : x.status === 'stale'
      ? `${x.records} records from ${x.providers.join(', ')}, newest ${x.latestRecordDate ?? 'n/a'} — not current`
      : x.status === 'supported_no_data'
        ? `Supported by ${x.supportedBy.join(', ')} but no records stored`
        : 'No enabled provider for this market'

function ProviderStatusPanel({ category }: { category: EventCategory }) {
  const [open, setOpen] = useState(false)
  const q = useProviderStatus(open)
  const cov = useCoverage(open)
  const c = cov.data?.categories?.[category]
  const rows = (q.data?.providers ?? []).filter((p) => p.category === category)
  return (
    <div>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="text-cyan hover:underline">
        {open ? 'Hide provider status' : 'Provider status'}
      </button>
      {open && (
        <>
        <div className="mt-1 space-y-1" data-testid="coverage">
          {c && (
            <>
              <div className="font-medium text-fg-2">
                Measured coverage: {c.coveredCountries} of {c.targetCountries} target countries have stored records ({c.coveragePct}%);{' '}
                {c.freshCountries} are fresh ({c.freshPct}%) · {c.supportedCountries} supported by {c.providerCount} enabled provider
                {c.providerCount === 1 ? '' : 's'}
                {c.lastRefresh && <> · refreshed {new Date(c.lastRefresh * 1000).toLocaleString()}</>}
                {c.coveredExchanges.length > 0 && <> · exchanges with data: {c.coveredExchanges.join(', ')}</>}
              </div>
              <div className="flex flex-wrap gap-1">
                {c.countries.map((x) => (
                  <span
                    key={x.countryCode}
                    data-status={x.status}
                    title={COVERAGE_TITLE(x)}
                    className={cn('rounded border px-1.5 py-px', COVERAGE_CLS[x.status])}
                  >
                    {x.countryCode}
                  </span>
                ))}
              </div>
              <div>
                Green = records and fresh · amber = records, none current · dashed = a provider supports it but returned nothing · struck-through
                = no verified free provider (a gap, not a hidden source).
              </div>
              {c.missingCountries.length > 0 && <div>Missing: {c.missingCountries.join(', ')}</div>}
              <ul className="space-y-0.5" data-testid="licensing">
                {c.licensing.filter((l) => !l.enabled).map((l) => (
                  <li key={l.provider}>
                    <span className="font-medium text-fg-2">{l.provider}</span> — {l.classification.replace(/_/g, ' ')}
                    {l.disabledReason && <> ({l.disabledReason})</>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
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
              <div className="text-muted">
                {p.classification.replace(/_/g, ' ')} · {p.licence || 'licence not verified'}
                {p.attributionRequired && ' · attribution required'} · commercial use: {p.commercialUse}
                {p.rateLimit && <> · {p.rateLimit}</>}
              </div>
            </li>
          ))}
        </ul>
        </>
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
