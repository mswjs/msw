import { delay, http } from 'msw'
import { setupServer } from 'msw/node'

const server = setupServer(
  http.get('http://localhost/irrelevant', async () => {
    const infiniteDelay = delay('infinite')
    server.close()
    await infiniteDelay
  }),
)

server.listen()

fetch('http://localhost/irrelevant')
