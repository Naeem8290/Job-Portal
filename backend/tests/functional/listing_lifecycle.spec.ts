import { test } from '@japa/runner'
import User from 'App/Models/User'
import Company from 'App/Models/Company'
import CompanyMember from 'App/Models/CompanyMember'
import Listing from 'App/Models/Listing'
import ListingService from 'App/Services/ListingService'
import { DateTime } from 'luxon'

async function seedRecruiterListing(status: Listing['status'] = 'published', deadline?: DateTime | null) {
  const stamp = `${Date.now()}_${Math.random().toString(16).slice(2)}`
  const recruiter = await User.create({
    name: 'Rec',
    email: `rec_life_${stamp}@test.com`,
    password: 'password123',
    role: 'recruiter',
    status: 'active',
  })
  const candidate = await User.create({
    name: 'Cand',
    email: `cand_life_${stamp}@test.com`,
    password: 'password123',
    role: 'candidate',
    status: 'active',
  })
  const company = await Company.create({
    name: `Life Co ${stamp}`,
    slug: `life-co-${stamp}`,
    verificationStatus: 'verified',
  })
  await CompanyMember.create({ companyId: company.id, userId: recruiter.id, memberRole: 'owner' })
  const listing = await Listing.create({
    companyId: company.id,
    createdBy: recruiter.id,
    type: 'job',
    title: 'Lifecycle Job',
    slug: `life-job-${stamp}`,
    description: 'Desc',
    locationType: 'remote',
    status,
    publishedAt: DateTime.now(),
    applyDeadline: deadline === undefined ? DateTime.now().plus({ days: 7 }) : deadline,
  })
  return { recruiter, candidate, listing }
}

async function tokenFor(client: any, email: string) {
  const login = await client.post('/api/v1/auth/login').json({ email, password: 'password123' })
  return login.body().token as string
}

test.group('Listing lifecycle', () => {
  test('pause hides from public search and blocks apply', async ({ client, assert }) => {
    const { recruiter, candidate, listing } = await seedRecruiterListing('published')
    const recToken = await tokenFor(client, recruiter.email)
    const candToken = await tokenFor(client, candidate.email)

    const paused = await client.post(`/api/v1/recruiter/listings/${listing.id}/pause`).bearerToken(recToken)
    paused.assertStatus(200)
    assert.equal(paused.body().status, 'paused')

    const publicList = await client.get('/api/v1/jobs').qs({ search: listing.title })
    publicList.assertStatus(200)
    assert.notInclude(
      publicList.body().data.map((row: { id: number }) => row.id),
      listing.id
    )

    const apply = await client
      .post(`/api/v1/candidate/listings/${listing.id}/apply`)
      .bearerToken(candToken)
      .json({})
    apply.assertStatus(422)
  })

  test('expireDueListings is idempotent', async ({ assert }) => {
    const { listing } = await seedRecruiterListing('published', DateTime.now().minus({ hours: 1 }))
    const first = await ListingService.expireDueListings()
    assert.isAtLeast(first.expired, 1)
    await listing.refresh()
    assert.equal(listing.status, 'expired')

    const second = await ListingService.expireDueListings()
    assert.equal(second.expired, 0)
  })

  test('close blocks applications and keeps listing for recruiter', async ({ client, assert }) => {
    const { recruiter, candidate, listing } = await seedRecruiterListing('published')
    const recToken = await tokenFor(client, recruiter.email)
    const candToken = await tokenFor(client, candidate.email)

    const closed = await client.post(`/api/v1/recruiter/listings/${listing.id}/close`).bearerToken(recToken)
    closed.assertStatus(200)
    assert.equal(closed.body().status, 'closed')

    const apply = await client
      .post(`/api/v1/candidate/listings/${listing.id}/apply`)
      .bearerToken(candToken)
      .json({})
    apply.assertStatus(422)

    const mine = await client.get(`/api/v1/recruiter/listings/${listing.id}`).bearerToken(recToken)
    mine.assertStatus(200)
    assert.equal(mine.body().status, 'closed')
  })
})
