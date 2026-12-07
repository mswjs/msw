// @vitest-environment node
import { createTestHttpServer } from '@epic-web/test-server/http'
import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'

const log = vi.fn()

const server = setupServer(
  http.get('https://localhost/*', () => log('[get] first')),
  http.get('https://localhost/us*', () => log('[get] second')),
  http.get('https://localhost/user', () => {
    return HttpResponse.json({ firstName: 'John' })
  }),
  http.get('https://localhost/user', () => log('[get] third')),

  http.post('*/blog/*', () => log('[post] first')),
  http.post('*/blog/article', () => log('[post] second')),
)

beforeAll(() => {
  server.listen()
})

afterEach(() => {
  vi.resetAllMocks()
})

afterAll(() => {
  server.close()
})

test('falls through all relevant request handlers until response is returned', async () => {
  const response = await fetch('https://localhost/user')
  const body = await response.json()

  expect(body).toEqual({
    firstName: 'John',
  })
  expect(log).toHaveBeenNthCalledWith(1, '[get] first')
  expect(log).toHaveBeenNthCalledWith(2, '[get] second')
  expect(log).not.toBeCalledWith('[get] third')
})

test('falls through all relevant handlers even if none return response', async () => {
  await using httpServer = await createTestHttpServer()

  const response = await fetch(httpServer.http.url('/blog/article'), {
    method: 'POST',
  })
  const { status } = response

  expect(status).toBe(404)
  expect(log).toHaveBeenNthCalledWith(1, '[post] first')
  expect(log).toHaveBeenNthCalledWith(2, '[post] second')
})
