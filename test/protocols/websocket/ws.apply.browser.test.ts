import { ws } from 'msw/ws'
import { defineTestNetwork, expect } from '../../setup/vitest-helpers'

const api = ws.link('wss://localhost')
const handlers = [api.addEventListener('connection', () => {})]
const test = defineTestNetwork({ enabled: false, handlers })

test('does not apply the interceptor until "worker.start()" is called', async ({
  network,
}) => {
  if (!('start' in network)) {
    throw new Error('Expected a browser worker instance')
  }

  expect(new WebSocket('wss://localhost').constructor.name).toBe('WebSocket')

  await network.start()

  expect(new WebSocket('wss://localhost').constructor.name).not.toBe(
    'WebSocket',
  )
})
