import { Fragment, useState } from 'react'
import type { ProgressData } from '../progress-types'
import './saved-test-plan.css'

export function SavedTestPlan({ data }: { data: ProgressData }) {
  const [selected, setSelected] = useState<{ row: number; view: 'config' | 'repeats' } | null>(null)
  const toggle = (row: number, view: 'config' | 'repeats') =>
    setSelected(previous => previous?.row === row && previous.view === view ? null : { row, view })
  return (
    <section className="progress-panel">
      <header>
        <h2>Test plan</h2>
        <span>{data.rows.filter(row => row.accepted === row.repeats).length}/{data.rows.length} tests completed</span>
      </header>
      <div className="progress-table-scroll">
        <table className="progress-table-compact">
          <thead><tr><th>Test</th><th>Repeats</th><th>Checkpoint state</th><th>Config</th></tr></thead>
          <tbody>
            {data.rows.map(row => {
              const isCurrent = row.number === data.currentRow
              const open = selected?.row === row.number
              const outcome = ['Goal not met', 'Request errors'].includes(row.outcome) ? row.outcome : null
              return (
                <Fragment key={row.number}>
                  <tr className={`progress-test-row${isCurrent ? ' current' : ''}`}>
                    <th scope="row">{row.name}</th>
                    <td data-label="Repeats">
                      <button aria-label={`Test ${row.number} repeats`} aria-expanded={open && selected.view === 'repeats'}
                        aria-controls={`saved-detail-${row.number}`} onClick={() => toggle(row.number, 'repeats')}>
                        {row.accepted}/{row.repeats}
                      </button>
                    </td>
                    <td data-label="Checkpoint state">
                      <div>
                      {row.accepted === row.repeats ? 'Completed' : row.status}
                      {outcome ? <small>{outcome}</small> : null}
                      {isCurrent && data.currentRepeat ? <small>Repeat {data.currentRepeat}
                        {data.currentAttempt ? ` · Attempt ${data.currentAttempt}` : ''}</small> : null}
                      </div>
                    </td>
                    <td data-label="Config">
                      <button aria-label={`View test ${row.number} config`} aria-expanded={open && selected.view === 'config'}
                        aria-controls={`saved-detail-${row.number}`} onClick={() => toggle(row.number, 'config')}>View</button>
                    </td>
                  </tr>
                  {open ? (
                    <tr><td colSpan={4} id={`saved-detail-${row.number}`}>
                      {selected.view === 'repeats' ? (
                        row.attempts?.length ? (
                          <div className="saved-detail-scroll" role="region" aria-label="Repeat attempts" tabIndex={0}>
                            <table className="saved-detail-table">
                              <thead><tr><th>Repeat</th><th>Attempt</th><th>Checkpoint state</th></tr></thead>
                              <tbody>{row.attempts.map(a => (
                                <tr key={`${a.repeat}-${a.attempt}`}><th scope="row">{a.repeat}</th><td>{a.attempt}</td><td>{a.state}</td></tr>
                              ))}</tbody>
                            </table>
                          </div>
                        ) : <p className="progress-note">No attempts saved</p>
                      ) : (
                        <div className="progress-config">
                          <p className="progress-note">config.json · selected fields, not executable</p>
                          <pre aria-label="Saved traffic configuration">{JSON.stringify(row.config, null, 2)}</pre>
                        </div>
                      )}
                    </td></tr>
                  ) : null}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
