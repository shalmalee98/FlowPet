import { create } from 'zustand';
import { DailyMission, Goal, Streak, UserProgress, Companion } from '@/types';
import { getTodayMission, getMissionGoals, completeGoal, skipGoal, startGoal, subscribeToGoals } from '@/services/goals';
import { getStreak, updateStreakOnCompletion } from '@/services/streaks';
import { getProgress, getCompanion, awardGoalXp, awardCompanionXp, checkAndAwardBadges } from '@/services/gamification';
import { cacheTodayData, getCachedTodayData, isOnline, queueOfflineAction } from '@/services/offline';
import { isSupabaseConfigured } from '@/lib/supabase';
import { loadDemoData, updateDemoGoal } from '@/lib/demo';
import { useAuthStore } from '@/stores/authStore';
import { trackEvent } from '@/lib/posthog';
import * as Haptics from 'expo-haptics';

interface TodayState {
  mission: DailyMission | null;
  goals: Goal[];
  streak: Streak | null;
  progress: UserProgress | null;
  companion: Companion | null;
  isLoading: boolean;
  error: string | null;
  unsubscribe: (() => void) | null;

  loadToday: (userId: string) => Promise<void>;
  completeGoalById: (goalId: string, userId: string) => Promise<void>;
  skipGoalById: (goalId: string) => Promise<void>;
  startGoalById: (goalId: string) => Promise<void>;
  refresh: (userId: string) => Promise<void>;
  cleanup: () => void;
}

export const useTodayStore = create<TodayState>((set, get) => ({
  mission: null,
  goals: [],
  streak: null,
  progress: null,
  companion: null,
  isLoading: false,
  error: null,
  unsubscribe: null,

  loadToday: async (userId) => {
    set({ isLoading: true, error: null });
    try {
      const isDemo = useAuthStore.getState().isDemoMode;

      if (isDemo || !isSupabaseConfigured()) {
        const data = await loadDemoData();
        set({
          mission: data.mission,
          goals: data.goals,
          streak: data.streak,
          progress: data.progress,
          companion: data.companion,
        });
        return;
      }

      const online = await isOnline();

      if (online) {
        const [mission, streak, progress, companion] = await Promise.all([
          getTodayMission(userId),
          getStreak(userId),
          getProgress(userId),
          getCompanion(userId),
        ]);

        let goals: Goal[] = [];
        if (mission) {
          goals = await getMissionGoals(mission.id);
          get().cleanup();
          const unsub = subscribeToGoals(mission.id, (updatedGoals) => {
            set({ goals: updatedGoals });
          });
          set({ unsubscribe: unsub });
        }

        const state = { mission, goals, streak, progress, companion };
        set(state);
        await cacheTodayData(state);
      } else {
        const cached = await getCachedTodayData();
        if (cached) {
          set({
            mission: cached.mission as DailyMission | null,
            goals: (cached.goals as Goal[]) ?? [],
            streak: cached.streak as Streak | null,
            progress: cached.progress as UserProgress | null,
            companion: cached.companion as Companion | null,
          });
        }
      }
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to load' });
    } finally {
      set({ isLoading: false });
    }
  },

  completeGoalById: async (goalId, userId) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const isDemo = useAuthStore.getState().isDemoMode;

    if (isDemo || !isSupabaseConfigured()) {
      await updateDemoGoal(goalId, { status: 'completed', completed_at: new Date().toISOString() });
      trackEvent('goal_completed', { goalId, demo: true });
      await get().refresh(userId);
      return;
    }

    const online = await isOnline();

    if (online) {
      await completeGoal(goalId);
    } else {
      await queueOfflineAction('complete_goal', { goalId });
      set((state) => ({
        goals: state.goals.map((g) =>
          g.id === goalId ? { ...g, status: 'completed' as const } : g
        ),
      }));
    }

    const { goals, streak } = get();
    const allCompleted = goals.every((g) => g.status === 'completed' || g.id === goalId);
    const completedCount = goals.filter((g) => g.status === 'completed' || g.id === goalId).length;

    if (online) {
      await awardGoalXp(userId, streak?.current_streak ?? 0);
      await awardCompanionXp(userId, 25);
      if (allCompleted) await updateStreakOnCompletion(userId);
      await checkAndAwardBadges(userId, {
        allCompleted,
        streak: (streak?.current_streak ?? 0) + (allCompleted ? 1 : 0),
      });
    }

    trackEvent('goal_completed', { goalId, completedCount, allCompleted });
    await get().refresh(userId);
  },

  skipGoalById: async (goalId) => {
    const isDemo = useAuthStore.getState().isDemoMode;

    if (isDemo || !isSupabaseConfigured()) {
      await updateDemoGoal(goalId, { status: 'skipped' });
      trackEvent('goal_skipped', { goalId, demo: true });
      return;
    }

    const online = await isOnline();
    if (online) {
      await skipGoal(goalId);
    } else {
      await queueOfflineAction('skip_goal', { goalId });
      set((state) => ({
        goals: state.goals.map((g) =>
          g.id === goalId ? { ...g, status: 'skipped' as const } : g
        ),
      }));
    }
    trackEvent('goal_skipped', { goalId });
  },

  startGoalById: async (goalId) => {
    const isDemo = useAuthStore.getState().isDemoMode;

    if (isDemo || !isSupabaseConfigured()) {
      await updateDemoGoal(goalId, { status: 'in_progress' });
      set((state) => ({
        goals: state.goals.map((g) =>
          g.id === goalId ? { ...g, status: 'in_progress' as const } : g
        ),
      }));
      trackEvent('goal_started', { goalId, demo: true });
      return;
    }

    const online = await isOnline();
    if (online) await startGoal(goalId);
    set((state) => ({
      goals: state.goals.map((g) =>
        g.id === goalId ? { ...g, status: 'in_progress' as const } : g
      ),
    }));
    trackEvent('goal_started', { goalId });
  },

  refresh: async (userId) => {
    await get().loadToday(userId);
  },

  cleanup: () => {
    const { unsubscribe } = get();
    if (unsubscribe) unsubscribe();
    set({ unsubscribe: null });
  },
}));
