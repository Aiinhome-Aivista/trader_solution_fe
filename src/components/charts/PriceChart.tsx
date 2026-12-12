import { useEffect, useRef } from 'react'
import {
  AreaSeries, BarSeries, CandlestickSeries, ColorType, HistogramSeries, LineSeries, LineStyle,
  createChart, type ISeriesApi, type SeriesType, type UTCTimestamp,
} from 'lightweight-charts'
import type { Candle } from '@/lib/market'
import { sma } from '@/lib/indicators'
import { useThemeColors } from '@/lib/theme'
import type { SmcLayers, SmcRead } from '@/lib/smc'
import { applySmc } from '@/components/charts/smcLayers'

export type ChartType = 'candles' | 'line' | 'area' | 'ohlc'
export interface Overlays { sma20?: boolean; sma50?: boolean; sma200?: boolean }

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.replace('#', ''), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

/**
 * Rendering is isolated in this component (the "chart-engine" seam).
 * Callers pass plain candle data and a chart type, never library objects.
 * Colors come from the active theme tokens; the chart is rebuilt on theme change.
 */
export default function PriceChart({
  candles, type = 'candles', showVolume = true, height = 420, overlays = {}, intraday = false, smc = null, smcLayers,
}: {
  candles: Candle[]; type?: ChartType; showVolume?: boolean; height?: number | string; overlays?: Overlays
  /** Intraday candles carry exchange-local time, so the axis shows clock times. */
  intraday?: boolean
  smc?: SmcRead | null
  smcLayers?: SmcLayers
}) {
  const ref = useRef<HTMLDivElement>(null)
  const c = useThemeColors()

  useEffect(() => {
    if (!ref.current) return
    const chart = createChart(ref.current, {
      layout: { background: { type: ColorType.Solid, color: c.card }, textColor: c.fg2, fontFamily: 'IBM Plex Mono, monospace', fontSize: 11, attributionLogo: false },
      grid: { vertLines: { color: rgba(c.line, 0.35) }, horzLines: { color: rgba(c.line, 0.35) } },
      rightPriceScale: { borderColor: c.line },
      timeScale: { borderColor: c.line, timeVisible: intraday, secondsVisible: false },
      crosshair: { vertLine: { color: c.cyan, labelBackgroundColor: c.cyan }, horzLine: { color: c.cyan, labelBackgroundColor: c.cyan } },
      autoSize: true,
    })
    const t = (x: Candle) => x.time as UTCTimestamp

    let main: ISeriesApi<SeriesType>
    const priceLine = { color: c.accent, lineStyle: LineStyle.Dashed, lineWidth: 1 as const, axisLabelVisible: true, title: '' }
    if (type === 'line') {
      main = chart.addSeries(LineSeries, { color: c.cyan, lineWidth: 2, priceLineVisible: false })
      main.setData(candles.map((x) => ({ time: t(x), value: x.close })))
    } else if (type === 'area') {
      main = chart.addSeries(AreaSeries, { lineColor: c.cyan, topColor: rgba(c.cyan, 0.3), bottomColor: rgba(c.cyan, 0), priceLineVisible: false })
      main.setData(candles.map((x) => ({ time: t(x), value: x.close })))
    } else if (type === 'ohlc') {
      main = chart.addSeries(BarSeries, { upColor: c.up, downColor: c.down, priceLineVisible: false })
      main.setData(candles.map((x) => ({ ...x, time: t(x) })))
    } else {
      main = chart.addSeries(CandlestickSeries, {
        upColor: c.up, downColor: c.down, borderVisible: false, wickUpColor: c.up, wickDownColor: c.down, priceLineVisible: false,
      })
      main.setData(candles.map((x) => ({ ...x, time: t(x) })))
    }
    const last = candles[candles.length - 1]
    if (last) main.createPriceLine({ ...priceLine, price: last.close })

    const addMa = (period: number, color: string) =>
      chart.addSeries(LineSeries, { color, lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false })
        .setData(sma(candles, period).map((p) => ({ time: p.time as UTCTimestamp, value: p.value })))
    if (overlays.sma20) addMa(20, c.accent)
    if (overlays.sma50) addMa(50, c.cyan)
    if (overlays.sma200) addMa(200, c.ai)

    if (showVolume) {
      const vol = chart.addSeries(HistogramSeries, { priceFormat: { type: 'volume' }, priceScaleId: 'vol', priceLineVisible: false, lastValueVisible: false })
      chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } })
      vol.setData(candles.map((x) => ({ time: t(x), value: x.volume, color: rgba(x.close >= x.open ? c.up : c.down, 0.4) })))
    }
    if (smc && smcLayers) applySmc(chart, main, smc, smcLayers, c)
    chart.timeScale().fitContent()
    return () => chart.remove()
  }, [candles, type, showVolume, overlays.sma20, overlays.sma50, overlays.sma200, intraday, smc, smcLayers, c.theme]) // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={ref} style={{ height }} />
}
