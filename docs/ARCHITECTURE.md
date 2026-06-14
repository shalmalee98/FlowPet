# FlowPet Architecture

## Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Mobile | React Native + Expo (SDK 56) | iOS + Android from one codebase |
| Language | TypeScript | Type safety across app |
| Navigation | Expo Router | File-based routing |
| State | Zustand | Lightweight stores (auth, today) |
| Backend | Supabase | Auth, Postgres, Realtime, Storage, Edge Functions |
| AI | OpenAI GPT-4o-mini | Planning, coaching, breakdown (via Edge Functions) |
| Payments | Stripe (scaffolded) | Premium features — disabled in MVP |
| Analytics | PostHog | Event tracking, funnels, retention |
| Notifications | Expo Push | Morning mission, evening check-in, plan tomorrow |
| Offline | AsyncStorage + queue | Cache today data, queue actions |

## Folder Structure

```
FlowPet/
├── app/                          # Expo Router screens
│   ├── _layout.tsx               # Root layout + auth guard
│   ├── index.tsx                 # Redirect to today
│   ├── (auth)/                   # Login, signup
│   ├── (onboarding)/             # Welcome, companion, notifications
│   └── (main)/                   # Today (primary), plan, checkin, profile
├── src/
│   ├── components/               # UI components
│   │   ├── ui/                   # Button, Card, ProgressBar, badges
│   │   ├── GoalCard.tsx          # Individual goal with complete/skip/start
│   │   ├── CompanionWidget.tsx   # Companion display
│   │   └── Screen.tsx            # Screen wrapper + Input
│   ├── constants/                # App constants, companion types, blockers
│   ├── hooks/                    # Custom hooks (future)
│   ├── lib/                      # Supabase, PostHog, Stripe clients
│   ├── services/                 # Business logic
│   │   ├── goals.ts              # CRUD + realtime subscriptions
│   │   ├── streaks.ts            # Streak calculation
│   │   ├── gamification.ts       # XP, levels, badges, companion
│   │   ├── ai.ts                 # AI calls + local fallbacks
│   │   ├── notifications.ts      # Push notification scheduling
│   │   └── offline.ts            # Offline queue + cache
│   ├── stores/                   # Zustand state
│   │   ├── authStore.ts          # Auth session + profile
│   │   └── todayStore.ts         # Today's mission state
│   ├── theme/                    # Colors, spacing, typography
│   └── types/                    # TypeScript interfaces
├── supabase/
│   ├── migrations/               # SQL schema
│   └── functions/                # Edge Functions (AI)
│       ├── ai-plan/              # Nightly planning
│       ├── ai-checkin/           # Evening check-in
│       ├── ai-breakdown/         # Task breakdown
│       └── _shared/prompts.ts    # AI coaching prompts
└── docs/                         # Roadmap, architecture
```

## Data Flow

```
User opens app
  → Auth guard checks session
  → Load today's mission from Supabase (or cache if offline)
  → Subscribe to realtime goal updates
  → Display 3 goals on Today screen

User completes goal
  → Haptic feedback
  → Update goal status (online) or queue (offline)
  → Award XP + companion XP
  → Check badges
  → If all 3 done → update streak
  → Realtime pushes update to UI

Evening (8pm notification)
  → Check-in screen
  → Review goal statuses
  → If missed → select blocker reason
  → AI responds with coaching + optional resize offer
  → Log check-in to database

Night (9pm notification)
  → Plan screen
  → User types what tomorrow should look like
  → AI converts to 3 goals with time estimates
  → User confirms → mission created
```

## Database Schema (Core Tables)

```
profiles          → user settings, timezone, push token
daily_missions    → one per user per day (unique constraint)
goals             → max 3 per mission (trigger enforced)
streaks           → current + longest streak
user_progress     → total XP + level
companions        → type, name, stage, XP
check_ins         → morning/midday/evening/plan_tomorrow
badges            → earned achievements
goal_patterns     → failure tracking for adaptive difficulty
accountability_pods → Week 4 feature
ai_conversations  → full AI log for behavioral analysis
```

## Authentication Flow

```
Sign Up → Supabase Auth → trigger creates profile + streak + progress
Sign In → load profile → check onboarding_completed
  → false → onboarding flow (companion + notifications)
  → true  → Today screen
Sign Out → clear session + analytics
```

## Notification Architecture

| Time | Type | Message | Route |
|------|------|---------|-------|
| 8:00 AM | morning_mission | "Your 3 goals are ready" | /today |
| 8:00 PM | check_in | "How did today go?" | /checkin |
| 9:00 PM | plan_tomorrow | "What do you want tomorrow to look like?" | /plan |
| On demand | body_double | "Still working on {goal}?" | /today |

## Gamification Engine

```
Goal completed → +25 XP
3+ day streak  → +10 bonus XP
All 3 done     → streak +1, check badges
Companion      → +25 XP per goal, stage thresholds:
  egg: 0, baby: 100, teen: 500, adult: 1500, legendary: 5000
Level          → exponential: 100 * 1.5^(level-1) XP per level
```

## Offline Strategy

1. On load: try Supabase → fallback to AsyncStorage cache
2. On action: try Supabase → queue in AsyncStorage if offline
3. On reconnect: process queue, sync state
4. Realtime subscription resumes automatically

## Security

- Row Level Security on all tables
- Users can only access their own data
- Pod members can see pod data only
- AI Edge Functions use service role key (server-side only)
- OpenAI key stored in Supabase secrets, never in client

## Scalability Notes

- Single Supabase project handles MVP scale (10k+ users)
- Edge Functions auto-scale with Deno Deploy
- Realtime channels are per-mission (not per-user broadcast)
- No microservices needed until 100k+ users
- PostHog handles analytics at any scale
