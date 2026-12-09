import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const fmtPrice = (n: number, digits = 2) =>
  n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })

export const fmtPct = (n: number) => `${n > 0 ? '+' : ''}${n.toFixed(2)}%`

export function fmtCompact(n: number) {
  return Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(n)
}

export const changeColor = (n: number) => (n > 0 ? 'text-up' : n < 0 ? 'text-down' : 'text-muted')
