import type { ProgressData } from '../progress-types'

// Synthetic partial traffic for the example's current repeat, not a live collector.
const counts = [155, 172, 166, 179, 162, 171]
export const exampleTraffic: ProgressData['traffic'] = {
  attempt: 'row-003-repeat-02-attempt-001',
  start: '2026-01-01T12:00:00.000Z',
  lastStart: '2026-01-01T12:00:59.000Z',
  secondsPerBin: 10,
  counts,
  records: counts.reduce((sum, count) => sum + count, 0),
  partial: false,
  unavailable: null,
}
