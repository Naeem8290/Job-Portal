import { test } from '@japa/runner'

test.group('Screening questions', (group) => {
  group.each.setup(async () => {
    const Database = (await import('@ioc:Adonis/Lucid/Database')).default
    await Database.beginGlobalTransaction()
    return () => Database.rollbackGlobalTransaction()
  })

  async function createPublishedListingWithQuestions(client: any) {
    const stamp = Date.now()
    const recruiterReg = await client.post('/api/v1/auth/register/recruiter').json({
      name: 'Screen Rec',
      email: `screen_rec_${stamp}@test.com`,
      password: 'password123',
      companyName: `Screen Co ${stamp}`,
    })
    recruiterReg.assertStatus(201)
    const recruiterToken = recruiterReg.body().token

    const listingRes = await client
      .post('/api/v1/recruiter/listings')
      .bearerToken(recruiterToken)
      .json({
        title: 'Backend Dev',
        type: 'job',
        description: 'APIs',
        workMode: 'remote',
        screeningQuestions: [
          {
            questionText: 'Are you authorized to work in India?',
            questionType: 'yes_no',
            isRequired: true,
          },
          {
            questionText: 'Preferred stack',
            questionType: 'multiple_choice',
            isRequired: false,
            options: ['Node', 'Python', 'Go'],
          },
        ],
      })
    listingRes.assertStatus(201)
    const listingId = listingRes.body().id
    const questions = listingRes.body().screeningQuestions || []

    await client.post(`/api/v1/recruiter/listings/${listingId}/publish`).bearerToken(recruiterToken)

    const detail = await client.get(`/api/v1/jobs/${listingRes.body().slug}`)
    detail.assertStatus(200)

    return {
      recruiterToken,
      listingId,
      slug: listingRes.body().slug,
      questions: detail.body().screeningQuestions || questions,
    }
  }

  test('apply requires screening answers for required questions', async ({ client }) => {
    const { listingId } = await createPublishedListingWithQuestions(client)
    const stamp = Date.now()
    const candidateReg = await client.post('/api/v1/auth/register/candidate').json({
      name: 'Applicant',
      email: `screen_app_${stamp}@test.com`,
      password: 'password123',
    })
    const token = candidateReg.body().token

    const missing = await client
      .post(`/api/v1/candidate/listings/${listingId}/apply`)
      .bearerToken(token)
      .json({})
    missing.assertStatus(422)

    const wrongListing = await client
      .post(`/api/v1/candidate/listings/${listingId}/apply`)
      .bearerToken(token)
      .json({
        screeningAnswers: [{ questionId: 999999, value: 'yes' }],
      })
    wrongListing.assertStatus(422)
  })

  test('apply stores answers and recruiter can view them', async ({ client, assert }) => {
    const { recruiterToken, listingId, questions } = await createPublishedListingWithQuestions(client)
    assert.isAtLeast(questions.length, 2)

    const stamp = Date.now()
    const candidateReg = await client.post('/api/v1/auth/register/candidate').json({
      name: 'Applicant',
      email: `screen_ok_${stamp}@test.com`,
      password: 'password123',
    })
    const token = candidateReg.body().token

    const apply = await client
      .post(`/api/v1/candidate/listings/${listingId}/apply`)
      .bearerToken(token)
      .json({
        screeningAnswers: [
          { questionId: questions[0].id, value: 'yes' },
          { questionId: questions[1].id, value: ['Node', 'Go'] },
        ],
      })
    apply.assertStatus(201)
    assert.lengthOf(apply.body().screeningAnswers || [], 2)

    const apps = await client
      .get(`/api/v1/recruiter/listings/${listingId}/applications`)
      .bearerToken(recruiterToken)
    apps.assertStatus(200)
    const first = apps.body().data[0]
    assert.exists(first.screeningAnswers)
    assert.equal(first.screeningAnswers[0].answer, 'yes')
    assert.deepEqual(first.screeningAnswers[1].answer, ['Node', 'Go'])
  })

  test('public listing detail includes screening questions', async ({ client, assert }) => {
    const { slug } = await createPublishedListingWithQuestions(client)
    const res = await client.get(`/api/v1/jobs/${slug}`)
    res.assertStatus(200)
    assert.isArray(res.body().screeningQuestions)
    assert.equal(res.body().screeningQuestions[0].questionText, 'Are you authorized to work in India?')
  })
})
