-- =============================================================================
-- Campaura - AI assistant daily limits (Migration 0008)
-- -----------------------------------------------------------------------------
-- Counts AI assistant messages per user per UTC day. The ai-chat edge function
-- calls consume_ai_quota() with the caller's JWT before contacting OpenAI.
-- No message content is stored.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.ai_usage (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  usage_date DATE NOT NULL DEFAULT CURRENT_DATE,
  message_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, usage_date)
);

ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own AI usage" ON public.ai_usage;
CREATE POLICY "Users view own AI usage" ON public.ai_usage
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Returns the number of messages left today after this one, or -1 when the
-- limit was already reached (nothing is consumed in that case).
CREATE OR REPLACE FUNCTION public.consume_ai_quota(p_daily_limit INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_count INTEGER;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.ai_usage AS u (user_id, usage_date, message_count)
  VALUES (v_uid, CURRENT_DATE, 1)
  ON CONFLICT (user_id, usage_date)
  DO UPDATE SET message_count = u.message_count + 1
  WHERE u.message_count < p_daily_limit
  RETURNING message_count INTO v_count;

  IF v_count IS NULL THEN
    RETURN -1;
  END IF;
  RETURN GREATEST(p_daily_limit - v_count, 0);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.consume_ai_quota(INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_ai_quota(INTEGER) TO authenticated;
