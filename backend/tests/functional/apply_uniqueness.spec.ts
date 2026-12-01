import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import User from 'App/Models/User'
import Company from 'App/Models/Company'
import CompanyMember from 'App/Models/CompanyMember'
import Listing from 'App/Models/Listing'

test.group('Apply uniqueness', (group) => {
  group.each.setup(async () => {
    const Database = (await import('@ioc:Adonis/Lucid/Database')).default
    await Database.beginGlobalTransaction()
    return () => Database.rollbackGlobalTransaction()
  })

  test('second apply to same listing fails', async ({ client, assert }) => {
    const recruiter = await User.create({
      name: 'Recruiter',
      email: `rec_apply_${Date.now()}@test.com`,
      password: 'password123',
      role: 'recruiter',
      status: 'active',
    })

    const company = await Company.create({
      name: 'Apply Co',
      slug: `apply-co-${Date.now()}`,
      verificationStatus: 'verified',
      verifiedAt: DateTime.now(),
    })

    await CompanyMember.create({
      companyId: company.id,
      userId: recruiter.id,
      memberRole: 'owner',
    })

    const listing = await Listing.create({
      companyId: company.id,
      createdBy: recruiter.id,
      type: 'job',
      title: 'Engineer',
      slug: `engineer-${Date.now()}`,
      description: 'Build things',
      locationType: 'remote',
      status: 'published',
      publishedAt: DateTime.now(),
      salaryCurrency: 'INR',
    })

    const candidateReg = await client.post('/api/v1/auth/register/candidate').json({
      name: 'Applicant',
      email: `app_${Date.now()}@test.com`,
      password: 'password123',
    })

    const token = candidateReg.body().token
    const first = await client
      .post(`/api/v1/candidate/listings/${listing.id}/apply`)
      .bearerToken(token)
      .json({ coverLetter: 'Interested' })

    first.assertStatus(201)

    const second = await client
      .post(`/api/v1/candidate/listings/${listing.id}/apply`)
      .bearerToken(token)
      .json({ coverLetter: 'Again' })

    assert.isTrue([409, 422].includes(second.status()))
  })
})
