/**
 * @see https://github.com/mswjs/msw/issues/2850
 */
import { http, HttpResponse } from 'msw'
import { commands } from 'vitest/browser'
import { defineTestNetwork, expect } from '../setup/vitest'

const WARMUP_REQUESTS = 50
const TOTAL_REQUESTS = 200
const EVENT_CONSTRUCTOR_NAME = 'MessageEvent'

const test = defineTestNetwork({
  handlers: [
    http.get('/resource', () => {
      return HttpResponse.json({ ok: true })
    }),
  ],
})

async function fireMockedRequests(count: number): Promise<void> {
  for (let i = 0; i < count; i++) {
    const response = await fetch('/resource')
    await response.json()
  }
}

test('does not retain worker messages after mocked requests settle', async () => {
  // Warm-up so we don't count startup allocation.
  await fireMockedRequests(WARMUP_REQUESTS)
  const baselineEvents = await commands.countHeapObjects(EVENT_CONSTRUCTOR_NAME)

  // The actual measurement burst.
  await fireMockedRequests(TOTAL_REQUESTS)
  const settledEvents = await commands.countHeapObjects(EVENT_CONSTRUCTOR_NAME)
  const eventDelta = settledEvents - baselineEvents

  console.log(
    `\n${EVENT_CONSTRUCTOR_NAME} count after ${TOTAL_REQUESTS} mocked requests:\n` +
      `  baseline: ${baselineEvents}\n` +
      `  settled:  ${settledEvents}\n` +
      `  delta:    ${eventDelta >= 0 ? '+' : ''}${eventDelta}\n`,
  )

  // Threshold: 5% of request count to allow for noise.
  expect(eventDelta).toBeLessThan(TOTAL_REQUESTS * 0.05)
})
