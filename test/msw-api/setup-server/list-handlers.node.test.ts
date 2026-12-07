// @vitest-environment node
import { http } from 'msw'
import { graphql } from 'msw/graphql'
import { setupServer } from 'msw/node'

const resolver = () => {}
const api = graphql.link('*')
const github = graphql.link('https://localhost')

const server = setupServer(
  http.get('https://localhost/book/:bookId', resolver),
  api.query('GetUser', resolver),
  api.mutation('UpdatePost', resolver),
  api.operation(resolver),
  github.query('GetRepo', resolver),
  github.operation(resolver),
)

beforeAll(() => {
  server.listen()
})

afterEach(() => {
  server.resetHandlers()
})

afterAll(() => {
  server.close()
})

test('lists all current request handlers', () => {
  const handlers = server.listHandlers()
  const handlerHeaders = handlers.map((handler) => handler.info.header)

  expect(handlerHeaders).toEqual([
    'GET https://localhost/book/:bookId',
    'query GetUser (origin: *)',
    'mutation UpdatePost (origin: *)',
    'all (origin: *)',
    'query GetRepo (origin: https://localhost)',
    'all (origin: https://localhost)',
  ])
})

test('forbids from modifying the list of handlers', () => {
  const handlers = server.listHandlers()

  expect(() => {
    // @ts-expect-error Intentional runtime misusage.
    handlers[0] = 1
  }).toThrow(/Cannot assign to read only property '\d+' of object/)

  expect(() => {
    // @ts-expect-error Intentional runtime misusage.
    handlers.push(1)
  }).toThrow(/Cannot add property \d+, object is not extensible/)
})

test('includes runtime request handlers when listing handlers', () => {
  server.use(
    http.get('https://localhost/book/:bookId', resolver),
    api.query('GetRandomNumber', resolver),
  )

  const handlers = server.listHandlers()
  const handlerHeaders = handlers.map((handler) => handler.info.header)

  expect(handlerHeaders).toEqual([
    'GET https://localhost/book/:bookId',
    'query GetRandomNumber (origin: *)',
    'GET https://localhost/book/:bookId',
    'query GetUser (origin: *)',
    'mutation UpdatePost (origin: *)',
    'all (origin: *)',
    'query GetRepo (origin: https://localhost)',
    'all (origin: https://localhost)',
  ])
})
