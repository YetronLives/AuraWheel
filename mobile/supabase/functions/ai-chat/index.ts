// Supabase Edge Function for AI Chat with OpenAI
// Deploy using: supabase functions deploy ai-chat --no-verify-jwt

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  message: string;
  sessionId?: string;
  context?: {
    recentMoodLogs?: any[];
    wellnessMetrics?: any;
    userName?: string;
  };
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { message, context }: RequestBody = await req.json();

    if (!message) {
      return new Response(
        JSON.stringify({ error: 'Message is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get OpenAI API key
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiApiKey) {
      console.error('OpenAI API key not configured');
      return new Response(
        JSON.stringify({ error: 'OpenAI API key not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Build system message with available app resources
    let systemPrompt = `You are AuraWheel AI, a compassionate mental wellness assistant for college students. 
Keep responses concise (2-3 paragraphs max). Be warm, friendly, and non-judgmental.

IMPORTANT: When recommending activities, mention them by their exact names below. The app will automatically add clickable links.

Available activities in the app you can recommend:
- "Breathing Exercise" - guided box breathing (4-4-4-4) for stress relief
- "Soothing Colors" - calming color meditation for relaxation
- "Focus Sort" - task prioritization to clear mental clutter
- "Mindful Taps" - grounding tapping exercise with affirmations
- "Study Buddies" - connect with other students for support
- "Campus Resources" - counseling center, health services, etc.

Based on what the user shares:
- For anxiety/stress → recommend Breathing Exercise or Soothing Colors
- For feeling overwhelmed → recommend Focus Sort
- For feeling disconnected → recommend Study Buddies or Mindful Taps
- For serious concerns → always mention Campus Resources (counseling)`;

    if (context?.userName) {
      systemPrompt += `\n\nYou are speaking with ${context.userName}.`;
    }

    if (context?.recentMoodLogs && context.recentMoodLogs.length > 0) {
      const moods = context.recentMoodLogs.map((m: any) => m.primary_emotion).join(', ');
      systemPrompt += `\n\nRecent moods: ${moods}. Consider this context.`;
    }

    // Call OpenAI API
    console.log('Calling OpenAI...');
    const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message },
        ],
        max_tokens: 300,
        temperature: 0.7,
      }),
    });

    if (!openaiResponse.ok) {
      const error = await openaiResponse.text();
      console.error('OpenAI error:', error);
      return new Response(
        JSON.stringify({ error: 'Failed to get AI response', details: error }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const openaiData = await openaiResponse.json();
    const assistantMessage = openaiData.choices[0]?.message?.content || 'I apologize, I could not generate a response.';

    console.log('AI response generated successfully');

    // Detect which resources were mentioned and add buttons
    const suggestions: { label: string; action: string }[] = [];
    const lowerMessage = assistantMessage.toLowerCase();

    if (lowerMessage.includes('breathing') || lowerMessage.includes('breath')) {
      suggestions.push({ label: '🌬️ Breathing Exercise', action: 'breathing-activity' });
    }
    if (lowerMessage.includes('soothing colors') || lowerMessage.includes('color meditation')) {
      suggestions.push({ label: '🎨 Soothing Colors', action: 'soothing-colors' });
    }
    if (lowerMessage.includes('focus sort') || lowerMessage.includes('prioritiz')) {
      suggestions.push({ label: '🎯 Focus Sort', action: 'focus-sort' });
    }
    if (lowerMessage.includes('mindful taps') || lowerMessage.includes('tapping')) {
      suggestions.push({ label: '✨ Mindful Taps', action: 'mindful-taps' });
    }
    if (lowerMessage.includes('study budd') || lowerMessage.includes('connect with')) {
      suggestions.push({ label: '👥 Study Buddies', action: 'study-buddies' });
    }
    if (lowerMessage.includes('campus') || lowerMessage.includes('counseling') || lowerMessage.includes('professional')) {
      suggestions.push({ label: '🏫 Campus Resources', action: 'campus-map' });
    }

    // Limit to 3 suggestions max
    const limitedSuggestions = suggestions.slice(0, 3);

    return new Response(
      JSON.stringify({
        message: assistantMessage,
        sessionId: 'session-' + Date.now(),
        suggestions: limitedSuggestions.length > 0 ? limitedSuggestions : undefined,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: String(error) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
