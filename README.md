# FlowPet

ADHD-focused accountability and execution platform. 3 goals a day. AI coach. Growing companion.

## Quick Start

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env
# Fill in your Supabase, PostHog keys

# Start development
npx expo start
```

## Setup Supabase

```bash
# Install Supabase CLI
npm install -g supabase

# Link to your project
supabase link --project-ref YOUR_PROJECT_REF

# Apply database schema
supabase db push

# Deploy AI edge functions
supabase secrets set OPENAI_API_KEY=sk-your-key
supabase functions deploy ai-plan
supabase functions deploy ai-checkin
supabase functions deploy ai-breakdown
```

## Core Experience

**One screen. Three goals. That's it.**

- AI plans your top 3 tasks each day
- Check-ins throughout the day
- Streak tracking + XP + growing companion
- Learns behavioral patterns over time

## Tech Stack

- **React Native** + **Expo** (TypeScript)
- **Supabase** (Auth, DB, Realtime, Edge Functions)
- **OpenAI** (Planning, coaching, breakdown)
- **PostHog** (Analytics)
- **Stripe** (Premium — scaffolded, disabled in MVP)

## Project Structure

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for full architecture.

## MVP Roadmap

See [docs/MVP_ROADMAP.md](docs/MVP_ROADMAP.md) for the 4-week build plan.

| Week | Focus |
|------|-------|
| 1 | Auth, Goals, Planning, Streaks |
| 2 | AI Coach, Check-ins, Task Breakdown |
| 3 | Companion, XP, Levels, Badges |
| 4 | Accountability Pods |

## Design Principles

- Minimal cognitive load
- No overwhelming task lists
- One primary screen
- ADHD-friendly UX over feature quantity
- Execution over planning
