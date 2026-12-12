/** Pure formatting helpers for the News & Events calendars (unit-tested). */

/** ISO country code -> flag emoji. Returns '' for anything that is not two letters (never guesses). */
export function flagEmoji(code: string | null | undefined): string {
  const c = (code ?? '').trim().toUpperCase()
  if (!/^[A-Z]{2}$/.test(c)) return ''
  return String.fromCodePoint(...[...c].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65))
}

export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Missing is shown as an em dash, never as 0. */
export function fmtNum(v: number | null | undefined, digits = 2): string {
  return v == null || Number.isNaN(v) ? '—' : v.toLocaleString('en-IN', { maximumFractionDigits: digits })
}

export function fmtDate(v: string | null | undefined): string {
  if (!v) return '—'
  const d = new Date(`${v}T00:00:00`)
  return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function fmtInrCr(v: number | null | undefined): string {
  return v == null ? '—' : `₹${fmtNum(v, 2)} Cr`
}

export function fmtSubscription(x: number | null | undefined): string {
  return x == null ? '—' : `${fmtNum(x, 2)}x`
}

export function ipoStatusTone(status: string | null): 'up' | 'down' | 'info' | 'warn' | 'neutral' {
  switch (status) {
    case 'Open':
    case 'Recently Listed':
    case 'Listed':
      return 'up'
    case 'Closing Soon':
    case 'Postponed':
      return 'warn'
    case 'Upcoming':
    case 'Pricing':
    case 'Filed':
    case 'Registration pending':
      return 'info'
    case 'Pricing announced':
      return 'warn'
    case 'Withdrawn':
      return 'down'
    default:
      return 'neutral'
  }
}

/** Server filter value for each IPO tab. */
export const IPO_SECTIONS = [
  ['', 'All'],
  ['Upcoming', 'Upcoming'],
  ['Open', 'Open'],
  ['Closing Soon', 'Closing Soon'],
  ['Closed', 'Closed'],
  ['Listed', 'Listed'],
  ['Recently Listed', 'Recently Listed'],
  ['Historical', 'Historical'],
  ['Filed', 'Filed (SEC)'],
] as const

export const ECONOMIC_IMPACTS = ['High', 'Medium', 'Low'] as const

export function impactClass(impact: string | null): string {
  if (impact === 'High') return 'border-down/40 bg-down/10 text-down'
  if (impact === 'Medium') return 'border-warn/40 bg-warn/10 text-warn'
  if (impact === 'Low') return 'border-up/40 bg-up/10 text-up'
  return 'border-line bg-bg-2 text-muted'
}
