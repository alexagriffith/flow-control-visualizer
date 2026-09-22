import { mkdtemp, mkdir, rm, writeFile, utimes } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { readProgress } from './progress'
import { selectAttempt } from './progress-attempts'
import { isProgressResponse } from '../src/lib/progress-response'

const roots: string[] = []
const previous = 'row-001-repeat-01-attempt-001'
const current = 'row-001-repeat-02-attempt-002'
async function save(root: string, path: string, data: unknown) {
  await writeFile(join(root, path), JSON.stringify(data))
}
async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'attempt-selection-')); roots.push(root)
  await save(root, 'config.json', { schema_version: 1, repeats: 3,
    rows: [{ stage: 'tenant-load', streams: { tenant: { load: { rates: [2] }, workload: {}, goals: {} } } }] })
  await save(root, 'state.json', { kind: 'matrix', status: 'running', next_row: 0,
    next_repeat: 1, completed: [previous], outcomes: {} })
  for (const name of [previous, 'row-001-repeat-02-attempt-001', current]) {
    await mkdir(join(root, name, 'tenant/native'), { recursive: true })
  }
  await writeFile(join(root, previous, 'tenant/native/profile_export.jsonl'),
    '{"metadata":{"request_start_ns":"1789700000000000000"}}\n')
  return root
}
afterEach(async () => { await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true }))) })

describe('checkpoint attempt selection', () => {
  it('selects the current repeat retry without falling back to completed traffic', async () => {
    const data = await readProgress(await fixture())
    expect(data).toMatchObject({ currentRow: 1, currentRepeat: 2, currentAttempt: 2 })
    expect(data.traffic).toMatchObject({ attempt: current, counts: [], availability: 'missing' })
    expect(data.rows[0].attempts).toEqual([
      { repeat: 1, attempt: 1, state: 'Completed' },
      { repeat: 2, attempt: 1, state: 'Not accepted' },
      { repeat: 2, attempt: 2, state: 'Running' },
    ])
    expect(isProgressResponse(data)).toBe(true)
  })
  it('returns no prior traffic between checkpoints and new attempt creation', async () => {
    const root = await fixture()
    await rm(join(root, current), { recursive: true })
    await rm(join(root, 'row-001-repeat-02-attempt-001'), { recursive: true })
    const data = await readProgress(root)
    expect(data.currentAttempt).toBeNull()
    expect(data.traffic.attempt).toBeNull()
    expect(data.traffic.counts).toEqual([])
  })
  it('keeps terminal campaign history without a current-repeat claim', async () => {
    const root = await fixture()
    const last = 'row-001-repeat-03-attempt-001'
    await mkdir(join(root, last))
    await save(root, 'state.json', { kind: 'matrix', status: 'complete', next_row: 1,
      next_repeat: 0, completed: [previous, current, last], outcomes: {} })
    const data = await readProgress(root)
    expect(data.currentRepeat).toBeNull()
    expect(data.currentAttempt).toBeNull()
    expect(data.traffic.attempt).toBe(last)
  })
  it('does not invent freshness from a long-running checkpoint', async () => {
    const root = await fixture()
    await utimes(join(root, 'state.json'), 1, 1)
    const data = await readProgress(root)
    expect(data.savedAt).toMatch(/^1970/)
    expect(data.currentRepeat).toBe(2)
    expect(data.action).toContain('process status unknown')
  })
  it('distinguishes unreadable exports from missing exports', async () => {
    const root = await fixture()
    await writeFile(join(root, current, 'tenant/native/profile_export.jsonl'), '{invalid\n')
    expect((await readProgress(root)).traffic.availability).toBe('unreadable')
  })
  it('handles single-stream names with and without explicit repeat identity', () => {
    expect(selectAttempt({ next_repeat: 0 }, 1, 1, ['point-01-attempt-002']))
      .toEqual({ selected: 'point-01-attempt-002', currentRepeat: 1, currentAttempt: 2 })
    expect(selectAttempt({ next_repeat: 1 }, 1, 3, ['point-01-repeat-01-attempt-001']))
      .toEqual({ selected: null, currentRepeat: 2, currentAttempt: null })
    expect(() => selectAttempt({ next_repeat: -1 }, 1, 3, [])).toThrow()
    expect(() => selectAttempt({ next_repeat: 4 }, 1, 3, [])).toThrow()
  })
  it('accepts the harness boundary checkpoint after the last repeat before row advancement', () => {
    expect(selectAttempt({ next_repeat: 3 }, 1, 3,
      ['row-001-repeat-03-attempt-001', 'row-002-repeat-01-attempt-001']))
      .toEqual({ selected: 'row-001-repeat-03-attempt-001', currentRepeat: null, currentAttempt: null })
  })
  it('treats an unfinished JSONL tail as incomplete, not unreadable', async () => {
    const root = await fixture()
    await writeFile(join(root, current, 'tenant/native/profile_export.jsonl'), '{"metadata":')
    const data = await readProgress(root)
    expect(data.traffic).toMatchObject({ availability: 'incomplete', counts: [], partial: true })
  })
})
