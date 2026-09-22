import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TrafficChart } from './TrafficChart'
import { exampleTraffic } from '../lib/example-traffic'

describe('traffic presentation', () => {
  it('keeps only the plot, title and units in the normal state', () => {
    const html = renderToStaticMarkup(<TrafficChart traffic={exampleTraffic} />)
    expect(html).toContain('<h2>Traffic</h2>')
    expect(html).toContain('Request starts/s')
    expect(html).not.toMatch(/All streams|>Recorded<|Last start|2040|<details|<dl/)
    expect(html.match(/<svg/g)).toHaveLength(1)
    expect(html).not.toMatch(/Interactive|Background|p95/)
    expect(exampleTraffic.counts.reduce((sum, n) => sum + n, 0)).toBe(exampleTraffic.records)
  })
  it('never draws a zero line for missing records', () => {
    const html = renderToStaticMarkup(<TrafficChart traffic={{ ...exampleTraffic, counts: [], records: 0, unavailable: 'No records' }} />)
    expect(html).not.toContain('<svg')
    expect(html).toContain('Traffic data unavailable')
  })
  it('shows a warning only when data is incomplete', () => {
    const html = renderToStaticMarkup(<TrafficChart traffic={{ ...exampleTraffic, partial: true }} />)
    expect(html).toContain('Incomplete export')
    expect(html).not.toContain('<details')
  })
  it('distinguishes missing and unreadable exports without diagnostics prose', () => {
    for (const [availability, label] of [['missing', 'No request records for this selection'],
      ['unreadable', 'Request export unreadable'], ['incomplete', 'Export incomplete'],
      ['summary', 'Summary only · no request records']] as const) {
      const html = renderToStaticMarkup(<TrafficChart traffic={{ ...exampleTraffic, counts: [], unavailable: 'Internal detail', availability }} exported />)
      expect(html).toContain(label)
      expect(html).not.toContain('Internal detail')
    }
    const html = renderToStaticMarkup(<TrafficChart traffic={exampleTraffic} exported />)
    expect(html).toContain('Exported request starts/s')
    expect(html).toContain('Repeat 2')
  })
})
