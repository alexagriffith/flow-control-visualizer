/// <reference lib="dom" />
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'

const url = 'http://127.0.0.1:5198'
const server = spawn('npm', ['run', 'dev', '--', '--port', '5198', '--strictPort'], {
  env: { ...process.env, FLOW_PROGRESS_RUN: '', FLOW_RUN_ROOTS: '' },
  stdio: ['ignore', 'pipe', 'pipe'], detached: process.platform !== 'win32',
})
let output = ''
server.stdout.on('data', chunk => { output += String(chunk) })
server.stderr.on('data', chunk => { output += String(chunk) })

try {
  let ready = false
  for (let i = 0; i < 80 && !ready; i++) {
    if (server.exitCode !== null) throw new Error(output)
    try { ready = (await fetch(url)).ok } catch { /* starting */ }
    if (!ready) await new Promise(resolve => setTimeout(resolve, 100))
  }
  assert(ready, 'Development server did not start')
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
    const api: string[] = [], errors: string[] = []
    page.on('request', request => { if (request.url().includes('/api/')) api.push(request.url()) })
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(`${url}/?example=1#progress`, { waitUntil: 'networkidle' })
    assert(await page.getByText('Example', { exact: true }).isVisible())
    assert(await page.getByRole('heading', { name: 'Benchmark Dashboard', exact: true }).isVisible())
    assert.equal(await page.locator('.traffic-panel svg').count(), 1)
    assert.equal(await page.locator('.traffic-panel details, .traffic-summary').count(), 0)
    assert(!/All streams|Recorded|2040|Last start/.test(await page.locator('.traffic-panel').innerText()))
    assert.equal(await page.locator('.example-subtitle, .example-context').count(), 0)
    assert(await page.getByRole('heading', { name: 'Traffic', exact: true }).isVisible())
    assert(!(await page.locator('.example-plan').innerText()).includes('req/s'))
    assert(await page.getByText('5/5', { exact: true }).isVisible())
    await page.getByRole('button', { name: 'View example-model', exact: true }).click()
    assert.equal(await page.locator('.resource-pods tbody tr').count(), 4)
    for (const [group, count] of [['Routing', 3], ['Objectives', 2], ['Runner', 1], ['Serving', 2]] as const) {
      await page.locator('.resource-panel').getByRole('button', { name: group, exact: true }).click()
      assert.equal(await page.locator('.resource-table > tbody > tr').count(), count)
    }
    const view = page.getByRole('button', { name: 'View test 3 config', exact: true })
    const repeats = page.getByRole('button', { name: 'Test 3 repeats', exact: true })
    await view.click()
    assert(await page.getByText('16 req/s', { exact: true }).isVisible())
    for (const [tab, content] of [['Objectives', 'priority: 100'], ['Plugins', 'maxConcurrency: 128']]) {
      await page.locator('.example-details').getByRole('button', { name: tab, exact: true }).click()
      assert((await page.locator('.example-details pre').innerText()).includes(content))
    }
    await view.click() // expanded Config control closes even from Plugins
    assert.equal(await page.locator('.example-details').count(), 0)
    await view.click()
    await page.locator('.example-details').getByRole('button', { name: 'Repeats', exact: true }).click()
    assert.equal(await repeats.getAttribute('aria-expanded'), 'true')
    assert.equal(await view.getAttribute('aria-expanded'), 'false')
    await page.getByRole('button', { name: 'Repeat 1', exact: true }).click()
    assert(await page.getByRole('columnheader', { name: 'p95 TTFT', exact: true }).isVisible())
    for (const n of [2, 3]) {
      await page.getByRole('button', { name: `Repeat ${n}`, exact: true }).click()
      assert.equal(await page.locator('.example-details table').count(), 0)
    }
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 950 })
      const panelHeight = await page.locator('.resource-panel').evaluate(el => el.getBoundingClientRect().height)
      const trafficTop = await page.locator('.traffic-panel').evaluate(el => el.getBoundingClientRect().top + scrollY)
      await page.locator('.example-details').getByRole('button', { name: 'Traffic', exact: true }).click()
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow at ${width}`)
      await page.getByRole('button', { name: 'View example-model', exact: true }).click()
      assert.equal(await page.locator('.resource-panel').evaluate(el => el.getBoundingClientRect().height), panelHeight)
      assert.equal(await page.locator('.traffic-panel').evaluate(el => el.getBoundingClientRect().top + scrollY), trafficTop)
      assert(await page.locator('.resource-scroll').evaluate(el => el.scrollHeight > el.clientHeight))
      await page.locator('.resource-scroll').evaluate(el => { el.scrollTop = el.scrollHeight })
      assert(await page.locator('.resource-scroll').evaluate(el => el.scrollTop > 0))
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Pod overflow at ${width}`)
      await page.screenshot({ path: `/tmp/progress-review-${width}.png`, fullPage: true })
      await page.getByRole('button', { name: 'View example-model', exact: true }).click()
      for (const group of ['Routing', 'Objectives', 'Runner', 'Serving']) {
        await page.locator('.resource-panel').getByRole('button', { name: group, exact: true }).click()
        assert.equal(await page.locator('.resource-panel').evaluate(el => el.getBoundingClientRect().height), panelHeight)
      }
    }
    await view.click() // close
    await view.focus()
    await page.keyboard.press('Enter')
    await page.locator('.example-details').waitFor({ state: 'visible' })
    assert.deepEqual(api, [], 'Example must not fetch real artifacts')
    assert.deepEqual(errors, [])
    await page.getByRole('link', { name: 'Exit example', exact: true }).click()
    await page.getByText('Not connected', { exact: true }).waitFor()
    assert.equal(await page.locator('.example-dashboard').count(), 0)
    await page.route('**/api/progress', route => route.fulfill({ json: {
      configured: true, source: 'harness', currentRow: 1, currentRepeat: 2, currentAttempt: 2,
      name: 'fixture-run', status: 'Running', savedAt: '2026-01-01T00:00:00Z', readAt: new Date().toISOString(),
      stale: true, action: 'Saved checkpoint only; process status unknown.',
      configSource: { file: 'config.json', sha256: 'a'.repeat(64), modifiedAt: '2026-01-01T00:00:00Z' },
      traffic: { attempt: 'row-001-repeat-02-attempt-002', start: null, secondsPerBin: 1,
        counts: [], records: 0, partial: true, unavailable: 'No records', availability: 'missing' },
      rows: [{ number: 1, name: 'tenant-load', load: 'tenant 2 req/s', accepted: 1, repeats: 3,
        status: 'Running', outcome: 'No goals set', config: { tenant: { load: { rates: [2] } } },
        attempts: [{ repeat: 1, attempt: 1, state: 'Completed' },
          { repeat: 2, attempt: 1, state: 'Not accepted' }, { repeat: 2, attempt: 2, state: 'Running' }] }],
    } }))
    await page.reload({ waitUntil: 'networkidle' })
    await page.getByText('Repeat 2 · Attempt 2', { exact: true }).waitFor()
    assert.equal(await page.locator('.progress-alert').count(), 0, 'Checkpoint age alone is not a health alarm')
    assert(await page.getByText('Live monitoring', { exact: true }).isVisible())
    assert(await page.getByText('No request records for this selection', { exact: true }).isVisible())
    await page.getByRole('button', { name: 'Test 1 repeats', exact: true }).click()
    assert.equal(await page.locator('.saved-detail-table tbody tr').count(), 3)
    await page.getByRole('button', { name: 'View test 1 config', exact: true }).click()
    assert((await page.getByLabel('Saved traffic configuration').innerText()).includes('rates'))
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 950 })
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.screenshot({ path: `/tmp/progress-harness-${width}.png`, fullPage: true })
    }
    assert.deepEqual(errors, [])
    console.log('Progress checks passed: groups, replicas, config, repeats, keyboard, responsive layout, isolation and exit.')
  } finally { await browser.close() }
} finally {
  if (server.pid) {
    try { process.kill(process.platform === 'win32' ? server.pid : -server.pid, 'SIGTERM') } catch { /* already stopped */ }
  }
}
