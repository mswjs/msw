/**
 * @see https://github.com/mswjs/msw/issues/2846
 */
import { inlineModule, test, expect } from '../../../setup/playwright'

declare namespace window {
  export const msw: {
    worker: import('msw/browser').SetupWorker
  }
}

const example = inlineModule(async ({ http, HttpResponse, setupWorker }) => {
  const worker = setupWorker(
    http.get('*/resource', () => {
      return HttpResponse.json({ mocked: true })
    }),
  )
  await worker.start()
  Object.assign(window, { msw: { worker } })
})

test('navigates in a new tab while another tab is unresponsive', async ({
  loadExample,
  page,
  context,
}) => {
  const { compilation } = await loadExample(example)
  await page.waitForFunction(() => window.msw != null)

  await page.evaluate(() => {
    setTimeout(() => {
      const blockedUntil = Date.now() + 60_000

      while (Date.now() < blockedUntil) {
        continue
      }
    }, 0)
  })

  const secondPage = await context.newPage()
  const response = await secondPage.goto(compilation.previewUrl, {
    timeout: 5_000,
  })

  expect(response?.status()).toBe(200)
})
