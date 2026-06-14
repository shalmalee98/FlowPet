export const APP_NAME = 'FlowPet';
export const MAX_DAILY_GOALS = 3;
export const XP_PER_GOAL = 25;
export const XP_STREAK_BONUS = 10;
export const LEVEL_XP_BASE = 100;
export const LEVEL_XP_MULTIPLIER = 1.5;

export const COMPANION_TYPES = ['fox', 'robot', 'dragon', 'dog'] as const;
export type CompanionType = (typeof COMPANION_TYPES)[number];

export const COMPANION_STAGES = ['egg', 'baby', 'teen', 'adult', 'legendary'] as const;
export type CompanionStage = (typeof COMPANION_STAGES)[number];

export const STAGE_XP_THRESHOLDS: Record<CompanionStage, number> = {
  egg: 0,
  baby: 100,
  teen: 500,
  adult: 1500,
  legendary: 5000,
};

export const BLOCKER_REASONS = [
  'distracted',
  'too_hard',
  'forgot',
  'no_time',
  'no_motivation',
] as const;
export type BlockerReason = (typeof BLOCKER_REASONS)[number];

export const BLOCKER_LABELS: Record<BlockerReason, string> = {
  distracted: 'Got distracted',
  too_hard: 'Too hard',
  forgot: 'Forgot',
  no_time: "Didn't have time",
  no_motivation: "Didn't feel like it",
};

export const NOTIFICATION_TYPES = {
  MORNING_MISSION: 'morning_mission',
  CHECK_IN: 'check_in',
  BODY_DOUBLE: 'body_double',
  STREAK_REMINDER: 'streak_reminder',
  PLAN_TOMORROW: 'plan_tomorrow',
} as const;

export const DEFAULT_CHECK_IN_TIMES = {
  morning: '08:00',
  midday: '13:00',
  evening: '20:00',
  planTomorrow: '21:00',
};
