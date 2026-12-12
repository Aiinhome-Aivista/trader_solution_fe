import { ExternalLink } from 'lucide-react'

/** Link to the publisher's original page/filing. Renders nothing for missing or non-https URLs. */
export default function SourceLink({ url, label = 'Source', className }: { url?: string | null; label?: string; className?: string }) {
  if (!url || !url.startsWith('https://')) return null
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      title={`Open original ${label.toLowerCase()}`}
      aria-label={`Open original ${label.toLowerCase()}`}
      className={className ?? 'inline-flex items-center rounded p-1 text-muted hover:bg-bg-2 hover:text-cyan'}
    >
      <ExternalLink size={13} />
    </a>
  )
}
