import { test } from '@japa/runner'
import { promises as fs } from 'fs'
import { join } from 'path'
import Application from '@ioc:Adonis/Core/Application'
import User from 'App/Models/User'
import CandidateProfile from 'App/Models/CandidateProfile'
import Resume from 'App/Models/Resume'

test.group('Resume authorization', (group) => {
  group.each.setup(async () => {
    const Database = (await import('@ioc:Adonis/Lucid/Database')).default
    await Database.beginGlobalTransaction()
    return () => Database.rollbackGlobalTransaction()
  })

  test('other candidate cannot download resume', async ({ client }) => {
    const ownerReg = await client.post('/api/v1/auth/register/candidate').json({
      name: 'Owner',
      email: `owner_${Date.now()}@test.com`,
      password: 'password123',
    })
    const otherReg = await client.post('/api/v1/auth/register/candidate').json({
      name: 'Other',
      email: `other_${Date.now()}@test.com`,
      password: 'password123',
    })

    const owner = await User.findOrFail(ownerReg.body().user.id)
    const profile = await CandidateProfile.findByOrFail('user_id', owner.id)

    const key = `resumes/${profile.id}/test.pdf`
    const full = join(Application.tmpPath('uploads'), key)
    await fs.mkdir(join(full, '..'), { recursive: true })
    await fs.writeFile(full, 'fake-pdf')

    const resume = await Resume.create({
      candidateProfileId: profile.id,
      originalName: 'cv.pdf',
      storageKey: key,
      mimeType: 'application/pdf',
      size: 8,
      isPrimary: true,
    })

    const denied = await client
      .get(`/api/v1/candidate/resumes/${resume.id}/download`)
      .bearerToken(otherReg.body().token)

    denied.assertStatus(403)
  })
})
