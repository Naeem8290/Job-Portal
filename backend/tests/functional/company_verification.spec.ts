import { test } from '@japa/runner'
import User from 'App/Models/User'
import Company from 'App/Models/Company'
import CompanyMember from 'App/Models/CompanyMember'

async function seedRecruiterCompany(status: Company['verificationStatus'] = 'pending') {
  const stamp = `${Date.now()}_${Math.random().toString(16).slice(2)}`
  const recruiter = await User.create({
    name: 'Recruiter',
    email: `rec_ver_${stamp}@test.com`,
    password: 'password123',
    role: 'recruiter',
    status: 'active',
  })
  const admin = await User.create({
    name: 'Admin',
    email: `admin_ver_${stamp}@test.com`,
    password: 'password123',
    role: 'admin',
    status: 'active',
  })
  const company = await Company.create({
    name: `Verify Co ${stamp}`,
    slug: `verify-co-${stamp}`,
    description: 'We build enterprise IT products across India.',
    industry: 'Information Technology',
    website: 'https://example.com',
    verificationStatus: status,
  })
  await CompanyMember.create({ companyId: company.id, userId: recruiter.id, memberRole: 'owner' })
  return { recruiter, admin, company }
}

async function login(client: any, email: string) {
  const response = await client.post('/api/v1/auth/login').json({
    email,
    password: 'password123',
  })
  return response.body().token as string
}

test.group('Company verification', () => {
  test('admin can approve pending company and sets reviewer', async ({ client, assert }) => {
    const { admin, company } = await seedRecruiterCompany('pending')
    const token = await login(client, admin.email)

    const response = await client
      .patch(`/api/v1/admin/companies/${company.id}/verify`)
      .bearerToken(token)
      .json({ status: 'verified' })

    response.assertStatus(200)
    assert.equal(response.body().verificationStatus, 'verified')
    assert.exists(response.body().verifiedAt)
    assert.exists(response.body().reviewedAt)
    assert.equal(response.body().reviewedBy, admin.id)

    await company.refresh()
    assert.equal(company.verificationStatus, 'verified')
    assert.equal(company.reviewedBy, admin.id)
  })

  test('reject requires notes and recruiter can resubmit', async ({ client, assert }) => {
    const { recruiter, admin, company } = await seedRecruiterCompany('pending')
    const adminToken = await login(client, admin.email)
    const recToken = await login(client, recruiter.email)

    const missing = await client
      .patch(`/api/v1/admin/companies/${company.id}/verify`)
      .bearerToken(adminToken)
      .json({ status: 'rejected' })
    missing.assertStatus(422)

    const rejected = await client
      .patch(`/api/v1/admin/companies/${company.id}/verify`)
      .bearerToken(adminToken)
      .json({ status: 'rejected', notes: 'Incomplete company profile' })
    rejected.assertStatus(200)
    assert.equal(rejected.body().verificationStatus, 'rejected')

    const resubmit = await client
      .post('/api/v1/recruiter/company/verification-request')
      .bearerToken(recToken)
    resubmit.assertStatus(200)
    assert.equal(resubmit.body().verificationStatus, 'pending')
  })

  test('recruiter cannot verify own company and duplicate pending submit fails', async ({
    client,
  }) => {
    const { recruiter, company } = await seedRecruiterCompany('pending')
    const token = await login(client, recruiter.email)

    const forbidden = await client
      .patch(`/api/v1/admin/companies/${company.id}/verify`)
      .bearerToken(token)
      .json({ status: 'verified' })
    forbidden.assertStatus(403)

    const dup = await client.post('/api/v1/recruiter/company/verification-request').bearerToken(token)
    dup.assertStatus(422)
  })

  test('editing verified company details resets verification to pending', async ({
    client,
    assert,
  }) => {
    const { recruiter, company } = await seedRecruiterCompany('verified')
    company.verifiedAt = (await import('luxon')).DateTime.now()
    await company.save()
    const token = await login(client, recruiter.email)

    const response = await client
      .patch('/api/v1/recruiter/company')
      .bearerToken(token)
      .json({ name: `${company.name} Updated`, description: company.description })

    response.assertStatus(200)
    assert.equal(response.body().verificationStatus, 'pending')
    assert.isNull(response.body().verifiedAt ?? null)
  })

  test('admin queue defaults to pending companies', async ({ client, assert }) => {
    const { admin, company } = await seedRecruiterCompany('pending')
    await seedRecruiterCompany('verified')
    const token = await login(client, admin.email)

    const response = await client.get('/api/v1/admin/companies').bearerToken(token)
    response.assertStatus(200)
    assert.isArray(response.body().data)
    assert.isTrue(response.body().data.every((row: any) => row.verificationStatus === 'pending'))
    assert.isTrue(response.body().data.some((row: any) => row.id === company.id))
  })
})
