// @vitest-environment node
import { normalizePath } from './normalize-path'

test('returns RegExp as-is', () => {
  const path = /s/
  expect(normalizePath(path)).toEqual(path)
})

test('returns a clean absolute URL as-is', () => {
  const path = 'https://localhost/path'
  expect(normalizePath(path)).toEqual(path)
})

test('returns a relative URL as-is given a string path', () => {
  const path = '/relative/url'
  expect(normalizePath(path)).toEqual(path)
})

test('rebases a relative URL against a custom base URL', () => {
  const path = '/relative/url'
  expect(normalizePath(path, 'https://localhost')).toEqual(
    'https://localhost/relative/url',
  )
})

test('removes query parameters and hashes from an absolute URL', () => {
  expect(normalizePath('https://localhost/user?query=123')).toEqual(
    'https://localhost/user',
  )
  expect(normalizePath('https://localhost/user#some')).toEqual(
    'https://localhost/user',
  )
  expect(normalizePath('https://localhost/user?query=123#some')).toEqual(
    'https://localhost/user',
  )
})

test('removes query parameters and hashes from a relative URL', () => {
  expect(normalizePath('/user?query=123')).toEqual('/user')
  expect(normalizePath('/user#some')).toEqual('/user')
  expect(normalizePath('/user?query=123#some')).toEqual('/user')
})
