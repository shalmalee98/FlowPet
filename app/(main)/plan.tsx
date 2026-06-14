import { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Screen, Input } from '@/components/Screen';
import { Button, Card } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';
import { planTomorrow, planTomorrowLocally } from '@/services/ai';
import { createMission } from '@/services/goals';
import { isSupabaseConfigured } from '@/lib/supabase';
import { createDemoMission } from '@/lib/demo';
import { trackEvent } from '@/lib/posthog';
import { colors, spacing, typography } from '@/theme';
import { AIPlannedGoal } from '@/types';

export default function PlanScreen() {
  const [input, setInput] = useState('');
  const [goals, setGoals] = useState<AIPlannedGoal[] | null>(null);
  const [message, setMessage] = useState('');
  const [warning, setWarning] = useState('');
  const [totalMinutes, setTotalMinutes] = useState(0);
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const user = useAuthStore((s) => s.user);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const router = useRouter();

  const handlePlan = async () => {
    if (!input.trim() || !user) return;
    setLoading(true);
    setGoals(null);

    try {
      const result = isSupabaseConfigured() && !isDemoMode
        ? await planTomorrow(input, user.id)
        : planTomorrowLocally(input);

      setGoals(result.goals);
      setMessage(result.message);
      setWarning(result.overload_warning ?? '');
      setTotalMinutes(result.total_estimated_minutes);
      trackEvent('mission_planned', { goalCount: result.goals.length });
    } catch {
      const fallback = planTomorrowLocally(input);
      setGoals(fallback.goals);
      setMessage(fallback.message);
      setTotalMinutes(fallback.total_estimated_minutes);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!goals || !user) return;
    setConfirming(true);
    try {
      if (isDemoMode || !isSupabaseConfigured()) {
        await createDemoMission(goals);
      } else {
        await createMission(user.id, goals);
      }
      trackEvent('mission_confirmed');
      router.replace('/(main)/today');
    } finally {
      setConfirming(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <Screen
        title="Plan your day"
        subtitle="What do you want today to look like? List up to 3 things — I'll handle the rest."
      >
        {!goals ? (
          <>
            <Input
              value={input}
              onChangeText={setInput}
              placeholder={"leetcode\nstudy system design\ngo for a run"}
              multiline
            />
            <Button
              title="Plan My Day"
              onPress={handlePlan}
              loading={loading}
              disabled={!input.trim()}
              size="lg"
              style={styles.btn}
            />
          </>
        ) : (
          <View>
            {warning ? (
              <Card style={styles.warning}>
                <Text style={styles.warningText}>{warning}</Text>
              </Card>
            ) : null}

            <Text style={styles.aiMessage}>{message}</Text>

            <Text style={styles.sectionTitle}>Today's Top 3</Text>
            {goals.map((goal, i) => (
              <Card key={i} style={styles.goalPreview}>
                <Text style={styles.goalNumber}>{i + 1}</Text>
                <View style={styles.goalInfo}>
                  <Text style={styles.goalTitle}>{goal.title}</Text>
                  <Text style={styles.goalDuration}>{goal.estimated_minutes} min</Text>
                </View>
              </Card>
            ))}

            <Text style={styles.totalTime}>
              Estimated: {Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m
            </Text>

            <Button
              title="Confirm Mission"
              onPress={handleConfirm}
              loading={confirming}
              size="lg"
              style={styles.btn}
            />
            <Button
              title="Start Over"
              onPress={() => { setGoals(null); setInput(''); }}
              variant="ghost"
              size="md"
            />
          </View>
        )}
      </Screen>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  btn: { marginTop: spacing.lg },
  warning: { backgroundColor: colors.warningMuted, marginBottom: spacing.md },
  warningText: { ...typography.caption, color: colors.warning },
  aiMessage: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.lg },
  sectionTitle: { ...typography.heading, color: colors.text, marginBottom: spacing.md },
  goalPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  goalNumber: { ...typography.heading, color: colors.primary, width: 24 },
  goalInfo: { flex: 1 },
  goalTitle: { ...typography.bodyMedium, color: colors.text },
  goalDuration: { ...typography.caption, color: colors.textMuted },
  totalTime: { ...typography.caption, color: colors.textSecondary, marginVertical: spacing.md },
});
