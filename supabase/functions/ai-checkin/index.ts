import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { CHECKIN_SYSTEM_PROMPT, buildCheckInUserPrompt } from '../_shared/prompts.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { missionSummary, blockerReason, userId } = await req.json();
    const openaiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiKey) throw new Error('OpenAI API key not configured');

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: CHECKIN_SYSTEM_PROMPT },
          { role: 'user', content: buildCheckInUserPrompt(missionSummary, blockerReason) },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.8,
      }),
    });

    const aiResult = await response.json();
    const content = JSON.parse(aiResult.choices[0].message.content);

    if (userId) {
      await supabase.from('ai_conversations').insert({
        user_id: userId,
        conversation_type: 'checkin',
        user_input: JSON.stringify({ missionSummary, blockerReason }),
        ai_response: JSON.stringify(content),
      });
    }

    return new Response(JSON.stringify(content), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
