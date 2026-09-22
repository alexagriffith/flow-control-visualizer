import { useEffect, useState } from 'react'
import type { ProgressData } from '../progress-types'
import { isProgressResponse } from '../lib/progress-response'
import { TrafficChart } from './TrafficChart'
import { ExampleDashboard } from './ExampleDashboard'
import { SavedTestPlan } from './SavedTestPlan'
import './progress.css'

function time(value: string): string { return new Date(value).toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC') }

export function Progress() {
  const [example] = useState(() => new URLSearchParams(window.location.search).get('example') === '1')
  const [data, setData] = useState<ProgressData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [configured, setConfigured] = useState(true)
  useEffect(() => {
    if (example) return
    let disposed = false
    let timer: ReturnType<typeof setTimeout>
    let controller: AbortController
    const poll = async () => {
      controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 4000)
      try {
        const response = await fetch('/api/progress', { signal: controller.signal, cache: 'no-store' })
        if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Progress API unavailable. Start the development server with npm run dev.')
        const value = await response.json()
        if (!response.ok) throw new Error(typeof value.error === 'string' ? value.error : 'Progress request failed.')
        if (!isProgressResponse(value)) throw new Error('Unsupported progress response.')
        if (!disposed) {
          setConfigured(value.configured)
          if (value.configured) setData(value as ProgressData)
          else setData(null)
          setError(null)
        }
      } catch (cause) {
        if (!disposed) setError(cause instanceof Error && cause.name !== 'AbortError' ? cause.message : 'Progress connection timed out. Retrying…')
      } finally {
        clearTimeout(timeout)
        if (!disposed) timer = setTimeout(() => void poll(), 5000)
      }
    }
    void poll()
    return () => { disposed = true; clearTimeout(timer); controller?.abort() }
  }, [example])
  const needsAttention = data && !['Ready', 'Running', 'Checking', 'Finished', 'Saved export'].includes(data.status)
  if (example) return <ExampleDashboard />
  return <main className="progress-page" id="progress-main" tabIndex={-1}>
    <header className="progress-heading"><h1>Benchmark Dashboard</h1>{!data ? <span role="status">{error ? 'Unavailable' : !configured ? 'Not connected' : 'Loading…'}</span> : null}</header>
    {error ? <p className="progress-alert" role="alert">{error} {data ? 'Showing the last readable snapshot.' : ''}</p> : null}
    {!configured ? <section className="progress-panel"><h2>Connect saved artifacts</h2><p>Select a native AIPerf export directory or a harness output directory.</p><pre>FLOW_PROGRESS_RUN=/absolute/path/to/results npm run dev</pre><p>Read-only. No cluster access or benchmark execution.</p></section> : null}
    {data ? <>
      {needsAttention ? <p className="progress-alert" role="status"><strong>{data.status}.</strong> {data.action}</p> : null}
      <TrafficChart traffic={data.traffic} exported />
      {data.source === 'harness' ? <SavedTestPlan data={data} /> : null}
      <dl className="progress-meta">
        <div><dt>Run</dt><dd>{data.name}</dd></div>
        <div><dt>{data.source === 'harness' ? 'Checkpoint' : 'Export'}</dt><dd>{time(data.savedAt)}</dd></div>
        <div><dt>Live monitoring</dt><dd>Not connected</dd></div>
      </dl>
    </> : null}
  </main>
}
