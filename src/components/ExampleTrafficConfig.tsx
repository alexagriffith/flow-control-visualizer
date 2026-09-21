import { trafficConfig } from '../lib/dashboard-example'

export function ExampleTrafficConfig({ index }: { index: number }) {
  const config = trafficConfig(index)
  return (
    <>
      <div className="example-stats-scroll" role="region" aria-label="Traffic parameters" tabIndex={0}>
        <table className="example-stats example-params">
          <thead>
            <tr>
              <th>Workload</th>
              <th>Objective</th>
              <th>Load mode</th>
              <th>Rate</th>
              <th>Client cap</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(config).map(([name, stream]) => (
              <tr key={name}>
                <th>{name}</th>
                <td>{stream.endpoint.headers['x-llm-d-inference-objective']}</td>
                <td>Open loop · Poisson</td>
                <td>{stream.load.rates[0]} req/s</td>
                <td>{stream.load.max_concurrency}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="example-stats-scroll" role="region" aria-label="Workload parameters" tabIndex={0}>
        <table className="example-stats example-params">
          <thead>
            <tr>
              <th>Workload</th>
              <th>Input tokens</th>
              <th>Output limit</th>
              <th>Send duration</th>
              <th>Repeats</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(config).map(([name, stream]) => (
              <tr key={name}>
                <th>{name}</th>
                <td>{stream.workload.input_tokens}</td>
                <td>{stream.workload.output_tokens}</td>
                <td>{stream.load.duration_seconds}s</td>
                <td>3</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details>
        <summary>Config excerpts</summary>
        {Object.entries(config).map(([name, stream]) => (
          <div key={name}>
            <h3>{name}</h3>
            <pre>{JSON.stringify(stream, null, 2)}</pre>
          </div>
        ))}
        <p className="progress-note">Workload config fields, not a matrix file</p>
      </details>
    </>
  )
}
