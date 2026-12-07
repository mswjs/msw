import { HttpResponse } from 'msw'
import { graphql } from 'msw/graphql'
import { defineTestNetwork, expect } from '../../setup/vitest-helpers'
import { gql } from '../../support/graphql'

const github = graphql.link('https://github.localhost/graphql')
const stripe = graphql.link('https://stripe.localhost/graphql')
const fallback = graphql.link('*')

interface GetUserQuery {
  user: {
    id: string
    username: string
  }
}

interface PaymentQuery {
  bankAccount: {
    totalFunds: number
  }
}

interface GetUserQuery {
  user: {
    id: string
    username: string
  }
}

const handlers = [
  github.query<GetUserQuery, { username: string }>(
    'GetUser',
    ({ variables }) => {
      return HttpResponse.json({
        data: {
          user: {
            id: '46cfe8ff-a79b-42af-9699-b56e2239d1bb',
            username: variables.username,
          },
        },
      })
    },
  ),
  stripe.mutation<PaymentQuery, { amount: number }>(
    'Payment',
    ({ variables }) => {
      return HttpResponse.json({
        data: {
          bankAccount: {
            totalFunds: 100 + variables.amount,
          },
        },
      })
    },
  ),
  fallback.query<GetUserQuery, { username: string }>(
    'GetUser',
    ({ variables }) => {
      return HttpResponse.json(
        {
          data: {
            user: {
              id: '46cfe8ff-a79b-42af-9699-b56e2239d1bb',
              username: variables.username,
            },
          },
        },
        {
          headers: {
            'X-Request-Handler': 'fallback',
          },
        },
      )
    },
  ),
]

const test = defineTestNetwork({ handlers })

test('mocks a GraphQL query to the GitHub GraphQL API', async ({ query }) => {
  const response = await query('https://github.localhost/graphql', {
    query: gql`
      query GetUser($username: String!) {
        user(username: $username) {
          id
          username
        }
      }
    `,
    variables: {
      username: 'john',
    },
  })

  const headers = await response.allHeaders()
  const body = await response.json()

  expect(response.status()).toBe(200)
  expect(headers).toHaveProperty('content-type', 'application/json')
  expect(body).toEqual({
    data: {
      user: {
        id: '46cfe8ff-a79b-42af-9699-b56e2239d1bb',
        username: 'john',
      },
    },
  })
})

test('mocks a GraphQL mutation to the Stripe GraphQL API', async ({
  query,
}) => {
  const response = await query('https://stripe.localhost/graphql', {
    query: gql`
      mutation Payment($amount: Int!) {
        bankAccount {
          totalFunds
        }
      }
    `,
    variables: {
      amount: 350,
    },
  })

  const headers = await response.allHeaders()
  const body = await response.json()

  expect(response.status()).toBe(200)
  expect(headers).toHaveProperty('content-type', 'application/json')
  expect(body).toEqual({
    data: {
      bankAccount: {
        totalFunds: 450,
      },
    },
  })
})

test('falls through to the matching GraphQL operation to an unknown endpoint', async ({
  query,
}) => {
  const response = await query('/graphql', {
    query: gql`
      query GetUser($username: String!) {
        user(username: $username) {
          id
          username
        }
      }
    `,
    variables: {
      username: 'john',
    },
  })

  const headers = await response.allHeaders()
  const body = await response.json()

  expect(headers).toHaveProperty('x-request-handler', 'fallback')
  expect(body).toEqual({
    data: {
      user: {
        id: '46cfe8ff-a79b-42af-9699-b56e2239d1bb',
        username: 'john',
      },
    },
  })
})

test('bypasses a GraphQL operation to an unknown endpoint', async ({
  query,
  testServer,
}) => {
  const response = await query(testServer.http.url('/link-bypass/graphql'), {
    query: gql`
      mutation Payment($amount: Int!) {
        bankAccount {
          totalFunds
        }
      }
    `,
    variables: {
      amount: 350,
    },
  })

  expect(response.status()).toBe(500)
})
