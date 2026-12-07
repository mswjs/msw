// @vitest-environment node
import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'

const server = setupServer(
  http.get('/books', () => {
    return HttpResponse.json([1, 2, 3])
  }),
  http.get('https://localhost/path', () => {
    return HttpResponse.json({ success: true })
  }),
)

beforeAll(() => server.listen())

afterAll(() => server.close())

test('tolerates relative request handlers on the server', async () => {
  const response = await fetch('https://localhost/path')
  const body = await response.json()

  expect(response.status).toBe(200)
  expect(body).toEqual({ success: true })
})
