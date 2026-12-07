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

test('navigates in a tab opened from a link while another tab is unresponsive', async ({
  loadExample,
  page,
  context,
}) => {
  const { compilation } = await loadExample(example)
  await page.waitForFunction(() => window.msw != null)
  const secondPage = await context.newPage()
  await secondPage.goto(new URL('?tab=second', compilation.previewUrl).href)
  await secondPage.waitForFunction(() => window.msw != null)

  await secondPage.evaluate(() => {
    setTimeout(() => {
      const blockedUntil = Date.now() + 60_000

      while (Date.now() < blockedUntil) {
        continue
      }
    }, 0)
  })

  await page.evaluate((url) => {
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('target', '_blank')
    link.textContent = 'Open in a new tab'
    document.body.append(link)
  }, compilation.previewUrl)

  const openedPagePromise = context.waitForEvent('page')
  await page.getByRole('link', { name: 'Open in a new tab' }).click()
  const openedPage = await openedPagePromise

  await expect(openedPage).toHaveURL(compilation.previewUrl)
})

test('navigates in a tab opened from a link while another tab at the same url is unresponsive', async ({
  loadExample,
  page,
  context,
}) => {
  const { compilation } = await loadExample(example)
  await page.waitForFunction(() => window.msw != null)
  const secondPage = await context.newPage()
  await secondPage.goto(compilation.previewUrl)
  await secondPage.waitForFunction(() => window.msw != null)

  await secondPage.evaluate(() => {
    setTimeout(() => {
      const blockedUntil = Date.now() + 60_000

      while (Date.now() < blockedUntil) {
        continue
      }
    }, 0)
  })

  await page.evaluate((url) => {
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('target', '_blank')
    link.textContent = 'Open in a new tab'
    document.body.append(link)
  }, compilation.previewUrl)

  const openedPagePromise = context.waitForEvent('page')
  await page.getByRole('link', { name: 'Open in a new tab' }).click()
  const openedPage = await openedPagePromise

  await expect(openedPage).toHaveURL(compilation.previewUrl)
})

test('navigates in a tab opened from a page without mocking while another tab is unresponsive', async ({
  loadExample,
  page,
  context,
}) => {
  const { compilation } = await loadExample(example, {
    beforeNavigation(compilation) {
      compilation.use((router) => {
        router.get('/plain', (req, res) => {
          res
            .set('content-type', 'text/html')
            .end(`<a href="./" target="_blank">Open in a new tab</a>`)
        })
      })
    },
  })
  await page.waitForFunction(() => window.msw != null)
  const secondPage = await context.newPage()
  await secondPage.goto(new URL('./plain', compilation.previewUrl).href)

  await page.evaluate(() => {
    setTimeout(() => {
      const blockedUntil = Date.now() + 60_000

      while (Date.now() < blockedUntil) {
        continue
      }
    }, 0)
  })

  const openedPagePromise = context.waitForEvent('page')
  await secondPage.getByRole('link', { name: 'Open in a new tab' }).click()
  const openedPage = await openedPagePromise

  await expect(openedPage).toHaveURL(compilation.previewUrl)
})

test('loads an iframe while another tab is unresponsive', async ({
  loadExample,
  page,
  context,
}) => {
  const { compilation } = await loadExample(example, {
    beforeNavigation(compilation) {
      compilation.use((router) => {
        router.get('/frame', (req, res) => {
          res.set('content-type', 'text/html').end(`<h1>Frame content</h1>`)
        })
      })
    },
  })
  await page.waitForFunction(() => window.msw != null)
  const secondPage = await context.newPage()
  await secondPage.goto(new URL('?tab=second', compilation.previewUrl).href)
  await secondPage.waitForFunction(() => window.msw != null)

  await secondPage.evaluate(() => {
    setTimeout(() => {
      const blockedUntil = Date.now() + 60_000

      while (Date.now() < blockedUntil) {
        continue
      }
    }, 0)
  })

  await page.evaluate((url) => {
    const iframe = document.createElement('iframe')
    iframe.setAttribute('id', 'frame')
    iframe.setAttribute('src', url)
    document.body.append(iframe)
  }, new URL('./frame', compilation.previewUrl).href)

  await expect(page.frameLocator('#frame').getByRole('heading')).toHaveText(
    'Frame content',
  )
})

test('navigates in a tab opened from a link with an origin-only referrer while another tab is unresponsive', async ({
  loadExample,
  page,
  context,
  makeUrl,
}) => {
  const { compilation } = await loadExample(example)
  await page.waitForFunction(() => window.msw != null)

  const originUrl = makeUrl('/')
  await context.route(originUrl, async (route) => {
    const response = await context.request.get(compilation.previewUrl)
    await route.fulfill({ response })
  })
  const secondPage = await context.newPage()
  await secondPage.goto(originUrl)
  await secondPage.waitForFunction(() => window.msw != null)

  await secondPage.evaluate(() => {
    setTimeout(() => {
      const blockedUntil = Date.now() + 60_000

      while (Date.now() < blockedUntil) {
        continue
      }
    }, 0)
  })

  await page.evaluate((url) => {
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('target', '_blank')
    link.setAttribute('referrerpolicy', 'origin')
    link.textContent = 'Open in a new tab'
    document.body.append(link)
  }, compilation.previewUrl)

  const openedPagePromise = context.waitForEvent('page')
  await page.getByRole('link', { name: 'Open in a new tab' }).click()
  const openedPage = await openedPagePromise

  await expect(openedPage).toHaveURL(compilation.previewUrl)
})

test('mocks a navigation in a tab opened from a link', async ({
  loadExample,
  page,
  context,
}) => {
  const { compilation } = await loadExample(example)
  await page.waitForFunction(() => window.msw != null)

  const resourceUrl = new URL('./resource', compilation.previewUrl).href
  await page.evaluate((url) => {
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('target', '_blank')
    link.textContent = 'Open in a new tab'
    document.body.append(link)
  }, resourceUrl)

  const openedPagePromise = context.waitForEvent('page')
  await page.getByRole('link', { name: 'Open in a new tab' }).click()
  const openedPage = await openedPagePromise

  await expect(openedPage).toHaveURL(resourceUrl)
  await expect(openedPage.locator('body')).toHaveText(
    JSON.stringify({ mocked: true }),
  )
})
