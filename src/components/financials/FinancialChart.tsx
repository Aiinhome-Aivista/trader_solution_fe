import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, CardHeader } from '@/components/ui/primitives'
import { fmtMoneyCompact } from '@/lib/financials'
import { useThemeColors } from '@/lib/theme'

export interface ChartSeries { key: string; label: string; color: 'accent' | 'cyan' | 'up' | 'down' | 'fg2' }

/** Trend chart over reporting periods (oldest → newest). Missing values stay as gaps; they are never plotted as zero. */
export default function FinancialChart({
  title, data, series, kind = 'bar', format = 'money', currency, right,
}: {
  title: string
  data: Record<string, string | number | null>[]
  series: ChartSeries[]
  kind?: 'bar' | 'line'
  format?: 'money' | 'percent'
  currency?: string | null
  right?: React.ReactNode
}) {
  const k = useThemeColors()
  const has = data.some((d) => series.some((s) => typeof d[s.key] === 'number'))
  const fmt = (v: unknown) => (typeof v !== 'number' ? '—' : format === 'percent' ? `${(v * 100).toFixed(1)}%` : fmtMoneyCompact(v))
  const color = (c: ChartSeries['color']) => k[c as keyof typeof k] as string
  const axis = { tick: { fill: k.fg2, fontSize: 10 }, axisLine: false, tickLine: false } as const
  const tip = { contentStyle: { background: k.elevated, border: `1px solid ${k.line}`, borderRadius: 4, color: k.fg, fontSize: 12 } }
  return (
    <Card data-testid={`chart-${title}`}>
      <CardHeader title={title} right={right ?? (currency && format === 'money' ? <span className="text-[10px] text-muted">{currency}</span> : undefined)} />
      <div className="h-56 p-2">
        {!has ? (
          <div className="grid h-full place-items-center text-xs text-muted">Not available for the selected periods</div>
        ) : (
          <ResponsiveContainer>
            {kind === 'bar' ? (
              <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={k.line} strokeOpacity={0.4} vertical={false} />
                <XAxis dataKey="period" {...axis} />
                <YAxis {...axis} width={56} tickFormatter={fmt} />
                <Tooltip {...tip} formatter={(v, n) => [fmt(v), n]} cursor={{ fill: k.line, fillOpacity: 0.25 }} />
                {series.length > 1 && <Legend wrapperStyle={{ fontSize: 11 }} />}
                {series.map((s) => (
                  <Bar key={s.key} dataKey={s.key} name={s.label} fill={color(s.color)} radius={[2, 2, 0, 0]} isAnimationActive={false} />
                ))}
              </BarChart>
            ) : (
              <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={k.line} strokeOpacity={0.4} vertical={false} />
                <XAxis dataKey="period" {...axis} />
                <YAxis {...axis} width={56} tickFormatter={fmt} />
                <Tooltip {...tip} formatter={(v, n) => [fmt(v), n]} />
                {series.length > 1 && <Legend wrapperStyle={{ fontSize: 11 }} />}
                {series.map((s) => (
                  <Line key={s.key} dataKey={s.key} name={s.label} stroke={color(s.color)} strokeWidth={2} dot={{ r: 3 }} connectNulls={false} isAnimationActive={false} />
                ))}
              </LineChart>
            )}
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  )
}
