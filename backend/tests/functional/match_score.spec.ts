import { test } from '@japa/runner'
import User from 'App/Models/User'
import Company from 'App/Models/Company'
import CompanyMember from 'App/Models/CompanyMember'
import Listing from 'App/Models/Listing'
import Skill from 'App/Models/Skill'
import CandidateProfile from 'App/Models/CandidateProfile'
import { DateTime } from 'luxon'
import { calculateMatchScore } from 'App/Helpers/matchScore'

async function seedMatchFixture() {
  const stamp = `${Date.now()}_${Math.random().toString(16).slice(2)}`
  const candidate = await User.create({
    name: 'Cand',
    email: `cand_match_${stamp}@test.com`,
    password: 'password123',
    role: 'candidate',
    status: 'active',
  })
  const recruiter = await User.create({
    name: 'Rec',
    email: `rec_match_${stamp}@test.com`,
    password: 'password123',
    role: 'recruiter',
    status: 'active',
  })
  const company = await Company.create({
    name: `Match Co ${stamp}`,
    slug: `match-co-${stamp}`,
    verificationStatus: 'verified',
  })
  await CompanyMember.create({ companyId: company.id, userId: recruiter.id, memberRole: 'owner' })

  const vue = await Skill.firstOrCreate({ slug: `vue-${stamp}` }, { name: 'Vue', slug: `vue-${stamp}` })
  const node = await Skill.firstOrCreate(
    { slug: `node-${stamp}` },
    { name: 'Node.js', slug: `node-${stamp}` },
  )
  const go = await Skill.firstOrCreate({ slug: `go-${stamp}` }, { name: 'Go', slug: `go-${stamp}` })

  const profile = await CandidateProfile.create({
    userId: candidate.id,
    fullName: 'Cand',
    yearsExperience: 3,
    city: 'Bengaluru',
    state: 'Karnataka',
    preferredLocations: ['Bengaluru'],
    isSearchable: true,
  })
  await profile.related('skills').attach([vue.id, node.id])
  await profile.load('skills')

  const listing = await Listing.create({
    companyId: company.id,
    createdBy: recruiter.id,
    type: 'job',
    title: 'Vue Engineer',
    slug: `vue-eng-${stamp}`,
    description: 'Build SPAs',
    locationType: 'hybrid',
    city: 'Bengaluru',
    state: 'Karnataka',
    experienceMin: 2,
    experienceMax: 5,
    status: 'published',
    publishedAt: DateTime.now(),
  })
  await listing.related('skills').attach([vue.id, node.id, go.id])
  await listing.load('skills')

  return { candidate, profile, listing, vue, node, go }
}

test.group('Match score', () => {
  test('calculates deterministic weighted score from skills experience location', async ({
    assert,
  }) => {
    const { profile, listing } = await seedMatchFixture()
    const result = calculateMatchScore(profile, listing)

    assert.isNotNull(result.score)
    assert.isAtLeast(result.score!, 70)
    assert.isAtMost(result.score!, 100)
    assert.include(result.matchedSkills, 'Vue')
    assert.include(result.missingSkills, 'Go')
    assert.isFalse(result.insufficientProfile)
  })

  test('missing candidate data does not count as a match', async ({ assert }) => {
    const { listing } = await seedMatchFixture()
    const empty = new CandidateProfile()
    empty.yearsExperience = null
    empty.city = null
    empty.state = null
    empty.preferredLocations = []
    empty.$setRelated('skills', [])

    const result = calculateMatchScore(empty, listing)
    assert.isTrue(result.insufficientProfile)
    assert.isNull(result.score)
  })

  test('candidate match-scores API returns scores for own listings only', async ({
    client,
    assert,
  }) => {
    const { candidate, listing } = await seedMatchFixture()
    const login = await client.post('/api/v1/auth/login').json({
      email: candidate.email,
      password: 'password123',
    })
    const token = login.body().token

    const response = await client
      .get('/api/v1/candidate/match-scores')
      .qs({ ids: String(listing.id), breakdown: 'true' })
      .bearerToken(token)

    response.assertStatus(200)
    assert.lengthOf(response.body().data, 1)
    assert.equal(response.body().data[0].listingId, listing.id)
    assert.isArray(response.body().data[0].criteria)
    assert.isAbove(response.body().data[0].criteria.length, 0)
  })

  test('non-candidates cannot access match scores', async ({ client }) => {
    const { listing } = await seedMatchFixture()
    const stamp = `${Date.now()}_${Math.random().toString(16).slice(2)}`
    const recruiter = await User.create({
      name: 'Rec2',
      email: `rec2_match_${stamp}@test.com`,
      password: 'password123',
      role: 'recruiter',
      status: 'active',
    })
    const login = await client.post('/api/v1/auth/login').json({
      email: recruiter.email,
      password: 'password123',
    })
    const response = await client
      .get('/api/v1/candidate/match-scores')
      .qs({ ids: String(listing.id) })
      .bearerToken(login.body().token)
    response.assertStatus(403)
  })
})
