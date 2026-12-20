/**
 * @see https://github.com/mswjs/msw/issues/2006
 */
import { http, HttpResponse } from 'msw'
import { vi } from 'vitest'
import { defineTestNetwork, expect } from '../../../setup/vitest-helpers'

const handlers = [
  http.get('/resource', () => {
    return HttpResponse.text('hello world')
  }),
]
const test = defineTestNetwork({ enabled: false, handlers })

test('enables mocking when the existing worker fails to update', async ({
  network,
  fetch,
  spyOnConsole,
}) => {
  if (!('start' in network)) {
    throw new Error('Expected a browser worker instance')
  }

  const consoleSpy = spyOnConsole()

  await navigator.serviceWorker.register('/mockServiceWorker.js')
  await expect
    .poll(
      () => navigator.serviceWorker.controller,
      'Awaits the existing worker to control the page',
    )
    .not.toBeNull()

  using updateSpy = vi
    .spyOn(ServiceWorkerRegistration.prototype, 'update')
    .mockRejectedValue(new TypeError('Failed to fetch the worker script'))

  await network.start()

  expect(updateSpy).toHaveBeenCalledOnce()
  await expect
    .poll(() => consoleSpy.get('warning'))
    .toEqual([
      '[MSW] Failed to update the Service Worker. Using the existing worker instead.\n\nFailed to fetch the worker script',
    ])

  const response = await fetch('/resource')
  await expect(response.text()).resolves.toBe('hello world')
})
