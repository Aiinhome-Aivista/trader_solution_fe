import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, CardHeader } from '@/components/ui/primitives'
import { UNIT_DIVISOR, type UnitScale } from '@/lib/fundamentals'
import { useThemeColors } from '@/lib/theme'

export interface ChartSeries {
  key: string
  label: string
  color?: 'accent' | 'cyan' | 'up' | 'down' | 'ai'
}

export default function FinancialChart({
  title,
  data,
  series,
  kind = 'bar',
  unit = 'millions',
  isPct = false,
  onNavigate,
}: {
  title: string
  data: Record<string, string | number | null | undefined>[]
  series: ChartSeries[]
  kind?: 'bar' | 'line'
  unit?: UnitScale
  isPct?: boolean
  onNavigate?: () => void
}) {
  const c = useThemeColors()
  const colorMap = {
    accent: c.accent,
    cyan: c.cyan,
    up: c.up,
    down: c.down,
    ai: c.ai,
  }

  const scaled = data.map((row) => {
    const out: Record<string, string | number | null | undefined> = { label: row.label }
    for (const s of series) {
      const v = row[s.key]
      out[s.key] = typeof v === 'number' ? (isPct ? v : +(v / UNIT_DIVISOR[unit]).toFixed(2)) : null
    }
    return out
  })

  return (
    <Card className={onNavigate ? 'cursor-pointer transition-colors hover:border-cyan/60' : ''} onClick={onNavigate}>
      <CardHeader
        title={title}
        right={onNavigate && <span className="text-[11px] text-cyan hover:underline">Details →</span>}
      />
      <div className="h-56 p-2">
        {scaled.length === 0 ? (
          <div className="grid h-full place-items-center text-xs text-muted">No historical data available</div>
        ) : (
          <ResponsiveContainer>
            {kind === 'line' ? (
              <LineChart data={scaled} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={c.line} opacity={0.4} />
                <XAxis dataKey="label" tick={{ fill: c.fg2, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: c.fg2, fontSize: 11 }} axisLine={false} tickLine={false} width={54} />
                <Tooltip cursor={false} contentStyle={{ backgroundColor: c.card, borderColor: c.line, color: c.fg, fontSize: 12 }} />
                {series.length > 1 && <Legend wrapperStyle={{ fontSize: 11 }} />}
                {series.map((s) => (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.label}
                    stroke={colorMap[s.color ?? 'cyan']}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            ) : (
              <BarChart data={scaled} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={c.line} opacity={0.4} />
                <XAxis dataKey="label" tick={{ fill: c.fg2, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: c.fg2, fontSize: 11 }} axisLine={false} tickLine={false} width={54} />
                <Tooltip cursor={false} contentStyle={{ backgroundColor: c.card, borderColor: c.line, color: c.fg, fontSize: 12 }} />
                {series.length > 1 && <Legend wrapperStyle={{ fontSize: 11 }} />}
                {series.map((s) => (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    name={s.label}
                    fill={colorMap[s.color ?? 'accent']}
                    radius={[3, 3, 0, 0]}
                    isAnimationActive={false}
                  />
                ))}
              </BarChart>
            )}
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  )
}
