import type { ResourceRow } from '../components/ResourceTable'

// Synthetic display fixture, not discovered resources or customer topology.
export const exampleResources: ResourceRow[] = [
  { id: 'picker', section: 'Serving', resource: 'Endpoint Picker', name: 'example-picker', namespace: 'serving', status: '1/1 ready',
    details: [{ label: 'Kind', value: 'Deployment' }, { label: 'Pool', value: 'example-pool' }],
    pods: [{ name: 'example-picker-01', ready: true, state: 'Running', restarts: 0 }] },
  { id: 'model', section: 'Serving', resource: 'Model server', name: 'example-model', namespace: 'serving', status: '4/4 ready',
    details: [{ label: 'Kind', value: 'Deployment' }, { label: 'Pool', value: 'example-pool' }],
    pods: [1, 2, 3, 4].map(n => ({ name: `example-model-0${n}`, ready: true, state: 'Running', restarts: 0 })) },
  { id: 'gateway', section: 'Routing', resource: 'Gateway', name: 'example-gateway', namespace: 'serving', status: 'Programmed',
    details: [{ label: 'Condition', value: 'Programmed=True' }] },
  { id: 'route', section: 'Routing', resource: 'HTTPRoute', name: 'example-route', namespace: 'serving', status: 'Accepted',
    details: [{ label: 'Parent', value: 'example-gateway' }, { label: 'Backend', value: 'example-pool' }] },
  { id: 'pool', section: 'Routing', resource: 'InferencePool', name: 'example-pool', namespace: 'serving', status: '4 endpoints',
    details: [{ label: 'Endpoint Picker', value: 'example-picker' }, { label: 'Model server', value: 'example-model' }] },
  ...[100, 0].map(priority => ({ id: `objective-${priority}`, section: 'Objectives' as const, resource: 'InferenceObjective', name: `priority-${priority}`, namespace: 'serving', status: 'Pool matched',
    details: [{ label: 'Priority', value: String(priority) }, { label: 'Pool', value: 'example-pool' }] })),
  { id: 'runner', section: 'Runner', resource: 'Local process', name: 'AIPerf', namespace: '—', status: 'Not observed',
    details: [{ label: 'Location', value: 'Operator workstation' }, { label: 'Observation', value: 'Saved checkpoint only' }] },
]
