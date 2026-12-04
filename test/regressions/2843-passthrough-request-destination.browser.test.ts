/**
 * @see https://github.com/mswjs/msw/issues/2843
 */
import { vi, onTestFinished } from 'vitest'
import { test, expect } from '../setup/vitest-helpers'

test('does not intercept same-origin module script requests', async ({
  network,
}) => {
  const requestListener = vi.fn<(url: string) => void>()
  const handleRequest = ({ request }: { request: Request }) => {
    requestListener(request.url)
  }

  network.events.on('request:start', handleRequest)
  onTestFinished(() => {
    network.events.removeListener('request:start', handleRequest)
  })

  const scriptUrl = new URL(
    `/script.js?id=${crypto.randomUUID()}`,
    location.href,
  ).href
  const scriptRequestFinished = Promise.withResolvers<void>()

  const link = document.createElement('link')
  link.rel = 'modulepreload'
  link.href = scriptUrl
  link.addEventListener('load', () => scriptRequestFinished.resolve())
  link.addEventListener('error', () => scriptRequestFinished.resolve())
  document.head.append(link)
  onTestFinished(() => {
    link.remove()
  })

  await scriptRequestFinished.promise
  // Requests are intercepted in the same order they are performed.
  // Once this one is, the script request would have been as well.
  await fetch(new URL('/resource', location.href))

  expect(requestListener).toHaveBeenCalledWith(
    new URL('/resource', location.href).href,
  )
  expect(requestListener).not.toHaveBeenCalledWith(scriptUrl)
})
