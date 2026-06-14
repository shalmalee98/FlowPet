import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { AIPlanResponse, AICheckInResponse } from '@/types';

const AI_FUNCTION_BASE = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1`;

async function callAIFunction<T>(
  functionName: string,
  body: Record<string, unknown>
): Promise<T> {
  if (!isSupabaseConfigured()) {
    throw new Error('AI functions require Supabase configuration');
  }
  const { data: { session } } = await getSupabase().auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const response = await fetch(`${AI_FUNCTION_BASE}/${functionName}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`AI function failed: ${error}`);
  }

  return response.json();
}

export async function planTomorrow(
  userInput: string,
  userId: string
): Promise<AIPlanResponse> {
  return callAIFunction<AIPlanResponse>('ai-plan', { userInput, userId });
}

export async function eveningCheckIn(
  missionSummary: { goals: { title: string; status: string }[] },
  blockerReason?: string,
  userId?: string
): Promise<AICheckInResponse> {
  return callAIFunction<AICheckInResponse>('ai-checkin', {
    missionSummary,
    blockerReason,
    userId,
  });
}

export async function breakdownGoal(
  goalTitle: string,
  userId: string
): Promise<{ steps: string[]; message: string }> {
  return callAIFunction('ai-breakdown', { goalTitle, userId });
}

export function planTomorrowLocally(userInput: string): AIPlanResponse {
  const lines = userInput
    .split(/[\n,]+/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length > 3) {
    const top3 = lines.slice(0, 3);
    return {
      goals: top3.map((title) => ({
        title,
        estimated_minutes: 30,
      })),
      total_estimated_minutes: 90,
      message: "That's a lot! I picked the 3 that seemed most important. You can always adjust.",
      overload_warning: `You listed ${lines.length} things. Which 3 matter most?`,
    };
  }

  return {
    goals: lines.map((title) => ({
      title,
      estimated_minutes: estimateMinutes(title),
    })),
    total_estimated_minutes: lines.reduce((sum, t) => sum + estimateMinutes(t), 0),
    message: getPlanningMessage(lines.length),
  };
}

function estimateMinutes(title: string): number {
  const lower = title.toLowerCase();
  if (lower.includes('leetcode') || lower.includes('coding')) return 30;
  if (lower.includes('gym') || lower.includes('workout') || lower.includes('run')) return 45;
  if (lower.includes('study') || lower.includes('read')) return 45;
  if (lower.includes('write') || lower.includes('email')) return 20;
  return 30;
}

function getPlanningMessage(count: number): string {
  if (count === 0) return "Tell me what tomorrow should look like.";
  if (count === 1) return "One focused goal. I like it.";
  if (count === 2) return "Two solid goals. Room to breathe.";
  return "Three goals. That's the sweet spot.";
}

export function checkInLocally(
  missionSummary: { goals: { title: string; status: string }[] },
  blockerReason?: string
): AICheckInResponse {
  const goals = missionSummary.goals;
  const completed = goals.filter((g) => g.status === 'completed').length;
  const total = goals.length;

  if (completed === total) {
    return {
      message: "You crushed it today. Rest up — tomorrow's mission awaits.",
    };
  }

  if (blockerReason === 'too_hard') {
    const failed = goals.find((g) => g.status !== 'completed');
    return {
      message: "Happens to everyone. Let's make tomorrow's version smaller.",
      resize_offer: failed
        ? {
            goal_title: failed.title,
            smaller_version: `Spend 10 minutes on: ${failed.title}`,
          }
        : undefined,
    };
  }

  if (blockerReason === 'distracted') {
    return {
      message: "Distraction isn't failure — it's data. What pulled you away?",
      suggestions: ['Try a 25-min focus block tomorrow', 'Put phone in another room'],
    };
  }

  return {
    message: `${completed}/${total} done. Progress counts. See you tomorrow.`,
  };
}
