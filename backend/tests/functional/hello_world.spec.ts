import { test } from '@japa/runner'

test.group('Welcome', () => {
  test('GET / returns hello world', async ({ client }) => {
    const response = await client.get('/')
    response.assertStatus(200)
    response.assertBodyContains({ hello: 'world' })
  })
})
