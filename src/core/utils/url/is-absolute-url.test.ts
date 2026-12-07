// @vitest-environment node
import { isAbsoluteUrl } from './is-absolute-url'

test('returns true for the "http" scheme', () => {
  expect(isAbsoluteUrl('http://localhost')).toEqual(true)
})

test('returns true for the "https" scheme', () => {
  expect(isAbsoluteUrl('https://localhost')).toEqual(true)
})

test('returns true for the "ws" scheme', () => {
  expect(isAbsoluteUrl('ws://localhost')).toEqual(true)
})

test('returns true for the "ftp" scheme', () => {
  expect(isAbsoluteUrl('ftp://localhost')).toEqual(true)
})

test('returns true for the custom scheme', () => {
  expect(isAbsoluteUrl('web+my://localhost')).toEqual(true)
})

test('returns false for the relative URL', () => {
  expect(isAbsoluteUrl('/test')).toEqual(false)
})

test('returns false for the relative URL without a leading slash', () => {
  expect(isAbsoluteUrl('test')).toEqual(false)
})
