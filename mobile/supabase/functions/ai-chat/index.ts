// Campaura assistant: authenticated, rate-limited chat backed by OpenAI.
// Deploy: supabase functions deploy ai-chat
// Secrets: OPENAI_API_KEY (required), AI_DAILY_LIMIT (default 30),
//          ALLOWED_ORIGINS (comma-separated, only needed for web clients)

import { createClient } from 'jsr:@supabase/supabase-js@2';

const MAX_MESSAGE_CHARS = 1000;
const MAX_HISTORY_TURNS = 6;
const DAILY_LIMIT = Number(Deno.env.get('AI_DAILY_LIMIT') ?? '30');
const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const CRISIS_PATTERN =
  /\b(suicid\w*|kill (?:myself|me)|end (?:my|it all)|want to die|don'?t want to (?:live|be here)|self[- ]?harm|hurt(?:ing)? myself|cut(?:ting)? myself|overdos\w*|no reason to live|better off dead)\b/i;

const CRISIS_FALLBACK =
  "I'm really glad you told me, and I want you to be safe right now. Please reach out to someone who can help immediately: " +
  'call or text 988 (Suicide & Crisis Lifeline), or call 911 if you are in danger. ' +
  'Your campus counseling center and your RA are also there for you.';

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

interface RequestBody {
  message?: unknown;
  history?: unknown;
}

function corsHeaders(origin: string | null): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin && ALLOWED_ORIGINS.includes(origin) ? origin : 'null',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

function json(body: unknown, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'application/json' },
  });
}

function sanitizeHistory(raw: unknown): ChatTurn[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (t): t is ChatTurn =>
        !!t &&
        typeof t === 'object' &&
        (t.role === 'user' || t.role === 'assistant') &&
        typeof t.content === 'string'
    )
    .slice(-MAX_HISTORY_TURNS)
    .map((t) => ({ role: t.role, content: t.content.slice(0, MAX_MESSAGE_CHARS) }));
}

function suggestionsFor(text: string, crisis: boolean) {
  const lower = text.toLowerCase();
  const suggestions: { label: string; action: string }[] = [];
  if (crisis) {
    suggestions.push({ label: 'Call 988', action: 'call-988' });
    suggestions.push({ label: 'Text 988', action: 'text-988' });
  }
  if (lower.includes('breath')) suggestions.push({ label: 'Breathing Exercise', action: 'breathing-activity' });
  if (lower.includes('soothing colors') || lower.includes('color meditation')) {
    suggestions.push({ label: 'Soothing Colors', action: 'soothing-colors' });
  }
  if (lower.includes('focus sort') || lower.includes('prioritiz')) {
    suggestions.push({ label: 'Focus Sort', action: 'focus-sort' });
  }
  if (lower.includes('mindful taps') || lower.includes('tapping')) {
    suggestions.push({ label: 'Mindful Taps', action: 'mindful-taps' });
  }
  if (lower.includes('group') || lower.includes('connect with')) {
    suggestions.push({ label: 'Groups', action: 'groups' });
  }
  if (crisis || lower.includes('counsel') || lower.includes('campus resource') || lower.includes('professional')) {
    suggestions.push({ label: 'Campus Resources', action: 'resources' });
  }
  return suggestions.slice(0, 4);
}

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin');

  if (origin && !ALLOWED_ORIGINS.includes(origin)) {
    return json({ error: 'Origin not allowed' }, 403, origin);
  }
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders(origin) });
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405, origin);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return json({ error: 'Sign in to use the assistant.' }, 401, origin);
  }

  // Every query below runs as the caller, so RLS applies.
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } }
  );

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser(authHeader.slice('Bearer '.length));
  if (authError || !user) {
    return json({ error: 'Sign in to use the assistant.' }, 401, origin);
  }

  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid request.' }, 400, origin);
  }

  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message) {
    return json({ error: 'Message is required.' }, 400, origin);
  }
  if (message.length > MAX_MESSAGE_CHARS) {
    return json({ error: `Messages can be up to ${MAX_MESSAGE_CHARS} characters.` }, 400, origin);
  }

  const crisis = CRISIS_PATTERN.test(message);

  const { data: remaining, error: quotaError } = await supabase.rpc('consume_ai_quota', {
    p_daily_limit: DAILY_LIMIT,
  });
  if (quotaError) {
    console.error('quota check failed', quotaError.message);
    return json({ error: 'The assistant is unavailable right now.' }, 503, origin);
  }
  if (remaining === -1) {
    // Never leave someone in crisis without resources because of the limit.
    if (crisis) {
      return json({ message: CRISIS_FALLBACK, crisis: true, suggestions: suggestionsFor('', true) }, 200, origin);
    }
    return json(
      { error: "You've reached today's assistant limit. It resets at midnight UTC.", code: 'daily_limit' },
      429,
      origin
    );
  }

  const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
  if (!openaiApiKey) {
    console.error('OPENAI_API_KEY is not set');
    if (crisis) return json({ message: CRISIS_FALLBACK, crisis: true, suggestions: suggestionsFor('', true) }, 200, origin);
    return json({ error: 'The assistant is unavailable right now.' }, 503, origin);
  }

  const [{ data: profile }, { data: prefs }, { data: moods }, { data: resources }] = await Promise.all([
    supabase.from('users').select('name, residence_hall').eq('id', user.id).maybeSingle(),
    supabase.from('user_preferences').select('ai_insights').eq('user_id', user.id).maybeSingle(),
    supabase
      .from('mood_logs')
      .select('primary_emotion, intensity, logged_at')
      .eq('user_id', user.id)
      .order('logged_at', { ascending: false })
      .limit(5),
    supabase
      .from('campus_resources')
      .select('title, phone, category, is_emergency')
      .or('category.eq.mental_health,is_emergency.eq.true')
      .limit(6),
  ]);

  const firstName = profile?.name?.split(' ')[0];
  const contextLines: string[] = [];
  if (firstName) contextLines.push(`The student's first name is ${firstName}.`);
  if (profile?.residence_hall) contextLines.push(`They live in ${profile.residence_hall}.`);
  // People can turn off personalized suggestions in Wellbeing settings.
  if (prefs?.ai_insights !== false && moods && moods.length > 0) {
    const summary = moods
      .map((m) => `${m.primary_emotion}${m.intensity ? ` (${m.intensity}/10)` : ''}`)
      .join(', ');
    contextLines.push(`Their recent mood check-ins, newest first: ${summary}.`);
  }
  if (resources && resources.length > 0) {
    const list = resources.map((r) => (r.phone ? `${r.title} (${r.phone})` : r.title)).join('; ');
    contextLines.push(`Support resources at their campus: ${list}.`);
  }

  const systemPrompt = `You are the Campaura assistant, a warm, supportive helper for college students living on campus.
You help with campus and residence life questions and with everyday stress, loneliness, and wellbeing.
Keep replies short (2-3 short paragraphs), friendly, and non-judgmental. You are not a therapist and must not diagnose.

When it fits, suggest these in-app activities by their exact names: "Breathing Exercise" (stress), "Soothing Colors" (relaxing),
"Focus Sort" (feeling overwhelmed), "Mindful Taps" (grounding), "Groups" (feeling disconnected), "Campus Resources" (professional support).

Safety rules (always follow):
- If the student mentions suicide, self-harm, wanting to die, abuse, or being in danger: respond with empathy first, then clearly
  urge them to call or text 988 (Suicide & Crisis Lifeline) or call 911 if they are in immediate danger, and to contact campus
  counseling or their RA. Do not continue other topics until you have done this.
- Never give medical, medication, or legal advice; point to campus resources instead.
${contextLines.length > 0 ? `\nContext:\n${contextLines.join('\n')}` : ''}`;

  const history = sanitizeHistory(body.history);

  let assistantMessage: string;
  try {
    const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          ...history,
          { role: 'user', content: message },
        ],
        max_tokens: 350,
        temperature: 0.6,
        user: user.id,
      }),
    });

    if (!openaiResponse.ok) {
      console.error('OpenAI error', openaiResponse.status, await openaiResponse.text());
      throw new Error('openai_failed');
    }

    const data = await openaiResponse.json();
    assistantMessage = data.choices?.[0]?.message?.content?.trim() ?? '';
    if (!assistantMessage) throw new Error('empty_completion');
  } catch (err) {
    console.error('assistant failed', err instanceof Error ? err.message : err);
    if (crisis) {
      return json({ message: CRISIS_FALLBACK, crisis: true, suggestions: suggestionsFor('', true) }, 200, origin);
    }
    return json({ error: 'The assistant is unavailable right now.' }, 502, origin);
  }

  return json(
    {
      message: assistantMessage,
      crisis,
      remaining,
      suggestions: suggestionsFor(assistantMessage, crisis),
    },
    200,
    origin
  );
});
