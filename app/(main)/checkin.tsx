import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';
import { useTodayStore } from '@/stores/todayStore';
import { eveningCheckIn, checkInLocally } from '@/services/ai';
import { isSupabaseConfigured, getSupabase } from '@/lib/supabase';
import { BLOCKER_REASONS, BLOCKER_LABELS, BlockerReason } from '@/constants';
import { colors, spacing, typography } from '@/theme';

export default function CheckInScreen() {
  const [step, setStep] = useState<'review' | 'blocker' | 'response'>('review');
  const [blocker, setBlocker] = useState<BlockerReason | null>(null);
  const [aiMessage, setAiMessage] = useState('');
  const [resizeOffer, setResizeOffer] = useState<{ goal_title: string; smaller_version: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const user = useAuthStore((s) => s.user);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const { goals, mission, loadToday } = useTodayStore();
  const router = useRouter();

  useEffect(() => {
    if (user) loadToday(user.id);
  }, [user]);

  const completed = goals.filter((g) => g.status === 'completed').length;
  const allDone = completed === goals.length && goals.length > 0;

  const handleBlocker = async (reason: BlockerReason) => {
    setBlocker(reason);
    setLoading(true);

    const missionSummary = { goals: goals.map((g) => ({ title: g.title, status: g.status })) };

    try {
      const result = isSupabaseConfigured() && !isDemoMode
        ? await eveningCheckIn(missionSummary, reason, user?.id)
        : checkInLocally(missionSummary, reason);

      setAiMessage(result.message);
      if (result.resize_offer) setResizeOffer(result.resize_offer);

      if (user && mission && isSupabaseConfigured() && !isDemoMode) {
        await getSupabase().from('check_ins').insert({
          user_id: user.id,
          mission_id: mission.id,
          check_in_type: 'evening',
          blocker_reason: reason,
          ai_message: result.message,
          response: { completed, total: goals.length },
        });
      }
    } catch {
      const fallback = checkInLocally(missionSummary, reason);
      setAiMessage(fallback.message);
      if (fallback.resize_offer) setResizeOffer(fallback.resize_offer);
    } finally {
      setLoading(false);
      setStep('response');
    }
  };

  const handleAllDone = async () => {
    setLoading(true);
    const missionSummary = { goals: goals.map((g) => ({ title: g.title, status: g.status })) };

    try {
      const result = isSupabaseConfigured() && !isDemoMode
        ? await eveningCheckIn(missionSummary, undefined, user?.id)
        : checkInLocally(missionSummary);

      setAiMessage(result.message);
    } catch {
      setAiMessage(checkInLocally(missionSummary).message);
    } finally {
      setLoading(false);
      setStep('response');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.title}>Evening Check-in</Text>

        {step === 'review' && (
          <>
            <Text style={styles.subtitle}>
              {allDone
                ? "You completed everything today!"
                : `${completed}/${goals.length} goals done. What happened?`}
            </Text>

            {goals.map((goal) => (
              <View key={goal.id} style={styles.goalRow}>
                <Text style={styles.goalStatus}>
                  {goal.status === 'completed' ? '✅' : '❌'}
                </Text>
                <Text style={styles.goalTitle}>{goal.title}</Text>
              </View>
            ))}

            {allDone ? (
              <Button title="Done for today" onPress={handleAllDone} loading={loading} size="lg" style={styles.btn} />
            ) : (
              <>
                <Text style={styles.blockerLabel}>What blocked you?</Text>
                <View style={styles.blockers}>
                  {BLOCKER_REASONS.map((reason) => (
                    <Pressable
                      key={reason}
                      onPress={() => handleBlocker(reason)}
                      style={styles.blockerBtn}
                    >
                      <Text style={styles.blockerText}>{BLOCKER_LABELS[reason]}</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            )}
          </>
        )}

        {step === 'response' && (
          <Card style={styles.response}>
            <Text style={styles.aiMessage}>{aiMessage}</Text>
            {resizeOffer && (
              <View style={styles.resize}>
                <Text style={styles.resizeLabel}>Try this tomorrow instead:</Text>
                <Text style={styles.resizeText}>{resizeOffer.smaller_version}</Text>
              </View>
            )}
            <Button
              title="See you tomorrow"
              onPress={() => router.replace('/(main)/today')}
              size="lg"
              style={styles.btn}
            />
          </Card>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, padding: spacing.lg },
  title: { ...typography.title, color: colors.text, marginBottom: spacing.sm },
  subtitle: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.xl },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  goalStatus: { fontSize: 18 },
  goalTitle: { ...typography.body, color: colors.text },
  blockerLabel: { ...typography.heading, color: colors.text, marginTop: spacing.xl, marginBottom: spacing.md },
  blockers: { gap: spacing.sm },
  blockerBtn: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  blockerText: { ...typography.body, color: colors.text },
  response: { marginTop: spacing.lg },
  aiMessage: { ...typography.body, color: colors.text, marginBottom: spacing.lg },
  resize: {
    backgroundColor: colors.primaryMuted,
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.lg,
  },
  resizeLabel: { ...typography.caption, color: colors.primaryLight, marginBottom: spacing.xs },
  resizeText: { ...typography.bodyMedium, color: colors.text },
  btn: { marginTop: spacing.lg },
});
