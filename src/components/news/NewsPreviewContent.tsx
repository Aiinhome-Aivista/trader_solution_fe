import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, X } from 'lucide-react'
import NewsVideoPreview from '@/components/news/NewsVideoPreview'
import { Badge } from '@/components/ui/primitives'
import { timeAgo } from '@/lib/market'
import type { PreviewArticle } from '@/lib/news'

export default function NewsPreviewContent({
  article,
  onClose,
}: {
  article: PreviewArticle
  onClose: () => void
}) {
  const [imgFailed, setImgFailed] = useState(false)
  const publishedStr = article.publishedAt
    ? new Date(article.publishedAt * 1000).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null
  const symbols = Array.from(
    new Set(
      article.relatedSymbols
        .flatMap((s) => s.split(','))
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean),
    ),
  ).slice(0, 6)

  return (
    <div className="flex flex-col gap-2.5 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
          <span className="font-semibold text-fg-2">{article.publisher}</span>
          {article.publishedAt > 0 && (
            <>
              <span>·</span>
              <span title={publishedStr ?? undefined}>{timeAgo(article.publishedAt)} ago</span>
            </>
          )}
          {article.category && <Badge tone="neutral">{article.category}</Badge>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close news preview"
          className="shrink-0 rounded p-1 text-muted transition-colors hover:bg-bg-2 hover:text-fg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan"
        >
          <X size={14} />
        </button>
      </div>

      {article.videoUrl ? (
        <NewsVideoPreview
          key={article.videoUrl}
          videoUrl={article.videoUrl}
          posterUrl={article.imageUrl}
          title={article.headline}
          externalUrl={article.contentUrl}
        />
      ) : (
        article.imageUrl &&
        !imgFailed && (
          <img
            src={article.imageUrl}
            alt=""
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-40 w-full rounded border border-line object-cover"
          />
        )
      )}

      <a
        href={article.contentUrl}
        target="_blank"
        rel="noreferrer noopener"
        className="text-sm font-semibold leading-snug text-fg hover:text-cyan"
      >
        {article.headline}
      </a>

      <p className="line-clamp-4 text-xs leading-relaxed text-fg-2">
        {article.summary || 'No summary provided by the source. Open the full story to read more.'}
      </p>

      {symbols.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {symbols.map((sym) => (
            <Link
              key={sym}
              to={`/quote/${encodeURIComponent(sym)}`}
              onClick={onClose}
              className="rounded border border-line bg-bg-2 px-1.5 py-0.5 text-[10px] font-semibold text-accent hover:border-cyan hover:text-cyan"
            >
              {sym}
            </Link>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-line/70 pt-2">
        <span className="text-[10px] uppercase tracking-wider text-muted">
          {publishedStr ? `${article.source} · ${publishedStr}` : article.source}
        </span>
        <a
          href={article.contentUrl}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1 rounded border border-cyan/50 bg-cyan/10 px-2.5 py-1 text-[11px] font-medium text-cyan transition-colors hover:bg-cyan/20"
        >
          Read Full Story <ExternalLink size={11} />
        </a>
      </div>
    </div>
  )
}
