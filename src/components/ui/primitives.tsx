import { Slot } from '@radix-ui/react-slot'
import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode, Ref } from 'react'
import { cn } from '@/lib/utils'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost' | 'outline'
  size?: 'sm' | 'md'
  asChild?: boolean
}

export function Button({ className, variant = 'primary', size = 'md', asChild, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded font-medium transition-all disabled:opacity-50 disabled:pointer-events-none',
        size === 'sm' ? 'h-8 px-3 text-xs' : 'h-9 px-4 text-sm',
        variant === 'primary' && 'bg-accent text-on-accent shadow-[var(--glow-accent)] hover:bg-accent-hover',
        variant === 'outline' && 'border border-line text-fg hover:border-cyan hover:text-cyan',
        variant === 'ghost' && 'text-fg-2 hover:text-cyan hover:bg-bg-2',
        className,
      )}
      {...props}
    />
  )
}

export function Input({ className, ref, ...props }: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  return (
    <input
      ref={ref}
      className={cn(
        'h-8 w-full rounded border border-line bg-bg-2 px-3 text-sm text-fg placeholder:text-muted transition-colors hover:border-fg-2/40 focus:border-cyan focus:outline-none',
        className,
      )}
      {...props}
    />
  )
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-md border border-line bg-card shadow-[var(--shadow-card)]', className)} {...props} />
}

export function CardHeader({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-line px-3 py-2">
      <h2 className="text-[11px] font-semibold uppercase tracking-widest text-fg-2">{title}</h2>
      {right}
    </div>
  )
}

const KIND = {
  demo: { label: 'DEMO DATA', cls: 'border-warn/40 bg-warn/10 text-warn' },
  live: { label: 'LIVE', cls: 'border-up/40 bg-up/10 text-up' },
  delayed: { label: 'DELAYED', cls: 'border-cyan/40 bg-cyan/10 text-cyan' },
  historical: { label: 'HISTORICAL', cls: 'border-line bg-bg-2 text-muted' },
} as const

/** Every data surface must declare whether its data is live, delayed, historical or demo. */
export function DataBadge({ kind, source, asOf }: { kind: keyof typeof KIND; source?: string; asOf?: string }) {
  const k = KIND[kind]
  return (
    <span
      title={[source && `Source: ${source}`, asOf && `As of ${asOf}`].filter(Boolean).join(' · ') || undefined}
      className={cn('rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide', k.cls)}
    >
      {k.label}
    </span>
  )
}

/** Small status/label chip. `tone` follows the financial semantics (up/down/info/warn/ai). */
export function Badge({ tone = 'neutral', className, ...props }: HTMLAttributes<HTMLSpanElement> & { tone?: 'neutral' | 'up' | 'down' | 'info' | 'warn' | 'ai' }) {
  const tones = {
    neutral: 'border-line bg-bg-2 text-fg-2',
    up: 'border-up/40 bg-up/10 text-up',
    down: 'border-down/40 bg-down/10 text-down',
    info: 'border-cyan/40 bg-cyan/10 text-cyan',
    warn: 'border-warn/40 bg-warn/10 text-warn',
    ai: 'border-ai/40 bg-ai/10 text-ai',
  }
  return <span className={cn('inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide', tones[tone], className)} {...props} />
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton h-4 w-full', className)} aria-hidden />
}

export function EmptyState({ icon, title, hint }: { icon?: ReactNode; title: string; hint?: string }) {
  return (
    <div className="grid place-items-center gap-2 p-10 text-center">
      {icon && <div className="text-muted">{icon}</div>}
      <p className="text-sm font-medium">{title}</p>
      {hint && <p className="max-w-md text-xs text-muted">{hint}</p>}
    </div>
  )
}

/** Compact financial metric tile. */
export function Metric({ label, value, tone }: { label: string; value: ReactNode; tone?: 'up' | 'down' }) {
  return (
    <div className="rounded border border-line bg-bg-2 px-3 py-2">
      <div className="text-[10px] font-semibold uppercase tracking-widest text-muted">{label}</div>
      <div className={cn('num text-base font-semibold', tone === 'up' && 'text-up', tone === 'down' && 'text-down')}>{value}</div>
    </div>
  )
}

/** Tab strip with an amber active underline. */
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: readonly T[]; value: T; onChange: (t: T) => void }) {
  return (
    <div role="tablist" className="flex gap-1 border-b border-line">
      {tabs.map((t) => (
        <button
          key={t}
          role="tab"
          aria-selected={value === t}
          onClick={() => onChange(t)}
          className={cn('-mb-px border-b-2 px-3 py-2 text-xs font-medium uppercase tracking-wider transition-colors',
            value === t ? 'border-accent text-accent' : 'border-transparent text-fg-2 hover:text-cyan')}
        >
          {t}
        </button>
      ))}
    </div>
  )
}
