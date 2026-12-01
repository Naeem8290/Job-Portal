# IT Job Portal — Project Brief (for ChatGPT / AI assistants)

India-focused IT job portal monorepo: public site, candidate dashboard, recruiter dashboard, and admin console.

**Use this file as context when asking an AI to audit, extend, or debug the project.** Prefer reuse of existing models, APIs, and UI patterns. Do not invent duplicate tables, routes, or components.

---

## 1. Stack

| Layer | Technology |
|-------|------------|
| Frontend | Vue 3, TypeScript, Vite, Pinia, Vue Router, Axios |
| Backend | AdonisJS 5, TypeScript, Lucid ORM |
| Database | MySQL 8 |
| Queue | Redis + Bull (`QUEUE_DRIVER=sync` works without Redis) |
| Auth | Opaque API tokens (`@adonisjs/auth`) |
| Files | Private local disk for resumes (`STORAGE_DRIVER=local`; S3-ready) |

**Design language:** Navy, teal, and white. Prefer existing shared components (`ListingCard`, `StatusBadge`, `LoadingState`, `EmptyState`, form patterns).

---

## 2. Monorepo layout

```
Job-Portal/
├── frontend/                 # Vue 3 SPA (Vite)
│   └── src/
│       ├── api/              # Axios clients (auth, listings, candidate, recruiter, admin, reports, portfolios)
│       ├── components/       # Shared UI
│       ├── layouts/          # Public, Candidate, Recruiter, Admin shells
│       ├── router/           # Vue Router
│       ├── stores/           # Pinia: auth, savedListings, matchScores, ui
│       ├── utils/            # recentlyViewed, listingFormat, match helpers, errors
│       ├── types/            # Shared TypeScript types
│       └── views/            # Page views by role/area
└── backend/                  # AdonisJS 5 API
    ├── app/
    │   ├── Controllers/Http/
    │   ├── Services/         # Business logic (preferred over fat controllers)
    │   ├── Models/
    │   ├── Middleware/       # auth, role, companyMember
    │   ├── Helpers/          # serializers, matchScore, status transitions, urls, slug
    │   └── Validators/
    ├── database/
    │   ├── migrations/       # Timestamped Lucid migrations
    │   └── seeders/
    ├── start/
    │   ├── routes.ts         # All API routes under /api/v1
    │   ├── kernel.ts
    │   ├── bull.ts
    │   └── scheduler.ts      # Listing expiry jobs
    └── tests/functional/     # Japa functional tests
```

---

## 3. Roles and auth

| Role | Access |
|------|--------|
| `candidate` | Profile, resumes, apply, saved listings, match scores, portfolio |
| `recruiter` | Company (via membership), listings, applicants, team, interviews API |
| `admin` | Verify companies, users, reports, audit logs, moderate listings |

- Middleware: `auth`, `role:candidate|recruiter|admin`, `companyMember` (recruiter company-scoped routes).
- Frontend: token in `localStorage`; Pinia `auth` store; route `meta.role` / `meta.guest`.
- Company membership roles: `owner` | `admin` | `recruiter` on `company_members`.

---

## 4. Core domain model (MySQL)

Key tables (migrations under `backend/database/migrations/`):

| Table | Purpose |
|-------|---------|
| `users` | Auth; `role`, `status` (`active`/`suspended`) |
| `candidate_profiles` | Profile + portfolio fields (`portfolio_slug`, `portfolio_visibility`, social/photo URLs) |
| `educations`, `experiences`, `projects`, `candidate_skills`, `resumes` | Candidate data |
| `companies` | Employer org; `verification_status` (`pending`/`verified`/`rejected`), review fields |
| `company_members` | Recruiter ↔ company |
| `listings` | Unified **jobs and internships** (`type`); lifecycle `draft`/`published`/`paused`/`closed`/`expired`/`archived`; `apply_deadline`, salary/stipend, `location_type` |
| `listing_skills` | Flat skill pivot (no required/preferred column) |
| `applications` | Candidate applications + status pipeline |
| `application_status_histories` | Append-only status history |
| `saved_listings` | Candidate bookmarks |
| `interviews` | Recruiter interview records (API exists; little UI) |
| `reports` | Abuse reports on `listing`/`company`; statuses `open`/`under_review`/`resolved`/`dismissed` |
| `audit_logs` | Admin/system audit trail |
| `skills` | Shared skill catalog |

**Important conventions:**
- Listings are one model with `type: 'job' | 'internship'`.
- Public listing deadlines use `apply_deadline` (serialized as `expiresAt` / `applyDeadline`).
- Do not store resumes, phones, or emails on public portfolio payloads.

---

## 5. API map (prefix `/api/v1`)

### Public
- `GET /health`
- `GET /jobs`, `GET /jobs/:slug`
- `GET /internships`, `GET /internships/:slug`
- `GET /listings/batch?ids=`
- `GET /skills`
- `GET /companies`, `GET /companies/:slug` (slug returns company + active published listings)
- `GET /portfolios/:slug` (public portfolios only)

### Auth
- `POST /auth/register/candidate`, `POST /auth/register/recruiter`
- `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`

### Reports (authenticated)
- `POST /reports` — body: `targetType` (`listing`|`company`), `targetId`, `reason`, optional `description`

### Candidate (`auth` + `role:candidate`)
- Profile: `GET/PATCH /candidate/profile`, `GET /candidate/profile/completion`
- CRUD: educations, experiences, projects; `PUT /candidate/skills`
- Resumes: list/upload/delete/download
- Apply / applications / withdraw
- Saved listings
- `GET /candidate/match-scores?ids=&breakdown=`

### Recruiter (`auth` + `role:recruiter`; most routes need `companyMember`)
- Company create/get/update; `POST /recruiter/company/verification-request`
- Members invite/update/remove
- Listings CRUD + publish/pause/resume/close
- Listing applications; `PATCH /recruiter/applications/:id/status`
- Interviews CRUD; candidate discover `GET /recruiter/candidates`

### Admin (`auth` + `role:admin`)
- Companies list/verify
- Reports list/update + summary
- Users list/status
- Audit logs
- `PATCH /admin/listings/:id/moderate`

---

## 6. Frontend routes (high level)

| Area | Paths |
|------|--------|
| Public | `/`, `/jobs`, `/jobs/:slug`, `/internships`, `/internships/:slug`, `/companies/:slug`, `/portfolios/:slug`, `/recently-viewed`, auth |
| Candidate | `/candidate`, `/profile`, `/portfolio`, `/resumes`, `/applications`, `/saved` |
| Recruiter | `/recruiter`, `/company`, `/team`, `/listings`, applicants |
| Admin | `/admin`, `/companies`, `/users`, `/reports`, `/audit` |

Notable components: `ListingCard`, `ListingDetailPanel`, `ListingSearchPanel`, `ShareListingButton`, `SaveListingButton`, `MatchScoreBadge`, `MatchScorePanel`, `ReportButton`/`ReportModal`, `ProfileCompletionMeter`.

---

## 7. Features already built (summary)

### Candidate
- Register/login, profile + completion meter
- Education/experience/skills APIs (profile UI is basic)
- Multiple resumes (upload/list/delete/download; primary flag exists but weak UX)
- Apply, list applications, withdraw
- Saved/bookmarked listings
- Recently viewed (localStorage, max 20) + “Recently viewed” badge on cards
- Match score 0–100 (skills 55% / experience 25% / location 20%) on cards + detail breakdown
- Public portfolio (slug, public/private, photo URL, GitHub/LinkedIn/website, projects with tech/demo/github/image)
- Report listing/company

### Recruiter
- Company profile create/edit
- Company verification request lifecycle (pending/verified/rejected); material edits reset verified → pending
- Team management (invite/remove)
- Listing lifecycle publish/pause/resume/close/expire
- View applicants; change status (UI limited vs full pipeline)
- Discover searchable candidates
- Interviews API (limited UI)

### Public / listings
- Advanced search/filters: search, location, work mode (remote/hybrid/onsite), experience, salary/stipend, paid, posted within, sort
- Share listing (Web Share API + copy link)
- Company public page with verification badge + open roles
- Verified badge on listing cards when company verified

### Admin
- Company verification queue (approve/reject with notes)
- User suspend/activate
- Reports moderation (under review / resolve / dismiss; close listing; reject company)
- Audit log viewer

---

## 8. Feature audit snapshot (static)

Statuses from a static code audit (not full runtime QA):

| Status | Examples |
|--------|----------|
| **Implemented** | Withdraw application; team management; report review; salary/stipend filters; remote/hybrid filters; audit logs |
| **Partial** | Multiple resumes (no set-default UX); application tracking UI thin; status history stored but little UI; match score without “for you” feed; portfolio without featured/order; applicant pipeline UI incomplete; shortlist status without UI; plain textarea (not rich editor); flat skills (no preferred); admin dashboard is a hub only; user mgmt basic; verification without expiry renewal |
| **Missing** | Resume in-browser preview; recruiter activity history; screening questions; related jobs API; RBAC beyond static roles; API rate limiting |

**Overlaps to respect (do not duplicate):**
- Application Tracking vs History → same `applications` + `application_status_histories`
- Audit Logs vs Admin Action History → one `audit_logs` table; filter if needed
- Shortlisting → prefer pipeline status `shortlisted` unless a separate bookmark is required

**Suggested small next features:** (1) set default resume + attach on apply, (2) status history timeline UI, (3) rate limiting on login/report/apply.

---

## 9. Business rules worth knowing

1. **Listings:** Unified job/internship model; public lists only published, non-deleted, deadline OK.
2. **Company verification:** Recruiters cannot set status; admins approve/reject pending only; reject requires notes; verified company material edits → pending again.
3. **Reports:** Never auto-suspend on submit; duplicate open reports per user+target blocked.
4. **Match score:** Missing candidate data does not count as a match; insufficient profile → `score: null`.
5. **Portfolio:** Private by default; public GET must not expose phone, email, or resumes.
6. **Applications:** Status transitions enforced in `backend/app/Helpers/status.ts`.

---

## 10. Local setup

### Prerequisites
- Node.js 20+
- MySQL 8 (`backend/.env`: typically `localhost:3306`, user `root`, password `root`, DB `job_portal`)
- Redis optional (`QUEUE_DRIVER=sync` by default)

### Backend

```bash
cd backend
cp .env.example .env   # set MYSQL_* and APP_KEY
npm install
node ace migration:run
node ace db:seed       # optional demo data
npm run dev            # http://localhost:3335
```

### Frontend

```bash
cd frontend
npm install
# ensure VITE API base points at http://localhost:3335 (see env / api client)
npm run dev            # http://localhost:5174
```

### Tests (backend)

```bash
cd backend
node ace test
# example: node ace test --files="tests/functional/match_score.spec.ts"
```

CORS allows `http://localhost:5174` by default.

---

## 11. Coding conventions (for AI changes)

- **Composition API** for Vue; TypeScript throughout.
- Prefer **async/await**; follow existing semicolon/style in each file (do not mass-reformat).
- Put business logic in **Services**; controllers stay thin.
- Reuse **serializers** in `backend/app/Helpers/serializers.ts`.
- Frontend errors via `getApiErrorMessage`; toasts via `vue-toastification`.
- Keep changes **small and focused**; no unrelated refactors.
- New migrations only when schema cannot support the feature.
- AuthZ must be enforced on the **backend**, not only the UI.

---

## 12. Key file index

| Concern | Location |
|---------|----------|
| Routes | `backend/start/routes.ts` |
| Listing search/lifecycle | `backend/app/Services/ListingService.ts` |
| Applications/pipeline | `backend/app/Services/ApplicationService.ts`, `Helpers/status.ts` |
| Match score | `backend/app/Helpers/matchScore.ts`, `Services/MatchScoreService.ts` |
| Company verify | `backend/app/Services/CompanyService.ts` |
| Reports | `backend/app/Services/ReportService.ts` |
| Portfolio public | `PublicPortfoliosController`, `serializePublicPortfolio` |
| Recently viewed | `frontend/src/utils/recentlyViewed.ts` |
| Listing UI | `ListingCard.vue`, `ListingDetailPanel.vue`, `ListingSearchPanel.vue` |

---

## 13. Root Scripts, Build, & Production Checklist

- **Node.js**: `>=20` (see `.nvmrc`)
- **Root commands** (from repository root):
  - `npm run dev:backend` — start AdonisJS API (`http://localhost:3335`)
  - `npm run dev:frontend` — start Vite dev server (`http://localhost:5174`)
  - `npm run build` — production build for both `backend` (`node ace build --production`) and `frontend` (`vue-tsc --build` + `vite build`)
  - `npm run test` — run backend functional tests (`node ace test`) and frontend unit tests (`vitest --run`)
  - `npm run lint:frontend` — run `oxlint` and `eslint`
  - `npm run typecheck:backend` / `npm run typecheck:frontend` — run TypeScript checks

### Production Deployment Checklist
1. Set `NODE_ENV=production`, a strong `APP_KEY`, MySQL credentials, Redis credentials (if `QUEUE_DRIVER=redis`), and exact `CORS_ORIGIN` in `backend/.env`.
2. Run database migrations: `cd backend && node ace migration:run --force`.
3. Build backend (`npm run build:backend`) and start with `cd backend/build && npm ci --production && node server.js`.
4. Build frontend (`npm run build:frontend`) with `VITE_API_URL` pointing to the production API and serve `frontend/dist/`.
5. Verify `GET /api/v1/health` returns `200 { "status": "ok" }` with security headers.

---

## 14. Out of scope / not built

- AI-powered matching (paid external LLM APIs)
- Full WYSIWYG rich-text editor (safe Markdown subset is used)
- Real-time payment gateway webhook checkout (plan/trial entitlement management is built)
- Fine-grained custom RBAC UI builder (role + permission checks are code-defined)

---

*Last updated for AI context: portfolio, reports, match scores, company verification, share/recently-viewed, listing filters, and static feature audit included.*
