import { test } from '@japa/runner'
import User from 'App/Models/User'
import Company from 'App/Models/Company'
import CompanyMember from 'App/Models/CompanyMember'
import Listing from 'App/Models/Listing'
import { DateTime } from 'luxon'

async function seedPublishedJob(title: string) {
  const email = `rec_${Date.now()}_${Math.random().toString(16).slice(2)}@test.com`
  const recruiter = await User.create({
    name: 'Rec',
    email,
    password: 'password123',
    role: 'recruiter',
    status: 'active',
  })
  const company = await Company.create({
    name: `Acme ${Date.now()}`,
    slug: `acme-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    verificationStatus: 'verified',
    city: 'Bengaluru',
    state: 'Karnataka',
  })
  await CompanyMember.create({
    companyId: company.id,
    userId: recruiter.id,
    memberRole: 'owner',
  })
  return Listing.create({
    companyId: company.id,
    createdBy: recruiter.id,
    type: 'job',
    title,
    slug: `job-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    description: 'Build products with Vue and Node',
    locationType: 'hybrid',
    city: 'Bengaluru',
    state: 'Karnataka',
    experienceMin: 2,
    experienceMax: 5,
    salaryMin: 1000000,
    salaryMax: 2000000,
    status: 'published',
    publishedAt: DateTime.now(),
  })
}

test.group('Public listing search', () => {
  test('filters jobs by search and workMode with meta', async ({ client, assert }) => {
    await seedPublishedJob('UniqueVueEngineerRoleXYZ')

    const response = await client.get('/api/v1/jobs').qs({
      search: 'UniqueVueEngineerRoleXYZ',
      workMode: 'hybrid',
      sortBy: 'published_at',
      sortOrder: 'desc',
      page: 1,
    })

    response.assertStatus(200)
    const body = response.body()
    assert.isArray(body.data)
    assert.exists(body.meta)
    assert.exists(body.meta.total)
    assert.exists(body.meta.currentPage)
    assert.exists(body.meta.perPage)
    assert.exists(body.meta.lastPage)
    assert.isAtLeast(body.data.length, 1)
    assert.equal(body.data[0].title, 'UniqueVueEngineerRoleXYZ')
  })

  test('rejects invalid sortBy', async ({ client }) => {
    const response = await client.get('/api/v1/jobs').qs({ sortBy: 'drop_table' })
    response.assertStatus(422)
  })

  test('batch returns published listings by ids in request order', async ({ client, assert }) => {
    const first = await seedPublishedJob('BatchFirstRoleXYZ')
    const second = await seedPublishedJob('BatchSecondRoleXYZ')

    const response = await client.get('/api/v1/listings/batch').qs({
      ids: `${second.id},${first.id},999999`,
    })

    response.assertStatus(200)
    const body = response.body()
    assert.isArray(body.data)
    assert.equal(body.data.length, 2)
    assert.equal(body.data[0].id, second.id)
    assert.equal(body.data[1].id, first.id)
  })
})
