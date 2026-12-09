import { useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light'
const KEY = 'tx.theme'
const listeners = new Set<() => void>()

function systemTheme(): Theme {
  return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

function current(): Theme {
  return document.documentElement.classList.contains('light') ? 'light' : 'dark'
}

export function setTheme(t: Theme) {
  const root = document.documentElement
  root.classList.add('theme-transition')
  root.classList.remove('light', 'dark')
  root.classList.add(t)
  try { localStorage.setItem(KEY, t) } catch { /* storage unavailable */ }
  listeners.forEach((l) => l())
  window.setTimeout(() => root.classList.remove('theme-transition'), 250)
}

// Follow the OS setting until the user picks a theme explicitly.
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
  if (!localStorage.getItem(KEY)) {
    document.documentElement.classList.remove('light', 'dark')
    document.documentElement.classList.add(systemTheme())
    listeners.forEach((l) => l())
  }
})

export function useTheme() {
  const theme = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb) },
    current,
  )
  return { theme, setTheme, toggle: () => setTheme(theme === 'dark' ? 'light' : 'dark') }
}

/** Resolved token colors for canvas/SVG renderers that cannot read CSS variables. Re-reads on theme change. */
export function useThemeColors() {
  const { theme } = useTheme()
  const cs = getComputedStyle(document.documentElement)
  const g = (n: string) => cs.getPropertyValue(n).trim()
  return {
    theme,
    bg: g('--c-bg'), card: g('--c-card'), elevated: g('--c-elevated'), line: g('--c-line'),
    fg: g('--c-fg'), fg2: g('--c-fg2'), muted: g('--c-muted'),
    accent: g('--c-accent'), accentStrong: g('--c-accent-strong'), cyan: g('--c-cyan'),
    up: g('--c-up'), down: g('--c-down'), ai: g('--c-ai'),
  }
}
