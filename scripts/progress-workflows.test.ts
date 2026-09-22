import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { readProgress } from './progress'

const roots: string[] = []
const start = 1789700000000000000n
async function save(root: string, name: string, data: unknown) {
  await writeFile(join(root, name), JSON.stringify(data))
}
async function records(root: string, path: string) {
  await mkdir(join(root, path), { recursive: true })
  await writeFile(join(root, path, 'profile_export.jsonl'), [start, start + 5000000000n].map(ns =>
    JSON.stringify({ metadata: { request_start_ns: String(ns) }, error: 'private-error', prompt: 'private-prompt' })).join('\n') + '\n')
}
afterEach(async () => { await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true }))) })

describe('traffic across harness workflows', () => {
  for (const mode of ['rates', 'concurrency']) {
    for (const workload of ['synthetic', 'single_turn']) {
      it(`${mode}, ${workload}: smoke/single-stream and mixed 1/3/8 streams`, async () => {
        for (const count of [0, 1, 3, 8]) {
          const root = await mkdtemp(join(tmpdir(), 'traffic-workflow-')); roots.push(root)
          const stream = { load: { [mode]: [2], repeats: 1 }, workload: { type: workload }, goals: {} }
          const attempt = count ? 'row-001-repeat-01-attempt-001' : 'point-01-attempt-001'
          const names = Array.from({ length: count }, (_, i) => `tenant_${i}`)
          await save(root, 'config.json', count
            ? { schema_version: 1, repeats: 1, rows: [{ stage: 'comparison', streams: Object.fromEntries(names.map(name => [name, stream])) }] }
            : { schema_version: 1, ...stream })
          await save(root, 'state.json', count
            ? { kind: 'matrix', status: 'complete', next_row: 1, completed: [attempt], outcomes: {} }
            : { schema_version: 1, status: 'complete', next_point: 1, completed: [attempt] })
          for (const name of count ? names : ['']) await records(root, `${attempt}/${name ? name + '/' : ''}native`)
          const data = await readProgress(root)
          expect(data.traffic.records).toBe(2 * (count || 1))
          expect(data.traffic.counts).toEqual([count || 1, 0, 0, 0, 0, count || 1])
          expect(data.traffic.lastStart).toBe(new Date(Number((start + 5000000000n) / 1000000n)).toISOString())
          expect(data.traffic.partial).toBe(false)
          expect(JSON.stringify(data)).not.toMatch(/private-error|private-prompt/)
        }
      })
    }
  }
  it('does not extend old exports with invented trailing zeros', async () => {
    const root = await mkdtemp(join(tmpdir(), 'traffic-history-')); roots.push(root)
    await records(root, '.')
    const old = await readProgress(root, Date.now() + 3600000)
    expect(old.traffic.counts).toHaveLength(6)
    expect(old.status).toBe('Saved export')
  })
})
