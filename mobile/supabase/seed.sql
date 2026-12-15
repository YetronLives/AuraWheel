-- KSU pilot seed for LOCAL and BRANCH databases. `supabase db reset` runs it
-- after the migrations (which already create KSU, its campuses, halls, places
-- and resources). `supabase db push` never runs it; do not use --include-seed
-- against the pilot project, because it creates accounts with a known password.
--
-- Demo accounts (password: campaura-demo), all at University Village, floor 2:
--   demo.student@students.kennesaw.edu   student, linked to the RA
--   demo.resident@students.kennesaw.edu  student, linked to the RA
--   demo.ra@kennesaw.edu                 RA for the floor
--   demo.admin@kennesaw.edu              housing admin
DO $$
DECLARE
  v_school uuid;
  v_campus uuid;
  v_hall uuid;
  v_group uuid := '5eed0000-0000-4000-8000-0000000000c1';
  v_student uuid := '5eed0000-0000-4000-8000-000000000001';
  v_resident uuid := '5eed0000-0000-4000-8000-000000000002';
  v_ra uuid := '5eed0000-0000-4000-8000-000000000003';
  v_admin uuid := '5eed0000-0000-4000-8000-000000000004';
  v_user record;
BEGIN
  SELECT id INTO v_school FROM public.schools WHERE slug = 'kennesaw-state-university';
  SELECT id INTO v_campus FROM public.campuses WHERE school_id = v_school AND name = 'Kennesaw';
  SELECT id INTO v_hall FROM public.residence_halls WHERE school_id = v_school AND name = 'University Village';
  IF v_school IS NULL OR v_campus IS NULL OR v_hall IS NULL THEN
    RAISE EXCEPTION 'KSU reference data is missing; run the migrations first';
  END IF;
  IF EXISTS (SELECT 1 FROM auth.users WHERE id = v_student) THEN
    RAISE NOTICE 'KSU demo data already present';
    RETURN;
  END IF;

  -- Accounts. The signup trigger creates the profile rows and assigns KSU from
  -- the email domain.
  FOR v_user IN
    SELECT * FROM (VALUES
      (v_student, 'demo.student@students.kennesaw.edu', 'Jordan Demo'),
      (v_resident, 'demo.resident@students.kennesaw.edu', 'Riley Demo'),
      (v_ra, 'demo.ra@kennesaw.edu', 'Avery (RA)'),
      (v_admin, 'demo.admin@kennesaw.edu', 'Morgan (Housing)')
    ) AS u(id, email, name)
  LOOP
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change,
      email_change_token_current, phone_change, phone_change_token, reauthentication_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000', v_user.id, 'authenticated', 'authenticated', v_user.email,
      extensions.crypt('campaura-demo', extensions.gen_salt('bf')), now(),
      '{"provider": "email", "providers": ["email"]}', jsonb_build_object('name', v_user.name), now(), now(),
      '', '', '', '', '', '', '', ''
    );
    INSERT INTO auth.identities (user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    VALUES (
      v_user.id, v_user.id::text, 'email',
      jsonb_build_object('sub', v_user.id::text, 'email', v_user.email, 'email_verified', true),
      now(), now(), now()
    );
  END LOOP;

  UPDATE public.users
  SET campus_id = v_campus,
      campus = 'Kennesaw',
      residence_hall_id = v_hall,
      residence_hall = 'University Village',
      floor = '2',
      onboarding_completed_at = now()
  WHERE id IN (v_student, v_resident, v_ra, v_admin);
  UPDATE public.users SET role = 'ra' WHERE id = v_ra;
  UPDATE public.users SET role = 'admin', residence_hall_id = NULL, residence_hall = NULL, floor = NULL WHERE id = v_admin;
  UPDATE public.users SET assigned_ra_id = v_ra WHERE id IN (v_student, v_resident);

  INSERT INTO public.ra_assignments (ra_id, residence_hall_id, floor) VALUES (v_ra, v_hall, 2);
  INSERT INTO public.ra_invite_codes (code, school_id, residence_hall_id, floor, role, created_by, expires_at)
  VALUES ('KSU-DEMO-RA', v_school, v_hall, 3, 'ra', v_admin, now() + interval '1 year');

  -- Community
  INSERT INTO public.study_groups (id, school_id, name, description, location, created_by, group_type,
                                   residence_hall_id, is_official, status, reviewed_by, reviewed_at)
  VALUES (v_group, v_school, 'UV Floor 2', 'Everyone on University Village floor 2.', 'University Village',
          v_ra, 'residence', v_hall, true, 'approved', v_ra, now());
  INSERT INTO public.group_members (group_id, user_id, role) VALUES
    (v_group, v_student, 'member'),
    (v_group, v_resident, 'member')
  ON CONFLICT DO NOTHING;
  INSERT INTO public.group_chats (group_id, user_id, message, created_at) VALUES
    (v_group, v_ra, 'Welcome to floor 2! Floor meeting is Thursday at 8pm in the lounge.', now() - interval '2 days'),
    (v_group, v_student, 'Thanks Avery! Anyone want to grab dinner after?', now() - interval '1 day');

  -- push_sent_at is set so seeding never sends notifications.
  INSERT INTO public.announcements (school_id, title, content, target_audience, target_residence_hall_id,
                                    created_by, push_sent_at, created_at) VALUES
    (v_school, 'Welcome to Campaura', 'This is where Housing shares news for all KSU residents.',
     'all', NULL, v_admin, now(), now() - interval '3 days'),
    (v_school, 'UV fire drill on Wednesday', 'Expect a short fire drill between 10am and noon. Please leave by the nearest stairwell.',
     'residence_hall', v_hall, v_ra, now(), now() - interval '1 day');

  INSERT INTO public.events (school_id, title, description, starts_at, ends_at, location_text, target_audience,
                             target_residence_hall_id, created_by, push_sent_at) VALUES
    (v_school, 'Floor 2 meeting', 'Meet your neighbors and go over the semester.', date_trunc('day', now()) + interval '2 days 20 hours',
     date_trunc('day', now()) + interval '2 days 21 hours', 'UV floor 2 lounge', 'residence_hall', v_hall, v_ra, now()),
    (v_school, 'Late-night pancakes', 'Free pancakes before finals.', date_trunc('day', now()) + interval '5 days 22 hours',
     date_trunc('day', now()) + interval '5 days 23 hours', 'The Commons', 'all', NULL, v_admin, now());

  -- A week of check-ins for the demo student, plus one strong one for the
  -- other resident so the RA monitor has an alert to show.
  INSERT INTO public.mood_logs (user_id, primary_emotion, secondary_emotion, intensity, logged_at)
  SELECT v_student, e.emotion, e.detail, e.intensity, now() - make_interval(days => e.days_ago)
  FROM (VALUES
    ('Joy', 'Content', 6, 6), ('Surprise', 'Amazed', 5, 5), ('Fear', 'Anxious', 5, 4),
    ('Joy', 'Excited', 7, 3), ('Love', 'Grateful', 6, 2), ('Sadness', 'Lonely', 4, 1)
  ) AS e(emotion, detail, intensity, days_ago);
  INSERT INTO public.mood_logs (user_id, primary_emotion, secondary_emotion, intensity, logged_at)
  VALUES (v_resident, 'Sadness', 'Lonely', 8, now() - interval '3 hours');
END $$;
