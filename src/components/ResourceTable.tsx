import { Fragment, useState } from 'react'
import './resource-table.css'

export type ResourceRow = {
  id: string
  section: 'Serving' | 'Routing' | 'Objectives' | 'Runner'
  resource: string
  name: string
  namespace: string
  status: string
  details: { label: string; value: string }[]
  pods?: { name: string; ready: boolean; state: string; restarts: number }[]
}

export function ResourceTable({ context, rows }: { context: string; rows: ResourceRow[] }) {
  const [expanded, setExpanded] = useState<string | null>(null)
  const [section, setSection] = useState<ResourceRow['section']>('Serving')
  const sections = [...new Set(rows.map((row) => row.section))]
  const pods = rows.flatMap((row) => row.pods ?? [])
  return (
    <details className="progress-panel resource-panel" open>
      <summary>Resources</summary>
      <dl className="resource-summary">
        <div>
          <dt>Context</dt>
          <dd>{context}</dd>
        </div>
        <div>
          <dt>Source</dt>
          <dd>Example snapshot</dd>
        </div>
        {pods.length ? (
          <>
            <div>
              <dt>Pods ready</dt>
              <dd>
                {pods.filter((pod) => pod.ready).length}/{pods.length}
              </dd>
            </div>
            <div>
              <dt>Restarts</dt>
              <dd>{pods.reduce((sum, pod) => sum + pod.restarts, 0)}</dd>
            </div>
          </>
        ) : null}
      </dl>
      <div className="example-tabs" role="group" aria-label="Resource groups">
        {sections.map((name) => (
          <button
            key={name}
            aria-pressed={section === name}
            onClick={() => {
              setSection(name)
              setExpanded(null)
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="resource-scroll" role="region" aria-label="Resources" tabIndex={0}>
        <table className="resource-table">
          <colgroup>
            <col style={{ width: '23%' }} />
            <col style={{ width: '29%' }} />
            <col style={{ width: '20%' }} />
            <col style={{ width: '17%' }} />
            <col style={{ width: '11%' }} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">Resource</th>
              <th scope="col">Name</th>
              <th scope="col">Namespace</th>
              <th scope="col">Snapshot status</th>
              <th scope="col">Details</th>
            </tr>
          </thead>
          <tbody>
            {rows
              .filter((row) => row.section === section)
              .map((row) => (
                <Fragment key={row.id}>
                  <tr>
                    <th scope="row">{row.resource}</th>
                    <td>{row.name}</td>
                    <td>{row.namespace}</td>
                    <td className="resource-status">{row.status}</td>
                    <td className="resource-action">
                      <button
                        aria-label={`View ${row.name}`}
                        aria-expanded={expanded === row.id}
                        aria-controls={`resource-${row.id}`}
                        onClick={() => setExpanded(expanded === row.id ? null : row.id)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                  {expanded === row.id ? (
                    <tr id={`resource-${row.id}`}>
                      <td colSpan={5}>
                        <dl className="resource-fields">
                          <div>
                            <dt>Resource</dt>
                            <dd>{row.resource}</dd>
                          </div>
                          <div>
                            <dt>Namespace</dt>
                            <dd>{row.namespace}</dd>
                          </div>
                          {row.details.map((item) => (
                            <div key={item.label}>
                              <dt>{item.label}</dt>
                              <dd>{item.value}</dd>
                            </div>
                          ))}
                        </dl>
                        {row.pods ? (
                          <table className="resource-pods">
                            <caption>Pods</caption>
                            <thead>
                              <tr>
                                <th scope="col">Name</th>
                                <th scope="col">State</th>
                                <th scope="col">Ready</th>
                                <th scope="col">Restarts</th>
                              </tr>
                            </thead>
                            <tbody>
                              {row.pods.map((pod) => (
                                <tr key={pod.name}>
                                  <th scope="row">{pod.name}</th>
                                  <td>{pod.state}</td>
                                  <td>{pod.ready ? 'Yes' : 'No'}</td>
                                  <td>{pod.restarts}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : null}
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
