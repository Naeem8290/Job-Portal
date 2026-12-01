import Route from '@ioc:Adonis/Core/Route'

Route.get('/', async () => {
  return { hello: 'world' }
})

Route.group(() => {
  Route.get('/health', 'HealthController.show')

  Route.group(() => {
    Route.post('/register/candidate', 'AuthController.registerCandidate')
    Route.post('/register/recruiter', 'AuthController.registerRecruiter')
    Route.post('/login', 'AuthController.login')
    Route.post('/logout', 'AuthController.logout').middleware('auth')
    Route.get('/me', 'AuthController.me').middleware('auth')
    Route.patch('/me', 'AvatarController.updateMe').middleware('auth')
    Route.post('/me/avatar', 'AvatarController.upload').middleware('auth')
    Route.delete('/me/avatar', 'AvatarController.destroy').middleware('auth')
  }).prefix('/auth')

  Route.get('/users/:id/avatar', 'AvatarController.show')

  Route.get('/jobs', 'PublicListingsController.jobs')
  Route.get('/jobs/:slug/related', 'PublicListingsController.relatedJobs')
  Route.get('/jobs/:slug', 'PublicListingsController.job')
  Route.get('/internships', 'PublicListingsController.internships')
  Route.get('/internships/:slug/related', 'PublicListingsController.relatedInternships')
  Route.get('/internships/:slug', 'PublicListingsController.internship')
  Route.get('/listings/batch', 'PublicListingsController.batch')
  Route.get('/skills', 'PublicListingsController.skills')
  Route.get('/companies', 'PublicCompaniesController.index')
  Route.get('/companies/:slug', 'PublicCompaniesController.show')
  Route.get('/portfolios/:slug', 'PublicPortfoliosController.show')
  Route.get('/pricing/plans', 'PricingPlansController.publicIndex')
  Route.get('/pricing/trial-info', 'TrialController.publicTrialInfo')

  Route.group(() => {
    Route.get('/posts', 'HiringFeedController.mine')
    Route.post('/posts', 'HiringFeedController.store')
    Route.get('/posts/:id', 'HiringFeedController.showMine')
    Route.patch('/posts/:id', 'HiringFeedController.update')
    Route.post('/posts/:id/submit', 'HiringFeedController.submit')
    Route.post('/posts/:id/close', 'HiringFeedController.close')
    Route.get('/posts/:id/analytics', 'HiringFeedEngagementController.analytics')
  })
    .prefix('/hiring-feed/manage')
    .middleware(['auth', 'permission:hiring_feed.manage'])

  Route.get('/hiring-feed/saved', 'HiringFeedEngagementController.saved').middleware('auth')
  Route.delete('/hiring-feed/comments/:commentId', 'HiringFeedEngagementController.deleteComment').middleware(
    'auth'
  )

  Route.get('/hiring-feed', 'HiringFeedController.index')
  Route.get('/hiring-feed/publishers/:id', 'HiringFeedController.publisher').middleware('auth')

  Route.post('/hiring-feed/:id/view', 'HiringFeedEngagementController.trackView')
  Route.post('/hiring-feed/:id/contact-click', 'HiringFeedEngagementController.trackContact')
  Route.post('/hiring-feed/:id/share', 'HiringFeedEngagementController.trackShare')
  Route.post('/hiring-feed/:id/like', 'HiringFeedEngagementController.like').middleware('auth')
  Route.delete('/hiring-feed/:id/like', 'HiringFeedEngagementController.unlike').middleware('auth')
  Route.post('/hiring-feed/:id/save', 'HiringFeedEngagementController.save').middleware('auth')
  Route.delete('/hiring-feed/:id/save', 'HiringFeedEngagementController.unsave').middleware('auth')
  Route.get('/hiring-feed/:id/comments', 'HiringFeedEngagementController.comments')
  Route.post('/hiring-feed/:id/comments', 'HiringFeedEngagementController.createComment').middleware('auth')

  Route.get('/hiring-feed/:slug', 'HiringFeedController.show')

  Route.post('/reports', 'ReportsController.store').middleware('auth')

  Route.group(() => {
    Route.get('/profile', 'CandidateController.profile')
    Route.get('/profile/completion', 'CandidateController.profileCompletion')
    Route.patch('/profile', 'CandidateController.updateProfile')

    Route.get('/educations', 'CandidateController.educations')
    Route.post('/educations', 'CandidateController.storeEducation')
    Route.patch('/educations/:id', 'CandidateController.updateEducation')
    Route.delete('/educations/:id', 'CandidateController.destroyEducation')

    Route.get('/experiences', 'CandidateController.experiences')
    Route.post('/experiences', 'CandidateController.storeExperience')
    Route.patch('/experiences/:id', 'CandidateController.updateExperience')
    Route.delete('/experiences/:id', 'CandidateController.destroyExperience')

    Route.get('/projects', 'CandidateController.projects')
    Route.put('/projects/reorder', 'CandidateController.reorderProjects')
    Route.post('/projects', 'CandidateController.storeProject')
    Route.patch('/projects/:id', 'CandidateController.updateProject')
    Route.delete('/projects/:id', 'CandidateController.destroyProject')

    Route.get('/skills', 'CandidateController.skills')
    Route.put('/skills', 'CandidateController.syncSkills')

    Route.get('/resumes', 'CandidateController.resumes')
    Route.post('/resumes', 'CandidateController.uploadResume')
    Route.delete('/resumes/:id', 'CandidateController.destroyResume')
    Route.patch('/resumes/:id/primary', 'CandidateController.setPrimaryResume')
    Route.get('/resumes/:id/download', 'CandidateController.downloadResume')

    Route.post('/listings/:listingId/apply', 'CandidateController.apply')
    Route.get('/applications', 'CandidateController.applications')
    Route.post('/applications/:id/withdraw', 'CandidateController.withdraw')

    Route.get('/saved-listings', 'CandidateController.savedListings')
    Route.get('/saved-listings/ids', 'CandidateController.savedListingIds')
    Route.post('/saved-listings/:listingId', 'CandidateController.saveListing')
    Route.delete('/saved-listings/:listingId', 'CandidateController.unsaveListing')

    Route.get('/match-scores', 'CandidateController.matchScores')
    Route.get('/recommendations', 'CandidateController.recommendations')
  })
    .prefix('/candidate')
    .middleware(['auth', 'role:candidate'])

  Route.group(() => {
    Route.post('/companies', 'RecruiterController.createCompany')

    Route.group(() => {
      Route.get('/company', 'RecruiterController.company')
      Route.patch('/company', 'RecruiterController.updateCompany')
      Route.post('/company/verification-request', 'RecruiterController.submitVerification')

      Route.get('/members', 'RecruiterController.members')
      Route.post('/members', 'RecruiterController.inviteMember')
      Route.patch('/members/:id', 'RecruiterController.updateMember')
      Route.delete('/members/:id', 'RecruiterController.removeMember')

      Route.get('/listings', 'RecruiterController.listings')
      Route.get('/listings/duplicates', 'RecruiterController.listingDuplicates')
      Route.get('/listings/:id', 'RecruiterController.showListing')
      Route.post('/listings', 'RecruiterController.storeListing')
      Route.patch('/listings/:id', 'RecruiterController.updateListing')
      Route.delete('/listings/:id', 'RecruiterController.destroyListing')
      Route.post('/listings/:id/publish', 'RecruiterController.publishListing')
      Route.post('/listings/:id/pause', 'RecruiterController.pauseListing')
      Route.post('/listings/:id/resume', 'RecruiterController.resumeListing')
      Route.post('/listings/:id/close', 'RecruiterController.closeListing')
      Route.get('/listings/:id/applications', 'RecruiterController.listingApplications')

      Route.patch('/applications/:applicationId/status', 'RecruiterController.updateApplicationStatus')
      Route.get('/resumes/:id/download', 'RecruiterController.downloadResume')

      Route.get('/interviews', 'RecruiterController.interviews')
      Route.post('/interviews', 'RecruiterController.storeInterview')
      Route.patch('/interviews/:id', 'RecruiterController.updateInterview')
      Route.delete('/interviews/:id', 'RecruiterController.destroyInterview')

      Route.get('/candidates', 'RecruiterController.candidates')

      Route.get('/billing', 'TrialController.recruiterStatus')
      Route.get('/billing/trial-plans', 'TrialController.recruiterEligiblePlans')
      Route.post('/billing/trials', 'TrialController.recruiterStart')
    }).middleware('companyMember')
  })
    .prefix('/recruiter')
    .middleware(['auth', 'role:recruiter'])

  Route.group(() => {
    Route.get('/dashboard', 'AdminController.dashboard')
    Route.get('/companies', 'AdminController.companies')
    Route.patch('/companies/:id/verify', 'AdminController.verifyCompany')
    Route.get('/reports', 'AdminController.reports')
    Route.get('/reports/summary', 'AdminController.reportSummary')
    Route.patch('/reports/:id', 'AdminController.updateReport')
    Route.get('/audit-logs', 'AdminController.auditLogs')
    Route.get('/users', 'AdminController.users')
    Route.patch('/users/:id/status', 'AdminController.updateUserStatus')
    Route.patch('/listings/:id/moderate', 'AdminController.moderateListing')

    Route.get('/hiring-posts', 'HiringFeedController.adminIndex')
    Route.get('/hiring-posts/:id', 'HiringFeedController.adminShow')
    Route.post('/hiring-posts/:id/approve', 'HiringFeedController.approve')
    Route.post('/hiring-posts/:id/reject', 'HiringFeedController.reject')

    Route.get('/pricing/plans', 'PricingPlansController.adminIndex')
    Route.post('/pricing/plans', 'PricingPlansController.adminStore')
    Route.get('/pricing/plans/:id', 'PricingPlansController.adminShow')
    Route.patch('/pricing/plans/:id', 'PricingPlansController.adminUpdate')
    Route.post('/pricing/plans/:id/archive', 'PricingPlansController.adminArchive')
    Route.post('/pricing/plans/:id/restore', 'PricingPlansController.adminRestore')

    Route.get('/pricing/features', 'PricingFeaturesController.adminIndex')
    Route.post('/pricing/features', 'PricingFeaturesController.adminStore')
    Route.patch('/pricing/features/:id', 'PricingFeaturesController.adminUpdate')
    Route.get('/pricing/plans/:planId/features', 'PricingFeaturesController.adminPlanFeatures')
    Route.put('/pricing/plans/:planId/features', 'PricingFeaturesController.adminUpsertPlanFeature')
    Route.delete(
      '/pricing/plans/:planId/features/:featureId',
      'PricingFeaturesController.adminRemovePlanFeature'
    )

    Route.get('/pricing/discounts', 'PricingDiscountsController.adminIndex')
    Route.post('/pricing/discounts', 'PricingDiscountsController.adminStore')
    Route.patch('/pricing/discounts/:id', 'PricingDiscountsController.adminUpdate')
    Route.delete('/pricing/discounts/:id', 'PricingDiscountsController.adminDestroy')

    Route.get('/pricing/trial-settings', 'TrialController.adminSettingsShow')
    Route.patch('/pricing/trial-settings', 'TrialController.adminSettingsUpdate')
    Route.get('/pricing/trials', 'TrialController.adminIndex')
    Route.post('/pricing/trials/grant', 'TrialController.adminGrant')
    Route.post('/pricing/trials/:id/revoke', 'TrialController.adminRevoke')
  })
    .prefix('/admin')
    .middleware(['auth', 'role:admin'])
}).prefix('/api/v1')
