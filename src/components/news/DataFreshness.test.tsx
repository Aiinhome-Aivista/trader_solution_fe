import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import DataFreshness from './DataFreshness'

const base = {
  source: 'ShowMyTrades',
  asOf: 1797000000,
  stale: false,
  warning: null,
  coverage: 'ShowMyTrades: USD, EUR',
  attributions: [{ provider: 'ShowMyTrades', text: 'Economic calendar by ShowMyTrades', url: 'https://showmytrades.com' }],
}

describe('DataFreshness', () => {
  it('shows source, last update, coverage and attribution; never claims real-time', () => {
    render(<DataFreshness data={base} />)
    expect(screen.getByText(/Source: ShowMyTrades/)).toBeInTheDocument()
    expect(screen.getByText(/Last updated:/)).toBeInTheDocument()
    expect(screen.getByText(/not real-time/i)).toBeInTheDocument()
    expect(screen.getByText(/Coverage/)).toBeInTheDocument()
    const link = screen.getByRole('link', { name: /ShowMyTrades/ })
    expect(link).toHaveAttribute('href', 'https://showmytrades.com')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('shows a stale-data warning when the server flags it', () => {
    render(<DataFreshness data={{ ...base, stale: true, warning: 'Provider unavailable - showing the last stored data.' }} />)
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Stale data')
    expect(alert).toHaveTextContent('last stored data')
  })

  it('renders untrusted provider text as text, not HTML', () => {
    render(<DataFreshness data={{ ...base, source: '<img src=x onerror=alert(1)>' }} />)
    expect(document.querySelector('img')).toBeNull()
    expect(screen.getByText(/<img src=x/)).toBeInTheDocument()
  })

  it('renders the caveat note', () => {
    render(<DataFreshness data={base} note="GMP is unofficial." />)
    expect(screen.getByText('GMP is unofficial.')).toBeInTheDocument()
  })
})
