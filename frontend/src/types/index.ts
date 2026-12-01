export type UserRole = 'candidate' | 'recruiter' | 'admin' | 'hiring_feed_editor'

export type Permission = 'hiring_feed.manage' | 'hiring_feed.moderate'

export interface User {
  id: number | string
  email: string
  name?: string
  role: UserRole
  gender?: 'male' | 'female' | 'other'
  avatarUrl?: string
  status?: string
  permissions?: Permission[]
  createdAt?: string
}

export type HiringPostStatus =
  | 'draft'
  | 'pending_approval'
  | 'published'
  | 'rejected'
  | 'closed'
  | 'expired'

export interface HiringPost {
  id: number | string
  slug: string
  title: string
  hiringCompanyName: string
  description: string
  requiredSkills: string[]
  experienceMin: number
  experienceMax?: number
  location: string
  employmentType: string
  applicationMethod: string
  applicationUrl?: string
  applicationInstructions?: string
  salaryMin?: number
  salaryMax?: number
  salaryCurrency?: string
  workMode?: string
  openings?: number
  lastApplicationDate?: string
  contactName?: string
  contactEmail?: string
  contactPhone?: string
  status: HiringPostStatus
  rejectionReason?: string
  publishedAt?: string
  closedAt?: string
  createdAt?: string
  updatedAt?: string
  publisherNotice?: string
  publisher?: {
    id: number | string
    name: string
    gender?: 'male' | 'female' | 'other'
    avatarUrl?: string
  }
  creator?: { id: number | string; name?: string; email?: string }
  likeCount?: number
  commentCount?: number
  saveCount?: number
  likedByMe?: boolean
  savedByMe?: boolean
}

export interface HiringComment {
  id: number | string
  body: string
  createdAt?: string
  author?: {
    id: number | string
    name: string
    gender?: 'male' | 'female' | 'other'
    avatarUrl?: string
  }
}

export interface HiringPostAnalytics {
  postId: number | string
  slug: string
  title: string
  from?: string
  to?: string
  period: {
    views: number
    uniqueViewers: number
    likes: number
    comments: number
    saves: number
    shares: number
    contactClicks: number
    clickThroughRate: number
  }
  currentTotals: {
    likeCount: number
    commentCount: number
    saveCount: number
  }
  notes?: Record<string, string>
}

export interface AuthResponse {
  token: string
  user: User
}

export interface PaginationMeta {
  currentPage?: number
  lastPage?: number
  total?: number
  perPage?: number
  page?: number
}

export interface Paginated<T> {
  data: T[]
  meta?: PaginationMeta
}

export type ScreeningQuestionType =
  | 'short_text'
  | 'yes_no'
  | 'single_choice'
  | 'multiple_choice'

export interface ScreeningQuestion {
  id?: number | string
  questionText: string
  questionType: ScreeningQuestionType
  isRequired: boolean
  options?: string[]
  sortOrder?: number
}

export interface ScreeningAnswer {
  id?: number | string
  questionId?: number | string
  questionText: string
  questionType: ScreeningQuestionType
  options?: string[]
  answer?: string | string[] | null
}

export interface Listing {
  id: number | string
  slug: string
  title: string
  type?: 'job' | 'internship'
  status?: string
  location?: string
  workMode?: string
  experienceLevel?: string
  experienceMin?: number
  experienceMax?: number
  salaryMin?: number
  salaryMax?: number
  stipendMin?: number
  stipendMax?: number
  durationMonths?: number
  description?: string
  requirements?: string
  responsibilities?: string
  requiredSkillIds?: number[]
  preferredSkillIds?: number[]
  company?: CompanySummary
  skills?: Skill[]
  screeningQuestions?: ScreeningQuestion[]
  publishedAt?: string
  expiresAt?: string
  applyDeadline?: string
  createdAt?: string
}

export interface MatchCriterion {
  key: 'skills' | 'experience' | 'location' | string
  label: string
  weight: number
  score: number
  maxScore: number
  applicable: boolean
  detail?: string
}

export interface MatchScore {
  listingId: number | string
  score: number | null
  maxScore: number
  insufficientProfile: boolean
  insufficientListing: boolean
  matchedSkills: string[]
  missingSkills: string[]
  criteria: MatchCriterion[]
  explanation: string
}

export interface CompanySummary {
  id: number | string
  slug: string
  name: string
  logoUrl?: string
  industry?: string
  location?: string
  city?: string
  state?: string
  verificationStatus?: string
  verifiedAt?: string
  verificationNotes?: string
  reviewedAt?: string
  reviewedBy?: number | string
  reviewer?: { id: number | string; name?: string; email?: string }
  description?: string
  website?: string
  size?: string
}

export interface Company extends CompanySummary {
  description?: string
  website?: string
  size?: string
  listingsCount?: number
  listings?: Listing[]
}

export interface Skill {
  id: number | string
  name: string
  level?: string
  preference?: 'required' | 'preferred' | string
}

export interface ApplicationStatusHistory {
  id: number | string
  fromStatus?: string | null
  toStatus: string
  note?: string
  createdAt?: string
}

export interface Application {
  id: number | string
  status: string
  listing?: Listing
  candidate?: Record<string, unknown> & {
    name?: string
    email?: string
    profile?: CandidateProfile
  }
  resumeId?: number | string
  coverLetter?: string
  createdAt?: string
  updatedAt?: string
  statusHistories?: ApplicationStatusHistory[]
  screeningAnswers?: ScreeningAnswer[]
}

export interface ProfileCompletionSection {
  key: string
  label: string
  weight: number
  complete: boolean
  actionPath: string
  hint: string
}

export interface ProfileCompletion {
  percent: number
  completedCount: number
  totalCount: number
  sections: ProfileCompletionSection[]
}

export interface CandidateProfile {
  id?: number | string
  headline?: string
  summary?: string
  location?: string
  phone?: string
  fullName?: string
  yearsExperience?: number
  preferredLocations?: string[]
  isSearchable?: boolean
  portfolioSlug?: string
  portfolioVisibility?: 'public' | 'private' | string
  photoUrl?: string
  githubUrl?: string
  linkedinUrl?: string
  websiteUrl?: string
  user?: User
  educations?: Education[]
  experiences?: Experience[]
  projects?: Project[]
  skills?: Skill[]
  completion?: ProfileCompletion
}

export interface Education {
  id?: number | string
  institution: string
  degree?: string
  field?: string
  startYear?: number
  endYear?: number
}

export interface Experience {
  id?: number | string
  company: string
  title: string
  startDate?: string
  endDate?: string
  description?: string
}

export interface Project {
  id?: number | string
  name: string
  description?: string
  url?: string
  demoUrl?: string
  githubUrl?: string
  imageUrl?: string
  technologies?: string[]
  isFeatured?: boolean
  sortOrder?: number
}

export interface PublicPortfolio {
  slug?: string
  fullName?: string
  headline?: string
  summary?: string
  location?: string
  yearsExperience?: number
  photoUrl?: string
  githubUrl?: string
  linkedinUrl?: string
  websiteUrl?: string
  skills?: Skill[]
  educations?: Education[]
  experiences?: Experience[]
  projects?: Project[]
}

export interface Resume {
  id: number | string
  filename: string
  mimeType?: string
  isDefault?: boolean
  createdAt?: string
}

export interface TeamMember {
  id: number | string
  email: string
  name?: string
  role?: string
}

export interface Interview {
  id: number | string
  applicationId?: number | string
  scheduledAt?: string
  mode?: string
  notes?: string
  status?: string
}

export interface AuditLog {
  id: number | string
  action: string
  actor?: string
  target?: string
  createdAt?: string
}

export interface ReportSummary {
  type: string
  count?: number
  label?: string
}

export interface ContentReport {
  id: number | string
  targetType: 'listing' | 'company' | 'user' | string
  targetId: number | string
  reason: string
  description?: string
  status: 'open' | 'under_review' | 'resolved' | 'dismissed' | string
  adminNotes?: string
  resolvedBy?: number | string
  resolvedAt?: string
  createdAt?: string
  updatedAt?: string
  reporter?: { id: number | string; name?: string; email?: string }
}

export type BillingInterval = 'monthly' | 'yearly' | 'custom'
export type CustomIntervalUnit = 'day' | 'week' | 'month' | 'year'
export type FeatureValueType = 'boolean' | 'limit' | 'period_limit'

export interface BillingFeature {
  id: number | string
  key: string
  name: string
  description?: string
  valueType: FeatureValueType
  periodUnit?: string
  isActive: boolean
  displayOrder: number
  isImplemented: boolean
  createdAt?: string
  updatedAt?: string
}

export interface BillingPlanFeature {
  id: number | string
  planId: number | string
  featureId: number | string
  isEnabled: boolean
  isUnlimited: boolean
  limitValue?: number
  displayOrder: number
  feature?: BillingFeature
}

export interface BillingPlanDiscount {
  id: number | string
  planId: number | string
  label: string
  discountType: 'percentage' | 'fixed'
  discountValue: number
  discountMajor?: number
  minDiscountPaise?: number
  maxDiscountPaise?: number
  isEnabled: boolean
  startsAt?: string
  endsAt?: string
  isActiveNow?: boolean
  createdAt?: string
  updatedAt?: string
}

export interface BillingPlanPricing {
  listPricePaise: number
  listPrice: number
  payablePaise: number
  payablePrice: number
  planDiscountPaise: number
  hasDiscount: boolean
  discountLabel?: string
}

export interface BillingPlan {
  id: number | string
  name: string
  code: string
  description?: string
  isActive: boolean
  displayOrder: number
  billingInterval: BillingInterval
  customIntervalCount?: number
  customIntervalUnit?: CustomIntervalUnit
  currency: string
  pricePaise: number
  price: number
  isPublic: boolean
  isFeatured: boolean
  isRecommended: boolean
  effectiveFrom?: string
  effectiveUntil?: string
  archivedAt?: string
  createdAt?: string
  updatedAt?: string
  features?: BillingPlanFeature[]
  activeDiscount?: BillingPlanDiscount
  pricing?: BillingPlanPricing
}

export type BillingPlanPayload = {
  name: string
  code?: string
  description?: string | null
  isActive?: boolean
  displayOrder?: number
  billingInterval: BillingInterval
  customIntervalCount?: number | null
  customIntervalUnit?: CustomIntervalUnit | null
  currency?: string
  price: number
  isPublic?: boolean
  isFeatured?: boolean
  isRecommended?: boolean
  effectiveFrom?: string | null
  effectiveUntil?: string | null
}
