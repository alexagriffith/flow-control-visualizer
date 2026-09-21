// UI fixture only: illustrative measurements, never benchmark evidence.
export const sourceRecipe = 'https://github.com/alexagriffith/flow-control-benchmarks/blob/f6a18781af330fc79045fcb0e0d55853b7ba9e22/benchmark-data/rhaii-3.5-flow-control/examples/benchmark-reproduction/02-four-scenario-request-detector.yaml'
export const exampleTests = [
  { name: 'Baseline', interactive: 2, background: 0, done: 3, state: 'Completed' },
  { name: 'Baseline sweep', interactive: 4, background: 0, done: 3, state: 'Completed' },
  { name: 'Mixed load', interactive: 2, background: 16, done: 1, state: 'Running' },
  { name: 'Mixed-load sweep', interactive: 2, background: 24, done: 0, state: 'Pending' },
]
export function trafficConfig(index: number) {
  const test = exampleTests[index]
  const stream = (name: string, rate: number, input: number, output: number, priority: number) => ({
    endpoint: { headers: { 'x-llm-d-inference-objective': `priority-${priority}`, 'x-llm-d-inference-fairness-id': name } },
    load: { rates: [rate], arrival: 'poisson', max_concurrency: 128, duration_seconds: 120, requests: 10000 },
    workload: { type: 'synthetic', input_tokens: input, output_tokens: output },
  })
  return { interactive: stream('interactive', test.interactive, 128, 64, 100),
    ...(test.background ? { background: stream('background', test.background, 2048, 256, 0) } : {}) }
}
export const objectivesExcerpt = `# InferenceObjective excerpts: same pool
apiVersion: llm-d.ai/v1alpha2
kind: InferenceObjective
metadata:
  name: priority-100
spec:
  priority: 100
  poolRef:
    group: inference.networking.k8s.io
    kind: InferencePool
    name: example-pool
---
apiVersion: llm-d.ai/v1alpha2
kind: InferenceObjective
metadata:
  name: priority-0
spec:
  priority: 0
  poolRef:
    group: inference.networking.k8s.io
    kind: InferencePool
    name: example-pool`
export const pluginsExcerpt = `# EndpointPickerConfig excerpt
featureGates: [flowControl]
plugins:
  - name: inflight-load
    type: inflight-load-producer
    parameters:
      addEstimatedOutputTokens: false
  - name: concurrency-detector
    type: concurrency-detector
    parameters:
      concurrencyMode: requests
      inFlightLoadProducerName: inflight-load
      maxConcurrency: 128
      headroom: 0.1
  - name: static-usage-limit
    type: static-usage-limit-policy
    parameters:
      threshold: 1
  - name: round-robin-fairness-policy
    type: round-robin-fairness-policy
  - name: fcfs-ordering-policy
    type: fcfs-ordering-policy
  - name: random-picker
    type: random-picker
flowControl:
  defaultRequestTTL: 300s
  maxBytes: 1073741824
  saturationDetector:
    pluginRef: concurrency-detector
  usageLimitPolicyPluginRef: static-usage-limit
  priorityBands:
    - priority: 100
      fairnessPolicyRef: round-robin-fairness-policy
      orderingPolicyRef: fcfs-ordering-policy
    - priority: 0
      fairnessPolicyRef: round-robin-fairness-policy
      orderingPolicyRef: fcfs-ordering-policy
schedulingProfiles:
  - name: default
    plugins:
      - pluginRef: concurrency-detector
      - pluginRef: random-picker`
export function repeatStats(testIndex: number, repeat: number) {
  const test = exampleTests[testIndex]
  if (repeat > test.done) return null
  const seconds = 120
  const delta = (repeat - 1) * 0.02
  return {
    seconds,
    workloads: [
      { name: 'Interactive', ttft: (test.background ? 0.76 : test.interactive === 4 ? 0.52 : 0.42) + delta,
        response: (test.background ? 3.6 : 3.2) + delta, completed: test.interactive * seconds, errors: 0 },
      ...(test.background ? [{ name: 'Background', ttft: 2.88 + delta, response: 13.1 + delta, completed: 15 * seconds, errors: 0 }] : []),
    ],
  }
}
