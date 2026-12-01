import { test } from '@japa/runner'
import User from 'App/Models/User'
import Company from 'App/Models/Company'
import CompanyMember from 'App/Models/CompanyMember'
import Listing from 'App/Models/Listing'
import SavedListing from 'App/Models/SavedListing'
import { DateTime } from 'luxon'

async function seedCandidateAndListing() {
  const stamp = `${Date.now()}_${Math.random().toString(16).slice(2)}`
  const candidate = await User.create({
    name: 'Cand',
    email: `cand_${stamp}@test.com`,
    password: 'password123',
    role: 'candidate',
    status: 'active',
  })
  const recruiter = await User.create({
    name: 'Rec',
    email: `rec_${stamp}@test.com`,
    password: 'password123',
    role: 'recruiter',
    status: 'active',
  })
  const company = await Company.create({
    name: `Co ${stamp}`,
    slug: `co-${stamp}`,
    verificationStatus: 'verified',
  })
  await CompanyMember.create({ companyId: company.id, userId: recruiter.id, memberRole: 'owner' })
  const job = await Listing.create({
    companyId: company.id,
    createdBy: recruiter.id,
    type: 'job',
    title: 'Saved Job',
    slug: `saved-job-${stamp}`,
    description: 'Desc',
    locationType: 'remote',
    status: 'published',
    publishedAt: DateTime.now(),
  })
  const internship = await Listing.create({
    companyId: company.id,
    createdBy: recruiter.id,
    type: 'internship',
    title: 'Saved Intern',
    slug: `saved-intern-${stamp}`,
    description: 'Desc',
    locationType: 'onsite',
    status: 'published',
    publishedAt: DateTime.now(),
    stipendMin: 10000,
    durationMonths: 3,
  })
  return { candidate, job, internship }
}

test.group('Saved listings', () => {
  test('candidate can save and unsave job and internship', async ({ client, assert }) => {
    const { candidate, job, internship } = await seedCandidateAndListing()
    const login = await client.post('/api/v1/auth/login').json({
      email: candidate.email,
      password: 'password123',
    })
    const token = login.body().token

    const saveJob = await client.post(`/api/v1/candidate/saved-listings/${job.id}`).bearerToken(token)
    saveJob.assertStatus(200)

    const saveIntern = await client
      .post(`/api/v1/candidate/saved-listings/${internship.id}`)
      .bearerToken(token)
    saveIntern.assertStatus(200)

    const dup = await client.post(`/api/v1/candidate/saved-listings/${job.id}`).bearerToken(token)
    dup.assertStatus(200)

    const count = await SavedListing.query().where('user_id', candidate.id).where('listing_id', job.id)
    assert.lengthOf(count, 1)

    const ids = await client.get('/api/v1/candidate/saved-listings/ids').bearerToken(token)
    ids.assertStatus(200)
    assert.includeMembers(
      ids.body().ids.map(Number),
      [job.id, internship.id]
    )

    const list = await client.get('/api/v1/candidate/saved-listings').bearerToken(token)
    list.assertStatus(200)
    assert.isAtLeast(list.body().data.length, 2)

    const unsave = await client
      .delete(`/api/v1/candidate/saved-listings/${job.id}`)
      .bearerToken(token)
    unsave.assertStatus(204)
  })

  test('guest cannot save listings', async ({ client }) => {
    const { job } = await seedCandidateAndListing()
    const response = await client.post(`/api/v1/candidate/saved-listings/${job.id}`)
    response.assertStatus(401)
  })

  test('recruiter cannot save listings', async ({ client }) => {
    const { job } = await seedCandidateAndListing()
    const recruiter = await User.create({
      name: 'R2',
      email: `r2_${Date.now()}@test.com`,
      password: 'password123',
      role: 'recruiter',
      status: 'active',
    })
    const login = await client.post('/api/v1/auth/login').json({
      email: recruiter.email,
      password: 'password123',
    })
    const response = await client
      .post(`/api/v1/candidate/saved-listings/${job.id}`)
      .bearerToken(login.body().token)
    response.assertStatus(403)
  })
})
