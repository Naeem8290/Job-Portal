import { test } from '@japa/runner'

test.group('Auth roles', (group) => {
  group.each.setup(async () => {
    const Database = (await import('@ioc:Adonis/Lucid/Database')).default
    await Database.beginGlobalTransaction()
    return () => Database.rollbackGlobalTransaction()
  })

  test('registers candidate with candidate role', async ({ client, assert }) => {
    const response = await client.post('/api/v1/auth/register/candidate').json({
      name: 'Cand One',
      email: `cand1_${Date.now()}@test.com`,
      password: 'password123',
    })

    response.assertStatus(201)
    assert.equal(response.body().user.role, 'candidate')
    assert.exists(response.body().token)
  })

  test('registers recruiter with recruiter role', async ({ client, assert }) => {
    const response = await client.post('/api/v1/auth/register/recruiter').json({
      name: 'Rec One',
      email: `rec1_${Date.now()}@test.com`,
      password: 'password123',
      companyName: 'Acme Hiring',
    })

    response.assertStatus(201)
    assert.equal(response.body().user.role, 'recruiter')
    assert.exists(response.body().token)
  })

  test('candidate cannot access recruiter routes', async ({ client }) => {
    const reg = await client.post('/api/v1/auth/register/candidate').json({
      name: 'Cand Two',
      email: `cand2_${Date.now()}@test.com`,
      password: 'password123',
    })

    const response = await client
      .get('/api/v1/recruiter/company')
      .bearerToken(reg.body().token)

    response.assertStatus(403)
  })
})
