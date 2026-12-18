/**
 * @see https://github.com/mswjs/msw/issues/2856
 */
import { ws, type WebSocketEventListener } from 'msw/ws'
import { test, expect } from '../../setup/vitest-helpers'

test('removes the client from the list of clients once it closes', async ({
  network,
}) => {
  const service = ws.link('wss://localhost/clients')
  const connectionListener = vi.fn<WebSocketEventListener<'connection'>>()
  network.use(service.addEventListener('connection', connectionListener))

  const socket = new WebSocket('wss://localhost/clients')
  await expect.poll(() => connectionListener).toHaveBeenCalledOnce()

  const [{ client }] = connectionListener.mock.calls[0]
  await expect.poll(() => service.clients).toContain(client)

  socket.close()
  await expect.poll(() => service.clients).not.toContain(client)
})

test('removes the client closed by the handler from the list of clients', async ({
  network,
}) => {
  const service = ws.link('wss://localhost/clients')
  const connectionListener = vi.fn<WebSocketEventListener<'connection'>>()
  connectionListener.mockImplementationOnce(({ client }) => {
    client.close()
  })
  network.use(service.addEventListener('connection', connectionListener))

  const closedSocket = new WebSocket('wss://localhost/clients')
  await expect.poll(() => closedSocket.readyState).toBe(WebSocket.CLOSED)

  const openSocket = new WebSocket('wss://localhost/clients')
  onTestFinished(() => {
    openSocket.close()
  })
  await expect.poll(() => connectionListener).toHaveBeenCalledTimes(2)

  const [[{ client: closedClient }], [{ client: openClient }]] =
    connectionListener.mock.calls
  await expect.poll(() => service.clients).toContain(openClient)
  expect(service.clients).not.toContain(closedClient)
})

test('does not add the client closed by a preceding handler to the list of clients', async ({
  network,
}) => {
  const service = ws.link('wss://localhost/clients')
  const closeListener = vi.fn<WebSocketEventListener<'connection'>>()
  closeListener.mockImplementationOnce(({ client }) => {
    client.close()
  })
  const connectionListener = vi.fn<WebSocketEventListener<'connection'>>()
  network.use(
    service.addEventListener('connection', closeListener),
    service.addEventListener('connection', connectionListener),
  )

  const closedSocket = new WebSocket('wss://localhost/clients')
  await expect.poll(() => closedSocket.readyState).toBe(WebSocket.CLOSED)

  const openSocket = new WebSocket('wss://localhost/clients')
  onTestFinished(() => {
    openSocket.close()
  })
  await expect.poll(() => connectionListener).toHaveBeenCalledTimes(2)

  const [[{ client: closedClient }], [{ client: openClient }]] =
    connectionListener.mock.calls
  await expect.poll(() => service.clients).toContain(openClient)
  expect(service.clients).not.toContain(closedClient)
})

test('removes the closed client from the list of clients if another handler stops the close event propagation', async ({
  network,
}) => {
  const firstService = ws.link('wss://localhost/clients')
  const secondService = ws.link('wss://localhost/*')
  const connectionListener = vi.fn<WebSocketEventListener<'connection'>>()
  network.use(
    firstService.addEventListener('connection', ({ client }) => {
      client.addEventListener('close', (event) => {
        event.stopPropagation()
      })
    }),
    secondService.addEventListener('connection', connectionListener),
  )

  const socket = new WebSocket('wss://localhost/clients')
  await expect.poll(() => connectionListener).toHaveBeenCalledOnce()

  const [{ client }] = connectionListener.mock.calls[0]
  await expect.poll(() => secondService.clients).toContain(client)

  socket.close()
  await expect.poll(() => secondService.clients).not.toContain(client)
})
