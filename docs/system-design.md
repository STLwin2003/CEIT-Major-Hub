# CEIT Major Hub — Phase 2 System Design

**Status:** Proposed design for review  
**Scope:** System architecture, data model, API boundaries, user flows, UI structure, and security plan. This document does not create application code or production database changes.

## 1. Design goals and assumptions

The system serves students, teachers, and administrators of the CEIT major at Pathein Technological University. It centralizes academic identity, shirt collection campaigns, student design competitions, voting, and community communication.

The design assumes Supabase Auth is the identity provider and Supabase-hosted PostgreSQL is the authoritative application database. A Node.js and TypeScript Express API is the only application interface for sensitive operations. Supabase Storage holds design uploads in a private bucket. Deployment-specific settings, such as the exact production domains and institutional email policy, remain to be decided before deployment.

## 2. System architecture

**Backend stack decision:** Node.js 20+, TypeScript, Express 5, Zod request/environment validation, `jose` for Supabase JWT verification, the Supabase JavaScript client for server-side Storage operations, and Prisma ORM with Prisma Migrate for PostgreSQL access and schema history. Express is selected for a small, explicit REST API surface; domain logic remains in services rather than route handlers. Prisma provides typed database access and versioned migrations compatible with Supabase PostgreSQL.


```mermaid
flowchart LR
  U[Student / Teacher / Administrator] --> FE[React + Vite + TypeScript]
  FE -->|REST + Supabase access token| API[Node.js + TypeScript Express API]
  FE -->|Supabase Auth SDK: sign-in, refresh, sign-out| AUTH[Supabase Auth]
  API -->|Verify JWT; trusted user lookup| AUTH
  API -->|Prisma over TLS| DB[(Supabase PostgreSQL)]
  API -->|Server-side object operations / signed URLs| STORAGE[Private Supabase Storage]
  DB -.->|RLS for Supabase API access| AUTH
```

The browser uses Supabase Auth for session lifecycle and sends its access token to the Node.js API. The API verifies signature, issuer, audience, and expiry with `jose` and the Supabase project's JWKS endpoint, then resolves the account and role from application records. Configure an asymmetric Supabase JWT signing key for this verification path. User-supplied role claims and client-side route guards are never authorization sources.

The Express API owns business workflows and data access. Prisma uses a dedicated, least-privilege server database credential over TLS. The runtime role must not be a Supabase service-role key and should not have schema-owner or migration privileges. Prisma migrations use a separate migration credential in controlled deployment jobs. The Supabase service-role key, if needed for server-side Storage administration, stays in backend secrets and is never sent to the browser. The precise PostgreSQL grants and connection mode must be validated in a Supabase staging project before production.

## 3. Data model and ERD

Auth identities are created by Supabase Auth. `users.auth_user_id` references the Auth UUID logically; hosted Auth schema foreign-key coupling should be used only if the team deliberately accepts that operational dependency. Students and teachers have separate profile records linked one-to-one to `users`.

```mermaid
erDiagram
  USERS ||--o| STUDENTS : has
  USERS ||--o| TEACHERS : has
  CLASSES ||--o{ STUDENTS : groups
  ACADEMIC_YEARS ||--o{ STUDENTS : enrolls
  IMPORT_BATCHES ||--o{ STUDENTS : imports
  STUDENTS ||--o{ ACTIVATION_CREDENTIALS : receives
  SHIRT_CAMPAIGNS ||--o{ SHIRT_OPTIONS : offers
  SHIRT_CAMPAIGNS ||--o{ SHIRT_SUBMISSIONS : accepts
  USERS ||--o{ SHIRT_SUBMISSIONS : makes
  SHIRT_SUBMISSIONS ||--|{ SHIRT_SUBMISSION_ITEMS : contains
  SHIRT_OPTIONS ||--o{ SHIRT_SUBMISSION_ITEMS : selects
  COMPETITIONS ||--o{ DESIGNS : includes
  STUDENTS ||--o{ DESIGNS : submits
  COMPETITIONS ||--o{ VOTES : receives
  USERS ||--o{ VOTES : casts
  DESIGNS ||--o{ VOTES : targets
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ AUDIT_LOGS : performs

  USERS {
    uuid id PK
    uuid auth_user_id UK
    string role
    string display_name
    boolean is_active
    timestamptz created_at
    timestamptz updated_at
  }
  STUDENTS {
    uuid id PK
    uuid user_id FK
    string roll_no UK
    uuid class_id FK
    uuid academic_year_id FK
    uuid import_batch_id FK
    string gender
  }
  TEACHERS {
    uuid id PK
    uuid user_id FK
    string staff_identifier UK
    string department
  }
  CLASSES {
    uuid id PK
    string name
    uuid academic_year_id FK
  }
  ACADEMIC_YEARS {
    uuid id PK
    string name UK
    date starts_on
    date ends_on
  }
  IMPORT_BATCHES {
    uuid id PK
    uuid created_by_user_id FK
    string source_filename
    string status
    jsonb summary
    timestamptz created_at
  }
  ACTIVATION_CREDENTIALS {
    uuid id PK
    uuid student_id FK
    string token_hash UK
    timestamptz expires_at
    timestamptz consumed_at
  }
  SHIRT_CAMPAIGNS {
    uuid id PK
    string name
    timestamptz opens_at
    timestamptz closes_at
    string status
    boolean quantity_allowed
  }
  SHIRT_OPTIONS {
    uuid id PK
    uuid campaign_id FK
    string type
    string style
    string size
    string colour
    numeric price
    integer max_quantity
  }
  SHIRT_SUBMISSIONS {
    uuid id PK
    uuid campaign_id FK
    uuid user_id FK
    timestamptz submitted_at
    timestamptz updated_at
  }
  SHIRT_SUBMISSION_ITEMS {
    uuid id PK
    uuid submission_id FK
    uuid shirt_option_id FK
    integer quantity
  }
  COMPETITIONS {
    uuid id PK
    string title
    timestamptz submissions_open_at
    timestamptz submissions_close_at
    timestamptz voting_open_at
    timestamptz voting_close_at
    integer max_submissions_per_student
    string status
    timestamptz results_published_at
  }
  DESIGNS {
    uuid id PK
    uuid competition_id FK
    uuid student_id FK
    string title
    text description
    string storage_path
    string status
    text moderator_feedback
    timestamptz submitted_at
  }
  VOTES {
    uuid id PK
    uuid competition_id FK
    uuid voter_user_id FK
    uuid design_id FK
    timestamptz created_at
  }
  ANNOUNCEMENTS {
    uuid id PK
    uuid author_user_id FK
    string title
    text body
    string status
    timestamptz publish_at
    timestamptz archived_at
  }
  NOTIFICATIONS {
    uuid id PK
    uuid user_id FK
    string type
    jsonb payload
    timestamptz read_at
    timestamptz created_at
  }
  AUDIT_LOGS {
    uuid id PK
    uuid actor_user_id FK
    string action
    string entity_type
    uuid entity_id
    jsonb metadata
    timestamptz created_at
  }
  SYSTEM_SETTINGS {
    string key PK
    jsonb value
    uuid updated_by_user_id FK
    timestamptz updated_at
  }
```

### Constraints and indexes

- `users.auth_user_id` is unique; role is constrained to `student`, `teacher`, or `administrator`.
- Student roll number is unique and immutable through student-facing APIs. A student profile has one user, and each user has at most one student or teacher profile.
- Class and academic year are explicitly selected during import. Class records belong to an academic year; student enrollment references both and must be checked for consistency by application logic or a database constraint/trigger.
- Shirt submission is unique on `(campaign_id, user_id)`. Items reference options in that same campaign; enforce via composite key/constraint or transactional application validation plus database design. Quantity must be positive.
- Design count per student and competition is checked transactionally; a database trigger can enforce the configured maximum if race resistance is required. Storage paths are unique.
- Vote has unique `(competition_id, voter_user_id)`, and design must belong to the same competition as the vote. Enforce with composite foreign keys where practical. Self-vote, approval, eligibility, and time-window checks are transactional backend rules; database constraints/triggers can reinforce state consistency.
- Index foreign keys and common filters: student roll/class/year, campaign and competition status/date, designs by competition/status, votes by competition/design, announcements by publication time, notifications by user/read/time, and audit logs by actor/entity/time.
- Use UTC `timestamptz`, restrictive deletes for historical records, and soft deactivation/archive for users and campaigns. Audit records are append-only to application roles.
- `import_batches` should retain counts and safe error summaries. Avoid retaining entire uploaded CSV contents after processing unless a documented operational need and retention policy justify it.

The ERD is an initial logical model. Before migrations, review whether a shirt submission needs multiple line items or exactly one selection, the policy for class changes across years, and which teacher identifier is authoritative.

## 4. REST API outline

All routes use `/api/v1`. Protected endpoints require a valid Supabase bearer token. Responses use standard JSON objects, pagination (`items`, `total`, `limit`, `offset`), and consistent error shape `{ "error": { "code": "...", "message": "...", "details": [] } }`. Mutations validate request schemas, enforce authorization in Express middleware and services, and write audit events for sensitive actions.

| Domain | Initial routes | Access |
|---|---|---|
| Auth/profile | `GET /me`, `PATCH /me`, `POST /activation/complete`, `POST /password-reset/request` | Authenticated profile; activation/reset public but rate-limited and non-enumerating |
| Students/imports | `GET/POST /students`, `GET/PATCH /students/{id}`, `POST /imports/students/preview`, `POST /imports/students/confirm`, `GET /imports`, `GET /imports/{id}/errors` | Administrator; student self-readable profile only |
| Teachers | `GET/POST /teachers`, `GET/PATCH /teachers/{id}`, `POST /teachers/{id}/deactivate` | Administrator; teacher self profile |
| Academic data | CRUD `/classes`, `/academic-years` | Administrator |
| Shirt campaigns | CRUD `/shirt-campaigns`, nested options, `GET /shirt-campaigns/{id}/summary` | Admin management; authenticated participant reads open campaign and options |
| Shirt submissions | `GET/PUT /shirt-campaigns/{id}/my-submission`, `GET /shirt-campaigns/{id}/submissions` | User owns own submission; admin reads filtered report |
| Competitions/designs | CRUD `/competitions`; `POST /competitions/{id}/designs`; `GET /competitions/{id}/designs`; `PATCH /designs/{id}/moderation` | Student submits; authenticated gallery sees approved; admin moderates |
| Voting/results | `POST /competitions/{id}/votes`, `GET /competitions/{id}/my-vote`, `GET /competitions/{id}/results`, `POST /competitions/{id}/results/publish` | Eligible users vote; admin reviews/publishes; results public to authenticated users only after publication |
| Announcements | CRUD `/announcements`, `GET /announcements` | Admin writes; authenticated users read published |
| Notifications | `GET /notifications`, `PATCH /notifications/{id}/read`, `POST /notifications/read-all` | Owner only |
| Audit/settings | `GET /admin/audit-logs`, `GET/PATCH /admin/settings` | Administrator only |

CSV import is a two-step workflow. Preview validates headers and rows without changing official data and returns a short-lived preview identifier plus errors. Confirm references that preview, explicit class/year, and a selected duplicate policy. The initial recommended policy is **skip existing roll numbers and report them**. Updating official data should be a separate explicit operation with a diff preview and confirmation, not part of the default import.

## 5. Core user flows

```mermaid
sequenceDiagram
  actor Admin
  participant UI as Admin UI
  participant API as Node.js API
  participant DB as Supabase PostgreSQL
  Admin->>UI: Upload CSV and choose class/year
  UI->>API: POST preview
  API->>API: Validate columns, rows, duplicates
  API-->>UI: Preview and row-level errors
  Admin->>UI: Confirm import
  UI->>API: POST confirm with preview id
  API->>DB: Transaction: batch + valid student records
  DB-->>API: Commit summary
  API-->>UI: Import result
```

Student activation: student submits roll number and one-time credential; backend applies rate limits, performs a non-enumerating lookup, verifies the hashed unexpired unused credential, and atomically consumes it while creating/linking an Auth identity. Then the student chooses credentials through the Supabase Auth supported flow. Exact identity-creation sequencing and rollback behavior must be tested against the selected Supabase Auth API before implementation.

Shirt campaign: administrator configures campaign and options, opens it, user submits or edits one campaign response while open, and administrator views aggregate counts and filtered export. Gender does not infer size or style.

Design competition: student uploads during the submission window; API validates MIME/type/size and stores the object privately; administrator moderates; approved designs appear in gallery. During the voting window, eligible users cast one vote, with self-voting rejected. Totals stay hidden until close; administrator reviews and publishes results.

## 6. UI structure and wireframe direction

```text
Public: Welcome | Sign in | Activate account | Forgot password
App shell: collapsible sidebar + top bar (breadcrumbs, notifications, theme, profile)
  Student/Teacher: Home, Shirt campaigns, Competitions, Gallery/Vote, Results,
                   Announcements, Notifications, Profile, Settings
  Administrator: Overview, Students, CSV imports, Teachers, Classes/Years,
                 Shirt campaigns/Reports, Competitions/Moderation/Voting/Results,
                 Announcements, Notifications, Audit log, Settings
```

Desktop uses a persistent navigation rail/sidebar and a content area with summary cards, tables, and charts. Mobile uses a compact top bar and accessible drawer or bottom navigation for primary sections. Forms use clear labels, field-level validation, review steps for high-impact actions, and loading/empty/error states. Theme preference is persisted locally; system preference can be an additional mode. Motion is subtle and respects `prefers-reduced-motion`. 3D-style decoration should be lightweight SVG/CSS and must not obscure content or controls.

## 7. Security and RLS plan

- **JWT/authentication:** Verify tokens server-side with a supported JWKS/issuer configuration, validate issuer/audience/expiry, handle key rotation, and avoid logging bearer tokens. Protect activation and password reset against enumeration and brute force.
- **Role authorization:** Resolve active status and role from the application database for each request (with carefully bounded caching only if needed). Deny by default. Frontend role checks are presentation only.
- **Database:** Separate runtime and migration credentials; restrict runtime grants to required schemas/tables/operations. Use TLS and managed secret storage. Never put service-role keys, DB passwords, or private signing material in frontend bundles or source control.
- **RLS:** Enable RLS for tables exposed through Supabase Data APIs. Prefer no direct client access to application tables; grant only required access. Where direct access is needed, policies must scope rows by verified `auth.uid()` and role data held in a trusted source. Do not trust user-editable JWT metadata for roles. Test policies using anon, student, teacher, and administrator sessions. Document that a direct Prisma connection does not inherit Supabase API RLS behavior; database grants and Express authorization protect that path.
- **Storage:** Private bucket; server validates actual content and size, generates unpredictable object paths, associates path with owner/design record, and issues short-lived signed reads only for approved designs. Prevent path traversal and unauthorized overwrite/delete.
- **Imports:** Admin-only preview/confirm, strict CSV parsing and size limits, Unicode-safe names, transactional inserts, duplicate reporting, escaped spreadsheet exports to reduce formula injection, audit records, and retention limits.
- **Voting:** Unique vote constraint, transactionally validate competition window, account eligibility, approved design/competition association, and self-vote rule. Keep live totals out of participant APIs until results policy allows release.
- **Operations:** Restrictive CORS, rate limits for auth/activation/votes, structured logs with sensitive data redacted, audit sensitive admin actions, backup/restore and migration procedures, and least-privilege production configuration.

## 8. Initial repository layout for Phase 3

```text
frontend/                 React/Vite app, route layouts, features, shared UI
backend/src/              Express routes, middleware, schemas, services, database access
backend/prisma/           Prisma schema and versioned migrations
backend/tests/            API integration tests
supabase/                 SQL/RLS documentation and storage setup (no secrets)
docs/                     Architecture, ERD, API/security/deployment documentation
```

Phase 3 establishes frontend/backend development instructions, `.env.example` placeholders, and Prisma configuration. Create the first application schema migration only after the remaining schema-affecting decisions above are reviewed. No production schema should be changed outside Prisma migration history.

## 9. Decisions to confirm before feature schema migrations

1. Confirm skip-and-report as the default duplicate import behavior; any official record update should use a separate reviewed workflow.
2. Confirm whether a shirt response can include multiple shirt options/quantities or exactly one selection per campaign.
3. Confirm student enrollment history expectations when a student changes class or academic year; the current model stores current class/year directly on the student profile.
4. Confirm teacher identity fields (staff ID, institutional email, or another identifier) and whether teachers require institutional email verification.
5. Confirm vote changes remain disabled, as the brief’s default rule recommends.
6. Confirm account activation credential distribution and who issues it (for example, administrator-generated printable codes delivered through an institutional channel).

These are policy choices that affect schema and workflows. The Node.js project foundation can proceed independently; resolve these before implementing the affected domain schemas and workflows. Record any lower-level assumptions in the implementation plan.
