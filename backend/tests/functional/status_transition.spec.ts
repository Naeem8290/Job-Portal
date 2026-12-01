import { test } from '@japa/runner'
import ApplicationStatusHistory from 'App/Models/ApplicationStatusHistory'

test.group('Status transition', (group) => {
  group.each.setup(async () => {
    const Database = (await import('@ioc:Adonis/Lucid/Database')).default
    await Database.beginGlobalTransaction()
    return () => Database.rollbackGlobalTransaction()
  })

  test('recruiter status change writes history', async ({ client, assert }) => {
    const stamp = Date.now()
    const recruiterReg = await client.post('/api/v1/auth/register/recruiter').json({
      name: 'Status Rec',
      email: `status_rec_${stamp}@test.com`,
      password: 'password123',
      companyName: `Status Co ${stamp}`,
    })
    recruiterReg.assertStatus(201)
    const recruiterToken = recruiterReg.body().token

    const listingRes = await client
      .post('/api/v1/recruiter/listings')
      .bearerToken(recruiterToken)
      .json({
        title: 'Backend Dev',
        type: 'job',
        description: 'APIs',
        workMode: 'remote',
      })
    listingRes.assertStatus(201)
    const listingId = listingRes.body().id

    await client.post(`/api/v1/recruiter/listings/${listingId}/publish`).bearerToken(recruiterToken)

    const candidateReg = await client.post('/api/v1/auth/register/candidate').json({
      name: 'Status Cand',
      email: `status_cand_${stamp}@test.com`,
      password: 'password123',
    })
    const candidateToken = candidateReg.body().token

    const apply = await client
      .post(`/api/v1/candidate/listings/${listingId}/apply`)
      .bearerToken(candidateToken)
      .json({})
    apply.assertStatus(201)
    const applicationId = apply.body().id

    const update = await client
      .patch(`/api/v1/recruiter/applications/${applicationId}/status`)
      .bearerToken(recruiterToken)
      .json({ status: 'under_review', note: 'Looks good' })

    update.assertStatus(200)
    assert.equal(update.body().status, 'under_review')

    const history = await ApplicationStatusHistory.query().where('application_id', applicationId)
    assert.isAtLeast(history.length, 2)
    assert.equal(history[history.length - 1].toStatus, 'under_review')
    assert.equal(history[history.length - 1].note, 'Looks good')
  })
})
