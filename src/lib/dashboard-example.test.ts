import { describe, expect, it } from 'vitest'
import { exampleTests, repeatStats, trafficConfig } from './dashboard-example'

describe('isolated dashboard example', () => {
  it('keeps mixed-load interactive rate matched to its baseline', () => {
    expect(exampleTests[2].interactive).toBe(exampleTests[0].interactive)
    expect(exampleTests[3].interactive).toBe(exampleTests[0].interactive)
  })
  it('keeps routing headers in the harness endpoint group', () => {
    const config = trafficConfig(2)
    expect(config.interactive.endpoint.headers['x-llm-d-inference-objective']).toBe('priority-100')
    expect(config.background?.endpoint.headers['x-llm-d-inference-objective']).toBe('priority-0')
    expect(config.interactive.load).toMatchObject({ rates: [2], arrival: 'poisson', max_concurrency: 128 })
    expect(trafficConfig(0).background).toBeUndefined()
  })
  it('does not invent results for pending repeats', () => {
    expect(repeatStats(2, 3)).toBeNull()
    expect(repeatStats(3, 1)).toBeNull()
    expect(repeatStats(2, 2)).toBeNull()
  })
  it('keeps counts and durations consistent for completed repeats', () => {
    const stats = repeatStats(2, 1)!
    expect(stats.seconds).toBe(120)
    expect(stats.workloads.reduce((n, w) => n + w.completed, 0)).toBe(2040)
    expect(stats.workloads.map(w => w.completed / stats.seconds)).toEqual([2, 15])
  })
})
