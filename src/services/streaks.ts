import { format, subDays, parseISO, isToday, isYesterday } from 'date-fns';
import { getSupabase } from '@/lib/supabase';
import { Streak } from '@/types';

export async function getStreak(userId: string): Promise<Streak | null> {
  const { data, error } = await getSupabase()
    .from('streaks')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function updateStreakOnCompletion(userId: string): Promise<Streak> {
  const today = format(new Date(), 'yyyy-MM-dd');
  const { data: current, error: fetchError } = await getSupabase()
    .from('streaks')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (fetchError) throw fetchError;

  let newStreak = 1;
  if (current.last_completed_date) {
    const lastDate = parseISO(current.last_completed_date);
    if (isYesterday(lastDate) || isToday(lastDate)) {
      newStreak = isToday(lastDate) ? current.current_streak : current.current_streak + 1;
    }
  }

  const longestStreak = Math.max(newStreak, current.longest_streak);

  const { data, error } = await getSupabase()
    .from('streaks')
    .update({
      current_streak: newStreak,
      longest_streak: longestStreak,
      last_completed_date: today,
    })
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function breakStreak(userId: string): Promise<Streak> {
  const { data, error } = await getSupabase()
    .from('streaks')
    .update({ current_streak: 0 })
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export function shouldBreakStreak(lastCompletedDate: string | null): boolean {
  if (!lastCompletedDate) return false;
  const last = parseISO(lastCompletedDate);
  const yesterday = subDays(new Date(), 1);
  return !isToday(last) && format(last, 'yyyy-MM-dd') !== format(yesterday, 'yyyy-MM-dd');
}

export function getStreakEmoji(streak: number): string {
  if (streak >= 30) return '🔥';
  if (streak >= 14) return '⚡';
  if (streak >= 7) return '✨';
  if (streak >= 3) return '💪';
  return '🌱';
}
