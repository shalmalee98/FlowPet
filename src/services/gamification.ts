import {
  XP_PER_GOAL,
  XP_STREAK_BONUS,
  LEVEL_XP_BASE,
  LEVEL_XP_MULTIPLIER,
  STAGE_XP_THRESHOLDS,
  CompanionStage,
} from '@/constants';
import { getSupabase } from '@/lib/supabase';
import { UserProgress, Companion } from '@/types';

export function xpForLevel(level: number): number {
  return Math.floor(LEVEL_XP_BASE * Math.pow(LEVEL_XP_MULTIPLIER, level - 1));
}

export function levelFromXp(totalXp: number): number {
  let level = 1;
  let xpNeeded = xpForLevel(level);
  let remaining = totalXp;

  while (remaining >= xpNeeded) {
    remaining -= xpNeeded;
    level++;
    xpNeeded = xpForLevel(level);
  }

  return level;
}

export function xpProgressInLevel(totalXp: number): { current: number; needed: number; percent: number } {
  const level = levelFromXp(totalXp);
  let xpForPreviousLevels = 0;
  for (let i = 1; i < level; i++) {
    xpForPreviousLevels += xpForLevel(i);
  }
  const current = totalXp - xpForPreviousLevels;
  const needed = xpForLevel(level);
  return { current, needed, percent: Math.round((current / needed) * 100) };
}

export function companionStageFromXp(xp: number): CompanionStage {
  const stages = Object.entries(STAGE_XP_THRESHOLDS).reverse();
  for (const [stage, threshold] of stages) {
    if (xp >= threshold) return stage as CompanionStage;
  }
  return 'egg';
}

export async function awardXp(
  userId: string,
  amount: number,
  streakBonus = false
): Promise<UserProgress> {
  const totalAward = amount + (streakBonus ? XP_STREAK_BONUS : 0);

  const { data: current, error: fetchError } = await getSupabase()
    .from('user_progress')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (fetchError) throw fetchError;

  const newTotalXp = current.total_xp + totalAward;
  const newLevel = levelFromXp(newTotalXp);

  const { data, error } = await getSupabase()
    .from('user_progress')
    .update({ total_xp: newTotalXp, level: newLevel })
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function awardGoalXp(userId: string, streakCount: number): Promise<UserProgress> {
  const bonus = streakCount >= 3;
  return awardXp(userId, XP_PER_GOAL, bonus);
}

export async function getProgress(userId: string): Promise<UserProgress | null> {
  const { data, error } = await getSupabase()
    .from('user_progress')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function getCompanion(userId: string): Promise<Companion | null> {
  const { data, error } = await getSupabase()
    .from('companions')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function createCompanion(
  userId: string,
  type: Companion['type'],
  name: string
): Promise<Companion> {
  const { data, error } = await getSupabase()
    .from('companions')
    .insert({ user_id: userId, type, name })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function awardCompanionXp(
  userId: string,
  amount: number
): Promise<Companion> {
  const { data: current, error: fetchError } = await getSupabase()
    .from('companions')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (fetchError) throw fetchError;

  const newXp = current.xp + amount;
  const newStage = companionStageFromXp(newXp);

  const { data, error } = await getSupabase()
    .from('companions')
    .update({ xp: newXp, stage: newStage })
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export const BADGE_DEFINITIONS = {
  first_goal: { name: 'First Step', description: 'Complete your first goal' },
  streak_3: { name: 'On a Roll', description: '3-day streak' },
  streak_7: { name: 'Week Warrior', description: '7-day streak' },
  streak_30: { name: 'Unstoppable', description: '30-day streak' },
  all_three: { name: 'Triple Threat', description: 'Complete all 3 goals in a day' },
  early_bird: { name: 'Early Bird', description: 'Complete a goal before 9am' },
  night_owl: { name: 'Night Owl', description: 'Complete a goal after 9pm' },
  resizer: { name: 'Smart Adjust', description: 'Resize a goal and complete it' },
} as const;

export async function awardBadge(userId: string, badgeType: string): Promise<void> {
  await getSupabase()
    .from('badges')
    .upsert({ user_id: userId, badge_type: badgeType }, { onConflict: 'user_id,badge_type' });
}

export async function checkAndAwardBadges(
  userId: string,
  context: { allCompleted?: boolean; streak?: number; goalResized?: boolean }
): Promise<string[]> {
  const awarded: string[] = [];

  if (context.allCompleted) {
    await awardBadge(userId, 'all_three');
    awarded.push('all_three');
  }
  if (context.streak && context.streak >= 3) {
    await awardBadge(userId, 'streak_3');
    awarded.push('streak_3');
  }
  if (context.streak && context.streak >= 7) {
    await awardBadge(userId, 'streak_7');
    awarded.push('streak_7');
  }
  if (context.streak && context.streak >= 30) {
    await awardBadge(userId, 'streak_30');
    awarded.push('streak_30');
  }
  if (context.goalResized) {
    await awardBadge(userId, 'resizer');
    awarded.push('resizer');
  }

  return awarded;
}
