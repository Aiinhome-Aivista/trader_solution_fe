import { Link, useSearchParams } from 'react-router-dom'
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

export default function Markets() {
  const [params, setParams] = useSearchParams()
  const raw = (params.get('tab') ?? 'stocks').toLowerCase() as AssetClass
  const ac: AssetClass = raw in FROM_SLUG ? raw : 'stocks'
  const tab = FROM_SLUG[ac]

  const onTabChange = (next: (typeof CLASSES)[number]) => {
    const slug = SLUG[next]
    setParams(slug === 'stocks' ? {} : { tab: slug })
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-sm font-semibold uppercase tracking-widest">Markets</h1>
        {ac !== 'stocks' && (
          <Link to={`/markets/${ac}`} className="text-xs text-cyan hover:underline">
            Open dedicated {tab} page →
          </Link>
        )}
      </div>
      <Tabs tabs={CLASSES} value={tab} onChange={onTabChange} />
      {ac === 'options' ? <OptionsMarket /> : <AssetClassMarket key={ac} assetClass={ac} />}
    </div>
  )
}
