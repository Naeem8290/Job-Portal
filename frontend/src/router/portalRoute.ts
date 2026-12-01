import type { RouteRecordRaw } from 'vue-router'

const portalRoute: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('@/layouts/PublicLayout.vue'),
    children: [
      {
        path: '',
        name: 'home',
        component: () => import('@/views/HomeView.vue'),
        meta: { title: 'Home' },
      },
      {
        path: 'jobs',
        name: 'jobs',
        component: () => import('@/views/jobs/JobsListView.vue'),
      },
      {
        path: 'jobs/:slug',
        name: 'job-detail',
        component: () => import('@/views/jobs/JobDetailView.vue'),
        props: true,
      },
      {
        path: 'internships',
        name: 'internships',
        component: () => import('@/views/internships/InternshipsListView.vue'),
      },
      {
        path: 'internships/:slug',
        name: 'internship-detail',
        component: () => import('@/views/internships/InternshipDetailView.vue'),
        props: true,
      },
      {
        path: 'pricing',
        name: 'pricing',
        component: () => import('@/views/PricingView.vue'),
        meta: { title: 'Pricing' },
      },
      {
        path: 'companies/:slug',
        name: 'company-detail',
        component: () => import('@/views/companies/CompanyDetailView.vue'),
        props: true,
      },
      {
        path: 'portfolios/:slug',
        name: 'portfolio-public',
        component: () => import('@/views/portfolios/PublicPortfolioView.vue'),
        props: true,
      },
      {
        path: 'hiring-feed',
        name: 'hiring-feed',
        component: () => import('@/views/hiring-feed/HiringFeedListView.vue'),
        meta: { title: 'Hiring Feed' },
      },
      {
        path: 'hiring-feed/saved',
        name: 'hiring-feed-saved',
        component: () => import('@/views/hiring-feed/HiringFeedSavedView.vue'),
        meta: { title: 'Saved Hiring Feed', auth: true },
      },
      {
        path: 'hiring-feed/publishers/:id',
        name: 'hiring-feed-publisher',
        component: () => import('@/views/hiring-feed/HiringFeedPublisherView.vue'),
        props: true,
        meta: { title: 'Hiring Feed profile', auth: true },
      },
      {
        path: 'hiring-feed/:slug',
        name: 'hiring-feed-detail',
        component: () => import('@/views/hiring-feed/HiringFeedDetailView.vue'),
        props: true,
      },
      {
        path: 'recently-viewed',
        name: 'recently-viewed',
        component: () => import('@/views/RecentlyViewedView.vue'),
        meta: { title: 'Recently viewed' },
      },
      {
        path: 'login',
        name: 'login',
        component: () => import('@/views/auth/LoginView.vue'),
        meta: { guest: true },
      },
      {
        path: 'register',
        name: 'register',
        component: () => import('@/views/auth/RegisterView.vue'),
        meta: { guest: true },
      },
      {
        path: 'register/candidate',
        name: 'register-candidate',
        redirect: { name: 'register', query: { type: 'candidate' } },
      },
      {
        path: 'register/recruiter',
        name: 'register-recruiter',
        redirect: { name: 'register', query: { type: 'recruiter' } },
      },
    ],
  },
  {
    path: '/candidate',
    component: () => import('@/layouts/PortalLayout.vue'),
    meta: { role: 'candidate', layoutVariant: 'candidate' },
    children: [
      {
        path: '',
        name: 'candidate-dashboard',
        component: () => import('@/views/candidate/CandidateDashboardView.vue'),
      },
      {
        path: 'profile',
        name: 'candidate-profile',
        component: () => import('@/views/candidate/CandidateProfileView.vue'),
      },
      {
        path: 'portfolio',
        name: 'candidate-portfolio',
        component: () => import('@/views/candidate/CandidatePortfolioView.vue'),
      },
      {
        path: 'resumes',
        name: 'candidate-resumes',
        component: () => import('@/views/candidate/CandidateResumesView.vue'),
      },
      {
        path: 'applications',
        name: 'candidate-applications',
        component: () => import('@/views/candidate/CandidateApplicationsView.vue'),
      },
      {
        path: 'saved',
        name: 'candidate-saved',
        component: () => import('@/views/candidate/CandidateSavedView.vue'),
      },
      {
        path: 'apply/:type/:slug',
        name: 'candidate-apply',
        component: () => import('@/views/candidate/CandidateApplyView.vue'),
        props: true,
      },
    ],
  },
  {
    path: '/recruiter',
    component: () => import('@/layouts/PortalLayout.vue'),
    meta: { role: 'recruiter', layoutVariant: 'recruiter' },
    children: [
      {
        path: '',
        name: 'recruiter-dashboard',
        component: () => import('@/views/recruiter/RecruiterDashboardView.vue'),
      },
      {
        path: 'company',
        name: 'recruiter-company',
        component: () => import('@/views/recruiter/RecruiterCompanyView.vue'),
      },
      {
        path: 'team',
        name: 'recruiter-team',
        component: () => import('@/views/recruiter/RecruiterTeamView.vue'),
      },
      {
        path: 'listings',
        name: 'recruiter-listings',
        component: () => import('@/views/recruiter/RecruiterListingsView.vue'),
      },
      {
        path: 'listings/:id',
        name: 'recruiter-listing-edit',
        component: () => import('@/views/recruiter/RecruiterListingEditView.vue'),
        props: true,
      },
      {
        path: 'listings/:id/applicants',
        name: 'recruiter-listing-applicants',
        component: () => import('@/views/recruiter/RecruiterApplicantsView.vue'),
        props: true,
      },
      {
        path: 'candidates',
        name: 'recruiter-candidates',
        component: () => import('@/views/recruiter/RecruiterCandidatesView.vue'),
      },
      {
        path: 'billing',
        name: 'recruiter-billing',
        component: () => import('@/views/recruiter/RecruiterBillingView.vue'),
      },
    ],
  },
  {
    path: '/account',
    component: () => import('@/layouts/PublicLayout.vue'),
    meta: { auth: true },
    children: [
      {
        path: 'profile',
        name: 'account-profile',
        component: () => import('@/views/account/AccountProfileView.vue'),
        meta: { title: 'Profile' },
      },
    ],
  },
  {
    path: '/manage/hiring-feed',
    component: () => import('@/layouts/PortalLayout.vue'),
    meta: { permission: 'hiring_feed.manage', layoutVariant: 'hiring_feed_editor' },
    children: [
      {
        path: '',
        name: 'hiring-feed-manage',
        component: () => import('@/views/hiring-feed/HiringFeedManageView.vue'),
      },
      {
        path: 'new',
        name: 'hiring-feed-create',
        component: () => import('@/views/hiring-feed/HiringFeedEditView.vue'),
      },
      {
        path: ':id/edit',
        name: 'hiring-feed-edit',
        component: () => import('@/views/hiring-feed/HiringFeedEditView.vue'),
        props: true,
      },
      {
        path: ':id/analytics',
        name: 'hiring-feed-analytics',
        component: () => import('@/views/hiring-feed/HiringFeedAnalyticsView.vue'),
        props: true,
      },
    ],
  },
  {
    path: '/admin',
    component: () => import('@/layouts/PortalLayout.vue'),
    meta: { role: 'admin', layoutVariant: 'admin' },
    children: [
      {
        path: '',
        name: 'admin-dashboard',
        component: () => import('@/views/admin/AdminDashboardView.vue'),
      },
      {
        path: 'companies',
        name: 'admin-companies',
        component: () => import('@/views/admin/AdminCompaniesView.vue'),
      },
      {
        path: 'pricing',
        component: () => import('@/views/admin/AdminPricingView.vue'),
        redirect: { name: 'admin-pricing-plans' },
        children: [
          {
            path: 'plans',
            name: 'admin-pricing-plans',
            component: () => import('@/views/admin/AdminPlansView.vue'),
          },
          {
            path: 'features',
            name: 'admin-pricing-features',
            component: () => import('@/views/admin/AdminFeaturesView.vue'),
          },
          {
            path: 'discounts',
            name: 'admin-pricing-discounts',
            component: () => import('@/views/admin/AdminDiscountsView.vue'),
          },
          {
            path: 'trials',
            name: 'admin-pricing-trials',
            component: () => import('@/views/admin/AdminTrialsView.vue'),
          },
        ],
      },
      { path: 'plans', redirect: '/admin/pricing/plans' },
      { path: 'features', redirect: '/admin/pricing/features' },
      { path: 'discounts', redirect: '/admin/pricing/discounts' },
      { path: 'trials', redirect: '/admin/pricing/trials' },
      {
        path: 'hiring-posts',
        name: 'admin-hiring-posts',
        component: () => import('@/views/admin/AdminHiringPostsView.vue'),
      },
      {
        path: 'reports',
        name: 'admin-reports',
        component: () => import('@/views/admin/AdminReportsView.vue'),
      },
      {
        path: 'users',
        name: 'admin-users',
        component: () => import('@/views/admin/AdminUsersView.vue'),
      },
      {
        path: 'audit',
        name: 'admin-audit',
        component: () => import('@/views/admin/AdminAuditView.vue'),
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

export default portalRoute
