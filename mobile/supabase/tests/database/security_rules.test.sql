-- Tries to break the row-level security rules: self-promotion, cross-school
-- reads, RA access beyond linked residents. Run with `supabase test db`.
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(37);

-- Fixtures: two schools, each with a hall. School A has a student linked to an
-- RA, an unlinked student and an admin; school B has a student and an admin.
INSERT INTO public.schools (id, name, slug, email_domains, is_active) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'Alpha Test University', 'alpha-test', ARRAY['alpha.test'], true),
  ('b0000000-0000-4000-8000-000000000001', 'Beta Test University', 'beta-test', ARRAY['beta.test'], true);
INSERT INTO public.residence_halls (id, school_id, name) VALUES
  ('a0000000-0000-4000-8000-0000000000a1', 'a0000000-0000-4000-8000-000000000001', 'Alpha Hall'),
  ('b0000000-0000-4000-8000-0000000000b1', 'b0000000-0000-4000-8000-000000000001', 'Beta Hall');

INSERT INTO auth.users (id, email, aud, role) VALUES
  ('a0000000-0000-4000-8000-000000000011', 'student@alpha.test', 'authenticated', 'authenticated'),
  ('a0000000-0000-4000-8000-000000000012', 'other@alpha.test', 'authenticated', 'authenticated'),
  ('a0000000-0000-4000-8000-000000000013', 'ra@alpha.test', 'authenticated', 'authenticated'),
  ('a0000000-0000-4000-8000-000000000014', 'admin@alpha.test', 'authenticated', 'authenticated'),
  ('b0000000-0000-4000-8000-000000000021', 'student@beta.test', 'authenticated', 'authenticated'),
  ('b0000000-0000-4000-8000-000000000022', 'admin@beta.test', 'authenticated', 'authenticated');

UPDATE public.users SET role = 'ra' WHERE id = 'a0000000-0000-4000-8000-000000000013';
UPDATE public.users SET role = 'admin' WHERE id IN ('a0000000-0000-4000-8000-000000000014', 'b0000000-0000-4000-8000-000000000022');
UPDATE public.users
SET residence_hall_id = 'a0000000-0000-4000-8000-0000000000a1',
    assigned_ra_id = CASE WHEN id = 'a0000000-0000-4000-8000-000000000011' THEN 'a0000000-0000-4000-8000-000000000013'::uuid END
WHERE id IN ('a0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000012');

INSERT INTO public.mood_logs (user_id, primary_emotion, secondary_emotion, intensity) VALUES
  ('a0000000-0000-4000-8000-000000000011', 'Joy', 'Content', 6),
  ('a0000000-0000-4000-8000-000000000012', 'Joy', 'Content', 5),
  ('b0000000-0000-4000-8000-000000000021', 'Joy', 'Content', 4);
INSERT INTO public.announcements (school_id, title, content, target_audience, created_by) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'Alpha news', 'Hello Alpha', 'all', 'a0000000-0000-4000-8000-000000000014'),
  ('b0000000-0000-4000-8000-000000000001', 'Beta news', 'Hello Beta', 'all', 'b0000000-0000-4000-8000-000000000022');
INSERT INTO public.study_groups (id, school_id, name, location, created_by, is_official) VALUES
  ('a0000000-0000-4000-8000-0000000000c1', 'a0000000-0000-4000-8000-000000000001', 'Alpha Hall community', 'Lobby', 'a0000000-0000-4000-8000-000000000014', true),
  ('b0000000-0000-4000-8000-0000000000c1', 'b0000000-0000-4000-8000-000000000001', 'Beta study group', 'Library', 'b0000000-0000-4000-8000-000000000021', false);
INSERT INTO public.ra_notes (resident_id, ra_id, note) VALUES
  ('a0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000013', 'Checked in after floor meeting');
INSERT INTO public.resident_flags (resident_id, ra_id, source, note) VALUES
  ('a0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000013', 'ra_observation', 'Seemed stressed');

-- Student ----------------------------------------------------------------------
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000011", "role": "authenticated"}';

SELECT throws_ok($$ UPDATE public.users SET role = 'admin' WHERE id = auth.uid() $$,
  '42501', NULL, 'student cannot promote themselves');
SELECT throws_ok($$ UPDATE public.users SET school_id = 'b0000000-0000-4000-8000-000000000001' WHERE id = auth.uid() $$,
  '42501', NULL, 'student cannot move themselves to another school directly');
SELECT throws_ok($$ UPDATE public.users SET assigned_ra_id = NULL WHERE id = auth.uid() $$,
  '42501', NULL, 'student cannot change their RA link');
SELECT throws_ok($$ UPDATE public.users SET residence_hall_id = 'b0000000-0000-4000-8000-0000000000b1' WHERE id = auth.uid() $$,
  '23514', NULL, 'student cannot pick a hall from another school');
SELECT lives_ok($$ UPDATE public.users SET floor = '3' WHERE id = auth.uid() $$,
  'student can edit ordinary profile fields');

SELECT is((SELECT count(*) FROM public.users), 1::bigint, 'student sees only their own profile');
SELECT is((SELECT count(*) FROM public.mood_logs WHERE user_id <> auth.uid()), 0::bigint, 'student cannot read other students'' check-ins');
SELECT is((SELECT count(*) FROM public.announcements WHERE school_id = 'a0000000-0000-4000-8000-000000000001'), 1::bigint, 'student sees their school''s announcement');
SELECT is((SELECT count(*) FROM public.announcements WHERE school_id = 'b0000000-0000-4000-8000-000000000001'), 0::bigint, 'student cannot read another school''s announcements');
SELECT is((SELECT count(*) FROM public.study_groups WHERE school_id = 'b0000000-0000-4000-8000-000000000001'), 0::bigint, 'student cannot see another school''s groups');
SELECT is((SELECT count(*) FROM public.ra_notes), 0::bigint, 'student cannot read RA notes about them');
SELECT is((SELECT count(*) FROM public.resident_flags), 0::bigint, 'student cannot see RA-created flags');

SELECT throws_ok($$ INSERT INTO public.announcements (school_id, title, content, created_by)
  VALUES ('a0000000-0000-4000-8000-000000000001', 'Fake', 'Not staff', auth.uid()) $$,
  '42501', NULL, 'student cannot post announcements');
SELECT throws_ok($$ INSERT INTO public.mood_logs (user_id, primary_emotion, secondary_emotion, intensity)
  VALUES ('a0000000-0000-4000-8000-000000000012', 'Joy', 'Content', 5) $$,
  '42501', NULL, 'student cannot write check-ins for someone else');
SELECT results_eq($$ WITH d AS (DELETE FROM public.mood_logs WHERE user_id = 'a0000000-0000-4000-8000-000000000012' RETURNING 1)
  SELECT count(*)::int FROM d $$, ARRAY[0], 'student cannot delete someone else''s check-ins');
SELECT throws_ok($$ INSERT INTO public.group_members (group_id, user_id, role)
  VALUES ('a0000000-0000-4000-8000-0000000000c1', auth.uid(), 'owner') $$,
  '42501', NULL, 'student cannot join a group as its owner');
SELECT lives_ok($$ INSERT INTO public.group_members (group_id, user_id, role)
  VALUES ('a0000000-0000-4000-8000-0000000000c1', auth.uid(), 'member') $$,
  'student can join their school''s group as a member');
INSERT INTO public.study_groups (id, name, location, is_official)
VALUES ('a0000000-0000-4000-8000-0000000000c2', 'Official?', 'Lobby', true);
SELECT results_eq($$ SELECT status, is_official FROM public.study_groups WHERE id = 'a0000000-0000-4000-8000-0000000000c2' $$,
  $$ VALUES ('pending'::text, false) $$, 'a student''s group is an unofficial request awaiting staff review');
SELECT throws_ok($$ UPDATE public.study_groups SET status = 'approved' WHERE id = 'a0000000-0000-4000-8000-0000000000c2' $$,
  '42501', NULL, 'student cannot approve their own group');

-- RA -----------------------------------------------------------------------------
RESET ROLE;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000013", "role": "authenticated"}';

SELECT is((SELECT count(*) FROM public.mood_logs WHERE user_id = 'a0000000-0000-4000-8000-000000000011'), 1::bigint, 'RA sees their linked resident''s check-ins');
SELECT is((SELECT count(*) FROM public.mood_logs WHERE user_id = 'a0000000-0000-4000-8000-000000000012'), 0::bigint, 'RA cannot see check-ins of residents not linked to them');
SELECT is((SELECT count(*) FROM public.users), 2::bigint, 'RA sees only themselves and their linked resident');
SELECT is((SELECT count(*) FROM public.ra_notes), 1::bigint, 'RA sees the notes they wrote');
SELECT throws_ok($$ INSERT INTO public.ra_notes (resident_id, ra_id, note)
  VALUES ('a0000000-0000-4000-8000-000000000012', auth.uid(), 'Not my resident') $$,
  '42501', NULL, 'RA cannot write notes about residents not linked to them');
SELECT throws_ok($$ UPDATE public.users SET role = 'admin' WHERE id = auth.uid() $$,
  '42501', NULL, 'RA cannot promote themselves');

-- Admin ----------------------------------------------------------------------------
RESET ROLE;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub": "a0000000-0000-4000-8000-000000000014", "role": "authenticated"}';

SELECT is((SELECT count(*) FROM public.mood_logs WHERE user_id IN ('a0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000012')), 2::bigint,
  'admin sees check-ins for students at their school');
SELECT is((SELECT count(*) FROM public.mood_logs WHERE user_id = 'b0000000-0000-4000-8000-000000000021'), 0::bigint, 'admin cannot see check-ins at another school');
SELECT is((SELECT count(*) FROM public.users WHERE school_id = 'b0000000-0000-4000-8000-000000000001'), 0::bigint, 'admin cannot see another school''s users');
SELECT is((SELECT count(*) FROM public.ra_notes), 1::bigint, 'admin sees RA notes at their school');
SELECT throws_ok($$ INSERT INTO public.announcements (school_id, title, content, created_by)
  VALUES ('b0000000-0000-4000-8000-000000000001', 'Wrong school', 'Nope', auth.uid()) $$,
  '42501', NULL, 'admin cannot post to another school');
SELECT throws_ok($$ UPDATE public.users SET school_id = 'b0000000-0000-4000-8000-000000000001' WHERE id = auth.uid() $$,
  '42501', NULL, 'admin cannot move to another school from the app');

-- Other school's admin ------------------------------------------------------------
RESET ROLE;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub": "b0000000-0000-4000-8000-000000000022", "role": "authenticated"}';

SELECT is((SELECT count(*) FROM public.mood_logs WHERE user_id <> 'b0000000-0000-4000-8000-000000000021'), 0::bigint, 'school B admin sees no school A check-ins');
SELECT is((SELECT count(*) FROM public.ra_notes), 0::bigint, 'school B admin sees no school A RA notes');

-- Signed out ----------------------------------------------------------------------
RESET ROLE;
SET LOCAL ROLE anon;
SET LOCAL request.jwt.claims = '{"role": "anon"}';

SELECT is((SELECT count(*) FROM public.users), 0::bigint, 'signed-out callers see no profiles');
SELECT is((SELECT count(*) FROM public.mood_logs), 0::bigint, 'signed-out callers see no check-ins');

-- Account deletion ------------------------------------------------------------------
RESET ROLE;
SELECT lives_ok($$ DELETE FROM auth.users WHERE id = 'a0000000-0000-4000-8000-000000000011' $$,
  'a student with check-ins, flags and RA notes can be deleted');
SELECT is((SELECT count(*) FROM public.daily_mood_summary WHERE user_id = 'a0000000-0000-4000-8000-000000000011'), 0::bigint,
  'deleting the account removes their summaries');

SELECT * FROM finish();
ROLLBACK;
