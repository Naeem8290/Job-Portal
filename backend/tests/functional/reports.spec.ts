import { test } from '@japa/runner'
import User from 'App/Models/User'
import Company from 'App/Models/Company'
import CompanyMember from 'App/Models/CompanyMember'
import Listing from 'App/Models/Listing'
import { DateTime } from 'luxon'

async function seedListing() {
  const stamp = `${Date.now()}_${Math.random().toString(16).slice(2)}`
  const candidate = await User.create({
    name: 'Cand',
    email: `cand_rep_${stamp}@test.com`,
    password: 'password123',
    role: 'candidate',
    status: 'active',
  })
  const admin = await User.create({
    name: 'Admin',
    email: `admin_rep_${stamp}@test.com`,
    password: 'password123',
    role: 'admin',
    status: 'active',
  })
  const recruiter = await User.create({
    name: 'Rec',
    email: `rec_rep_${stamp}@test.com`,
    password: 'password123',
    role: 'recruiter',
    status: 'active',
  })
  const company = await Company.create({
    name: `Rep Co ${stamp}`,
    slug: `rep-co-${stamp}`,
    verificationStatus: 'verified',
  })
  await CompanyMember.create({ companyId: company.id, userId: recruiter.id, memberRole: 'owner' })
  const listing = await Listing.create({
    companyId: company.id,
    createdBy: recruiter.id,
    type: 'job',
    title: 'Reported Job',
    slug: `rep-job-${stamp}`,
    description: 'Desc',
    locationType: 'remote',
    status: 'published',
    publishedAt: DateTime.now(),
  })
  return { candidate, admin, company, listing }
}

async function login(client: any, email: string) {
  const response = await client.post('/api/v1/auth/login').json({
    email,
    password: 'password123',
  })
  return response.body().token as string
}

test.group('Reports', () => {
  test('authenticated user can report a listing and duplicate open report is blocked', async ({
    client,
  }) => {
    const { candidate, listing } = await seedListing()
    const token = await login(client, candidate.email)

    const created = await client.post('/api/v1/reports').bearerToken(token).json({
      targetType: 'listing',
      targetId: listing.id,
      reason: 'fake_listing',
      description: 'Looks fake',
    })
    created.assertStatus(201)

    const dup = await client.post('/api/v1/reports').bearerToken(token).json({
      targetType: 'listing',
      targetId: listing.id,
      reason: 'other',
    })
    dup.assertStatus(422)
  })

  test('guest cannot report and invalid reason is rejected', async ({ client }) => {
    const { listing } = await seedListing()
    const guest = await client.post('/api/v1/reports').json({
      targetType: 'listing',
      targetId: listing.id,
      reason: 'fake_listing',
    })
    guest.assertStatus(401)

    const { candidate } = await seedListing()
    const token = await login(client, candidate.email)
    const bad = await client.post('/api/v1/reports').bearerToken(token).json({
      targetType: 'listing',
      targetId: listing.id,
      reason: 'not_a_reason',
    })
    bad.assertStatus(422)
  })

  test('admin can list and update report status; listing not auto-closed', async ({
    client,
    assert,
  }) => {
    const { candidate, admin, listing } = await seedListing()
    const candToken = await login(client, candidate.email)
    const adminToken = await login(client, admin.email)

    const created = await client.post('/api/v1/reports').bearerToken(candToken).json({
      targetType: 'listing',
      targetId: listing.id,
      reason: 'misleading_information',
    })
    created.assertStatus(201)

    const list = await client
      .get('/api/v1/admin/reports')
      .qs({ status: 'open', targetType: 'listing' })
      .bearerToken(adminToken)
    list.assertStatus(200)
    assert.isAtLeast(list.body().data.length, 1)

    const reportId = created.body().id
    const reviewed = await client
      .patch(`/api/v1/admin/reports/${reportId}`)
      .bearerToken(adminToken)
      .json({ status: 'under_review', adminNotes: 'Checking' })
    reviewed.assertStatus(200)
    assert.equal(reviewed.body().status, 'under_review')

    await listing.refresh()
    assert.equal(listing.status, 'published')
  })

  test('candidate cannot access admin report list', async ({ client }) => {
    const { candidate } = await seedListing()
    const token = await login(client, candidate.email)
    const response = await client.get('/api/v1/admin/reports').bearerToken(token)
    response.assertStatus(403)
  })
})
