import { test } from '@japa/runner'
import User from 'App/Models/User'
import { calculateProfileCompletion } from 'App/Helpers/profileCompletion'
import CandidateProfile from 'App/Models/CandidateProfile'
import Education from 'App/Models/Education'
import Experience from 'App/Models/Experience'

test.group('Profile completion', () => {
  test('returns completion for authenticated candidate', async ({ client, assert }) => {
    const stamp = `${Date.now()}`
    const candidate = await User.create({
      name: 'Meter User',
      email: `meter_${stamp}@test.com`,
      password: 'password123',
      role: 'candidate',
      status: 'active',
    })
    const login = await client.post('/api/v1/auth/login').json({
      email: candidate.email,
      password: 'password123',
    })
    const response = await client
      .get('/api/v1/candidate/profile/completion')
      .bearerToken(login.body().token)

    response.assertStatus(200)
    const body = response.body()
    assert.isNumber(body.percent)
    assert.isAtLeast(body.percent, 0)
    assert.isAtMost(body.percent, 100)
    assert.isArray(body.sections)
    assert.lengthOf(body.sections, 7)
  })

  test('calculation is deterministic and counts valid sections', async ({ assert }) => {
    const stamp = `${Date.now()}_calc`
    const user = await User.create({
      name: 'Calc User',
      email: `calc_${stamp}@test.com`,
      password: 'password123',
      role: 'candidate',
      status: 'active',
    })
    const profile = await CandidateProfile.create({
      userId: user.id,
      fullName: 'Calc User',
      phone: '9999999999',
      city: 'Pune',
      state: 'Maharashtra',
      headline: 'Engineer',
      summary: 'Experienced developer building products.',
      isSearchable: true,
    })
    await Education.create({
      candidateProfileId: profile.id,
      school: 'IIT',
      degree: 'B.Tech',
    })
    await Experience.create({
      candidateProfileId: profile.id,
      company: 'Acme',
      title: 'Dev',
    })
    await profile.load('educations')
    await profile.load('experiences')
    await profile.load('skills')

    const a = calculateProfileCompletion(profile, 1)
    const b = calculateProfileCompletion(profile, 1)
    assert.equal(a.percent, b.percent)
    assert.equal(a.percent, 85) // missing skills (15)
    assert.isFalse(a.sections.find((s) => s.key === 'skills')!.complete)
    assert.isTrue(a.sections.find((s) => s.key === 'resume')!.complete)
  })
})
