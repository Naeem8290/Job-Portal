import { test } from '@japa/runner'

test.group('Company membership', (group) => {
  group.each.setup(async () => {
    const Database = (await import('@ioc:Adonis/Lucid/Database')).default
    await Database.beginGlobalTransaction()
    return () => Database.rollbackGlobalTransaction()
  })

  test('recruiter without company cannot create listing', async ({ client }) => {
    const reg = await client.post('/api/v1/auth/register/recruiter').json({
      name: 'Lone Rec',
      email: `lone_${Date.now()}@test.com`,
      password: 'password123',
    })
    reg.assertStatus(201)

    const response = await client
      .post('/api/v1/recruiter/listings')
      .bearerToken(reg.body().token)
      .json({
        title: 'No Company Job',
        type: 'job',
        description: 'Should fail',
      })

    response.assertStatus(403)
  })

  test('recruiter with company can create listing', async ({ client, assert }) => {
    const reg = await client.post('/api/v1/auth/register/recruiter').json({
      name: 'Member Rec',
      email: `member_${Date.now()}@test.com`,
      password: 'password123',
      companyName: `Member Co ${Date.now()}`,
    })
    reg.assertStatus(201)

    const response = await client
      .post('/api/v1/recruiter/listings')
      .bearerToken(reg.body().token)
      .json({
        title: 'Member Job',
        type: 'job',
        description: 'Should work',
        workMode: 'onsite',
      })

    response.assertStatus(201)
    assert.equal(response.body().title, 'Member Job')
    assert.equal(response.body().status, 'draft')
  })
})
