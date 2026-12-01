import { test } from '@japa/runner'
import StorageService from 'App/Services/StorageService'

test.group('Health & Security', () => {
  test('GET /api/v1/health returns ok with security headers', async ({ client, assert }) => {
    const response = await client.get('/api/v1/health')
    response.assertStatus(200)
    response.assertBodyContains({ status: 'ok' })
    assert.equal(response.header('x-content-type-options'), 'nosniff')
    assert.equal(response.header('x-frame-options'), 'DENY')
  })

  test('StorageService blocks path traversal keys', ({ assert }) => {
    assert.throws(() => StorageService.absolutePath('../../etc/passwd'), /Invalid storage path/)
  })
})
