-- =============================================================================
-- Campaura migration 0011: RA wellbeing alerts follow what the resident logged
--
-- The check-in slider records how strongly someone feels the emotion they
-- picked, not how good their mood is. The old trigger flagged any check-in at
-- intensity 3 or below, so "Joy, 2/10" alerted the RA and "Sadness, 10/10" did
-- not. Alerts now fire for strong difficult emotions instead:
--   Sadness, Fear or Anger at 7+   (7 = low, 8 = medium, 9-10 = high)
-- Still at most one open automatic alert per resident per 24 hours; a later,
-- stronger check-in raises that alert's severity instead of being dropped.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.handle_low_mood_flag()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_threshold integer := 7;
  v_severity flag_severity;
  v_note text;
  v_ra_id uuid;
  v_open_id uuid;
  v_open_severity flag_severity;
BEGIN
  IF NEW.intensity IS NULL
     OR NEW.intensity < v_threshold
     OR lower(coalesce(NEW.primary_emotion, '')) NOT IN ('sadness', 'fear', 'anger') THEN
    RETURN NEW;
  END IF;

  v_severity := CASE WHEN NEW.intensity >= 9 THEN 'high'
                     WHEN NEW.intensity = 8 THEN 'medium'
                     ELSE 'low' END;

  v_note := 'Check-in: ' || NEW.primary_emotion
    || coalesce(' (' || NEW.secondary_emotion || ')', '')
    || ', ' || NEW.intensity || '/10';

  SELECT id, severity INTO v_open_id, v_open_severity
  FROM public.resident_flags
  WHERE resident_id = NEW.user_id
    AND source = 'low_mood'
    AND status = 'open'
    AND created_at > now() - interval '24 hours'
  ORDER BY created_at DESC
  LIMIT 1;

  -- One open alert per day, raised if a later check-in is more severe.
  IF v_open_id IS NOT NULL THEN
    IF v_severity > v_open_severity THEN
      UPDATE public.resident_flags SET severity = v_severity, note = v_note WHERE id = v_open_id;
    END IF;
    RETURN NEW;
  END IF;

  SELECT assigned_ra_id INTO v_ra_id FROM public.users WHERE id = NEW.user_id;

  INSERT INTO public.resident_flags (resident_id, ra_id, source, severity, note)
  VALUES (NEW.user_id, v_ra_id, 'low_mood', v_severity, v_note);

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_low_mood_flag() FROM PUBLIC, anon, authenticated;
