import { format } from 'date-fns';
import { getSupabase } from '@/lib/supabase';
import { DailyMission, Goal } from '@/types';

export async function getTodayMission(userId: string): Promise<DailyMission | null> {
  const today = format(new Date(), 'yyyy-MM-dd');
  const { data, error } = await getSupabase()
    .from('daily_missions')
    .select('*')
    .eq('user_id', userId)
    .eq('mission_date', today)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function getMissionGoals(missionId: string): Promise<Goal[]> {
  const { data, error } = await getSupabase()
    .from('goals')
    .select('*')
    .eq('mission_id', missionId)
    .order('position');

  if (error) throw error;
  return data ?? [];
}

export async function createMission(
  userId: string,
  goals: { title: string; estimated_minutes: number; description?: string }[]
): Promise<{ mission: DailyMission; goals: Goal[] }> {
  const today = format(new Date(), 'yyyy-MM-dd');
  const totalMinutes = goals.reduce((sum, g) => sum + g.estimated_minutes, 0);

  const { data: mission, error: missionError } = await getSupabase()
    .from('daily_missions')
    .insert({
      user_id: userId,
      mission_date: today,
      status: 'planned',
      total_estimated_minutes: totalMinutes,
    })
    .select()
    .single();

  if (missionError) throw missionError;

  const goalInserts = goals.map((g, i) => ({
    mission_id: mission.id,
    user_id: userId,
    position: (i + 1) as 1 | 2 | 3,
    title: g.title,
    description: g.description ?? null,
    estimated_minutes: g.estimated_minutes,
    status: 'pending' as const,
  }));

  const { data: createdGoals, error: goalsError } = await getSupabase()
    .from('goals')
    .insert(goalInserts)
    .select();

  if (goalsError) throw goalsError;

  return { mission, goals: createdGoals ?? [] };
}

export async function completeGoal(goalId: string): Promise<Goal> {
  const { data, error } = await getSupabase()
    .from('goals')
    .update({ status: 'completed', completed_at: new Date().toISOString() })
    .eq('id', goalId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function skipGoal(goalId: string): Promise<Goal> {
  const { data, error } = await getSupabase()
    .from('goals')
    .update({ status: 'skipped' })
    .eq('id', goalId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function resizeGoal(
  goalId: string,
  newTitle: string
): Promise<Goal> {
  const { data: existing } = await getSupabase()
    .from('goals')
    .select('title')
    .eq('id', goalId)
    .single();

  const { data, error } = await getSupabase()
    .from('goals')
    .update({
      title: newTitle,
      original_title: existing?.title ?? null,
      status: 'resized',
    })
    .eq('id', goalId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function startGoal(goalId: string): Promise<Goal> {
  const { data, error } = await getSupabase()
    .from('goals')
    .update({ status: 'in_progress' })
    .eq('id', goalId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export function subscribeToGoals(
  missionId: string,
  onUpdate: (goals: Goal[]) => void
) {
  const channel = getSupabase()
    .channel(`goals:${missionId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'goals',
        filter: `mission_id=eq.${missionId}`,
      },
      async () => {
        const goals = await getMissionGoals(missionId);
        onUpdate(goals);
      }
    )
    .subscribe();

  return () => {
    getSupabase().removeChannel(channel);
  };
}
