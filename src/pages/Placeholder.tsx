import { useLocation } from 'react-router-dom'
import { Hammer } from 'lucide-react'
import { NAV } from '@/components/layout/AppShell'
import { Card } from '@/components/ui/primitives'

export default function Placeholder() {
  const { pathname } = useLocation()
  const item = NAV.find((n) => n.to === pathname)
  const Icon = item?.icon ?? Hammer
  return (
    <div className="space-y-4">
      <h1 className="text-sm font-semibold uppercase tracking-widest">{item?.label ?? 'Not found'}</h1>
      <Card className="grid place-items-center gap-2 p-16 text-center">
        <Icon size={32} className="text-muted" />
        <p className="font-medium">Coming in a later phase</p>
        <p className="max-w-md text-sm text-muted">This module is part of the roadmap and is not built yet.</p>
      </Card>
    </div>
  )
}
