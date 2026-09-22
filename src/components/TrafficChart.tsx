import type { ProgressData } from '../progress-types'
import './traffic-chart.css'

const number = (value: number) => Number(value.toFixed(2))

export function TrafficChart({ traffic, exported = false }: Pick<ProgressData, 'traffic'> & { exported?: boolean }) {
  const { counts, secondsPerBin: width } = traffic
  const rates = counts.map((count) => count / width)
  const max = Math.max(...rates, 1)
  const duration = counts.length * width
  const x = (i: number) => ((i + 0.5) / counts.length) * 1000
  const y = (value: number) => 154 - (value / max) * 148
  const points = rates.map((rate, i) => `${x(i)},${y(rate)}`).join(' ')
  const available = counts.length > 0 && !traffic.unavailable
  const identity = traffic.attempt?.match(/^(?:row|point)-(\d+)(?:-repeat-(\d+))?-attempt-(\d+)$/)
  const missing = traffic.availability === 'summary' ? 'Summary only · no request records'
    : traffic.availability === 'incomplete' ? 'Export incomplete'
    : traffic.availability === 'unreadable' ? 'Request export unreadable'
    : traffic.availability === 'missing' ? 'No request records for this selection' : 'Traffic data unavailable'

  return (
    <section className="progress-panel traffic-panel">
      <header>
        <h2>Traffic</h2>
        {available && traffic.partial ? <span>Incomplete export</span> : null}
      </header>
      {exported && identity ? <div className="traffic-labels traffic-scope">
        Test {Number(identity[1])} · Repeat {Number(identity[2] ?? 1)} · Attempt {Number(identity[3])}
      </div> : null}
      {available ? (
        <>
          <div className="traffic-labels">
            <span>{exported ? 'Exported request starts/s' : 'Request starts/s'}</span>
          </div>
          <div className="traffic-plot">
            <div className="traffic-y" aria-hidden="true">
              {[max, max / 2, 0].map((value) => (
                <span key={value}>{number(value)}</span>
              ))}
            </div>
            <div className="traffic-series">
              <svg
                viewBox="0 0 1000 160"
                preserveAspectRatio="none"
                role="img"
                aria-label={`Recorded request starts per second across all streams; ${width}-second bins over ${duration} seconds. Not a live traffic signal.`}
              >
                {[0, max / 2, max].map((value) => (
                  <line key={value} x1="0" x2="1000" y1={y(value)} y2={y(value)} />
                ))}
                <polyline points={points} vectorEffect="non-scaling-stroke" />
                {rates.length === 1 ? (
                  <line
                    x1={x(0) - 5}
                    x2={x(0) + 5}
                    y1={y(rates[0])}
                    y2={y(rates[0])}
                    className="traffic-point"
                    vectorEffect="non-scaling-stroke"
                  />
                ) : null}
              </svg>
              <div className="traffic-x" aria-hidden="true">
                <span>0s</span>
                <span>{number(duration / 2)}s</span>
                <span>{duration}s</span>
              </div>
            </div>
          </div>
        </>
      ) : (
        <p className="progress-note">{missing}</p>
      )}
    </section>
  )
}
