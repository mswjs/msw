// @vitest-environment node
import { createTestHttpServer } from '@epic-web/test-server/http'
import { setupServer } from 'msw/node'
import { HttpResponse, http } from 'msw'

const server = setupServer(
  http.get('https://localhost/user', () => {
    return HttpResponse.json({ firstName: 'John' })
  }),
)

beforeAll(() => {
  server.listen()
  vi.spyOn(global.console, 'error').mockImplementation(() => void 0)
  vi.spyOn(global.console, 'warn').mockImplementation(() => void 0)
})

afterEach(() => {
  vi.resetAllMocks()
})

afterAll(() => {
  server.close()
  vi.restoreAllMocks()
})

test('warns on unhandled requests by default', async () => {
  await using httpServer = await createTestHttpServer()
  const url = httpServer.http.url('/resource')

  const response = await fetch(url)

  // Request should be performed as-is
  expect(response).toHaveProperty('status', 404)

  expect(console.error).not.toBeCalled()
  expect(console.warn).toBeCalledWith(`\
[MSW] Warning: intercepted a request without a matching request handler:

  • GET ${url.href}

If you still wish to intercept this unhandled request, please create a request handler for it.
Read more: https://mswjs.io/docs/http/intercepting-requests`)
})

test('does not warn on unhandled "file://" requests', async () => {
  // This request is expected to fail:
  // Fetching non-existing file URL.
  await fetch('file:///file/does/not/exist').catch(() => void 0)

  expect(console.error).not.toBeCalled()
  expect(console.warn).not.toBeCalled()
})
