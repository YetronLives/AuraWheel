# Campaura Staff Dashboard — Build Spec (Web)

> Handoff document for the agent/team building the **Campaura Staff Dashboard** as a
> **separate web repository**. The dashboard is the supervisory + analytics surface for
> residence-life staff (RA / CA / CC / admin). It shares the existing Supabase backend
> with the Campaura mobile app — it does **not** get its own database.
>
> Mobile field tools (duty log, incident quick-report, maintenance, recognition) are being
> built into the mobile app and are **out of scope** for this repo, except where the
> dashboard reads/approves the data they produce (noted per feature).

---

## 1. Product context

Campaura (formerly AuraWheel) is a residence-life platform with lighter student wellbeing features. The **mobile app** (React Native / Expo)
is what students and front-line staff use day to day. This **web dashboard** is for the work that is
data-heavy, supervisory, or administrative and is painful on a phone:

- Campus / community analytics and wellness trends
- Supervisor (CC) oversight of their RAs/CAs and aggregated engagement
- Reviewing & managing the concern/incident queue (case management)
- Announcement authoring, targeting, scheduling, and read-receipt analytics
- Program/event approvals and budget tracking
- Wellness pulse-survey creation and the at-risk triage queue

It must be **multi-tenant by school** from day one — Campaura is sold to housing
organizations, so every query is scoped to a school (and usually a campus). Do **not** hardcode
Kennesaw State; treat `school` + `campus` as tenant dimensions.

---

## 2. Role model (already in the DB)

Hierarchy: `student < CA = RA (peer staff) < CC (supervisor) < admin (campus-wide)`.

| Role  | Meaning | Dashboard access |
|-------|---------|------------------|
| `student` | Resident | None (mobile only) |
| `ra` | Resident Assistant — peer staff scoped to linked residents | Own community views |
| `ca` | Community Assistant — peer of RA | Own community views |
| `cc` | Community Coordinator — supervises RAs/CAs | Team + community oversight |
| `admin` | Campus/school-wide | Everything in their school |

`user_role` enum = `('student','admin','ra','ca','cc')`.

**Resident → staff linking is referral-based today:** each staff member has a
`users.ra_referral_code`; residents redeem it which sets `users.assigned_ra_id`. All RA-scoped
visibility flows from `assigned_ra_id` (not `ra_assignments` hall/floor data). The dashboard's
CC/team features will need a **supervisor → staff mapping** that does not exist yet (see §6 and §9).

---

## 3. Tech stack (recommended)

Pick what the team prefers, but this pairs cleanly with the existing backend:

- **Next.js (App Router) + TypeScript** + **Tailwind CSS** (mirror the mobile design tokens in §8).
- **@supabase/supabase-js** + **@supabase/ssr** for auth/session on the server.
- **TanStack Query** for data fetching/caching; **Recharts** (or Visx) for charts.
- **Zod** for input validation; **react-hook-form** for forms.
- Deploy on Vercel; environment via `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  and a server-only `SUPABASE_SERVICE_ROLE_KEY` for admin/aggregate jobs only (never shipped to client).

**Auth:** Supabase Auth (same project). On login, read the user's row from `public.users`; gate the
entire app on `role IN ('ra','ca','cc','admin')`. Use RLS for per-row security; use the service-role
key **only** in server actions/route handlers for cross-resident aggregates that RLS would otherwise
block (and always re-check the caller's role + school server-side before using it).

---

## 4. Shared Supabase backend (read this before coding)

The schema is defined only by the numbered migrations in `mobile/supabase/migrations/` (applied with
the Supabase CLI: `supabase db push`). The dashboard repo should **not** redefine tables; coordinate
any new tables/columns as new numbered migrations in that same folder (or a shared db package).
Generate TypeScript types from the live schema with `supabase gen types typescript --linked`.

### 4.1 Key tables

| Table | Purpose / key columns |
|-------|-----------------------|
| `users` | `id, email, name, role, school, campus, residence_hall, residence_hall_id, floor, room_number, assigned_ra_id, ra_referral_code` |
| `user_preferences` | per-user settings (`dark_mode`, `goals[]`, reminder config) |
| `mood_logs` | `user_id, primary_emotion, secondary_emotion, intensity (1-5), notes, logged_at` |
| `wellness_metrics` | 7 sub-scores (mood/sleep/social/energy/focus/stress/balance), `recorded_at` |
| `daily_mood_summary` / `weekly_` / `monthly_` / `yearly_mood_summary` | server-computed aggregates per user; **use these for trend charts** rather than raw `mood_logs` |
| `residence_halls` | `school, campus, name, total_floors, lat/lng` |
| `ra_assignments` | `ra_id, residence_hall_id, floor` (set on staff invite redemption) |
| `ra_invite_codes` | `code, residence_hall_id, floor, role, created_by, used_by, expires_at, used_at` — **admin-issued staff onboarding** |
| `campus_places` | map POIs: `school, campus, name, category, lat/lng, is_active` |
| `campus_resources` | help resources: `school, campus, title, category, phone/url/email, is_emergency` |
| `events` | `created_by, title, starts_at, ends_at, place_id, capacity, target_audience, target_campus, target_residence_hall_id, image_url` |
| `event_rsvps` | `(event_id, user_id), status` |
| `announcements` | `created_by, title, content, target_audience, target_campus, target_residence_hall` |
| `resident_flags` | concern/at-risk queue: `resident_id, ra_id, source, severity, status, note, created_at, resolved_at` |
| `ra_notes` | private staff check-in notes per resident |
| `study_groups` / `group_members` / `group_chats` | community groups |

### 4.2 Mobile-built staff tables (dashboard reads/approves these)

These are being added now via mobile migration `0006` (duty/rounds/maintenance/recognition). The
dashboard should surface them for supervisors but their write paths live in mobile:

- `duty_shifts` — scheduled + actual staff duty (`staff_id, residence_hall_id, scheduled_start/end, started_at, ended_at, status, notes`)
- `rounds_log` — rounds entries during a shift (`duty_shift_id, staff_id, place_id, location_text, note, status`)
- `maintenance_requests` — work orders (`reported_by, place_id, residence_hall_id, category, title, description, priority, status`)
- `recognitions` — shout-outs (`from_user, to_user, to_name, message, category, is_public`)

> Confirm the final column names against `0006_staff_field_tools.sql` before integrating.

### 4.3 RLS helper functions (already defined)

- `is_admin()` → caller role = `admin`
- `is_admin_or_ra()` → caller role in `('admin','ra','ca','cc')` (name is legacy; = "any staff")
- `is_supervisor()` → caller role in `('admin','cc')` — **defined but no policies use it yet**
- `is_ra_for_resident(resident_id)` → resident's `assigned_ra_id = auth.uid()`

### 4.4 RPCs

- `redeem_ra_code(p_code)` — staff redeem an invite code (sets role, hall assignment, generates referral code)
- `redeem_resident_referral(p_code)` — resident links to a staff member's code
- `generate_ra_referral_code()` / `ensure_ra_referral_code()` (trigger) — staff get codes automatically

---

## 5. Existing mobile "admin" screens to absorb

These exist in the mobile app today and are **partly mock**. The dashboard should become the real,
authoritative version of each; the mobile copies can later be slimmed to field-only essentials.

| Mobile screen | State today | Dashboard replacement |
|---|---|---|
| `AdminDashboardScreen` | hub menu; **hardcoded** quick stats | Real role-aware landing dashboard (§6.1) |
| `AdminAnalyticsScreen` | **mock data only** | Real campus analytics (§6.2) |
| `AdminAnnouncementsScreen` | basic compose/send | Full announcement manager + read receipts (§6.4) |
| `AdminGroupsScreen` | create groups; mock requests | Group management + approval queue (§6.6) |
| `RAMonitorScreen` | live flags + resident notes | Case-management view of `resident_flags` (§6.3) |
| `RAStatsScreen` | live per-RA community stats | Folded into analytics + team views (§6.2/§6.5) |

---

## 6. Features to build (dashboard)

Each feature lists: who sees it, data sources, and acceptance criteria. Everything is **school-scoped**;
CC/RA/CA are additionally **community-scoped**; admin sees their whole school.

### 6.1 Role-aware landing dashboard
- **Who:** all staff. Layout adapts by role.
- **RA/CA:** my open concerns count, my residents count, 14-day mood trend for my residents, upcoming duty shifts, recent recognitions.
- **CC:** above, aggregated across my team + a team roster widget + approvals waiting on me.
- **Admin:** school-wide KPIs (active users, mood logs today, avg wellness, open high-severity flags), campus switcher.
- **Data:** `*_mood_summary`, `resident_flags`, `users`, `duty_shifts`, `events`.
- **Done when:** no hardcoded numbers; every tile is a live query; empty/loading/error states handled.

### 6.2 Campus / community analytics
- **Who:** CC (their community), admin (school/campus).
- **Charts:** mood-score trend over time, emotion distribution, engagement (check-ins/active users), wellness sub-score breakdown, flag volume by severity/source over time, event attendance.
- **Data:** `daily/weekly/monthly/yearly_mood_summary` (preferred), `mood_logs`, `wellness_metrics`, `resident_flags`, `event_rsvps`. Use **aggregates only — never expose individual student PII** in analytics; enforce a minimum cohort size (e.g. hide buckets with < 5 students).
- **Done when:** filterable by campus + date range; respects min-cohort privacy floor.

### 6.3 Concern / incident case management
- **Who:** RA/CA (their residents), CC (team), admin (school).
- **View:** queue of `resident_flags` with filters (status, severity, source, date); detail drawer with resident context, linked `ra_notes`, and status transitions `open → acknowledged → resolved` (write `resolved_at`).
- **Data:** `resident_flags` (+ join `users` for resident, RLS already scopes). Mobile creates flags; dashboard triages.
- **Done when:** status changes persist; assignment to a staff member supported; audit of who resolved.

### 6.4 Announcement manager + read receipts
- **Who:** RA/CA/CC/admin (targeting scoped to their reach).
- **Compose:** title, body, audience targeting (`all | campus | residence_hall | floor | group`), optional schedule/send time.
- **Read receipts:** see who has seen each announcement and a read-rate %.
- **Blockers to resolve (see §9):**
  1. **RLS bug:** `announcements` manage policy still allows only `role IN ('admin','ra')`. CA/CC are blocked from writing despite UI access — needs a migration to use `is_admin_or_ra()`.
  2. **No read-receipt table exists** — needs a new `announcement_reads (announcement_id, user_id, read_at)` table + RLS + mobile writes a row when a student opens the feed.
  3. Scheduling needs a `scheduled_for TIMESTAMPTZ` column + a worker (cron / Supabase scheduled function).
- **Done when:** CA/CC can publish within their scope; read-rate visible; scheduled sends fire.

### 6.5 CC supervisor: team roster + aggregated engagement
- **Who:** CC, admin.
- **View:** roster of the RAs/CAs the CC supervises, each with their resident count, open flags, last-active, recent rounds/duty. Drill into a single staff member's community stats.
- **Blocker (see §9):** there is **no supervisor→staff mapping** today. Needs a `staff_teams` / `supervisor_id` model + `is_supervisor`-scoped RLS. Until then, scope CC to `school`+`campus` as an interim.
- **Done when:** CC sees only their team; admin sees all teams; engagement tiles are live.

### 6.6 Program / event approvals + budget
- **Who:** RA/CA submit (mobile or web), CC/admin approve.
- **View:** event pipeline (proposed → approved → completed) with attendance (`event_rsvps`) and a budget field per event (request vs spent).
- **Blocker:** `events` has no `status`/budget/approval columns — needs migration (`status`, `budget_requested`, `budget_spent`, `approved_by`, `approved_at`).
- **Done when:** approval workflow persists; attendance + budget roll up into analytics.

### 6.7 Wellness pulse surveys + at-risk triage
- **Who:** CC/admin author surveys + see results; RA/CA see at-risk triage for their residents.
- **Pulse surveys:** create short check-in surveys, target an audience, students answer in mobile; dashboard shows aggregate results.
- **At-risk triage:** ranked queue derived from mood trends (declining `mood_score`, low `intensity` streaks, high-severity flags) → prioritized list to act on.
- **Blocker:** needs new tables (`pulse_surveys`, `pulse_questions`, `pulse_responses`) + mobile response UI. Triage can be built first from existing `resident_flags` + `*_mood_summary`.
- **Done when:** triage queue ranks residents by risk signals (respecting RLS scope); survey aggregates render.

---

## 7. Data access patterns

- **Per-row security → RLS.** Authenticate as the staff user; let `is_admin() / is_admin_or_ra() / is_ra_for_resident()` do the filtering. This is the default and safest path.
- **Cross-resident aggregates** that RLS would block (e.g. admin school-wide rollups) → run in a **server action/route handler** with the service-role key, after verifying the caller's `role` and `school` server-side. Never expose service-role to the browser.
- **Always filter by `school`** (and usually `campus`) in every query — multi-tenant.
- **Privacy floor:** analytics must aggregate; suppress any bucket below a minimum cohort size and never render an individual student's mood data in a "campus analytics" context.

---

## 8. Design system (mirror the mobile app)

Tokens live in `mobile/src/constants/colors.ts` and `theme.ts`. Re-create as Tailwind theme:
- Light + dark themes (`lightTheme` / `darkTheme`), gradient accents, `colors` palette (purple accent, semantic green/orange/red/yellow).
- Spacing/radius/font scales in `theme.ts` (`spacing`, `borderRadius`, `fontSize`, `fontWeight`, `shadows`).
- Icons: **lucide** (`lucide-react` on web) to match the mobile `lucide-react-native` set.
- Card-based layout, rounded corners, soft shadows; calm wellness aesthetic.

---

## 9. Backend changes required (coordinate as new migrations)

These are needed for the dashboard and should land as numbered migrations in
`mobile/supabase/migrations/` (next free numbers after `0006`):

1. **Fix announcements RLS** → replace `role IN ('admin','ra')` manage policy with `is_admin_or_ra()` (and add `WITH CHECK`).
2. **`announcement_reads`** table (`announcement_id, user_id, read_at`, PK `(announcement_id,user_id)`) + RLS (user manages own; staff read aggregate within scope) + mobile write on open.
3. **Announcement scheduling** → `announcements.scheduled_for TIMESTAMPTZ` + a scheduled job to publish.
4. **Supervisor mapping** → `staff_teams` (or `users.supervisor_id`) + `is_supervisor`-scoped RLS so CC sees their team's residents/flags.
5. **Event approvals/budget** → `events.status`, `budget_requested`, `budget_spent`, `approved_by`, `approved_at`.
6. **Pulse surveys** → `pulse_surveys`, `pulse_questions`, `pulse_responses` (+ RLS) for §6.7.

> Each enum change must be applied in its own transaction before being used (Postgres restriction) —
> see `mobile/supabase/migrations/0004_add_ca_cc_roles.sql` for the pattern.

---

## 10. Open questions for product

- Is the supervisor→staff relationship per **residence hall**, per **campus area**, or an explicit roster? (Determines §6.5 + migration #4.)
- For multi-school tenancy, is there one Supabase project for all tenants (school-scoped rows) or a project per tenant? This spec assumes **one project, school-scoped rows**.
- Minimum cohort size for analytics privacy floor (default assumed: 5).
- Should announcement scheduling + pulse surveys be in v1 or fast-follow?

---

## 11. Suggested build order

1. Auth + role gating + school/campus tenant scoping + app shell/design system.
2. Role-aware landing dashboard (§6.1) with live tiles.
3. Concern/incident case management (§6.3) — pure RLS, no new tables.
4. Campus analytics (§6.2) — read summaries, privacy floor.
5. Announcement manager (§6.4) — ship after RLS fix; read receipts after table migration.
6. CC team views (§6.5) — after supervisor-mapping migration.
7. Event approvals/budget (§6.6) + wellness pulse/triage (§6.7).
