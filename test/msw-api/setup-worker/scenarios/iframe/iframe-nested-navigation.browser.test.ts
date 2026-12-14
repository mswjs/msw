/**
 * @see https://github.com/mswjs/msw/issues/2849
 */
import { http, HttpResponse } from 'msw'
import { onTestFinished } from 'vitest'
import { defineTestNetwork, expect } from '../../../../setup/vitest-helpers'

const test = defineTestNetwork({
  handlers: [
    http.get('/nested-frame', () => {
      return HttpResponse.html('<h1>Mocked frame</h1>')
    }),
  ],
})

test('intercepts iframe navigation initiated by a page inside an iframe', async () => {
  expect(window.parent, 'runs the test page in an iframe').not.toBe(window)

  const frame = document.createElement('iframe')
  frame.setAttribute('src', '/nested-frame')
  document.body.append(frame)
  onTestFinished(() => {
    frame.remove()
  })

  await expect
    .poll(() => {
      return frame.contentDocument?.querySelector('h1')?.textContent
    })
    .toBe('Mocked frame')
})
