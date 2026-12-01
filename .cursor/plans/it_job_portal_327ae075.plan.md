---
name: IT Job Portal
overview: Greenfield monorepo architecture for an India-focused IT job portal (Vue 3 + AdonisJS 5 + MySQL + Redis/Bull), with unified job/internship listings, role-based dashboards, and a phased delivery plan before any implementation.
todos:
  - id: phase-0-scaffold
    content: 'Phase 0: Scaffold frontend/ + backend/ monorepo, MySQL/Redis, health, CORS, API client'
    status: completed
  - id: phase-1-auth
    content: 'Phase 1: Auth, roles, Pinia, guards, middleware, auth tests'
    status: completed
  - id: phase-2-companies
    content: 'Phase 2: Companies, membership, verification fields, ownership checks'
    status: completed
  - id: phase-3-listings
    content: 'Phase 3: Unified listings (jobs/internships), public + recruiter APIs'
    status: completed
  - id: phase-4-profile-resumes
    content: 'Phase 4: Candidate profile sections + private resume storage'
    status: completed
  - id: phase-5-applications
    content: 'Phase 5: Applications, status history, recruiter pipeline'
    status: completed
  - id: phase-6-saved-interviews
    content: 'Phase 6: Saved listings + interviews'
    status: completed
  - id: phase-7-admin
    content: 'Phase 7: Admin verification, reports, audit, moderation'
    status: completed
  - id: phase-8-polish
    content: 'Phase 8: Bull jobs, seeds, smoke tests, polish'
    status: completed
isProject: false
---

# IT Job Portal — Architecture & Development Plan

**Assumptions (locked for v1):** empty workspace → scaffold monorepo `frontend/` + `backend/`; AdonisJS 5 Auth with opaque API tokens; jobs and internships share one `listings` model (`type`); private S3-compatible storage (MinIO locally, AWS S3/R2 in prod) with short-lived signed URLs for resumes; INR + Indian cities as first-class fields; no payment/subscription in v1.

---

## 1. System architecture

```mermaid
flowchart TB
  subgraph clients [Clients]
    PublicWeb[Public Website]
    CandDash[Candidate Dashboard]
    RecDash[Recruiter Dashboard]
    AdminPanel[Admin Panel]
  end

  subgraph fe [frontend Vue3 Vite Pinia]
    Router[Vue Router guards]
    ApiClient[Axios API client]
  end

  subgraph be [backend AdonisJS5]
    Routes[HTTP Routes]
    AuthMw[Auth and ACL middleware]
    Controllers[Thin Controllers]
    Services[Domain Services]
    Validators[Validators]
    Lucid[Lucid ORM]
  end

  subgraph infra [Infrastructure]
    MySQL[(MySQL)]
    Redis[(Redis)]
    Bull[Bull queues]
    S3[Private object storage]
  end

  PublicWeb --> Router
  CandDash --> Router
  RecDash --> Router
  AdminPanel --> Router
  Router --> ApiClient
  ApiClient --> Routes
  Routes --> AuthMw --> Controllers --> Services
  Controllers --> Validators
  Services --> Lucid --> MySQL
  Services --> Bull --> Redis
  Services --> S3
```

**Repo layout**

```
Job-Portal/
  frontend/          # Vue 3 + TS + Vite + Pinia + Vue Router
  backend/           # AdonisJS 5 + Lucid + Redis/Bull
  docs/              # architecture notes (optional, only if you ask)
```

**Backend layering**

- Controllers: parse request, call service, return response
- Services: business rules, transactions, authorization checks that span models
- Policies/middleware: role + resource ownership + company membership
- Validators: all inbound payloads (Adonis validator)
- Jobs (Bull): email, resume virus-scan stub, report aggregation, soft-delete cleanup

**Frontend areas (one SPA, route prefixes)**

| Area      | Prefix                                     | Layout                  |
| --------- | ------------------------------------------ | ----------------------- |
| Public    | `/`, `/jobs`, `/internships`, `/companies` | Marketing/browse layout |
| Candidate | `/candidate/*`                             | Candidate shell         |
| Recruiter | `/recruiter/*`                             | Recruiter shell         |
| Admin     | `/admin/*`                                 | Admin shell             |

Shared Pinia stores: `auth`, `ui`; domain stores per feature. Router meta: `{ role, guest }`.

---

## 2. Domain model (shared listing strategy)

Jobs and internships are **one table** with `type` (`job` | `internship`) and type-specific nullable columns (stipend, duration for internships; salary band for jobs). Public discovery filters by `type`. Application, save, and recruiter workflows reuse the same services with a `type` guard where needed — avoids duplicate job/internship code.

```mermaid
erDiagram
  users ||--o| candidate_profiles : has
  users ||--o{ company_members : joins
  companies ||--o{ company_members : has
  companies ||--o{ listings : posts
  users ||--o{ listings : created_by
  candidate_profiles ||--o{ candidate_skills : has
  skills ||--o{ candidate_skills : used
  candidate_profiles ||--o{ educations : has
  candidate_profiles ||--o{ experiences : has
  candidate_profiles ||--o{ projects : has
  candidate_profiles ||--o{ resumes : has
  listings ||--o{ applications : receives
  users ||--o{ applications : submits
  applications ||--o{ application_status_histories : tracks
  users ||--o{ saved_listings : saves
  listings ||--o{ saved_listings : saved
  applications ||--o{ interviews : schedules
  companies ||--o{ reports : reported
  listings ||--o{ reports : reported
  users ||--o{ reports : reporter
  users ||--o{ audit_logs : actor
```

---

## 3. Database schema (MySQL / Lucid)

Core tables (high level):

| Table                          | Purpose                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`                        | `id`, `email` (unique), `password` (hashed), `role` (`candidate` \| `recruiter` \| `admin`), `status` (`active` \| `suspended`), timestamps                                                                                                                                                                                                                                                                       |
| `candidate_profiles`           | `user_id`, `full_name`, `phone`, `city`, `state`, `headline`, `summary`, `years_experience`, `preferred_locations` (JSON), visibility flags                                                                                                                                                                                                                                                                       |
| `skills`                       | master skill tags (`name`, `slug` unique)                                                                                                                                                                                                                                                                                                                                                                         |
| `candidate_skills`             | `candidate_profile_id`, `skill_id`, `level`                                                                                                                                                                                                                                                                                                                                                                       |
| `educations`                   | school, degree, field, start/end, grade                                                                                                                                                                                                                                                                                                                                                                           |
| `experiences`                  | company, title, start/end, description, is_current                                                                                                                                                                                                                                                                                                                                                                |
| `projects`                     | title, description, url, tech stack JSON                                                                                                                                                                                                                                                                                                                                                                          |
| `resumes`                      | `candidate_profile_id`, `storage_key`, `original_name`, `mime`, `size`, `is_primary`, `is_private` (always true)                                                                                                                                                                                                                                                                                                  |
| `companies`                    | name, slug, logo_key, website, description, industry, size, city, state, `verification_status` (`pending` \| `verified` \| `rejected`), verified_at                                                                                                                                                                                                                                                               |
| `company_members`              | `company_id`, `user_id`, `member_role` (`owner` \| `admin` \| `recruiter`), unique `(company_id, user_id)`                                                                                                                                                                                                                                                                                                        |
| `listings`                     | `company_id`, `created_by`, `type` (job/internship), `title`, `slug`, `description`, `requirements`, `responsibilities`, `skills` JSON or junction, `location_type` (remote/hybrid/onsite), `city`, `state`, `experience_min/max`, `salary_min/max`, `salary_currency` (INR), `stipend_min/max`, `duration_months`, `apply_deadline`, `status` (`draft` \| `published` \| `closed` \| `archived`), `published_at` |
| `listing_skills`               | `listing_id`, `skill_id`                                                                                                                                                                                                                                                                                                                                                                                          |
| `applications`                 | `listing_id`, `user_id`, `resume_id`, `cover_letter`, `status` (see below), unique `(listing_id, user_id)`                                                                                                                                                                                                                                                                                                        |
| `application_status_histories` | `application_id`, `from_status`, `to_status`, `changed_by`, `note` (recruiter-only), `created_at`                                                                                                                                                                                                                                                                                                                 |
| `saved_listings`               | `user_id`, `listing_id`, unique pair                                                                                                                                                                                                                                                                                                                                                                              |
| `interviews`                   | `application_id`, `scheduled_at`, `mode` (online/offline), `location_or_link`, `status`, `created_by`                                                                                                                                                                                                                                                                                                             |
| `reports`                      | `reporter_id`, `target_type`, `target_id`, `reason`, `status` (`open` \| `resolved` \| `dismissed`)                                                                                                                                                                                                                                                                                                               |
| `audit_logs`                   | `actor_id`, `action`, `entity_type`, `entity_id`, `meta` JSON, `ip`, `created_at`                                                                                                                                                                                                                                                                                                                                 |
| `api_tokens`                   | Adonis auth tokens                                                                                                                                                                                                                                                                                                                                                                                                |
| Bull tables                    | none in MySQL — Redis-backed queues                                                                                                                                                                                                                                                                                                                                                                               |

**Application statuses:** `submitted` → `under_review` → `shortlisted` → `interview` → `offered` → `hired` | `rejected` | `withdrawn`

**Indexes:** listings `(type, status, published_at)`, `(company_id)`, applications `(listing_id, status)`, `(user_id)`, full-text or LIKE on title later; soft deletes via `deleted_at` on listings/companies where needed.

---

## 4. Permission matrix

| Action                                       | Guest  | Candidate | Recruiter (member)           | Company owner/admin | Admin          |
| -------------------------------------------- | ------ | --------- | ---------------------------- | ------------------- | -------------- |
| Browse published jobs/internships            | R      | R         | R                            | R                   | R              |
| View company public profile                  | R      | R         | R                            | R                   | R              |
| Register/login                               | Y      | —         | —                            | —                   | —              |
| Own profile / resume CRUD                    | —      | CRUD      | —                            | —                   | —              |
| Download own resume                          | —      | Y         | —                            | —                   | —              |
| Download applicant resume                    | —      | —         | Y (own company listing apps) | Y                   | Y (moderation) |
| Apply / withdraw / track apps                | —      | Y         | —                            | —                   | —              |
| Save listings                                | —      | Y         | —                            | —                   | —              |
| Create/edit company                          | —      | —         | create if none               | CRUD                | verify/reject  |
| Invite/manage members                        | —      | —         | —                            | Y                   | Y              |
| Create/publish/close listings                | —      | —         | Y (company)                  | Y                   | force-close    |
| View applicants + notes                      | —      | —         | Y (company)                  | Y                   | Y              |
| Shortlist / status change / interview        | —      | —         | Y (company)                  | Y                   | —              |
| Candidate discovery (search profiles opt-in) | —      | —         | Y                            | Y                   | Y              |
| Reports                                      | create | create    | create                       | create              | resolve        |
| Audit logs / user suspend / verify company   | —      | —         | —                            | —                   | Y              |

**Hard rules**

- Resume bytes never served publicly; only signed URL after ownership/company/admin check
- Recruiter notes in status history never returned on candidate APIs
- Candidate PII (phone, email) only after application to that company’s listing (or admin)
- Company membership enforced on every recruiter mutation (`company_members` lookup)

---

## 5. API route map (REST, `/api/v1`)

**Auth:** `POST /auth/register/candidate`, `POST /auth/register/recruiter`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`

**Public:** `GET /jobs`, `GET /jobs/:slug`, `GET /internships`, `GET /internships/:slug`, `GET /companies`, `GET /companies/:slug`, `GET /skills`

**Candidate:** `CRUD /candidate/profile`, nested educations/experiences/projects/skills; `POST/GET/DELETE /candidate/resumes`, `GET /candidate/resumes/:id/download`; `POST /listings/:id/apply`, `GET /candidate/applications`, `PATCH /candidate/applications/:id/withdraw`; `POST/DELETE /candidate/saved/:listingId`, `GET /candidate/saved`

**Recruiter:** `POST /companies`, `GET/PATCH /recruiter/company`, `GET/POST/PATCH/DELETE /recruiter/members`; `CRUD /recruiter/listings` (+ `POST .../publish`, `.../close`); `GET /recruiter/listings/:id/applications`, `PATCH .../applications/:id/status`, `POST .../interviews`; `GET /recruiter/candidates` (opt-in searchable profiles)

**Admin:** `GET/PATCH /admin/companies/:id/verification`, `GET/PATCH /admin/reports`, `GET /admin/audit-logs`, `PATCH /admin/users/:id/status`, `PATCH /admin/listings/:id/moderate`

All list endpoints: cursor or page/limit pagination, consistent error envelope `{ message, errors? }`.

---

## 6. Cross-cutting backend

- **Auth middleware:** `auth`, `role:candidate|recruiter|admin`, `companyMember`
- **Validation:** Adonis validators per endpoint
- **Transactions:** apply + history; status change + history; company create + owner membership; listing publish
- **Files:** upload to private bucket; store key only; download via service that authorizes then signs URL
- **Redis/Bull:** email notifications (apply, status change, interview), deferred audit fan-out if heavy
- **Tests (Japa):** auth registration roles; apply uniqueness; status transitions; resume download authorization; company membership on listing mutations

---

## 7. Frontend route map (Vue Router)

- Public: `/`, `/jobs`, `/jobs/:slug`, `/internships`, `/internships/:slug`, `/companies/:slug`, `/login`, `/register/candidate`, `/register/recruiter`
- Candidate: `/candidate`, `/candidate/profile`, `/candidate/resumes`, `/candidate/applications`, `/candidate/saved`
- Recruiter: `/recruiter`, `/recruiter/company`, `/recruiter/team`, `/recruiter/listings`, `/recruiter/listings/:id`, `/recruiter/listings/:id/applicants`, `/recruiter/candidates`
- Admin: `/admin`, `/admin/companies`, `/admin/reports`, `/admin/users`, `/admin/audit`

Each view: loading / empty / success / error states; reusable listing cards, application status badge, pagination.

---

## 8. Phased development plan

Implement **one phase at a time**; after each phase: report changed files, migrations, endpoints, tests, remaining work; wait for approval before the next.

| Phase                                 | Deliverable                                                                                               |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| **0 — Scaffold**                      | Adonis 5 API + Vue 3 Vite TS apps, env samples, MySQL/Redis wiring, health check, CORS, shared API client |
| **1 — Auth & roles**                  | Users, register/login/logout/me, Pinia auth, route guards, role middleware, auth tests                    |
| **2 — Companies & membership**        | Company CRUD, members/roles, verification fields, ownership checks                                        |
| **3 — Listings (jobs + internships)** | Unified listing model, public list/detail, recruiter CRUD/publish/close, pagination/filters               |
| **4 — Candidate profile & resumes**   | Profile sections, skills, private resume upload/download (signed URL)                                     |
| **5 — Applications**                  | Apply, withdraw, status history, candidate tracking, recruiter pipeline + notes isolation                 |
| **6 — Saved jobs & interviews**       | Saved listings; interview schedule CRUD linked to applications                                            |
| **7 — Admin & trust**                 | Company verification, reports, user suspend, audit logs, moderation                                       |
| **8 — Jobs & polish**                 | Bull email jobs, observability, critical E2E smoke, seed data for India IT roles                          |

---

## 9. Out of scope for v1

Payments, chat, AI matching, mobile apps, multi-language UI, public resume URLs, social login.

---

## Approval gate

No application code until you approve this plan. On approval, start **Phase 0 (scaffold)** only.
