import { http, HttpResponse } from 'msw'
import { defineTestNetwork, expect } from '../../setup/vitest-helpers'

const handlers = [
  http.get('https://localhost/users/:username', ({ params }) => {
    const { username } = params

    return HttpResponse.json({
      name: 'John Maverick',
      originalUsername: username,
    })
  }),
]

const test = defineTestNetwork({ handlers })

test('mocks response to a GET request', async ({ fetch }) => {
  const response = await fetch('https://localhost/users/octocat')
  const status = response.status()
  const body = await response.json()

  expect(status).toBe(200)
  expect(response.fromServiceWorker()).toBe(true)
  expect(body).toEqual({
    name: 'John Maverick',
    originalUsername: 'octocat',
  })
})
