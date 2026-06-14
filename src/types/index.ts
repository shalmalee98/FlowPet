import { CompanionStage, CompanionType } from '@/constants';

export interface Profile {
  id: string;
  email: string;
  display_name: string | null;
  timezone: string;
  onboarding_completed: boolean;
  push_token: string | null;
  morning_check_in: string;
  evening_check_in: string;
  created_at: string;
  updated_at: string;
}

export interface DailyMission {
  id: string;
  user_id: string;
  mission_date: string;
  status: 'planned' | 'in_progress' | 'completed' | 'partial' | 'missed';
  total_estimated_minutes: number | null;
  completed_count: number;
  ai_summary: string | null;
  created_at: string;
  updated_at: string;
}

export interface Goal {
  id: string;
  mission_id: string;
  user_id: string;
  position: 1 | 2 | 3;
  title: string;
  description: string | null;
  estimated_minutes: number | null;
  status: 'pending' | 'in_progress' | 'completed' | 'skipped' | 'resized';
  original_title: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Streak {
  id: string;
  user_id: string;
  current_streak: number;
  longest_streak: number;
  last_completed_date: string | null;
  updated_at: string;
}

export interface UserProgress {
  id: string;
  user_id: string;
  total_xp: number;
  level: number;
  updated_at: string;
}

export interface Companion {
  id: string;
  user_id: string;
  type: CompanionType;
  name: string;
  stage: CompanionStage;
  xp: number;
  outfit: string | null;
  environment: string | null;
  created_at: string;
  updated_at: string;
}

export interface CheckIn {
  id: string;
  user_id: string;
  mission_id: string | null;
  check_in_type: 'morning' | 'midday' | 'evening' | 'plan_tomorrow';
  response: Record<string, unknown> | null;
  blocker_reason: string | null;
  ai_message: string | null;
  created_at: string;
}

export interface Badge {
  id: string;
  user_id: string;
  badge_type: string;
  earned_at: string;
}

export interface AccountabilityPod {
  id: string;
  name: string;
  invite_code: string;
  max_members: number;
  created_by: string;
  created_at: string;
}

export interface PodMember {
  id: string;
  pod_id: string;
  user_id: string;
  joined_at: string;
}

export interface AIPlannedGoal {
  title: string;
  estimated_minutes: number;
  description?: string;
}

export interface AIPlanResponse {
  goals: AIPlannedGoal[];
  total_estimated_minutes: number;
  message: string;
  overload_warning?: string;
}

export interface AICheckInResponse {
  message: string;
  suggestions?: string[];
  resize_offer?: {
    goal_title: string;
    smaller_version: string;
  };
}

export interface TodayState {
  mission: DailyMission | null;
  goals: Goal[];
  streak: Streak | null;
  progress: UserProgress | null;
  companion: Companion | null;
  isLoading: boolean;
  error: string | null;
}

export interface OfflineAction {
  id: string;
  type: 'complete_goal' | 'skip_goal' | 'create_mission';
  payload: Record<string, unknown>;
  created_at: string;
  retries: number;
}
