# FlowPet MVP Roadmap

> ADHD-focused accountability. 3 goals a day. AI coach. Growing companion.

## Philosophy

- **Execution over planning** — ship Week 1 before dreaming about Week 8
- **ADHD-friendly UX** — one primary screen, no overwhelm, minimal choices
- **Free first** — all MVP features free; premium gates added later

---

## Week 1: Foundation ✅ (Built)

| Feature | Status | Notes |
|---------|--------|-------|
| Auth (email/password) | ✅ | Supabase Auth |
| Onboarding (companion + notifications) | ✅ | 3-step flow |
| Today's Mission screen | ✅ | Primary screen — 3 goals max |
| Daily planning | ✅ | Manual + local AI fallback |
| Goal completion/skip/start | ✅ | Haptic feedback |
| Streak tracking | ✅ | Auto-updates on full completion |
| Offline support | ✅ | Queue + cache |
| Realtime goal updates | ✅ | Supabase Realtime |

**Ship criteria:** User can sign up, plan 3 goals, complete them, see streak.

---

## Week 2: AI Coach

| Feature | Status | Notes |
|---------|--------|-------|
| OpenAI planning (edge function) | 🔧 Scaffolded | Deploy `ai-plan` function |
| Evening check-ins | 🔧 Scaffolded | Deploy `ai-checkin` function |
| AI task breakdown | 🔧 Scaffolded | Deploy `ai-breakdown` function |
| Adaptive difficulty (goal resize) | 🔧 Schema ready | `goal_patterns` table |
| Body double check-ins | 📋 Planned | Scheduled notifications |
| Blocker pattern learning | 📋 Planned | Aggregate `check_ins` data |

**Ship criteria:** AI plans tomorrow, checks in at night, offers to resize failed goals.

---

## Week 3: Gamification + Companion

| Feature | Status | Notes |
|---------|--------|-------|
| XP system | ✅ | 25 XP per goal, streak bonus |
| Level progression | ✅ | Exponential curve |
| Companion selection | ✅ | 4 types, 5 growth stages |
| Companion XP + growth | ✅ | Grows with user success |
| Badges | 🔧 Engine ready | 8 badge types defined |
| Badge UI | 📋 Planned | Profile screen badges |
| Outfits/environments | 📋 Planned | Unlock at stage thresholds |

**Ship criteria:** Completing goals awards XP, companion visibly grows, badges appear.

---

## Week 4: Accountability Pods

| Feature | Status | Notes |
|---------|--------|-------|
| Pod creation | 🔧 Schema ready | `accountability_pods` table |
| Invite codes | 🔧 Schema ready | Unique per pod |
| Daily status (done/missed) | 🔧 Schema ready | `pod_daily_status` table |
| Pod UI | 📋 Planned | Simple status board |
| No social features | ✅ | By design — no feeds, DMs, profiles |

**Ship criteria:** 3-5 people see each other's daily done/missed status.

---

## Post-MVP (Month 2+)

| Feature | Priority | Notes |
|---------|----------|-------|
| AI behavioral insights (30-day) | High | Killer feature — `ai-insight` function |
| Real body doubling (matching) | Medium | Anonymous, no profiles |
| Apple Health integration | Medium | Auto-verify exercise |
| AI verification (screenshots) | Medium | Gym selfie, Leetcode screenshot |
| Commitment contracts (Stripe) | Low | $2 penalty model |
| Premium tiers ($8-12/mo) | Low | Gate advanced features |
| PostHog funnels + retention | High | Track activation, D7, D30 |

---

## Launch Checklist

- [ ] Supabase project created + migration applied
- [ ] Edge functions deployed with OpenAI key
- [ ] `.env` configured with real keys
- [ ] EAS build for iOS + Android
- [ ] App Store / Play Store listings
- [ ] PostHog project + event tracking verified
- [ ] Push notifications tested on device
- [ ] Offline mode tested (airplane mode)
- [ ] 5 beta testers complete full week flow

---

## Success Metrics (First 30 Days)

| Metric | Target |
|--------|--------|
| Signup → first mission planned | > 70% |
| Day 1 → Day 2 retention | > 40% |
| Day 7 retention | > 20% |
| Avg goals completed per day | > 1.5 |
| Avg streak length | > 3 days |
| Evening check-in completion | > 50% |
