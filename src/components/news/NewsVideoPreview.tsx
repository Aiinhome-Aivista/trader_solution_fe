import { useEffect, useRef, useState } from 'react'
import { ExternalLink, Play, VolumeX } from 'lucide-react'

type VideoKind =
  | { kind: 'direct'; url: string }
  | { kind: 'embed'; url: string }
  | { kind: 'external'; url: string }

function classifyVideo(rawUrl: string): VideoKind {
  try {
    const u = new URL(rawUrl)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return { kind: 'external', url: rawUrl }
    const path = u.pathname.toLowerCase()
    if (/\.(mp4|webm|ogg|m4v|mov)$/.test(path)) {
      return { kind: 'direct', url: rawUrl }
    }
    const host = u.hostname.replace(/^www\./, '').toLowerCase()
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const id = u.searchParams.get('v') || (path.startsWith('/embed/') ? path.split('/')[2] : null)
      if (id) {
        return { kind: 'embed', url: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&mute=1&playsinline=1&rel=0` }
      }
    }
    if (host === 'youtu.be') {
      const id = path.slice(1).split('/')[0]
      if (id) {
        return { kind: 'embed', url: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&mute=1&playsinline=1&rel=0` }
      }
    }
    if (host === 'vimeo.com') {
      const id = path.slice(1).split('/')[0]
      if (id && /^\d+$/.test(id)) {
        return { kind: 'embed', url: `https://player.vimeo.com/video/${id}?autoplay=1&muted=1&playsinline=1` }
      }
    }
  } catch {
    return { kind: 'external', url: rawUrl }
  }
  return { kind: 'external', url: rawUrl }
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export default function NewsVideoPreview({
  videoUrl,
  posterUrl,
  title,
  externalUrl,
}: {
  videoUrl: string
  posterUrl?: string | null
  title: string
  externalUrl: string
}) {
  const [failed, setFailed] = useState(false)
  const [autoplayBlocked, setAutoplayBlocked] = useState(false)
  const [imgFailed, setImgFailed] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const classified = classifyVideo(videoUrl)
  const reducedMotion = prefersReducedMotion()

  useEffect(() => {
    const el = videoRef.current
    if (!el || classified.kind !== 'direct') return

    el.muted = true
    el.defaultMuted = true
    if (!reducedMotion) {
      const p = el.play()
      if (p && typeof p.catch === 'function') {
        p.catch(() => setAutoplayBlocked(true))
      }
    }
    return () => {
      el.pause()
      el.removeAttribute('src')
      el.load()
    }
  }, [classified.kind, videoUrl, reducedMotion])

  if (classified.kind === 'direct' && !failed) {
    return (
      <div className="relative overflow-hidden rounded border border-line bg-black">
        <video
          ref={videoRef}
          src={classified.url}
          poster={posterUrl ?? undefined}
          autoPlay={!reducedMotion}
          muted
          playsInline
          controls
          preload="metadata"
          onError={() => setFailed(true)}
          aria-label={`Muted video preview for ${title}`}
          className="h-44 w-full object-cover"
        />
        <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-bg/85 px-1.5 py-0.5 text-[10px] font-medium text-fg-2 backdrop-blur-xs">
          <VolumeX size={11} /> Muted
        </span>
        {autoplayBlocked && (
          <span className="pointer-events-none absolute right-2 top-2 rounded bg-bg/85 px-1.5 py-0.5 text-[10px] text-muted">
            Press play
          </span>
        )}
      </div>
    )
  }

  if (classified.kind === 'embed' && !failed) {
    const embedSrc = reducedMotion ? classified.url.replace('autoplay=1', 'autoplay=0') : classified.url
    return (
      <div className="relative overflow-hidden rounded border border-line bg-black">
        <iframe
          src={embedSrc}
          title={`Video preview: ${title}`}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          onError={() => setFailed(true)}
          className="h-44 w-full border-0"
        />
        <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-bg/85 px-1.5 py-0.5 text-[10px] font-medium text-fg-2 backdrop-blur-xs">
          <VolumeX size={11} /> Muted
        </span>
      </div>
    )
  }

  return (
    <a
      href={externalUrl}
      target="_blank"
      rel="noreferrer noopener"
      className="group relative block overflow-hidden rounded border border-line bg-bg-2"
    >
      {posterUrl && !imgFailed ? (
        <img
          src={posterUrl}
          alt=""
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-40 w-full object-cover opacity-85 transition-opacity group-hover:opacity-100"
        />
      ) : (
        <div className="grid h-32 w-full place-items-center bg-bg-2 text-muted">
          <Play size={24} />
        </div>
      )}
      <div className="absolute inset-0 flex items-end justify-between bg-gradient-to-t from-black/80 via-black/20 to-transparent p-2.5 text-[11px] text-white">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Play size={12} className="fill-current text-cyan" /> Watch video on source
        </span>
        <ExternalLink size={12} className="text-white/80 group-hover:text-cyan" />
      </div>
    </a>
  )
}
