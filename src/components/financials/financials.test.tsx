import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import FinancialChart from '@/components/financials/FinancialChart'
import FinancialOverview from '@/components/financials/FinancialOverview'
import FinancialPeriodSelector from '@/components/financials/FinancialPeriodSelector'
import FinancialRatios from '@/components/financials/FinancialRatios'
import FinancialStatementTable from '@/components/financials/FinancialStatementTable'
import { fmtCell, fmtMoneyCompact, pickScale, seriesOf } from '@/lib/financials'
import Financials from '@/pages/Financials'
import { balanceFixture, incomeFixture, ratiosFixture, summaryFixture } from '@/test/fixtures'

const request = vi.fn()
vi.mock('@/lib/api', () => ({ api: { request: (...a: unknown[]) => request(...a) } }))
vi.mock('@/lib/market', async (orig) => ({ ...(await orig<typeof import('@/lib/market')>()), searchSymbols: vi.fn().mockResolvedValue([]) }))

function wrap(ui: React.ReactNode, path = '/') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}><MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter></QueryClientProvider>)
}

/** Answers every /fundamentals request from fixtures, keyed by URL, recording the calls. */
function mockApi(over: Record<string, unknown> = {}) {
  request.mockImplementation(async (url: string) => {
    for (const [frag, val] of Object.entries(over)) if (url.includes(frag)) { if (val instanceof Error) throw val; return val }
    if (url.includes('/income-statement')) return incomeFixture({ period: url.includes('quarterly') ? 'quarterly' : 'annual' })
    if (url.includes('/balance-sheet')) return balanceFixture()
    if (url.includes('/cash-flow')) return { ...incomeFixture(), statement: 'cashflow' }
    if (url.includes('/ratios')) return ratiosFixture()
    if (url.includes('/summary')) return summaryFixture()
    if (url.includes('/profile')) return { symbol: 'TST', company_name: 'Test Corp', exchange: 'NASDAQ', sector: 'Technology', industry: 'Software', country: 'US', currency: 'USD', market_cap: 5e9, description: null, availability: 'available', source: 'fmp', served_from: 'provider', stale: false, message: null, last_updated: null, website: null }
    throw new Error(`unexpected ${url}`)
  })
}

beforeEach(() => { request.mockReset(); mockApi() })
afterEach(cleanup)

describe('number formatting', () => {
  it('formats thousands separators, scale, negatives and missing values', () => {
    expect(fmtCell(1_234_000_000, 'currency', 'millions')).toBe('1,234')
    expect(fmtCell(-50_000_000, 'currency', 'millions')).toBe('(50)')
    expect(fmtCell(1234.5, 'currency', 'units')).toBe('1,235')
    expect(fmtCell(null, 'currency', 'millions')).toBe('—')
    expect(fmtCell(0.4167, 'percent')).toBe('41.7%')
    expect(fmtCell(-0.05, 'percent')).toBe('(5.0%)')
    expect(fmtCell(2.244, 'per_share')).toBe('2.24')
    expect(fmtCell(15_408_095_000, 'shares')).toBe('15,408.10M')
    expect(fmtCell(0, 'currency', 'units')).toBe('0') // a genuine zero is shown; only null becomes a dash
    expect(fmtMoneyCompact(-3.4e12, 'USD')).toBe('(USD 3.4T)')
  })
  it('picks one table-wide scale from the largest figure', () => {
    expect(pickScale([{ fmt: 'currency', values: [391e9, null] }])).toBe('millions')
    expect(pickScale([{ fmt: 'currency', values: [250_000] }])).toBe('thousands')
    expect(pickScale([{ fmt: 'currency', values: [900] }, { fmt: 'per_share', values: [1e12] }])).toBe('units')
  })
  it('builds chronological chart series and keeps gaps as null', () => {
    const s = seriesOf(incomeFixture(), { rev: 'total_revenue', cost: 'cost_of_revenue' }, 'annual')
    expect(s.map((p) => p.period)).toEqual(['FY 2023', 'FY 2024'])
    expect(s[0].cost).toBeNull()
  })
})

describe('FinancialStatementTable', () => {
  const show = (data = incomeFixture(), isLoading = false, error: unknown = null) =>
    wrap(<FinancialStatementTable title="Income Statement" data={data} isLoading={isLoading} error={error} />)

  it('renders periods as columns, currency and scale, and reported vs calculated rows', () => {
    show()
    expect(screen.getByText('FY 2024')).toBeTruthy()
    expect(screen.getByText('FY 2023')).toBeTruthy()
    expect(screen.getByText(/USD · in millions/)).toBeTruthy()
    const rev = screen.getByTestId('row-total_revenue')
    expect(within(rev).getByText('1,200')).toBeTruthy()
    expect(within(rev).getByText('1,000')).toBeTruthy()
    const margin = screen.getByTestId('row-operating_margin')
    expect(within(margin).getByText('Calculated')).toBeTruthy()
    expect(within(margin).getByText('Operating Income / Revenue')).toBeTruthy() // methodology shown, not hidden
    expect(within(margin).getByText('25.0%')).toBeTruthy()
  })

  it('shows negatives in parentheses, missing as a dash (never 0) and flags unavailable rows', () => {
    show()
    expect(within(screen.getByTestId('row-net_income')).getByText('(50)')).toBeTruthy()
    const cost = screen.getByTestId('row-cost_of_revenue')
    expect(within(cost).getByText('700')).toBeTruthy()
    expect(within(cost).getAllByText('—').length).toBe(1)
    const rd = screen.getByTestId('row-research_and_development')
    expect(within(rd).getAllByText('—').length).toBe(2)
    expect(within(rd).getByText('Unavailable')).toBeTruthy()
  })

  it('collapses and expands sections', () => {
    show()
    expect(screen.queryByTestId('row-total_revenue')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Revenue/ }))
    expect(screen.queryByTestId('row-total_revenue')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Revenue/ }))
    expect(screen.queryByTestId('row-total_revenue')).toBeTruthy()
  })

  it('shows data provenance and the stale banner', () => {
    show(incomeFixture({ stale: true, message: 'Showing stored data: providers are currently unavailable.', served_from: 'database' }))
    const prov = screen.getByTestId('fin-provenance')
    expect(prov.textContent).toContain('fmp')
    expect(prov.textContent).toContain('Annual')
    expect(prov.textContent).toContain('USD')
    expect(prov.textContent).toContain('STALE')
    expect(screen.getByRole('status').textContent).toContain('providers are currently unavailable')
  })

  it('renders loading, error and empty states', () => {
    const { unmount } = show(undefined as never, true)
    expect(screen.getByRole('status', { name: /loading/i })).toBeTruthy()
    unmount()
    const e = show(undefined as never, false, new Error('boom'))
    expect(screen.getByText('Financial data could not be loaded')).toBeTruthy()
    e.unmount()
    show(incomeFixture({ availability: 'unavailable', periods: [], rows: [], message: 'No financial data is available for this symbol.' }))
    expect(screen.getByText('No financial data available')).toBeTruthy()
    expect(screen.getByText(/No financial data is available for this symbol/)).toBeTruthy()
  })

  it('reports the accounting-equation check on the balance sheet', () => {
    wrap(<FinancialStatementTable title="Balance Sheet" data={balanceFixture()} isLoading={false} error={null} />)
    expect(screen.getByTestId('accounting-check').textContent).toContain('1 of 2 periods reconcile')
  })
})

describe('FinancialPeriodSelector', () => {
  it('toggles annual / quarterly', () => {
    const onChange = vi.fn()
    render(<FinancialPeriodSelector value="annual" onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'Annual' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Quarterly' }))
    expect(onChange).toHaveBeenCalledWith('quarterly')
  })
})

describe('FinancialRatios', () => {
  it('lists ratios by group with kind badges, methodology and provider cross-check', async () => {
    wrap(<FinancialRatios symbol="TST" period="annual" />)
    await screen.findByTestId('ratio-gross_margin')
    expect(request.mock.calls[0][0]).toContain('/fundamentals/TST/ratios?period=annual')
    expect(within(screen.getByTestId('ratio-gross_margin')).getAllByText('Calculated').length).toBe(2)
    expect(within(screen.getByTestId('ratio-gross_margin')).getByText('41.7%')).toBeTruthy()
    expect(within(screen.getByTestId('ratio-current_ratio')).getAllByText('—').length).toBe(2) // unavailable, not zero
    expect(within(screen.getByTestId('ratio-pe')).getByText('10.00×')).toBeTruthy()
    expect(screen.getByText(/Valuation multiples apply to the latest period only/)).toBeTruthy()
    fireEvent.click(within(screen.getByTestId('ratio-gross_margin')).getByRole('button', { name: 'Gross Profit Margin' }))
    const info = screen.getByTestId('ratio-info-gross_margin')
    expect(info.textContent).toContain('Gross Profit / Revenue')
    expect(info.textContent).toContain('Provider-reported')
  })

  it('shows an error state without crashing', async () => {
    mockApi({ '/ratios': new Error('down') })
    wrap(<FinancialRatios symbol="TST" period="annual" />)
    expect(await screen.findByText('Financial data could not be loaded')).toBeTruthy()
  })
})

describe('FinancialOverview', () => {
  it('shows metric cards with reported/calculated/unavailable labels and loads statements lazily by symbol', async () => {
    wrap(<FinancialOverview symbol="TST" period="annual" />)
    const rev = await screen.findByTestId('metric-revenue')
    expect(rev.textContent).toContain('USD 1.2B')
    expect(rev.textContent).toContain('Reported')
    expect(screen.getByTestId('metric-revenue_growth').textContent).toContain('20.0%')
    expect(screen.getByTestId('metric-revenue_growth').textContent).toContain('Calculated')
    const fcf = screen.getByTestId('metric-free_cash_flow')
    expect(fcf.textContent).toContain('Unavailable')
    await screen.findByTestId('chart-Revenue trend (annual)')
    expect(screen.getByTestId('chart-Operating margin trend (annual)')).toBeTruthy()
    expect(screen.getByTestId('chart-Cash flow trend (annual)')).toBeTruthy()
  })

  it('compact mode (embedded in company details) skips the statement requests', async () => {
    wrap(<FinancialOverview symbol="TST" period="annual" compact />)
    await screen.findByTestId('metric-revenue')
    expect(request.mock.calls.every(([u]) => String(u).includes('/summary'))).toBe(true)
  })

  it('re-queries when the period changes', async () => {
    const { rerender } = render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter><FinancialOverview symbol="TST" period="annual" /></MemoryRouter>
      </QueryClientProvider>,
    )
    await screen.findByTestId('metric-revenue')
    rerender(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter><FinancialOverview symbol="TST" period="quarterly" /></MemoryRouter>
      </QueryClientProvider>,
    )
    await waitFor(() => expect(request.mock.calls.some(([u]) => String(u).includes('/summary?period=quarterly'))).toBe(true))
    await waitFor(() => expect(request.mock.calls.some(([u]) => String(u).includes('/income-statement?period=quarterly'))).toBe(true))
  })
})

describe('FinancialChart', () => {
  it('shows an explicit empty state when no values exist (gaps are not zero)', () => {
    render(<FinancialChart title="Revenue" data={[{ period: 'FY 2024', revenue: null }]} series={[{ key: 'revenue', label: 'Revenue', color: 'accent' }]} />)
    expect(screen.getByText('Not available for the selected periods')).toBeTruthy()
  })
  it('renders a chart card when data exists', () => {
    render(<FinancialChart title="Revenue" data={[{ period: 'FY 2024', revenue: 5 }]} series={[{ key: 'revenue', label: 'Revenue', color: 'accent' }]} currency="USD" />)
    expect(screen.getByTestId('chart-Revenue')).toBeTruthy()
    expect(screen.queryByText('Not available for the selected periods')).toBeNull()
  })
})

describe('Financials page', () => {
  function Where() {
    const l = useLocation()
    return <div data-testid="where">{l.pathname}{l.search}</div>
  }
  const page = (path: string) => wrap(
    <><Where /><Routes><Route path="/financials" element={<Financials />} /><Route path="/financials/:symbol" element={<Financials />} /></Routes></>, path)

  it('without a company offers search and example tickers', () => {
    page('/financials')
    expect(screen.getByText('Search a company to research its financials')).toBeTruthy()
    for (const s of ['AAPL', 'MSFT', 'NVDA', 'GOOGL', 'AMZN', 'TSLA', 'META', 'JPM']) expect(screen.getByRole('link', { name: s })).toBeTruthy()
    expect(request).not.toHaveBeenCalled()
  })

  it('loads the selected company, header profile and keeps it while switching tabs and period', async () => {
    page('/financials/TST')
    expect(await screen.findByText('Test Corp')).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: 'Income Statement' }))
    await screen.findByTestId('row-total_revenue')
    fireEvent.click(screen.getByRole('button', { name: 'Quarterly' }))
    await waitFor(() => expect(request.mock.calls.some(([u]) => String(u).includes('/income-statement?period=quarterly'))).toBe(true))
    fireEvent.click(screen.getByRole('tab', { name: 'Balance Sheet' }))
    await screen.findByTestId('row-total_assets')
    expect(screen.getByTestId('where').textContent).toBe('/financials/TST?tab=balance&period=quarterly')
    fireEvent.click(screen.getByRole('tab', { name: 'Financial Ratios' }))
    await screen.findByTestId('ratio-gross_margin')
    expect(screen.getByText('Test Corp')).toBeTruthy()
  })

  it('selecting a company from the search keeps the current tab and period', async () => {
    page('/financials/TST?tab=cashflow&period=quarterly')
    const box = screen.getByRole('combobox')
    fireEvent.focus(box)
    fireEvent.mouseDown(await screen.findByText('Apple Inc.'))
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/financials/AAPL?tab=cashflow&period=quarterly'))
  })

  it('one failing statement does not block the others', async () => {
    mockApi({ '/income-statement': new Error('provider down') })
    page('/financials/TST?tab=income')
    expect(await screen.findByText('Financial data could not be loaded')).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: 'Balance Sheet' }))
    expect(await screen.findByTestId('row-total_assets')).toBeTruthy()
  })
})
