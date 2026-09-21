import { useState } from 'react'
import {
  exampleTests,
  objectivesExcerpt,
  pluginsExcerpt,
  repeatStats,
  sourceRecipe,
} from '../lib/dashboard-example'
import { ExampleTrafficConfig } from './ExampleTrafficConfig'

export type DetailTab = 'Traffic' | 'Objectives' | 'Plugins' | 'Repeats'
const tabs: DetailTab[] = ['Traffic', 'Objectives', 'Plugins', 'Repeats']
export function ExampleTestDetails({
  index,
  tab,
  onTabChange,
}: {
  index: number
  tab: DetailTab
  onTabChange: (tab: DetailTab) => void
}) {
  const [repeat, setRepeat] = useState(index === 2 ? 2 : 1)
  const stats = repeatStats(index, repeat)
  const running = exampleTests[index].state === 'Running' && repeat === exampleTests[index].done + 1
  return (
    <div className="example-details">
      <div className="example-tabs" role="group" aria-label="Test details">
        {tabs.map((name) => (
          <button key={name} aria-pressed={tab === name} onClick={() => onTabChange(name)}>
            {name}
          </button>
        ))}
      </div>
      {tab === 'Repeats' ? (
        <>
          <div className="example-repeat-select">
            <span>Repeat</span>
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                aria-label={`Repeat ${n}`}
                aria-pressed={repeat === n}
                onClick={() => setRepeat(n)}
              >
                {n}
              </button>
            ))}
            <span>{stats ? 'Completed' : running ? 'Running' : 'Pending'}</span>
          </div>
          {stats ? (
            <div className="example-stats-scroll" role="region" aria-label="Repeat results" tabIndex={0}>
              <table className="example-stats">
                <caption>Client results · full attempt</caption>
                <thead>
                  <tr>
                    <th>Workload</th>
                    <th>p95 TTFT</th>
                    <th>p95 response</th>
                    <th>Completed</th>
                    <th>Errors</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.workloads.map((w) => (
                    <tr key={w.name}>
                      <th>{w.name}</th>
                      <td>{w.ttft.toFixed(2)}s</td>
                      <td>{w.response.toFixed(2)}s</td>
                      <td>{w.completed}</td>
                      <td>{w.errors}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : running ? (
            <p className="progress-note">Results pending</p>
          ) : null}
        </>
      ) : (
        <>
          {tab === 'Traffic' ? (
            <ExampleTrafficConfig index={index} />
          ) : (
            <pre>{tab === 'Objectives' ? objectivesExcerpt : pluginsExcerpt}</pre>
          )}
          {tab !== 'Traffic' ? (
            <p className="progress-note">
              <a href={sourceRecipe} target="_blank" rel="noreferrer">
                Recipe reference
              </a>{' '}
              · excerpt
            </p>
          ) : null}
        </>
      )}
    </div>
  )
}
