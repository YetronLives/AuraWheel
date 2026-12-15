-- RA alerts from check-ins (migration 0011): only strong sadness, fear or anger
-- (intensity 7+) raise a flag, at most one open alert per day that escalates.
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(9);

INSERT INTO public.schools (id, name, slug, email_domains, is_active) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'Gamma Test University', 'gamma-test', ARRAY['gamma.test'], true);
INSERT INTO auth.users (id, email, aud, role) VALUES
  ('c0000000-0000-4000-8000-000000000011', 'one@gamma.test', 'authenticated', 'authenticated'),
  ('c0000000-0000-4000-8000-000000000012', 'two@gamma.test', 'authenticated', 'authenticated'),
  ('c0000000-0000-4000-8000-000000000013', 'ra@gamma.test', 'authenticated', 'authenticated');
UPDATE public.users SET role = 'ra' WHERE id = 'c0000000-0000-4000-8000-000000000013';
UPDATE public.users SET assigned_ra_id = 'c0000000-0000-4000-8000-000000000013'
WHERE id IN ('c0000000-0000-4000-8000-000000000011', 'c0000000-0000-4000-8000-000000000012');

-- Only this test's residents: seeded databases have alerts of their own.
CREATE TEMP VIEW alerts AS
  SELECT resident_id, severity::text, note FROM public.resident_flags
  WHERE source = 'low_mood'
    AND resident_id IN ('c0000000-0000-4000-8000-000000000011', 'c0000000-0000-4000-8000-000000000012');
GRANT SELECT ON alerts TO authenticated;

-- Resident one ---------------------------------------------------------------------
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub": "c0000000-0000-4000-8000-000000000011", "role": "authenticated"}';

INSERT INTO public.mood_logs (user_id, primary_emotion, secondary_emotion, intensity)
VALUES (auth.uid(), 'Joy', 'Excited', 10);
INSERT INTO public.mood_logs (user_id, primary_emotion, secondary_emotion, intensity)
VALUES (auth.uid(), 'Sadness', 'Lonely', 6);
RESET ROLE;
SELECT is((SELECT count(*) FROM alerts), 0::bigint, 'strong joy and mild sadness raise no alert');

SET LOCAL ROLE authenticated;
INSERT INTO public.mood_logs (user_id, primary_emotion, secondary_emotion, intensity)
VALUES (auth.uid(), 'Sadness', 'Lonely', 9);
RESET ROLE;
SELECT is((SELECT count(*) FROM alerts), 1::bigint, 'strong sadness raises an alert');
SELECT is((SELECT severity FROM alerts), 'high', 'intensity 9 is high severity');
SELECT matches((SELECT note FROM alerts), 'Sadness \(Lonely\), 9/10', 'the note says what was logged');

SET LOCAL ROLE authenticated;
INSERT INTO public.mood_logs (user_id, primary_emotion, secondary_emotion, intensity)
VALUES (auth.uid(), 'Fear', 'Anxious', 7);
RESET ROLE;
SELECT is((SELECT count(*) FROM alerts), 1::bigint, 'a second strong check-in the same day does not add another alert');
SELECT is((SELECT severity FROM alerts), 'high', 'a milder check-in does not lower the open alert');

-- Resident two -----------------------------------------------------------------------
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub": "c0000000-0000-4000-8000-000000000012", "role": "authenticated"}';
INSERT INTO public.mood_logs (user_id, primary_emotion, secondary_emotion, intensity)
VALUES (auth.uid(), 'Anger', 'Frustrated', 7);
RESET ROLE;
SELECT is((SELECT severity FROM alerts WHERE resident_id = 'c0000000-0000-4000-8000-000000000012'), 'low', 'intensity 7 is low severity');

SET LOCAL ROLE authenticated;
INSERT INTO public.mood_logs (user_id, primary_emotion, secondary_emotion, intensity)
VALUES (auth.uid(), 'Anger', 'Frustrated', 8);
RESET ROLE;
SELECT is((SELECT severity FROM alerts WHERE resident_id = 'c0000000-0000-4000-8000-000000000012'), 'medium', 'a stronger check-in escalates the open alert');

-- The linked RA sees both alerts.
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub": "c0000000-0000-4000-8000-000000000013", "role": "authenticated"}';
SELECT is((SELECT count(*) FROM public.resident_flags WHERE source = 'low_mood'), 2::bigint, 'the linked RA sees their residents'' alerts and no others');
RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
