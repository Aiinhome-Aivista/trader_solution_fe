import { Link, useNavigate, useParams } from 'react-router-dom'
import AssetClassMarket from '@/components/market/AssetClassMarket'
import OptionsMarket from '@/components/market/OptionsMarket'
import { Tabs } from '@/components/ui/primitives'
import type { AssetClass } from '@/lib/market'

const CLASSES = ['Stocks', 'ETFs', 'Indices', 'Forex', 'Crypto', 'Futures', 'Options'] as const
const SLUG: Record<(typeof CLASSES)[number], AssetClass> = {
  Stocks: 'stocks',
  ETFs: 'etfs',
  Indices: 'indices',
  Forex: 'forex',
  Crypto: 'crypto',
  Futures: 'futures',
  Options: 'options',
}
const FROM_SLUG: Record<AssetClass, (typeof CLASSES)[number]> = {
  stocks: 'Stocks',
  etfs: 'ETFs',
  indices: 'Indices',
  forex: 'Forex',
  crypto: 'Crypto',
  futures: 'Futures',
  options: 'Options',
}

const META: Record<AssetClass, { title: string; subtitle: string }> = {
  stocks: { title: 'Stocks', subtitle: 'Global equities across US and Indian (NSE) markets' },
  etfs: { title: 'ETFs', subtitle: 'Global Exchange-Traded Funds across US, India (NSE), and international markets' },
  indices: { title: 'Indices', subtitle: 'Major global equity, sector, and volatility indices' },
  forex: { title: 'Forex', subtitle: 'Major, cross, and INR currency pairs with live bid/ask spreads' },
  crypto: { title: 'Crypto', subtitle: 'Major cryptocurrencies in USD and INR markets' },
  futures: { title: 'Futures', subtitle: 'Equity index, energy, metals, agriculture, and rates futures' },
  options: { title: 'Options', subtitle: 'Live US equity & ETF options chains with strikes, OI, and implied volatility' },
}

export default function AssetMarket({ forcedClass }: { forcedClass?: AssetClass }) {
  const { assetClass: paramClass } = useParams()
  const navigate = useNavigate()
  const ac = (forcedClass ?? paramClass ?? 'stocks').toLowerCase() as AssetClass
  const valid: AssetClass = ac in META ? ac : 'stocks'
  const info = META[valid]

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-sm font-semibold uppercase tracking-widest">{info.title}</h1>
          <p className="text-xs text-muted">{info.subtitle}</p>
        </div>
        <Link to={`/markets${valid === 'stocks' ? '' : `?tab=${valid}`}`} className="text-xs text-cyan hover:underline">
          ← Back to Markets
        </Link>
      </div>
      <Tabs
        tabs={CLASSES}
        value={FROM_SLUG[valid]}
        onChange={(next) => {
          const slug = SLUG[next]
          navigate(slug === 'stocks' ? '/markets' : `/markets/${slug}`)
        }}
      />
      {valid === 'options' ? <OptionsMarket /> : <AssetClassMarket key={valid} assetClass={valid} />}
    </div>
  )
}
