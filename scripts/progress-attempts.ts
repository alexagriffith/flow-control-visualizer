import { integer, type Json } from './progress-files'

export function attemptIdentity(name: string) {
  const match = name.match(/^(?:row|point)-(\d+)(?:-repeat-(\d+))?-attempt-(\d+)$/)
  if (!match) throw new Error('Invalid attempt identity')
  const id = { row: Number(match[1]), repeat: Number(match[2] ?? 1), attempt: Number(match[3]) }
  if (Object.values(id).some(n => !Number.isSafeInteger(n) || n < 1)) throw new Error('Invalid attempt identity')
  return id
}

/** Checkpoint identity is not a process heartbeat. Never borrow a previous repeat. */
export function selectAttempt(state: Json, currentRow: number | null, repeats: number, names: string[]) {
  const repeatIndex = state.next_repeat === undefined ? null : integer(state.next_repeat, repeats)
  const currentRepeat = currentRow !== null && repeatIndex !== null && repeatIndex < repeats
    ? repeatIndex + 1 : null
  const candidates = currentRow === null || repeatIndex === null ? names : names.filter(name => {
    const id = attemptIdentity(name)
    return id.row === currentRow && (currentRepeat === null || id.repeat === currentRepeat)
  })
  const selected = candidates.at(-1) ?? null
  const currentAttempt = selected && currentRepeat !== null ? attemptIdentity(selected).attempt : null
  return { selected, currentRepeat, currentAttempt }
}
