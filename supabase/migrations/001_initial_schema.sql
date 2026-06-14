-- FlowPet Database Schema
-- ADHD-focused accountability platform
-- Run: supabase db push

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- PROFILES
-- ============================================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT,
  timezone TEXT NOT NULL DEFAULT 'America/New_York',
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  push_token TEXT,
  morning_check_in TIME NOT NULL DEFAULT '08:00',
  evening_check_in TIME NOT NULL DEFAULT '20:00',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- DAILY MISSIONS (one per user per day)
-- ============================================================
CREATE TABLE daily_missions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  mission_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'planned'
    CHECK (status IN ('planned', 'in_progress', 'completed', 'partial', 'missed')),
  total_estimated_minutes INTEGER,
  completed_count INTEGER NOT NULL DEFAULT 0,
  ai_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, mission_date)
);

-- ============================================================
-- GOALS (max 3 per mission, enforced by trigger)
-- ============================================================
CREATE TABLE goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mission_id UUID NOT NULL REFERENCES daily_missions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  position SMALLINT NOT NULL CHECK (position BETWEEN 1 AND 3),
  title TEXT NOT NULL,
  description TEXT,
  estimated_minutes INTEGER,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_progress', 'completed', 'skipped', 'resized')),
  original_title TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(mission_id, position)
);

-- Enforce max 3 goals per mission
CREATE OR REPLACE FUNCTION enforce_max_goals()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT COUNT(*) FROM goals WHERE mission_id = NEW.mission_id) >= 3 THEN
    RAISE EXCEPTION 'Maximum 3 goals per daily mission';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER check_max_goals
  BEFORE INSERT ON goals
  FOR EACH ROW EXECUTE FUNCTION enforce_max_goals();

-- ============================================================
-- STREAKS
-- ============================================================
CREATE TABLE streaks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_completed_date DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- USER PROGRESS (XP & Levels)
-- ============================================================
CREATE TABLE user_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  total_xp INTEGER NOT NULL DEFAULT 0,
  level INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- COMPANIONS
-- ============================================================
CREATE TABLE companions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('fox', 'robot', 'dragon', 'dog')),
  name TEXT NOT NULL DEFAULT 'Buddy',
  stage TEXT NOT NULL DEFAULT 'egg'
    CHECK (stage IN ('egg', 'baby', 'teen', 'adult', 'legendary')),
  xp INTEGER NOT NULL DEFAULT 0,
  outfit TEXT,
  environment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- CHECK-INS
-- ============================================================
CREATE TABLE check_ins (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  mission_id UUID REFERENCES daily_missions(id) ON DELETE SET NULL,
  check_in_type TEXT NOT NULL
    CHECK (check_in_type IN ('morning', 'midday', 'evening', 'plan_tomorrow')),
  response JSONB,
  blocker_reason TEXT
    CHECK (blocker_reason IN ('distracted', 'too_hard', 'forgot', 'no_time', 'no_motivation')),
  ai_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- BADGES
-- ============================================================
CREATE TABLE badges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  badge_type TEXT NOT NULL,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, badge_type)
);

-- ============================================================
-- GOAL FAILURE PATTERNS (for adaptive difficulty)
-- ============================================================
CREATE TABLE goal_patterns (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_keyword TEXT NOT NULL,
  failure_count INTEGER NOT NULL DEFAULT 0,
  success_count INTEGER NOT NULL DEFAULT 0,
  last_failure_date DATE,
  suggested_resize TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, goal_keyword)
);

-- ============================================================
-- ACCOUNTABILITY PODS (Week 4)
-- ============================================================
CREATE TABLE accountability_pods (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  invite_code TEXT NOT NULL UNIQUE,
  max_members INTEGER NOT NULL DEFAULT 5,
  created_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE pod_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pod_id UUID NOT NULL REFERENCES accountability_pods(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(pod_id, user_id)
);

CREATE TABLE pod_daily_status (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pod_id UUID NOT NULL REFERENCES accountability_pods(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('done', 'missed', 'partial', 'pending')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(pod_id, user_id, status_date)
);

-- ============================================================
-- AI CONVERSATION LOG (for behavioral analysis)
-- ============================================================
CREATE TABLE ai_conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  conversation_type TEXT NOT NULL
    CHECK (conversation_type IN ('plan', 'checkin', 'breakdown', 'coaching', 'insight')),
  user_input TEXT,
  ai_response TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email)
  VALUES (NEW.id, NEW.email);

  INSERT INTO streaks (user_id) VALUES (NEW.id);
  INSERT INTO user_progress (user_id) VALUES (NEW.id);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- UPDATE MISSION COMPLETED COUNT
-- ============================================================
CREATE OR REPLACE FUNCTION update_mission_progress()
RETURNS TRIGGER AS $$
DECLARE
  completed INTEGER;
  total INTEGER;
  new_status TEXT;
BEGIN
  SELECT COUNT(*) INTO completed
  FROM goals WHERE mission_id = NEW.mission_id AND status = 'completed';

  SELECT COUNT(*) INTO total
  FROM goals WHERE mission_id = NEW.mission_id;

  IF completed = total AND total > 0 THEN
    new_status := 'completed';
  ELSIF completed > 0 THEN
    new_status := 'partial';
  ELSE
    new_status := 'in_progress';
  END IF;

  UPDATE daily_missions
  SET completed_count = completed, status = new_status, updated_at = NOW()
  WHERE id = NEW.mission_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_goal_status_change
  AFTER UPDATE OF status ON goals
  FOR EACH ROW EXECUTE FUNCTION update_mission_progress();

-- ============================================================
-- UPDATED_AT TRIGGERS
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER daily_missions_updated_at BEFORE UPDATE ON daily_missions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER goals_updated_at BEFORE UPDATE ON goals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE companions ENABLE ROW LEVEL SECURITY;
ALTER TABLE check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE accountability_pods ENABLE ROW LEVEL SECURITY;
ALTER TABLE pod_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE pod_daily_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_conversations ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Daily missions
CREATE POLICY "Users can view own missions" ON daily_missions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own missions" ON daily_missions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own missions" ON daily_missions FOR UPDATE USING (auth.uid() = user_id);

-- Goals
CREATE POLICY "Users can view own goals" ON goals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own goals" ON goals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own goals" ON goals FOR UPDATE USING (auth.uid() = user_id);

-- Streaks
CREATE POLICY "Users can view own streak" ON streaks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own streak" ON streaks FOR UPDATE USING (auth.uid() = user_id);

-- User progress
CREATE POLICY "Users can view own progress" ON user_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own progress" ON user_progress FOR UPDATE USING (auth.uid() = user_id);

-- Companions
CREATE POLICY "Users can view own companion" ON companions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own companion" ON companions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own companion" ON companions FOR UPDATE USING (auth.uid() = user_id);

-- Check-ins
CREATE POLICY "Users can view own checkins" ON check_ins FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own checkins" ON check_ins FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Badges
CREATE POLICY "Users can view own badges" ON badges FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own badges" ON badges FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Goal patterns
CREATE POLICY "Users can view own patterns" ON goal_patterns FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own patterns" ON goal_patterns FOR ALL USING (auth.uid() = user_id);

-- Pods: members can see pod data
CREATE POLICY "Pod members can view pod" ON accountability_pods FOR SELECT
  USING (id IN (SELECT pod_id FROM pod_members WHERE user_id = auth.uid()));
CREATE POLICY "Users can create pods" ON accountability_pods FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Pod members can view members" ON pod_members FOR SELECT
  USING (pod_id IN (SELECT pod_id FROM pod_members WHERE user_id = auth.uid()));
CREATE POLICY "Users can join pods" ON pod_members FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Pod members can view status" ON pod_daily_status FOR SELECT
  USING (pod_id IN (SELECT pod_id FROM pod_members WHERE user_id = auth.uid()));
CREATE POLICY "Users can update own status" ON pod_daily_status FOR ALL
  USING (auth.uid() = user_id);

-- AI conversations
CREATE POLICY "Users can view own conversations" ON ai_conversations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own conversations" ON ai_conversations FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- REALTIME SUBSCRIPTIONS
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE goals;
ALTER PUBLICATION supabase_realtime ADD TABLE daily_missions;
ALTER PUBLICATION supabase_realtime ADD TABLE streaks;
ALTER PUBLICATION supabase_realtime ADD TABLE user_progress;

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX idx_daily_missions_user_date ON daily_missions(user_id, mission_date);
CREATE INDEX idx_goals_mission ON goals(mission_id);
CREATE INDEX idx_goals_user ON goals(user_id);
CREATE INDEX idx_check_ins_user_date ON check_ins(user_id, created_at);
CREATE INDEX idx_goal_patterns_user ON goal_patterns(user_id, goal_keyword);
CREATE INDEX idx_pod_members_user ON pod_members(user_id);
CREATE INDEX idx_ai_conversations_user ON ai_conversations(user_id, created_at);
