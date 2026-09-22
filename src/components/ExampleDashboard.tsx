import { Fragment, useState } from 'react'
import { exampleTests } from '../lib/dashboard-example'
import { ExampleTestDetails, type DetailTab } from './ExampleTestDetails'
import { ResourceTable } from './ResourceTable'
import { exampleResources } from '../lib/example-resources'
import { exampleTraffic } from '../lib/example-traffic'
import { TrafficChart } from './TrafficChart'
import './example-dashboard.css'

export function ExampleDashboard() {
  const [selected, setSelected] = useState<{ index: number; tab: DetailTab } | null>(null)
  const show = (index: number, tab: DetailTab) =>
    setSelected((previous) => {
      const open = previous?.index === index && (tab === 'Traffic' ? previous.tab !== 'Repeats' : previous.tab === tab)
      return open ? null : { index, tab }
    })
  const exit = new URL(window.location.href)
  exit.searchParams.delete('example')
  return (
    <main className="progress-page example-dashboard" id="progress-main" tabIndex={-1}>
      <header className="progress-heading">
        <h1>Benchmark Dashboard</h1>
        <div className="example-mode">
          <span
            className="example-badge"
            title="Illustrative configuration and measurements; no benchmark running"
          >
            Example
          </span>
          <a href={exit.pathname + exit.search + '#progress'}>Exit example</a>
        </div>
      </header>
      <ResourceTable context="example-cluster" rows={exampleResources} />
      <TrafficChart traffic={exampleTraffic} />
      <section className="progress-panel">
        <header>
          <h2>Test plan</h2>
          <span>2/4 tests completed</span>
        </header>
        <table className="example-plan" aria-label="Test plan">
          <thead>
            <tr>
              <th scope="col">Test</th>
              <th scope="col">Repeats</th>
              <th scope="col">State</th>
              <th scope="col">Config</th>
            </tr>
          </thead>
          <tbody>
            {exampleTests.map((test, index) => (
              <Fragment key={test.name}>
                <tr className={`example-plan-row${test.state === 'Running' ? ' is-running' : ''}`}>
                  <th scope="row">{test.name}</th>
                  <td data-label="Repeats">
                    <button
                      aria-label={`Test ${index + 1} repeats`}
                      aria-controls={`test-detail-${index}`}
                      aria-expanded={selected?.index === index && selected.tab === 'Repeats'}
                      onClick={() => show(index, 'Repeats')}
                    >
                      {test.done}/3
                    </button>
                  </td>
                  <td data-label="State"><div>{test.state}
                    {test.state === 'Running' ? <small>Repeat {test.done + 1} · Attempt 1</small> : null}
                  </div></td>
                  <td data-label="Config">
                    <button
                      aria-label={`View test ${index + 1} config`}
                      aria-controls={`test-detail-${index}`}
                      aria-expanded={selected?.index === index && selected.tab !== 'Repeats'}
                      onClick={() => show(index, 'Traffic')}
                    >
                      View
                    </button>
                  </td>
                </tr>
                {selected?.index === index ? (
                  <tr>
                    <td className="example-detail-cell" colSpan={4} id={`test-detail-${index}`}>
                      <ExampleTestDetails
                        key={index}
                        index={index}
                        tab={selected.tab}
                        onTabChange={(tab) => setSelected({ index, tab })}
                      />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  )
}
