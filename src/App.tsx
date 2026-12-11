import { lazy, Suspense, useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Provider } from 'react-redux'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AppShell, { NAV } from '@/components/layout/AppShell'
import Auth from '@/pages/Auth'
import Markets from '@/pages/Markets'
import Placeholder from '@/pages/Placeholder'
import Screener from '@/pages/Screener'
import { api } from '@/lib/api'
import { signedIn, signedOut, store } from '@/store'

const Charts = lazy(() => import('@/pages/Charts'))
const Research = lazy(() => import('@/pages/Research'))
const StrategyLab = lazy(() => import('@/pages/StrategyLab'))
const AiResearch = lazy(() => import('@/pages/AiResearch'))
const QuoteDetail = lazy(() => import('@/pages/QuoteDetail'))
const Dashboard = lazy(() => import('@/pages/Dashboard'))
const AssetMarket = lazy(() => import('@/pages/AssetMarket'))
const News = lazy(() => import('@/pages/News'))
const FinancialStatements = lazy(() => import('@/pages/FinancialStatements'))

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } })

const BUILT = new Set([
  '/',
  '/markets',
  '/markets/etfs',
  '/markets/indices',
  '/markets/forex',
  '/markets/crypto',
  '/markets/futures',
  '/markets/options',
  '/screener',
  '/charts',
  '/research',
  '/financials',
  '/news',
  '/strategy-lab',
  '/ai',
])

let restoring = false
function restoreSession() {
  if (restoring) return
  restoring = true
  api.restore()
    .then((u) => store.dispatch(signedIn({ id: u.id, email: u.email, name: u.name })))
    .catch(() => store.dispatch(signedOut()))
}

export default function App() {
  useEffect(restoreSession, [])
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Suspense fallback={<div className="p-6 text-muted">Loading…</div>}>
          <Routes>
            <Route path="/login" element={<Auth mode="login" />} />
            <Route path="/register" element={<Auth mode="register" />} />
            <Route element={<AppShell />}>
              <Route index element={<Dashboard />} />
              <Route path="markets" element={<Markets />} />
              <Route path="markets/:assetClass" element={<AssetMarket />} />
              <Route path="screener" element={<Screener />} />
              <Route path="charts" element={<Charts />} />
              <Route path="research" element={<Research />} />
              <Route path="research/:symbol" element={<Research />} />
              <Route path="financials" element={<FinancialStatements />} />
              <Route path="financials/:symbol" element={<FinancialStatements />} />
              <Route path="news" element={<News />} />
              <Route path="strategy-lab" element={<StrategyLab />} />
              <Route path="ai" element={<AiResearch />} />
              <Route path="quote/:symbol" element={<QuoteDetail />} />
              {NAV.filter((n) => !BUILT.has(n.to)).map((n) => (
                <Route key={n.to} path={n.to.slice(1)} element={<Placeholder />} />
              ))}
              <Route path="*" element={<Placeholder />} />
            </Route>
          </Routes>
        </Suspense>
        </BrowserRouter>
      </QueryClientProvider>
    </Provider>
  )
}

