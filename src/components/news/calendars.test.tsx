import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { store } from '@/store'
import * as events from '@/lib/events'
import EconomicCalendar from './EconomicCalendar'
import EarningsCalendar from './EarningsCalendar'
import IpoCalendar from './IpoCalendar'

vi.mock('@/lib/events', async (orig) => ({
  ...(await orig<typeof import('@/lib/events')>()),
  useIpoEvents: vi.fn(),
  useEconomicEvents: vi.fn(),
  useEarningsEvents: vi.fn(),
  useProviderStatus: vi.fn(() => ({ data: undefined, isLoading: false, error: null })),
}))

const fresh = {
  stale: false,
  warning: null,
  attributions: [{ provider: 'Xflot', text: 'IPO data & unofficial GMP: Xflot', url: 'https://www.xflot.com' }],
  coverage: 'IPOs.markets: India only',
  lastSuccessfulSync: 1797000000,
  providerConfigured: true,
  dataKind: 'delayed' as const,
  source: 'IPOs.markets + Xflot',
  asOf: 1797000000,
}

const ipo = (o: Partial<events.IpoEventItem> = {}): events.IpoEventItem => ({
  companyName: 'Acme Limited', description: null, symbol: 'ACME', exchange: 'NSE', country: 'IN', industry: null,
  expectedDate: '2026-12-20', priceRange: '₹175 – ₹180', finalPrice: null, sharesOffered: null, dealSize: null, status: 'Upcoming',
  openDate: '2026-12-20', closeDate: '2026-12-22', listingDate: null, priceBandLow: 175, priceBandHigh: 180, issueSizeCr: 45.5,
  lotSize: 800, subscriptionX: null, listingGainPct: null, gmp: 12, gmpPct: 6.6, gmpDisputed: null, gmpClassification: 'unofficial',
  board: 'SME', sources: ['IPOs.markets', 'Xflot'], source: 'IPOs.markets + Xflot', fetchedAt: 1797000000, ...o,
})

const ipoResp = (items: events.IpoEventItem[], extra = {}) => ({
  data: { items, total: items.length, page: 1, pageSize: 25, countries: ['IN'], exchanges: ['NSE'], statuses: ['Upcoming'], industries: [], ...fresh, ...extra },
  isLoading: false, isFetching: false, error: null, refetch: vi.fn(),
})

function wrap(ui: React.ReactElement) {
  const qc = new QueryClient()
  return render(
    <Provider store={store}>
      <QueryClientProvider client={qc}>
        <MemoryRouter>{ui}</MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  )
}

const mocked = <T,>(fn: unknown) => fn as ReturnType<typeof vi.fn> & T

beforeEach(() => vi.clearAllMocks())

describe('IpoCalendar', () => {
  it('renders dates, price band, issue size, lot size and labels GMP as unofficial', () => {
    mocked(events.useIpoEvents).mockReturnValue(ipoResp([ipo()]))
    wrap(<IpoCalendar />)
    expect(screen.getByText('Acme Limited')).toBeInTheDocument()
    expect(screen.getByText('₹175 – ₹180')).toBeInTheDocument()
    expect(screen.getByText('₹45.5 Cr')).toBeInTheDocument()
    expect(screen.getByText('800')).toBeInTheDocument()
    expect(screen.getByText('Unofficial')).toBeInTheDocument()
    expect(screen.getByText(/GMP \(unofficial\)/)).toBeInTheDocument()
    expect(screen.getByText(/not investment advice/i)).toBeInTheDocument()
  })

  it('shows an em dash (not 0) for missing subscription, GMP and issue size', () => {
    mocked(events.useIpoEvents).mockReturnValue(ipoResp([ipo({ gmp: null, gmpPct: null, gmpClassification: null, issueSizeCr: null, lotSize: null })]))
    wrap(<IpoCalendar />)
    expect(screen.queryByText('Unofficial')).toBeNull()
    expect(screen.queryByText(/^0$/)).toBeNull()
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(4)
  })

  it('offers all five sections and requests the matching status from the server', () => {
    const hook = mocked(events.useIpoEvents)
    hook.mockReturnValue(ipoResp([ipo()]))
    wrap(<IpoCalendar />)
    for (const label of ['Upcoming', 'Open', 'Closing Soon', 'Recently Listed', 'Historical']) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
    }
    fireEvent.click(screen.getByRole('button', { name: 'Closing Soon' }))
    expect(hook).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'Closing Soon', page: 1 }))
  })

  it('debounces search and passes it as q', async () => {
    const hook = mocked(events.useIpoEvents)
    hook.mockReturnValue(ipoResp([ipo()]))
    wrap(<IpoCalendar />)
    fireEvent.change(screen.getByLabelText('Search IPOs'), { target: { value: 'acme' } })
    await vi.waitFor(() => expect(hook).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'acme' })))
  })

  it('shows loading, empty, error and unavailable states without mock rows', () => {
    const hook = mocked(events.useIpoEvents)
    hook.mockReturnValue({ ...ipoResp([]), data: undefined, isLoading: true })
    const { unmount } = wrap(<IpoCalendar />)
    expect(screen.queryByText('Acme Limited')).toBeNull()
    unmount()

    hook.mockReturnValue(ipoResp([]))
    const r2 = wrap(<IpoCalendar />)
    expect(screen.getByText('No IPOs match your filters')).toBeInTheDocument()
    r2.unmount()

    hook.mockReturnValue({ ...ipoResp([]), data: undefined, error: new Error('x') })
    const r3 = wrap(<IpoCalendar />)
    expect(screen.getByText(/Failed to load IPO calendar/)).toBeInTheDocument()
    r3.unmount()

    hook.mockReturnValue(ipoResp([], { providerConfigured: false }))
    wrap(<IpoCalendar />)
    expect(screen.getByText('IPO data is unavailable')).toBeInTheDocument()
  })

  it('shows the stale-data warning while still showing stored rows', () => {
    mocked(events.useIpoEvents).mockReturnValue(ipoResp([ipo()], { stale: true, warning: 'Provider unavailable - showing the last stored data.' }))
    wrap(<IpoCalendar />)
    expect(screen.getByRole('alert')).toHaveTextContent('Stale data')
    expect(screen.getByText('Acme Limited')).toBeInTheDocument()
  })

  it('is mobile-safe: table scrolls horizontally and filter bars wrap', () => {
    mocked(events.useIpoEvents).mockReturnValue(ipoResp([ipo()]))
    const { container } = wrap(<IpoCalendar />)
    expect(container.querySelector('table')?.parentElement).toHaveClass('overflow-x-auto')
    expect(container.querySelector('[role="group"]')).toHaveClass('flex-wrap')
  })
})

describe('EconomicCalendar', () => {
  const ev = (o: Partial<events.EconomicEventItem> = {}): events.EconomicEventItem => ({
    providerEventId: 'e1', eventName: 'CPI YoY', country: 'US', region: 'North America', currency: 'USD', category: 'Inflation / CPI',
    impact: 'High', eventDate: '2026-12-13', eventTime: '13:30', timezone: 'UTC', originalTimezone: 'UTC', timestamp: 1797197400,
    previousValue: '2.6%', forecastValue: null, actualValue: null, unit: null, description: null, source: 'ShowMyTrades', fetchedAt: 1797000000, ...o,
  })
  const resp = (items: events.EconomicEventItem[], extra = {}) => ({
    data: { items, total: items.length, page: 1, pageSize: 25, countries: ['US'], regions: [], currencies: ['USD', 'EUR'], categories: [], impacts: ['High'], ...fresh, source: 'ShowMyTrades', ...extra },
    isLoading: false, isFetching: false, error: null, refetch: vi.fn(),
  })

  it('renders event, impact badge, currency chip and previous/forecast/actual with dashes for missing', () => {
    mocked(events.useEconomicEvents).mockReturnValue(resp([ev()]))
    wrap(<EconomicCalendar />)
    expect(screen.getByText('CPI YoY')).toBeInTheDocument()
    expect(screen.getByText('HIGH')).toBeInTheDocument()
    expect(screen.getAllByText('USD').length).toBeGreaterThanOrEqual(2) // filter option + row chip
    expect(screen.getByText('2.6%')).toBeInTheDocument()
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(2)
  })

  it('offers quick ranges, list/calendar views and a currency filter that is sent to the server', () => {
    const hook = mocked(events.useEconomicEvents)
    hook.mockReturnValue(resp([ev()]))
    wrap(<EconomicCalendar />)
    for (const label of ['Today', 'Tomorrow', 'This Week', 'Next Week']) expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /List View/ })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Currency filter'), { target: { value: 'EUR' } })
    expect(hook).toHaveBeenLastCalledWith(expect.objectContaining({ currency: 'EUR' }))
    fireEvent.change(screen.getByLabelText('Impact level filter'), { target: { value: 'High' } })
    expect(hook).toHaveBeenLastCalledWith(expect.objectContaining({ impact: 'High' }))
  })

  it('shows stale warning and an unavailable state instead of fake events', () => {
    const hook = mocked(events.useEconomicEvents)
    hook.mockReturnValue(resp([ev()], { stale: true, warning: 'Provider unavailable - showing the last stored data.' }))
    const r = wrap(<EconomicCalendar />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    r.unmount()
    hook.mockReturnValue(resp([], { providerConfigured: false }))
    wrap(<EconomicCalendar />)
    expect(screen.getByText('Economic calendar data is unavailable')).toBeInTheDocument()
  })
})

describe('EarningsCalendar', () => {
  const row = (o: Partial<events.EarningsEventItem> = {}): events.EarningsEventItem => ({
    symbol: 'AAPL', companyName: 'Apple Inc.', exchange: 'NASDAQ', country: 'US', sector: null, marketCap: null, reportDate: '2026-12-15',
    timing: 'After Market Close', estimatedEps: 1.5, reportedEps: null, epsSurprise: null, epsSurprisePct: null, estimatedRevenue: null,
    reportedRevenue: null, revenueSurprise: null, revenueSurprisePct: null, currency: 'USD', status: 'upcoming', source: 'Finnhub', fetchedAt: 1797000000, ...o,
  })
  const resp = (items: events.EarningsEventItem[], extra = {}) => ({
    data: { items, total: items.length, page: 1, pageSize: 25, exchanges: ['NASDAQ'], sectors: [], timings: [], ...fresh, source: 'Finnhub', ...extra },
    isLoading: false, isFetching: false, error: null, refetch: vi.fn(),
  })

  it('renders rows with provenance and links; search is sent to the server', async () => {
    const hook = mocked(events.useEarningsEvents)
    hook.mockReturnValue(resp([row()]))
    wrap(<EarningsCalendar />)
    expect(screen.getByText('Apple Inc.')).toBeInTheDocument()
    expect(screen.getByText(/Source: Finnhub/)).toBeInTheDocument()
    fireEvent.change(screen.getByPlaceholderText(/search/i), { target: { value: 'aapl' } })
    await vi.waitFor(() => expect(hook).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'aapl' })))
  })

  it('shows the empty state when nothing matches', () => {
    mocked(events.useEarningsEvents).mockReturnValue(resp([]))
    wrap(<EarningsCalendar />)
    expect(screen.getByText('No earnings releases match your filters')).toBeInTheDocument()
  })
})
