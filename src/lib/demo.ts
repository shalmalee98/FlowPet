import AsyncStorage from '@react-native-async-storage/async-storage';
import { format } from 'date-fns';
import { Companion, DailyMission, Goal, Profile, Streak, UserProgress } from '@/types';

export const DEMO_USER_ID = '00000000-0000-4000-8000-000000000001';
const DEMO_SESSION_KEY = 'flowpet_demo_session';
const DEMO_DATA_KEY = 'flowpet_demo_data';

export interface DemoSession {
  email: string;
  onboarding_completed: boolean;
}

export interface DemoData {
  mission: DailyMission | null;
  goals: Goal[];
  streak: Streak;
  progress: UserProgress;
  companion: Companion | null;
}

function now() {
  return new Date().toISOString();
}

export function createDemoProfile(onboarding_completed = false): Profile {
  return {
    id: DEMO_USER_ID,
    email: 'demo@flowpet.app',
    display_name: 'Demo User',
    timezone: 'America/New_York',
    onboarding_completed,
    push_token: null,
    morning_check_in: '08:00',
    evening_check_in: '20:00',
    created_at: now(),
    updated_at: now(),
  };
}

export function createDemoStreak(): Streak {
  return {
    id: 'demo-streak',
    user_id: DEMO_USER_ID,
    current_streak: 3,
    longest_streak: 7,
    last_completed_date: format(new Date(), 'yyyy-MM-dd'),
    updated_at: now(),
  };
}

export function createDemoProgress(): UserProgress {
  return {
    id: 'demo-progress',
    user_id: DEMO_USER_ID,
    total_xp: 150,
    level: 2,
    updated_at: now(),
  };
}

export function createDemoCompanion(type: Companion['type'] = 'fox', name = 'Buddy'): Companion {
  return {
    id: 'demo-companion',
    user_id: DEMO_USER_ID,
    type,
    name,
    stage: 'baby',
    xp: 150,
    outfit: null,
    environment: null,
    created_at: now(),
    updated_at: now(),
  };
}

export function createEmptyDemoData(): DemoData {
  return {
    mission: null,
    goals: [],
    streak: createDemoStreak(),
    progress: createDemoProgress(),
    companion: null,
  };
}

export async function loadDemoSession(): Promise<DemoSession | null> {
  const raw = await AsyncStorage.getItem(DEMO_SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function saveDemoSession(session: DemoSession): Promise<void> {
  await AsyncStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
}

export async function clearDemoSession(): Promise<void> {
  await AsyncStorage.multiRemove([DEMO_SESSION_KEY, DEMO_DATA_KEY]);
}

export async function loadDemoData(): Promise<DemoData> {
  const raw = await AsyncStorage.getItem(DEMO_DATA_KEY);
  return raw ? JSON.parse(raw) : createEmptyDemoData();
}

export async function saveDemoData(data: DemoData): Promise<void> {
  await AsyncStorage.setItem(DEMO_DATA_KEY, JSON.stringify(data));
}

export async function createDemoMission(
  goals: { title: string; estimated_minutes: number; description?: string }[]
): Promise<{ mission: DailyMission; goals: Goal[] }> {
  const data = await loadDemoData();
  const today = format(new Date(), 'yyyy-MM-dd');
  const totalMinutes = goals.reduce((sum, g) => sum + g.estimated_minutes, 0);

  const mission: DailyMission = {
    id: `demo-mission-${today}`,
    user_id: DEMO_USER_ID,
    mission_date: today,
    status: 'planned',
    total_estimated_minutes: totalMinutes,
    completed_count: 0,
    ai_summary: null,
    created_at: now(),
    updated_at: now(),
  };

  const createdGoals: Goal[] = goals.map((g, i) => ({
    id: `demo-goal-${i + 1}`,
    mission_id: mission.id,
    user_id: DEMO_USER_ID,
    position: (i + 1) as 1 | 2 | 3,
    title: g.title,
    description: g.description ?? null,
    estimated_minutes: g.estimated_minutes,
    status: 'pending' as const,
    original_title: null,
    completed_at: null,
    created_at: now(),
    updated_at: now(),
  }));

  data.mission = mission;
  data.goals = createdGoals;
  await saveDemoData(data);

  return { mission, goals: createdGoals };
}

export async function updateDemoGoal(
  goalId: string,
  updates: Partial<Pick<Goal, 'status' | 'completed_at'>>
): Promise<Goal | null> {
  const data = await loadDemoData();
  const goal = data.goals.find((g) => g.id === goalId);
  if (!goal) return null;

  Object.assign(goal, updates, { updated_at: now() });

  const completed = data.goals.filter((g) => g.status === 'completed').length;
  if (data.mission) {
    data.mission.completed_count = completed;
    data.mission.status =
      completed === data.goals.length ? 'completed' : completed > 0 ? 'partial' : 'in_progress';
    data.mission.updated_at = now();
  }

  if (updates.status === 'completed') {
    data.progress.total_xp += 25;
    data.progress.level = Math.floor(data.progress.total_xp / 100) + 1;
    if (data.companion) {
      data.companion.xp += 25;
      if (data.companion.xp >= 500) data.companion.stage = 'teen';
      else if (data.companion.xp >= 100) data.companion.stage = 'baby';
    }
    if (completed === data.goals.length) {
      data.streak.current_streak += 1;
      data.streak.longest_streak = Math.max(data.streak.longest_streak, data.streak.current_streak);
      data.streak.last_completed_date = format(new Date(), 'yyyy-MM-dd');
    }
  }

  await saveDemoData(data);
  return goal;
}

export async function setDemoCompanion(type: Companion['type'], name: string): Promise<Companion> {
  const data = await loadDemoData();
  data.companion = createDemoCompanion(type, name);
  await saveDemoData(data);
  return data.companion;
}

export async function updateDemoProfile(updates: Partial<Profile>): Promise<Profile> {
  const session = await loadDemoSession();
  if (updates.onboarding_completed !== undefined && session) {
    session.onboarding_completed = updates.onboarding_completed;
    await saveDemoSession(session);
  }
  return createDemoProfile(updates.onboarding_completed ?? session?.onboarding_completed ?? false);
}
