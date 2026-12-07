// @vitest-environment node
import { toPublicUrl } from './to-public-url'

test('returns an absolute request URL without search params', () => {
  expect(toPublicUrl(new URL('https://localhost/path'))).toBe(
    'https://localhost/path',
  )

  expect(toPublicUrl(new URL('http://127.0.0.1/path'))).toBe(
    'http://127.0.0.1/path',
  )

  expect(
    toPublicUrl(new URL('http://localhost/path?foo=bar')),
    'Must not return relative URL in Node.js',
  ).toBe('http://localhost/path')
})
