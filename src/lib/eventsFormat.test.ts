import { describe, expect, it } from 'vitest'
import { fmtDate, fmtInrCr, fmtNum, fmtSubscription, flagEmoji, impactClass, IPO_SECTIONS, ipoStatusTone } from './eventsFormat'

describe('eventsFormat', () => {
  it('renders missing values as an em dash, never zero', () => {
    expect(fmtNum(null)).toBe('—')
    expect(fmtNum(undefined)).toBe('—')
    expect(fmtInrCr(null)).toBe('—')
    expect(fmtSubscription(null)).toBe('—')
    expect(fmtDate(null)).toBe('—')
    expect(fmtNum(0)).toBe('0') // a real zero is preserved
    expect(fmtSubscription(26.71)).toBe('26.71x')
    expect(fmtInrCr(8981.12)).toBe('₹8,981.12 Cr')
  })

  it('maps country codes to flags and refuses to guess', () => {
    expect(flagEmoji('US')).toBe('🇺🇸')
    expect(flagEmoji('eu')).toBe('🇪🇺')
    expect(flagEmoji('United States')).toBe('')
    expect(flagEmoji(null)).toBe('')
  })

  it('exposes the IPO sections the UI requires (status tabs plus SEC filings)', () => {
    expect(IPO_SECTIONS.map(([v]) => v).filter(Boolean)).toEqual(['Upcoming', 'Open', 'Closing Soon', 'Closed', 'Listed', 'Recently Listed', 'Historical', 'Filed'])
  })

  it('assigns status and impact styling', () => {
    expect(ipoStatusTone('Open')).toBe('up')
    expect(ipoStatusTone('Closing Soon')).toBe('warn')
    expect(ipoStatusTone('Withdrawn')).toBe('down')
    expect(ipoStatusTone(null)).toBe('neutral')
    expect(impactClass('High')).toContain('down')
    expect(impactClass(null)).toContain('muted')
  })
})
