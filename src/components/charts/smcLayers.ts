import {
  LineSeries, LineStyle, createSeriesMarkers,
  type IChartApi, type ISeriesApi, type ISeriesPrimitive, type SeriesAttachedParameter, type SeriesType, type Time, type UTCTimestamp,
} from 'lightweight-charts'
import type { SmcLayers, SmcRead } from '@/lib/smc'

export interface Palette { up: string; down: string; cyan: string; accent: string; ai: string; muted: string }

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.replace('#', ''), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

interface Zone { lo: number; hi: number; from: number | null; color: string; label?: string }

interface Target {
  useBitmapCoordinateSpace: (cb: (s: {
    context: CanvasRenderingContext2D; horizontalPixelRatio: number; verticalPixelRatio: number; bitmapSize: { width: number; height: number }
  }) => void) => void
}

/** Filled price bands from a start time to the right edge (lightweight-charts has no rectangle series). */
class ZonesPrimitive implements ISeriesPrimitive<Time> {
  private chart?: IChartApi
  private series?: ISeriesApi<SeriesType>
  private zones: Zone[]
  constructor(zones: Zone[]) { this.zones = zones }
  attached(p: SeriesAttachedParameter<Time>) { this.chart = p.chart; this.series = p.series as ISeriesApi<SeriesType> }
  detached() { this.chart = undefined; this.series = undefined }
  paneViews() {
    return [{
      zOrder: () => 'bottom' as const,
      renderer: () => ({
        draw: (target: Target) => target.useBitmapCoordinateSpace(({ context: ctx, horizontalPixelRatio: hr, verticalPixelRatio: vr, bitmapSize }) => {
          const { chart, series } = this
          if (!chart || !series) return
          for (const z of this.zones) {
            const y1 = series.priceToCoordinate(z.hi)
            const y2 = series.priceToCoordinate(z.lo)
            if (y1 === null || y2 === null) continue
            const x = z.from === null ? null : chart.timeScale().timeToCoordinate(z.from as UTCTimestamp)
            const left = Math.max(0, x === null ? 0 : x * hr)
            const top = Math.min(y1, y2) * vr
            const h = Math.max(1, Math.abs(y2 - y1) * vr)
            ctx.fillStyle = z.color
            ctx.fillRect(left, top, bitmapSize.width - left, h)
            if (z.label) {
              ctx.fillStyle = z.color.replace(/[\d.]+\)$/, '0.95)')
              ctx.font = `${Math.round(10 * vr)}px IBM Plex Mono, monospace`
              ctx.fillText(z.label, left + 4 * hr, top + 11 * vr)
            }
          }
        }),
      }),
    }]
  }
}

/** Draws the smart-money read on an existing chart. All data comes from the backend rules; nothing is computed here. */
export function applySmc(chart: IChartApi, main: ISeriesApi<SeriesType>, read: SmcRead, layers: SmcLayers, c: Palette) {
  const zones: Zone[] = []

  if (layers.structure) {
    createSeriesMarkers(main, read.events.map((e) => ({
      time: e.time as UTCTimestamp,
      position: e.dir === 'bull' ? 'belowBar' as const : 'aboveBar' as const,
      color: e.dir === 'bull' ? c.up : c.down,
      shape: e.dir === 'bull' ? 'arrowUp' as const : 'arrowDown' as const,
      text: e.type,
    })))
    for (const e of read.events) {
      const line = chart.addSeries(LineSeries, {
        color: rgba(e.dir === 'bull' ? c.up : c.down, 0.7), lineWidth: 1, lineStyle: LineStyle.Dotted,
        priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false,
      })
      line.setData([{ time: e.level_time as UTCTimestamp, value: e.level }, { time: e.time as UTCTimestamp, value: e.level }])
    }
  }

  if (layers.orderBlocks) {
    for (const z of read.order_blocks) {
      zones.push({ lo: z.lo, hi: z.hi, from: z.time, color: rgba(z.dir > 0 ? c.up : c.down, 0.2), label: `${z.dir > 0 ? 'Bull' : 'Bear'} OB` })
    }
  }
  if (layers.fvg) {
    for (const z of read.fvgs) {
      zones.push({ lo: z.lo, hi: z.hi, from: z.time, color: rgba(z.dir > 0 ? c.cyan : c.ai, 0.2), label: 'FVG' })
    }
  }

  if (layers.levels) {
    for (const z of read.zones) {
      zones.push({ lo: z.low, hi: z.high, from: null, color: rgba(z.type === 'support' ? c.up : c.down, 0.08) })
    }
    const s = read.session
    const line = (price: number | undefined, title: string, color: string) => {
      if (price !== undefined) main.createPriceLine({ price, color, lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title })
    }
    if (s) {
      line(s.pdh, 'PDH', c.accent)
      line(s.pdl, 'PDL', c.accent)
      line(s.or_hi, 'OR hi', c.muted)
      line(s.or_lo, 'OR lo', c.muted)
    }
  }

  if (layers.vwap && read.session?.vwap.length) {
    chart.addSeries(LineSeries, { color: c.ai, lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false })
      .setData(read.session.vwap.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })))
  }

  if (zones.length) main.attachPrimitive(new ZonesPrimitive(zones))
}
