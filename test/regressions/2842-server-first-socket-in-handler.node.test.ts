/**
 * @see https://github.com/mswjs/msw/issues/2842
 */
// @vitest-environment node
import net from 'node:net'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'

const server = setupServer()

beforeAll(() => {
  server.listen()
})

afterEach(() => {
  server.resetHandlers()
})

afterAll(() => {
  server.close()
})

async function createGreetingServer() {
  const greetingServer = net.createServer((socket) => {
    socket.end('220 ready\r\n')
  })
  const listening = Promise.withResolvers<void>()
  greetingServer.listen(0, '127.0.0.1', listening.resolve)
  await listening.promise

  const address = greetingServer.address()

  if (address === null || typeof address === 'string') {
    throw new Error('Failed to resolve the greeting server address')
  }

  return {
    port: address.port,
    async [Symbol.asyncDispose]() {
      const closed = Promise.withResolvers<void>()
      greetingServer.close(() => {
        closed.resolve()
      })
      await closed.promise
    },
  }
}

function readGreeting(port: number) {
  const greeting = Promise.withResolvers<string>()
  const socket = net.connect(port, '127.0.0.1')

  socket.once('data', (data) => {
    greeting.resolve(data.toString())
    socket.destroy()
  })
  socket.once('error', greeting.reject)

  return greeting.promise
}

test('receives the server greeting on a socket opened outside of a request handler', async () => {
  await using greetingServer = await createGreetingServer()

  await expect(readGreeting(greetingServer.port)).resolves.toBe('220 ready\r\n')
})

test('receives the server greeting on a socket opened inside a request handler', async () => {
  await using greetingServer = await createGreetingServer()

  server.use(
    http.get('http://localhost/greeting', async () => {
      return HttpResponse.text(await readGreeting(greetingServer.port))
    }),
  )

  const response = await fetch('http://localhost/greeting', {
    signal: AbortSignal.timeout(2000),
  })

  await expect(response.text()).resolves.toBe('220 ready\r\n')
})
