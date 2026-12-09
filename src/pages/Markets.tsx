import { useState } from 'react'
import QuotesTable from '@/components/QuotesTable'
import { Card, CardHeader, DataBadge, Tabs } from '@/components/ui/primitives'
import { QueryState } from '@/components/ui/QueryState'
import { SYMBOLS, useQuotes } from '@/lib/market'

const CLASSES = ['Stocks', 'ETFs', 'Indices', 'Forex', 'Crypto', 'Futures', 'Options'] as const

export default function Markets() {
  const { data, isLoading, error } = useQuotes(SYMBOLS)
  const [tab, setTab] = useState<(typeof CLASSES)[number]>('Stocks')
  return (
    <div className="space-y-3">
      <h1 className="text-sm font-semibold uppercase tracking-widest">Markets</h1>
      <Tabs tabs={CLASSES} value={tab} onChange={setTab} />
      <Card>
        <CardHeader title={tab} right={<DataBadge kind="delayed" source="Yahoo Finance" />} />
        {tab === 'Stocks' ? (
          data ? <QuotesTable data={data} /> : <QueryState loading={isLoading} error={error} />
        ) : (
          <p className="p-8 text-center text-sm text-muted">
            No {tab.toLowerCase()} data yet. This asset class is enabled once a market-data provider with licensed coverage is connected.
          </p>
        )}
      </Card>
    </div>
  )
}
