import { Link, useLocation } from 'react-router-dom'
import { CandlestickChart, ExternalLink, Search, TrendingUp } from 'lucide-react'
import ChartTickerSearch from '@/components/charts/ChartTickerSearch'
import { Badge, Card } from '@/components/ui/primitives'
import type { CompanyProfile } from '@/lib/fundamentals'
import { fmtCompact, fmtPrice } from '@/lib/utils'

export default function FinancialHeader({
  symbol,
  profile,
  onSelectSymbol,
}: {
  symbol: string
  profile?: CompanyProfile
  onSelectSymbol: (sym: string) => void
}) {
  const location = useLocation()
  const from = `${location.pathname}${location.search}`

  return (
    <Card className="p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <ChartTickerSearch symbol={symbol} onSelect={onSelectSymbol} />
          {profile && (
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-fg">{profile.companyName}</h2>
              <Badge tone="info">{profile.symbol}</Badge>
              {profile.exchange && <span className="text-xs text-muted">{profile.exchange}</span>}
              {profile.price != null && (
                <span className="num text-sm font-semibold text-cyan">
                  {fmtPrice(profile.price)} {profile.currency ?? ''}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link
            to={`/quote/${encodeURIComponent(symbol)}`}
            className="inline-flex items-center gap-1 rounded border border-line bg-bg-2 px-2.5 py-1 text-fg-2 hover:border-cyan hover:text-cyan"
          >
            <TrendingUp size={13} /> Quote Detail
          </Link>
          <Link
            to={`/charts?symbol=${encodeURIComponent(symbol)}`}
            state={{ from }}
            className="inline-flex items-center gap-1 rounded border border-line bg-bg-2 px-2.5 py-1 text-fg-2 hover:border-cyan hover:text-cyan"
          >
            <CandlestickChart size={13} /> Charts
          </Link>
          <Link
            to={`/research/${encodeURIComponent(symbol)}`}
            className="inline-flex items-center gap-1 rounded border border-line bg-bg-2 px-2.5 py-1 text-fg-2 hover:border-cyan hover:text-cyan"
          >
            <Search size={13} /> Company Research
          </Link>
        </div>
      </div>

      {profile && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line/60 pt-2 text-xs text-muted">
          <span>Country: <b className="text-fg-2">{profile.country ?? '—'}</b></span>
          <span>Sector: <b className="text-fg-2">{profile.sector ?? '—'}</b></span>
          <span>Industry: <b className="text-fg-2">{profile.industry ?? '—'}</b></span>
          <span>Currency: <b className="text-fg-2">{profile.currency ?? '—'}</b></span>
          <span>Market Cap: <b className="num text-fg-2">{profile.marketCap != null ? fmtCompact(profile.marketCap) : '—'}</b></span>
          {profile.website && (
            <a href={profile.website} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-cyan hover:underline">
              Website <ExternalLink size={11} />
            </a>
          )}
        </div>
      )}
    </Card>
  )
}
