// @vitest-environment node
import { getAbsoluteUrl } from './get-absolute-url'

test('returns a given relative URL as-is', () => {
  expect(getAbsoluteUrl('/reviews')).toBe('/reviews')
})

test('rebases a relative URL against a custom base URL', () => {
  expect(getAbsoluteUrl('/user', 'https://localhost')).toEqual(
    'https://localhost/user',
  )
})
test('returns a given absolute URL as-is', () => {
  expect(getAbsoluteUrl('https://localhost/users')).toBe(
    'https://localhost/users',
  )
})
