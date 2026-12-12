import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import {
  CandlestickChart,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Newspaper,
  RefreshCw,
  RotateCcw,
  Search,
  Star,
} from 'lucide-react'
import ChartTickerSearch from '@/components/charts/ChartTickerSearch'
import CorporateActions from '@/components/news/CorporateActions'
import DividendsCalendar from '@/components/news/DividendsCalendar'
import EarningsCalendar from '@/components/news/EarningsCalendar'
import EconomicCalendar from '@/components/news/EconomicCalendar'
import IpoCalendar from '@/components/news/IpoCalendar'
import NewsPreviewPopover from '@/components/news/NewsPreviewPopover'
import { Badge, Button, Card, DataBadge, EmptyState, Input, Skeleton, Tabs } from '@/components/ui/primitives'
import { timeAgo } from '@/lib/market'
import { NEWS_CATEGORIES, useCompanyNews, useMarketNews, type NewsArticle } from '@/lib/news'
import { cn } from '@/lib/utils'
import { useAppSelector } from '@/store'

const TABS = [
  'Market News',
  'Company News',
  'Economic Calendar',
  'Earnings',
  'Dividends',
  'IPOs',
  'Corporate Actions',
] as const

type NewsTab = (typeof TABS)[number]

function NewsCard({ article }: { article: NewsArticle }) {
  const [imgFailed, setImgFailed] = useState(false)
  return (
    <NewsPreviewPopover article={article}>
    <Card className="flex flex-col gap-3 p-3.5 transition-colors hover:border-cyan/60 sm:flex-row">
      {article.imageUrl && !imgFailed ? (
        <a href={article.contentUrl} target="_blank" rel="noreferrer noopener" className="shrink-0">
          <img
            src={article.imageUrl}
            alt=""
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-24 w-full rounded border border-line object-cover sm:w-36"
          />
        </a>
      ) : (
        <div className="hidden h-24 w-36 shrink-0 place-items-center rounded border border-line bg-bg-2 text-muted sm:grid">
          <Newspaper size={22} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] text-muted">
            <span className="font-semibold text-fg-2">{article.publisher}</span>
            <span>·</span>
            <span>{timeAgo(article.publishedAt)} ago</span>
            <Badge tone="neutral">{article.category}</Badge>
            <span className="ml-auto text-[10px] uppercase tracking-wider text-muted">{article.source}</span>
          </div>

          <a
            href={article.contentUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="group inline-flex items-start gap-1.5 text-sm font-semibold text-fg hover:text-cyan"
          >
            <span>{article.headline}</span>
            <ExternalLink size={13} className="mt-0.5 shrink-0 text-muted group-hover:text-cyan" />
          </a>

          {article.summary && (
            <p className="mt-1 line-clamp-2 text-xs text-fg-2">{article.summary}</p>
          )}
        </div>

        {article.relatedSymbols.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {article.relatedSymbols
              .flatMap((s) => s.split(','))
              .map((s) => s.trim())
              .filter(Boolean)
              .slice(0, 6)
              .map((sym) => (
              <Link
                key={sym}
                to={`/quote/${encodeURIComponent(sym)}`}
                className="rounded border border-line bg-bg-2 px-1.5 py-0.5 text-[10px] font-semibold text-accent hover:border-cyan hover:text-cyan"
              >
                {sym}
              </Link>
            ))}
          </div>
        )}
      </div>
    </Card>
    </NewsPreviewPopover>
  )
}

function PaginationBar({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number
  pageSize: number
  total: number
  onPage: (next: number) => void
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-card px-3 py-2 text-xs text-muted">
      <span>Showing {total === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}</span>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft size={13} /> Prev
        </Button>
        <span className="num">Page {page} / {totalPages}</span>
        <Button type="button" variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
          Next <ChevronRight size={13} />
        </Button>
      </div>
    </div>
  )
}

export default function News() {
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const watch = useAppSelector((s) => s.ui.watchlist)
  const initialTab: NewsTab =
    params.get('tab') === 'company'
      ? 'Company News'
      : params.get('tab') === 'economic'
        ? 'Economic Calendar'
        : params.get('tab') === 'earnings'
          ? 'Earnings'
          : params.get('tab') === 'dividends'
            ? 'Dividends'
            : params.get('tab') === 'ipos'
              ? 'IPOs'
              : params.get('tab') === 'actions'
                ? 'Corporate Actions'
                : 'Market News'
  const [tab, setTab] = useState<NewsTab>(initialTab)

  // Market News state
  const [category, setCategory] = useState<string>('All News')
  const [searchText, setSearchText] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const [publisher, setPublisher] = useState('')
  const [watchlistOnly, setWatchlistOnly] = useState(false)
  const [sortBy, setSortBy] = useState<'latest' | 'relevance'>('latest')
  const [marketPage, setMarketPage] = useState(1)

  // Company News state
  const [companySym, setCompanySym] = useState(() => (params.get('symbol') ?? 'AAPL').toUpperCase())
  const [companyPage, setCompanyPage] = useState(1)

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(searchText.trim())
      setMarketPage(1)
    }, 250)
    return () => clearTimeout(t)
  }, [searchText])

  const marketQuery = useMarketNews({
    category,
    q: debouncedQ || undefined,
    symbols: watchlistOnly && watch.length > 0 ? watch.join(',') : undefined,
    publisher: publisher || undefined,
    sort_by: sortBy,
    page: marketPage,
    page_size: 12,
  })

  const companyQuery = useCompanyNews(companySym, {
    page: companyPage,
    page_size: 12,
  })

  const activeQuery = tab === 'Company News' ? companyQuery : marketQuery
  const asOfUnix = activeQuery.data?.asOf
  const asOfStr = asOfUnix ? new Date(asOfUnix * 1000).toLocaleString() : undefined
  const sourceLabel = activeQuery.data?.source ?? 'Yahoo Finance'
  const dataKind = activeQuery.data?.dataKind ?? 'delayed'
  const from = `${location.pathname}${location.search}`

  const handleTabChange = (next: NewsTab) => {
    setTab(next)
    if (next === 'Company News') setParams({ tab: 'company', symbol: companySym })
    else if (next === 'Economic Calendar') setParams({ tab: 'economic' })
    else if (next === 'Earnings') setParams({ tab: 'earnings' })
    else if (next === 'Dividends') setParams({ tab: 'dividends' })
    else if (next === 'IPOs') setParams({ tab: 'ipos' })
    else if (next === 'Corporate Actions') setParams({ tab: 'actions' })
    else if (next === 'Market News') setParams({})
  }

  const resetMarketFilters = () => {
    setCategory('All News')
    setSearchText('')
    setDebouncedQ('')
    setPublisher('')
    setWatchlistOnly(false)
    setSortBy('latest')
    setMarketPage(1)
  }

  const selectCls = 'h-8 rounded border border-line bg-bg-2 px-2.5 text-xs text-fg hover:border-cyan focus:border-cyan focus:outline-none'

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-sm font-semibold uppercase tracking-widest">News & Events</h1>
          <p className="text-xs text-muted">Global financial news, market-moving events and corporate announcements.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === 'Market News' && (
            <div className="relative w-64 max-w-full">
              <Search size={14} className="pointer-events-none absolute left-2.5 top-2 text-muted" />
              <Input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search headlines, topics, tickers…"
                className="pl-8 text-xs"
                aria-label="Search news"
              />
            </div>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => activeQuery.refetch()}
            disabled={activeQuery.isFetching}
          >
            <RefreshCw size={13} className={cn(activeQuery.isFetching && 'animate-spin')} />
            Refresh
          </Button>
          {asOfStr && <span className="hidden text-[11px] text-muted md:inline">Updated {asOfStr}</span>}
          <DataBadge kind={dataKind} source={sourceLabel} asOf={asOfStr} />
        </div>
      </div>

      <Tabs tabs={TABS} value={tab} onChange={handleTabChange} />

      {tab === 'Market News' && (
        <div className="space-y-3">
          <Card className="p-3 space-y-2.5">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="News categories">
              {NEWS_CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => { setCategory(c); setPublisher(''); setMarketPage(1) }}
                  className={cn(
                    'rounded border px-2.5 py-1 text-xs transition-colors',
                    category === c
                      ? 'border-accent bg-accent text-on-accent font-medium'
                      : 'border-line bg-bg-2 text-fg-2 hover:border-cyan hover:text-cyan',
                  )}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 border-t border-line/60 pt-2.5">
              <select
                value={publisher}
                onChange={(e) => { setPublisher(e.target.value); setMarketPage(1) }}
                className={selectCls}
                aria-label="Publisher filter"
              >
                <option value="">All Publishers</option>
                {(marketQuery.data?.publishers ?? []).map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value as 'latest' | 'relevance'); setMarketPage(1) }}
                className={selectCls}
                aria-label="Sort news"
              >
                <option value="latest">Sort: Latest</option>
                <option value="relevance">Sort: Relevance</option>
              </select>

              {watch.length > 0 && (
                <button
                  type="button"
                  onClick={() => { setWatchlistOnly((w) => !w); setMarketPage(1) }}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs transition-colors',
                    watchlistOnly ? 'border-warn bg-warn/15 font-medium text-warn' : 'border-line bg-bg-2 text-fg-2 hover:border-cyan hover:text-cyan',
                  )}
                >
                  <Star size={12} className={watchlistOnly ? 'fill-warn text-warn' : ''} />
                  My Watchlist News
                </button>
              )}

              <Button type="button" variant="ghost" size="sm" onClick={resetMarketFilters} className="ml-auto">
                <RotateCcw size={13} /> Reset
              </Button>
            </div>
          </Card>

          {marketQuery.isLoading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-28" />)}
            </div>
          ) : marketQuery.error ? (
            <Card className="p-8 text-center">
              <p className="text-sm text-down">Failed to load market news.</p>
              <Button type="button" variant="outline" size="sm" onClick={() => marketQuery.refetch()} className="mt-3">Retry</Button>
            </Card>
          ) : (marketQuery.data?.items.length ?? 0) === 0 ? (
            <Card>
              <EmptyState
                icon={<Newspaper size={24} />}
                title="No news articles match your filters"
                hint="Try selecting All News or clearing your search query."
              />
            </Card>
          ) : (
            <div className="space-y-2.5">
              {marketQuery.data!.items.map((a) => (
                <NewsCard key={`${a.source}-${a.providerArticleId}`} article={a} />
              ))}
              <PaginationBar
                page={marketPage}
                pageSize={12}
                total={marketQuery.data!.total}
                onPage={setMarketPage}
              />
            </div>
          )}
        </div>
      )}

      {tab === 'Company News' && (
        <div className="space-y-3">
          <Card className="p-3">
            <div className="flex flex-wrap items-center gap-3">
              <ChartTickerSearch
                symbol={companySym}
                onSelect={(sym) => {
                  setCompanySym(sym)
                  setCompanyPage(1)
                  setParams({ tab: 'company', symbol: sym })
                }}
              />
              {companyQuery.data && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-fg">{companyQuery.data.companyName}</span>
                  <Badge tone="info">{companyQuery.data.symbol}</Badge>
                  {companyQuery.data.exchange && <span className="text-muted">{companyQuery.data.exchange}</span>}
                </div>
              )}
              <div className="ml-auto flex flex-wrap items-center gap-2 text-xs">
                <Link
                  to={`/quote/${encodeURIComponent(companySym)}`}
                  className="inline-flex items-center gap-1 rounded border border-line bg-bg-2 px-2.5 py-1 text-fg-2 hover:border-cyan hover:text-cyan"
                >
                  <FileText size={13} /> Quote Detail
                </Link>
                <Link
                  to={`/charts?symbol=${encodeURIComponent(companySym)}`}
                  state={{ from }}
                  className="inline-flex items-center gap-1 rounded border border-line bg-bg-2 px-2.5 py-1 text-fg-2 hover:border-cyan hover:text-cyan"
                >
                  <CandlestickChart size={13} /> Charts
                </Link>
                <Link
                  to={`/research/${encodeURIComponent(companySym)}`}
                  className="inline-flex items-center gap-1 rounded border border-line bg-bg-2 px-2.5 py-1 text-fg-2 hover:border-cyan hover:text-cyan"
                >
                  <Search size={13} /> Company Research
                </Link>
              </div>
            </div>
            {watch.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-line/60 pt-2 text-[11px]">
                <span className="inline-flex items-center gap-1 text-muted"><Star size={11} className="fill-warn text-warn" /> Watchlist:</span>
                {watch.map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => {
                      setCompanySym(sym)
                      setCompanyPage(1)
                      setParams({ tab: 'company', symbol: sym })
                    }}
                    className={cn(
                      'rounded border px-2 py-0.5 font-semibold transition-colors',
                      companySym === sym ? 'border-accent bg-accent/15 text-accent' : 'border-line bg-bg-2 text-fg-2 hover:border-cyan hover:text-cyan',
                    )}
                  >
                    {sym}
                  </button>
                ))}
              </div>
            )}
          </Card>

          {companyQuery.isLoading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-28" />)}
            </div>
          ) : companyQuery.error ? (
            <Card className="p-8 text-center">
              <p className="text-sm text-down">Company news unavailable for {companySym}.</p>
              <Button type="button" variant="outline" size="sm" onClick={() => companyQuery.refetch()} className="mt-3">Retry</Button>
            </Card>
          ) : (companyQuery.data?.items.length ?? 0) === 0 ? (
            <Card>
              <EmptyState
                icon={<Newspaper size={24} />}
                title={`No recent news found for ${companySym}`}
                hint="Try searching another company name, ticker, or exchange."
              />
            </Card>
          ) : (
            <div className="space-y-2.5">
              {companyQuery.data!.items.map((a) => (
                <NewsCard key={`${a.source}-${a.providerArticleId}`} article={a} />
              ))}
              <PaginationBar
                page={companyPage}
                pageSize={12}
                total={companyQuery.data!.total}
                onPage={setCompanyPage}
              />
            </div>
          )}
        </div>
      )}

      {tab === 'Economic Calendar' && <EconomicCalendar />}

      {tab === 'Earnings' && <EarningsCalendar />}

      {tab === 'Dividends' && <DividendsCalendar />}

      {tab === 'IPOs' && <IpoCalendar />}

      {tab === 'Corporate Actions' && <CorporateActions />}
    </div>
  )
}
