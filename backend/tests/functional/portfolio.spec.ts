import { test } from '@japa/runner'
import User from 'App/Models/User'
import CandidateProfile from 'App/Models/CandidateProfile'

async function seedCandidate() {
  const stamp = `${Date.now()}_${Math.random().toString(16).slice(2)}`
  const candidate = await User.create({
    name: 'Portfolio Cand',
    email: `cand_port_${stamp}@test.com`,
    password: 'password123',
    role: 'candidate',
    status: 'active',
  })
  const other = await User.create({
    name: 'Other Cand',
    email: `other_port_${stamp}@test.com`,
    password: 'password123',
    role: 'candidate',
    status: 'active',
  })
  return { candidate, other, stamp }
}

async function login(client: any, email: string) {
  const response = await client.post('/api/v1/auth/login').json({
    email,
    password: 'password123',
  })
  return response.body().token as string
}

test.group('Candidate portfolio', () => {
  test('private portfolio is not publicly accessible', async ({ client }) => {
    const { candidate, stamp } = await seedCandidate()
    const token = await login(client, candidate.email)
    const updated = await client.patch('/api/v1/candidate/profile').bearerToken(token).json({
      fullName: 'Private Person',
      portfolioSlug: `private-${stamp}`,
      portfolioVisibility: 'private',
      headline: 'Engineer',
    })
    updated.assertStatus(200)

    const response = await client.get(`/api/v1/portfolios/${updated.body().portfolioSlug}`)
    response.assertStatus(404)
  })

  test('public portfolio hides phone and email and shows projects', async ({
    client,
    assert,
  }) => {
    const { candidate, stamp } = await seedCandidate()
    const token = await login(client, candidate.email)

    const updated = await client.patch('/api/v1/candidate/profile').bearerToken(token).json({
      fullName: 'Public Person',
      phone: '9999999999',
      portfolioSlug: `public-${stamp}`,
      portfolioVisibility: 'public',
      headline: 'Full-stack engineer',
      githubUrl: 'https://github.com/example',
    })
    updated.assertStatus(200)
    const slug = updated.body().portfolioSlug as string
    assert.exists(slug)

    const created = await client.post('/api/v1/candidate/projects').bearerToken(token).json({
      name: 'Job Portal',
      description: 'IT hiring app',
      technologies: ['Vue', 'AdonisJS'],
      githubUrl: 'https://github.com/example/job-portal',
      demoUrl: 'https://example.com',
    })
    created.assertStatus(201)

    const response = await client.get(`/api/v1/portfolios/${slug}`)
    response.assertStatus(200)
    assert.equal(response.body().fullName, 'Public Person')
    assert.isUndefined(response.body().phone)
    assert.isUndefined(response.body().user)
    assert.isArray(response.body().projects)
    assert.equal(response.body().projects[0].name, 'Job Portal')
    assert.include(response.body().projects[0].technologies, 'Vue')
  })

  test('candidate cannot update another candidates project', async ({ client }) => {
    const { candidate, other } = await seedCandidate()
    const token = await login(client, candidate.email)
    const otherToken = await login(client, other.email)

    const created = await client.post('/api/v1/candidate/projects').bearerToken(token).json({
      name: 'Mine',
      description: 'Private project',
    })
    created.assertStatus(201)

    const hack = await client
      .patch(`/api/v1/candidate/projects/${created.body().id}`)
      .bearerToken(otherToken)
      .json({ name: 'Hijacked' })
    hack.assertStatus(404)
  })

  test('making portfolio public auto-assigns slug when missing', async ({ client, assert }) => {
    const { candidate } = await seedCandidate()
    const token = await login(client, candidate.email)
    const response = await client.patch('/api/v1/candidate/profile').bearerToken(token).json({
      fullName: 'Slug Auto',
      portfolioVisibility: 'public',
    })
    response.assertStatus(200)
    assert.exists(response.body().portfolioSlug)
    assert.equal(response.body().portfolioVisibility, 'public')

    const profile = await CandidateProfile.query().where('user_id', candidate.id).firstOrFail()
    assert.equal(profile.portfolioVisibility, 'public')
  })
})
