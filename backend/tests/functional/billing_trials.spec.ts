import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import User from 'App/Models/User'

async function login(client: any, email: string) {
  const response = await client.post('/api/v1/auth/login').json({
    email,
    password: 'password123',
  })
  response.assertStatus(200)
  return response.body().token as string
}

async function registerRecruiter(client: any, suffix = `${Date.now()}`) {
  const reg = await client.post('/api/v1/auth/register/recruiter').json({
    name: `Trial Rec ${suffix}`,
    email: `trial_rec_${suffix}@test.com`,
    password: 'password123',
    companyName: `Trial Co ${suffix}`,
  })
  reg.assertStatus(201)
  return reg.body()
}

async function createAdmin() {
  const stamp = `${Date.now()}_${Math.random().toString(16).slice(2)}`
  return User.create({
    name: 'Trial Admin',
    email: `trial_admin_${stamp}@test.com`,
    password: 'password123',
    role: 'admin',
    status: 'active',
  })
}

async function createPaidPlan(client: any, adminToken: string, code: string, price = 1000) {
  const res = await client
    .post('/api/v1/admin/pricing/plans')
    .bearerToken(adminToken)
    .json({
      name: `Plan ${code}`,
      code,
      price,
      currency: 'INR',
      billingInterval: 'monthly',
      isActive: true,
      isPublic: true,
    })
  res.assertStatus(201)
  return res.body()
}

async function enableTrials(
  client: any,
  adminToken: string,
  payload: Record<string, unknown>
) {
  const res = await client
    .patch('/api/v1/admin/pricing/trial-settings')
    .bearerToken(adminToken)
    .json(payload)
  res.assertStatus(200)
  return res.body()
}

test.group('Billing trials', (group) => {
  group.each.setup(async () => {
    const Database = (await import('@ioc:Adonis/Lucid/Database')).default
    await Database.beginGlobalTransaction()
    return () => Database.rollbackGlobalTransaction()
  })

  test('self-serve trial activation, eligibility, and repeat block', async ({ client, assert }) => {
    const admin = await createAdmin()
    const adminToken = await login(client, admin.email)
    const plan = await createPaidPlan(client, adminToken, `pro_${Date.now()}`, 1999)

    await enableTrials(client, adminToken, {
      trialsEnabled: true,
      durationDays: 14,
      planScope: 'all_paid',
      eligibilityPolicy: 'one_per_company',
    })

    const rec = await registerRecruiter(client, `r1_${Date.now()}`)

    const start = await client
      .post('/api/v1/recruiter/billing/trials')
      .bearerToken(rec.token)
      .json({ planId: plan.id, durationDays: 999 })
    start.assertStatus(201)
    assert.equal(start.body().trial.durationDays, 14)
    assert.equal(start.body().trial.status, 'active')
    assert.equal(start.body().subscription.status, 'trial')

    const status = await client.get('/api/v1/recruiter/billing').bearerToken(rec.token)
    status.assertStatus(200)
    assert.equal(status.body().activeTrial.durationDays, 14)
    assert.exists(status.body().expirationBehavior)

    const repeat = await client
      .post('/api/v1/recruiter/billing/trials')
      .bearerToken(rec.token)
      .json({ planId: plan.id })
    repeat.assertStatus(403)
  })

  test('selected plan scope and admin revoke returns free', async ({ client, assert }) => {
    const admin = await createAdmin()
    const adminToken = await login(client, admin.email)
    const planA = await createPaidPlan(client, adminToken, `sel_a_${Date.now()}`, 500)
    const planB = await createPaidPlan(client, adminToken, `sel_b_${Date.now()}`, 900)

    await enableTrials(client, adminToken, {
      trialsEnabled: true,
      durationDays: 30,
      planScope: 'selected',
      eligibilityPolicy: 'one_per_plan',
      eligiblePlanIds: [planA.id],
    })

    const rec = await registerRecruiter(client, `r2_${Date.now()}`)

    const blocked = await client
      .post('/api/v1/recruiter/billing/trials')
      .bearerToken(rec.token)
      .json({ planId: planB.id })
    blocked.assertStatus(403)

    const start = await client
      .post('/api/v1/recruiter/billing/trials')
      .bearerToken(rec.token)
      .json({ planId: planA.id })
    start.assertStatus(201)

    const revoke = await client
      .post(`/api/v1/admin/pricing/trials/${start.body().trial.id}/revoke`)
      .bearerToken(adminToken)
      .json({ reason: 'Policy violation' })
    revoke.assertStatus(200)
    assert.equal(revoke.body().status, 'revoked')

    const status = await client.get('/api/v1/recruiter/billing').bearerToken(rec.token)
    status.assertStatus(200)
    assert.equal(status.body().subscription.status, 'free')
    assert.isNull(status.body().activeTrial)
  })

  test('expired trial is cleared on billing status sync', async ({ client, assert }) => {
    const admin = await createAdmin()
    const adminToken = await login(client, admin.email)
    const plan = await createPaidPlan(client, adminToken, `exp_${Date.now()}`, 700)

    await enableTrials(client, adminToken, {
      trialsEnabled: true,
      durationDays: 30,
      planScope: 'all_paid',
    })

    const rec = await registerRecruiter(client, `r3_${Date.now()}`)
    const start = await client
      .post('/api/v1/recruiter/billing/trials')
      .bearerToken(rec.token)
      .json({ planId: plan.id })
    start.assertStatus(201)

    const CompanyTrial = (await import('App/Models/CompanyTrial')).default
    const trial = await CompanyTrial.findOrFail(start.body().trial.id)
    trial.endsAt = DateTime.utc().minus({ days: 1 })
    await trial.save()

    const status = await client.get('/api/v1/recruiter/billing').bearerToken(rec.token)
    status.assertStatus(200)
    assert.equal(status.body().subscription.status, 'free')
    assert.isNull(status.body().activeTrial)

    const refreshed = await CompanyTrial.findOrFail(trial.id)
    assert.equal(refreshed.status, 'expired')
  })

  test('admin grant after revoke with custom duration', async ({ client, assert }) => {
    const admin = await createAdmin()
    const adminToken = await login(client, admin.email)
    const plan = await createPaidPlan(client, adminToken, `grant_${Date.now()}`, 1200)

    await enableTrials(client, adminToken, {
      trialsEnabled: true,
      durationDays: 30,
      planScope: 'all_paid',
      eligibilityPolicy: 'one_per_company',
    })

    const rec = await registerRecruiter(client, `r4_${Date.now()}`)
    const start = await client
      .post('/api/v1/recruiter/billing/trials')
      .bearerToken(rec.token)
      .json({ planId: plan.id })
    start.assertStatus(201)

    const revoke = await client
      .post(`/api/v1/admin/pricing/trials/${start.body().trial.id}/revoke`)
      .bearerToken(adminToken)
      .json({ reason: 'Reset for grant test' })
    revoke.assertStatus(200)

    const company = await client.get('/api/v1/recruiter/company').bearerToken(rec.token)
    company.assertStatus(200)

    const grant = await client
      .post('/api/v1/admin/pricing/trials/grant')
      .bearerToken(adminToken)
      .json({
        companyId: company.body().id,
        planId: plan.id,
        reason: 'Sales enablement',
        durationDays: 7,
      })
    grant.assertStatus(201)
    assert.equal(grant.body().durationDays, 7)
    assert.equal(grant.body().status, 'active')
    assert.isTrue(grant.body().isAdminGrant)
  })
})
