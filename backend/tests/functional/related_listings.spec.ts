import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import User from 'App/Models/User'
import Company from 'App/Models/Company'
import CompanyMember from 'App/Models/CompanyMember'
import Listing from 'App/Models/Listing'
import Skill from 'App/Models/Skill'

test.group('Related listings', (group) => {
  group.each.setup(async () => {
    const Database = (await import('@ioc:Adonis/Lucid/Database')).default
    await Database.beginGlobalTransaction()
    return () => Database.rollbackGlobalTransaction()
  })

  test('returns related published listings and excludes current', async ({ client, assert }) => {
    const stamp = Date.now()
    const recruiter = await User.create({
      name: 'Rec',
      email: `rel_rec_${stamp}@test.com`,
      password: 'password123',
      role: 'recruiter',
      status: 'active',
    })
    const company = await Company.create({
      name: 'Rel Co',
      slug: `rel-co-${stamp}`,
      verificationStatus: 'verified',
      verifiedAt: DateTime.now(),
    })
    await CompanyMember.create({
      companyId: company.id,
      userId: recruiter.id,
      memberRole: 'owner',
    })

    const skill =
      (await Skill.query().where('name', 'Vue').first()) ||
      (await Skill.create({ name: 'Vue', slug: `vue-${stamp}` }))

    const source = await Listing.create({
      companyId: company.id,
      createdBy: recruiter.id,
      type: 'job',
      title: 'Vue Frontend Engineer',
      slug: `vue-fe-${stamp}`,
      description: 'Build UI',
      locationType: 'remote',
      city: 'Surat',
      state: 'Gujarat',
      status: 'published',
      publishedAt: DateTime.now(),
      salaryCurrency: 'INR',
    })
    await source.related('skills').attach([skill.id])

    const related = await Listing.create({
      companyId: company.id,
      createdBy: recruiter.id,
      type: 'job',
      title: 'Vue Developer',
      slug: `vue-dev-${stamp}`,
      description: 'More UI',
      locationType: 'remote',
      city: 'Surat',
      state: 'Gujarat',
      status: 'published',
      publishedAt: DateTime.now(),
      salaryCurrency: 'INR',
    })
    await related.related('skills').attach([skill.id])

    const closed = await Listing.create({
      companyId: company.id,
      createdBy: recruiter.id,
      type: 'job',
      title: 'Vue Closed Role',
      slug: `vue-closed-${stamp}`,
      description: 'Closed',
      locationType: 'remote',
      status: 'closed',
      publishedAt: DateTime.now().minus({ days: 1 }),
      salaryCurrency: 'INR',
    })
    await closed.related('skills').attach([skill.id])

    const res = await client.get(`/api/v1/jobs/${source.slug}/related`)
    res.assertStatus(200)
    const ids = (res.body().data || []).map((row: { id: number }) => row.id)
    assert.include(ids, related.id)
    assert.notInclude(ids, source.id)
    assert.notInclude(ids, closed.id)
  })
})
