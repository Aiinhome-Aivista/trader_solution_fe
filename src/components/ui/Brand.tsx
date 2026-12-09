import { cn } from '@/lib/utils'

/** TRADIENT + amber X. Geometric mark: two crossing strokes echoing the X. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="5" fill="var(--c-sidebar)" stroke="var(--c-line)" />
      <path d="M9 9 L23 23" stroke="var(--c-accent)" strokeWidth="3.2" strokeLinecap="square" />
      <path d="M23 9 L9 23" stroke="var(--c-fg)" strokeWidth="3.2" strokeLinecap="square" />
    </svg>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn('font-sans font-bold tracking-[0.14em]', className)} aria-label="TradientX">
      <span className="text-fg">TRADIENT</span>
      <span className="text-accent">X</span>
    </span>
  )
}
