import BaseSeeder from '@ioc:Adonis/Lucid/Seeder'
import { DateTime } from 'luxon'
import User from 'App/Models/User'
import Skill from 'App/Models/Skill'
import Company from 'App/Models/Company'
import CompanyMember from 'App/Models/CompanyMember'
import Listing from 'App/Models/Listing'
import CandidateProfile from 'App/Models/CandidateProfile'
import HiringPost from 'App/Models/HiringPost'
import BillingFeature, { FeatureValueType } from 'App/Models/BillingFeature'
import BillingPlan from 'App/Models/BillingPlan'
import BillingPlanFeature from 'App/Models/BillingPlanFeature'
import { makeSlug } from 'App/Helpers/slug'

type SeedFeature = {
  key: string
  name: string
  description: string
  valueType: FeatureValueType
  periodUnit?: string | null
  displayOrder: number
  /** Only true when server code enforces the key today. */
  isImplemented: boolean
}

type PlanFeatureSeed = {
  key: string
  isEnabled?: boolean
  isUnlimited?: boolean
  limitValue?: number | null
}

const BILLING_FEATURES: SeedFeature[] = [
  {
    key: 'active_job_posts',
    name: 'Active job posts',
    description: 'How many published job listings a company can keep active at once.',
    valueType: 'limit',
    displayOrder: 10,
    isImplemented: false,
  },
  {
    key: 'active_internship_posts',
    name: 'Active internship posts',
    description: 'How many published internship listings a company can keep active at once.',
    valueType: 'limit',
    displayOrder: 20,
    isImplemented: false,
  },
  {
    key: 'team_seats',
    name: 'Team seats',
    description: 'Number of recruiter team members allowed for the company.',
    valueType: 'limit',
    displayOrder: 30,
    isImplemented: false,
  },
  {
    key: 'resume_downloads',
    name: 'Resume downloads',
    description: 'Candidate resume downloads allowed per billing period.',
    valueType: 'period_limit',
    periodUnit: 'month',
    displayOrder: 40,
    isImplemented: false,
  },
  {
    key: 'candidate_search',
    name: 'Candidate search',
    description: 'Search and browse the candidate talent pool.',
    valueType: 'boolean',
    displayOrder: 50,
    isImplemented: false,
  },
  {
    key: 'screening_questions',
    name: 'Screening questions',
    description: 'Attach custom screening questions to listings.',
    valueType: 'boolean',
    displayOrder: 60,
    isImplemented: false,
  },
  {
    key: 'application_pipeline',
    name: 'Application pipeline',
    description: 'Track applicants and update hiring statuses.',
    valueType: 'boolean',
    displayOrder: 70,
    isImplemented: false,
  },
  {
    key: 'interview_scheduling',
    name: 'Interview scheduling',
    description: 'Schedule and manage interviews with candidates.',
    valueType: 'boolean',
    displayOrder: 80,
    isImplemented: false,
  },
  {
    key: 'hiring_feed_publish',
    name: 'Hiring Feed publishing',
    description: 'Publish third-party hiring announcements to the Hiring Feed.',
    valueType: 'boolean',
    displayOrder: 90,
    isImplemented: false,
  },
  {
    key: 'company_branding',
    name: 'Company branding',
    description: 'Enhanced company profile branding on public pages.',
    valueType: 'boolean',
    displayOrder: 100,
    isImplemented: false,
  },
  {
    key: 'priority_listings',
    name: 'Priority listings',
    description: 'Higher visibility for published jobs and internships.',
    valueType: 'boolean',
    displayOrder: 110,
    isImplemented: false,
  },
  {
    key: 'analytics_basic',
    name: 'Basic analytics',
    description: 'Views and application counts for your listings.',
    valueType: 'boolean',
    displayOrder: 120,
    isImplemented: false,
  },
  {
    key: 'analytics_advanced',
    name: 'Advanced analytics',
    description: 'Deeper funnel insights and exportable reports.',
    valueType: 'boolean',
    displayOrder: 130,
    isImplemented: false,
  },
  {
    key: 'email_support',
    name: 'Email support',
    description: 'Standard email support for recruiters.',
    valueType: 'boolean',
    displayOrder: 140,
    isImplemented: false,
  },
  {
    key: 'dedicated_support',
    name: 'Dedicated support',
    description: 'Priority support with a dedicated contact path.',
    valueType: 'boolean',
    displayOrder: 150,
    isImplemented: false,
  },
]

const PLAN_SEEDS: Array<{
  name: string
  code: string
  description: string
  pricePaise: number
  displayOrder: number
  isFeatured?: boolean
  isRecommended?: boolean
  features: PlanFeatureSeed[]
}> = [
  {
    name: 'Free',
    code: 'free',
    description: 'Get started with essential hiring tools for small teams.',
    pricePaise: 0,
    displayOrder: 10,
    features: [
      { key: 'active_job_posts', limitValue: 1 },
      { key: 'active_internship_posts', limitValue: 1 },
      { key: 'team_seats', limitValue: 1 },
      { key: 'resume_downloads', limitValue: 10 },
      { key: 'application_pipeline', isEnabled: true },
      { key: 'email_support', isEnabled: true },
      { key: 'candidate_search', isEnabled: false },
      { key: 'screening_questions', isEnabled: false },
      { key: 'interview_scheduling', isEnabled: false },
      { key: 'hiring_feed_publish', isEnabled: false },
      { key: 'company_branding', isEnabled: false },
      { key: 'priority_listings', isEnabled: false },
      { key: 'analytics_basic', isEnabled: false },
      { key: 'analytics_advanced', isEnabled: false },
      { key: 'dedicated_support', isEnabled: false },
    ],
  },
  {
    name: 'Standard',
    code: 'standard',
    description: 'For growing teams that hire regularly across jobs and internships.',
    pricePaise: 299900,
    displayOrder: 20,
    isRecommended: true,
    features: [
      { key: 'active_job_posts', limitValue: 10 },
      { key: 'active_internship_posts', limitValue: 10 },
      { key: 'team_seats', limitValue: 5 },
      { key: 'resume_downloads', limitValue: 100 },
      { key: 'candidate_search', isEnabled: true },
      { key: 'screening_questions', isEnabled: true },
      { key: 'application_pipeline', isEnabled: true },
      { key: 'interview_scheduling', isEnabled: true },
      { key: 'analytics_basic', isEnabled: true },
      { key: 'email_support', isEnabled: true },
      { key: 'company_branding', isEnabled: true },
      { key: 'hiring_feed_publish', isEnabled: false },
      { key: 'priority_listings', isEnabled: false },
      { key: 'analytics_advanced', isEnabled: false },
      { key: 'dedicated_support', isEnabled: false },
    ],
  },
  {
    name: 'Premium',
    code: 'premium',
    description: 'Unlimited hiring capacity with advanced insights and priority support.',
    pricePaise: 799900,
    displayOrder: 30,
    isFeatured: true,
    features: [
      { key: 'active_job_posts', isUnlimited: true },
      { key: 'active_internship_posts', isUnlimited: true },
      { key: 'team_seats', isUnlimited: true },
      { key: 'resume_downloads', isUnlimited: true },
      { key: 'candidate_search', isEnabled: true },
      { key: 'screening_questions', isEnabled: true },
      { key: 'application_pipeline', isEnabled: true },
      { key: 'interview_scheduling', isEnabled: true },
      { key: 'hiring_feed_publish', isEnabled: true },
      { key: 'company_branding', isEnabled: true },
      { key: 'priority_listings', isEnabled: true },
      { key: 'analytics_basic', isEnabled: true },
      { key: 'analytics_advanced', isEnabled: true },
      { key: 'email_support', isEnabled: true },
      { key: 'dedicated_support', isEnabled: true },
    ],
  },
]

async function upsertBillingFeature(data: SeedFeature) {
  let feature = await BillingFeature.findBy('key', data.key)
  const payload = {
    key: data.key,
    name: data.name,
    description: data.description,
    valueType: data.valueType,
    periodUnit: data.valueType === 'period_limit' ? data.periodUnit || 'month' : null,
    isActive: true,
    displayOrder: data.displayOrder,
    isImplemented: data.isImplemented,
  }
  if (!feature) {
    feature = await BillingFeature.create(payload)
  } else {
    feature.merge(payload)
    await feature.save()
  }
  return feature
}

async function upsertBillingPlan(seed: (typeof PLAN_SEEDS)[number]) {
  let plan = await BillingPlan.findBy('code', seed.code)
  const payload = {
    name: seed.name,
    code: seed.code,
    description: seed.description,
    isActive: true,
    displayOrder: seed.displayOrder,
    billingInterval: 'monthly' as const,
    customIntervalCount: null,
    customIntervalUnit: null,
    currency: 'INR',
    pricePaise: seed.pricePaise,
    isPublic: true,
    isFeatured: Boolean(seed.isFeatured),
    isRecommended: Boolean(seed.isRecommended),
    effectiveFrom: null,
    effectiveUntil: null,
    archivedAt: null,
  }
  if (!plan) {
    plan = await BillingPlan.create(payload)
  } else {
    plan.merge(payload)
    await plan.save()
  }
  return plan
}

async function upsertPlanFeature(
  planId: number,
  feature: BillingFeature,
  seed: PlanFeatureSeed,
  displayOrder: number
) {
  let row = await BillingPlanFeature.query()
    .where('plan_id', planId)
    .where('feature_id', feature.id)
    .first()

  const isEnabled = seed.isEnabled !== false
  const isBoolean = feature.valueType === 'boolean'
  const isUnlimited = isBoolean ? true : Boolean(seed.isUnlimited)
  const limitValue = isBoolean || isUnlimited ? null : seed.limitValue ?? 0

  const payload = {
    planId,
    featureId: feature.id,
    isEnabled,
    isUnlimited,
    limitValue,
    displayOrder,
  }

  if (!row) {
    row = await BillingPlanFeature.create(payload)
  } else {
    row.merge(payload)
    await row.save()
  }
  return row
}

const SKILLS = [
  'JavaScript',
  'TypeScript',
  'Vue.js',
  'React',
  'Node.js',
  'Python',
  'Java',
  'SQL',
  'AWS',
  'Docker',
  'MySQL',
  'AdonisJS',
]

const LOCATIONS = [
  { city: 'Bengaluru', state: 'Karnataka' },
  { city: 'Pune', state: 'Maharashtra' },
  { city: 'Mumbai', state: 'Maharashtra' },
  { city: 'Hyderabad', state: 'Telangana' },
  { city: 'Delhi', state: 'Delhi' },
  { city: 'Noida', state: 'Uttar Pradesh' },
  { city: 'Gurugram', state: 'Haryana' },
  { city: 'Ahmedabad', state: 'Gujarat' },
  { city: 'Chennai', state: 'Tamil Nadu' },
  { city: 'Jaipur', state: 'Rajasthan' },
]

const JOB_TITLES = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Vue.js Developer',
  'React Developer',
  'Node.js Developer',
  'Python Developer',
  'Java Developer',
  'Software Engineer',
  'Senior Software Engineer',
  'DevOps Engineer',
  'Cloud Engineer',
  'QA Automation Engineer',
  'UI Engineer',
  'Data Analyst',
  'Database Administrator',
  'Mobile App Developer',
  'Technical Support Engineer',
  'Platform Engineer',
  'API Engineer',
]

const HIRING_COMPANIES = [
  'NexaSoft Technologies',
  'CloudBridge Technologies',
  'PixelCraft Software',
  'DataSphere India',
  'BrightStack Technologies',
  'InnovateLabs India',
  'AppVertex Solutions',
  'BluePeak Software',
  'LogicTree Technologies',
  'FutureByte Solutions',
  'SmartScale Digital',
  'CoreWave Technologies',
  'InfinityCode Labs',
  'Skyline Software',
  'VertexPoint Systems',
  'QuantumWeb Systems',
  'DevMatrix India',
  'NextGen Digital',
  'CodeOrbit Systems',
  'TechNova Solutions',
]

async function upsertUser(data: {
  email: string
  name: string
  role: User['role']
  password?: string
}) {
  let user = await User.findBy('email', data.email)
  if (!user) {
    user = await User.create({
      name: data.name,
      email: data.email,
      password: data.password || 'password123',
      role: data.role,
      status: 'active',
    })
  } else {
    user.merge({
      name: data.name,
      password: data.password || 'password123',
      role: data.role,
      status: 'active',
    })
    await user.save()
  }
  return user
}

export default class extends BaseSeeder {
  public static environment = ['development', 'testing']

  public async run() {
    const admin = await upsertUser({
      email: 'admin@jobportal.test',
      name: 'Portal Admin',
      role: 'admin',
    })
    admin.gender = 'male'
    await admin.save()

    const recruiter = await upsertUser({
      email: 'recruiter@techvista.test',
      name: 'Riya Sharma',
      role: 'recruiter',
    })
    recruiter.gender = 'female'
    await recruiter.save()

    const candidate = await upsertUser({
      email: 'candidate@jobportal.test',
      name: 'Aarav Patel',
      role: 'candidate',
    })
    candidate.gender = 'male'
    await candidate.save()

    // Needed to own Hiring Feed posts (has hiring_feed.manage)
    const feedEditor = await upsertUser({
      email: 'feed.editor@jobportal.test',
      name: 'Hiring Feed Editor',
      role: 'hiring_feed_editor',
    })
    feedEditor.gender = 'female'
    await feedEditor.save()

    for (const name of SKILLS) {
      const slug = makeSlug(name)
      if (!(await Skill.findBy('slug', slug))) {
        await Skill.create({ name, slug })
      }
    }

    let company = await Company.findBy('slug', 'techvista-india')
    if (!company) {
      company = await Company.create({
        name: 'TechVista India',
        slug: 'techvista-india',
        website: 'https://techvista.example',
        description: 'Building cloud-native products for Indian enterprises.',
        industry: 'Information Technology',
        size: '201-500',
        city: 'Bengaluru',
        state: 'Karnataka',
        verificationStatus: 'verified',
        verifiedAt: DateTime.now(),
      })
    }

    const membership = await CompanyMember.query()
      .where('company_id', company.id)
      .where('user_id', recruiter.id)
      .first()
    if (!membership) {
      await CompanyMember.create({
        companyId: company.id,
        userId: recruiter.id,
        memberRole: 'owner',
      })
    }

    const profileData = {
      userId: candidate.id,
      fullName: candidate.name,
      city: 'Pune',
      state: 'Maharashtra',
      headline: 'Full-stack developer',
      summary: 'Passionate about Vue and Node.',
      yearsExperience: 3,
      isSearchable: true,
    }
    const profile = await CandidateProfile.findBy('user_id', candidate.id)
    if (!profile) {
      await CandidateProfile.create(profileData)
    } else {
      profile.merge(profileData)
      await profile.save()
    }

    const locationTypes = ['remote', 'hybrid', 'onsite'] as const
    const experienceRanges = [
      { min: 0, max: 2 },
      { min: 1, max: 3 },
      { min: 2, max: 5 },
      { min: 3, max: 6 },
      { min: 4, max: 8 },
    ]
    const salaryRanges = [
      { min: 400000, max: 700000 },
      { min: 600000, max: 1000000 },
      { min: 800000, max: 1400000 },
      { min: 1200000, max: 2000000 },
      { min: 1800000, max: 2800000 },
    ]

    let jobsCreated = 0
    for (let i = 1; i <= 20; i++) {
      const title = JOB_TITLES[i - 1]
      const location = LOCATIONS[(i - 1) % LOCATIONS.length]
      const slug = makeSlug(`${title}-${location.city}-techvista-${i}`)
      if (await Listing.findBy('slug', slug)) continue

      const experience = experienceRanges[(i - 1) % experienceRanges.length]
      const salary = salaryRanges[(i - 1) % salaryRanges.length]

      await Listing.create({
        companyId: company.id,
        createdBy: recruiter.id,
        type: 'job',
        title,
        slug,
        description: `Join TechVista India as a ${title}. Build scalable product features with a collaborative engineering team.`,
        requirements: 'Solid fundamentals in software engineering, Git, and problem-solving.',
        responsibilities: 'Ship features, write tests, and collaborate across product and design.',
        locationType: locationTypes[(i - 1) % locationTypes.length],
        city: location.city,
        state: location.state,
        experienceMin: experience.min,
        experienceMax: experience.max,
        salaryMin: salary.min,
        salaryMax: salary.max,
        salaryCurrency: 'INR',
        status: 'published',
        publishedAt: DateTime.now().minus({ days: i * 2 }),
      })
      jobsCreated += 1
    }

    const employmentTypes = ['full_time', 'part_time', 'contract', 'internship', 'freelance'] as const
    const workModes = ['onsite', 'hybrid', 'remote'] as const
    const skillSets = [
      ['JavaScript', 'Vue.js', 'TypeScript'],
      ['React', 'Node.js', 'SQL'],
      ['Python', 'AWS', 'Docker'],
      ['Java', 'MySQL', 'Spring'],
      ['TypeScript', 'AdonisJS', 'Redis'],
    ]

    const featureByKey = new Map<string, BillingFeature>()
    for (const featureSeed of BILLING_FEATURES) {
      const feature = await upsertBillingFeature(featureSeed)
      featureByKey.set(feature.key, feature)
    }

    for (const planSeed of PLAN_SEEDS) {
      const plan = await upsertBillingPlan(planSeed)
      let order = 0
      for (const featureSeed of planSeed.features) {
        const feature = featureByKey.get(featureSeed.key)
        if (!feature) continue
        order += 10
        await upsertPlanFeature(plan.id, feature, featureSeed, order)
      }
    }

    let hiringCreated = 0
    for (let i = 1; i <= 20; i++) {
      const title = JOB_TITLES[(i + 3) % JOB_TITLES.length]
      const hiringCompany = HIRING_COMPANIES[i - 1]
      const location = LOCATIONS[(i + 2) % LOCATIONS.length]
      const slug = makeSlug(`${title}-${hiringCompany}-${i}`)
      if (await HiringPost.findBy('slug', slug)) continue

      const experience = experienceRanges[(i - 1) % experienceRanges.length]
      const salary = salaryRanges[(i - 1) % salaryRanges.length]
      const skills = skillSets[(i - 1) % skillSets.length]
      // Mix statuses so admin moderation + public feed both have data
      const status =
        i <= 12 ? 'published' : i <= 16 ? 'pending_approval' : i <= 18 ? 'draft' : 'rejected'

      await HiringPost.create({
        createdBy: feedEditor.id,
        title,
        slug,
        hiringCompanyName: hiringCompany,
        description: `${hiringCompany} is hiring a ${title}. This is a third-party hiring announcement shared on the portal feed.`,
        requiredSkills: skills,
        experienceMin: experience.min,
        experienceMax: experience.max,
        location: `${location.city}, ${location.state}`,
        employmentType: employmentTypes[(i - 1) % employmentTypes.length],
        applicationMethod: i % 3 === 0 ? 'email' : 'url',
        applicationUrl: i % 3 === 0 ? null : `https://careers.example/${slug}`,
        applicationInstructions: null,
        salaryMin: salary.min,
        salaryMax: salary.max,
        salaryCurrency: 'INR',
        workMode: workModes[(i - 1) % workModes.length],
        openings: (i % 3) + 1,
        lastApplicationDate: DateTime.now().plus({ days: 30 + i }).startOf('day'),
        contactName: i % 3 === 0 ? 'Hiring Desk' : null,
        contactEmail: i % 3 === 0 ? `jobs@${makeSlug(hiringCompany)}.example` : null,
        contactPhone: null,
        status,
        rejectionReason: status === 'rejected' ? 'Incomplete application details' : null,
        moderatedBy: status === 'published' || status === 'rejected' ? admin.id : null,
        moderatedAt:
          status === 'published' || status === 'rejected' ? DateTime.now().minus({ days: 1 }) : null,
        publishedAt: status === 'published' ? DateTime.now().minus({ days: i }) : null,
        closedAt: null,
      })
      hiringCreated += 1
    }

    console.log('----------------------------------------')
    console.log('Seed complete (compact dataset)')
    console.log('Admin:        1  → admin@jobportal.test')
    console.log('Recruiter:    1  → recruiter@techvista.test')
    console.log('Candidate:    1  → candidate@jobportal.test')
    console.log('Feed editor:  1  → feed.editor@jobportal.test')
    console.log(`Jobs:         20 (created this run: ${jobsCreated})`)
    console.log(`Hiring posts: 20 (created this run: ${hiringCreated})`)
    console.log(`Billing:      ${BILLING_FEATURES.length} features → Free / Standard / Premium`)
    console.log('Password:     password123')
    console.log('----------------------------------------')
  }
}
