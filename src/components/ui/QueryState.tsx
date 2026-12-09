import { Skeleton } from '@/components/ui/primitives'

export function QueryState({ loading, error }: { loading: boolean; error: unknown }) {
  if (loading) {
    return (
      <div className="space-y-2 p-4" role="status" aria-label="Loading live data">
        {Array.from({ length: 6 }, (_, n) => <Skeleton key={n} className="h-5" />)}
      </div>
    )
  }
  if (error) return <p className="p-8 text-center text-sm text-down">Live market data is unavailable right now. It will retry automatically.</p>
  return null
}
